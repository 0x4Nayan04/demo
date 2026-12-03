import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const WEEK = 7 * 24 * 60 * 60 * 1000
const same = (a, b) => a?.toLowerCase() === b?.toLowerCase()
export const parseCommand = (body) => /^\/(claim|unclaim)$/.exec(body?.trim() ?? '')?.[1] ?? null
export function claimDecision(issue, issues, login) {
  if (issue.state !== 'open') return 'closed'
  if (issue.assignees?.length) return 'assigned'
  if (issues.some((item) => !item.pull_request && item.state === 'open' && item.assignees?.some((a) => same(a.login, login)))) return 'already-assigned'
  return 'assign'
}
export function assignmentDate(events, login) {
  const relevant = events.filter((event) => ['assigned', 'unassigned'].includes(event.event) && same(event.assignee?.login, login)).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
  const last = relevant.at(-1)
  return last?.event === 'assigned' && Number.isFinite(Date.parse(last.created_at)) ? Date.parse(last.created_at) : null
}
export function releaseEligible(events, login, hasLinkedOpenPr, now = Date.now()) {
  const assigned = assignmentDate(events, login)
  return !hasLinkedOpenPr && assigned !== null && now - assigned >= WEEK
}
export function bodyLinksIssue(body, number, owner, repo) {
  const escaped = `${owner}/${repo}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const expression = new RegExp(`\\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\\s+(?:(?:${escaped})?#${number}(?!\\d)|https://github\\.com/${escaped}/issues/${number}(?!\\d))`, 'i')
  return expression.test(body ?? '')
}
export function timelineHasOpenPr(events) {
  return events.some((event) => event.event === 'cross-referenced' && event.source?.issue?.pull_request && event.source.issue.state === 'open')
}

export function createApi(token, repository) {
  const base = `https://api.github.com/repos/${repository}`
  async function request(path, options = {}) {
    const response = await fetch(`${base}${path}`, { ...options, headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28', ...(options.body ? { 'content-type': 'application/json' } : {}) } })
    if (!response.ok) throw new Error(`GitHub API ${response.status} ${path}`)
    return response.status === 204 ? null : response.json()
  }
  async function all(path) {
    const result = []
    for (let page = 1; ; page++) {
      const items = await request(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`)
      result.push(...items)
      if (items.length < 100) return result
    }
  }
  return { request, all }
}

export async function run(api, eventName, event, repository, now = Date.now()) {
  const [owner, repo] = repository.split('/')
  const comment = (number, body) => api.request(`/issues/${number}/comments`, { method: 'POST', body: JSON.stringify({ body }) })
  const timeline = (number) => api.all(`/issues/${number}/timeline`)
  const issues = () => api.all('/issues?state=open')
  if (!['issue_comment', 'schedule', 'workflow_dispatch'].includes(eventName)) return
  // Repository-wide comments include comments on pull requests. Metadata is
  // fetched separately so those and closed issues can never be acted upon.
  const [comments, metadata] = await Promise.all([
    api.all('/issues/comments?sort=created&direction=asc'),
    api.all('/issues?state=all'),
  ])
  const issueByUrl = new Map(metadata.map((item) => [item.url, item]))
  const processed = new Set()
  for (const entry of comments) {
    // Only GitHub's Actions bot may acknowledge a command. A human can copy
    // the marker but cannot impersonate this immutable GitHub account ID.
    if (entry.user?.id !== 41898282 || entry.user?.login !== 'github-actions[bot]' || entry.user?.type !== 'Bot') continue
    const marker = /<!-- focus-streak-command:(\d+) -->/.exec(entry.body ?? '')
    if (marker) processed.add(marker[1])
  }
  const commands = comments.filter((entry) => entry.user?.type === 'User' && parseCommand(entry.body) && !processed.has(String(entry.id)))
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id)
  const assignedDuringSweep = new Map()
  for (const entry of commands) {
    const meta = issueByUrl.get(entry.issue_url)
    if (!meta || meta.pull_request || meta.state !== 'open') continue
    const number = meta.number
    const login = entry.user.login
    const command = parseCommand(entry.body)
    const issue = await api.request(`/issues/${number}`)
    if (issue.state !== 'open' || issue.pull_request) continue
    let message
    if (command === 'claim') {
      const decision = claimDecision(issue, await issues(), login)
      if (decision !== 'assign') {
        const messages = { assigned: 'This issue is already assigned.', 'already-assigned': 'You already have an open issue assigned. Please finish or unclaim it first.', closed: 'This issue is closed.' }
        message = messages[decision]
      } else {
        const updated = await api.request(`/issues/${number}/assignees`, { method: 'POST', body: JSON.stringify({ assignees: [login] }) })
        if (updated.assignees?.some((a) => same(a.login, login))) {
          const events = await timeline(number)
          const latest = events.filter((item) => ['assigned', 'unassigned'].includes(item.event) && same(item.assignee?.login, login)).at(-1)
          if (latest?.event === 'assigned' && latest.id != null) assignedDuringSweep.set(`${number}:${login.toLowerCase()}`, latest.id)
        }
        message = updated.assignees?.some((a) => same(a.login, login)) ? `@${login} claimed this issue.` : `@${login}, GitHub could not assign you. Please ask a maintainer for access.`
      }
    } else if (issue.assignees?.some((a) => same(a.login, login))) {
      const events = await timeline(number)
      const assigned = assignmentDate(events, login)
      // Timestamps have one-second precision; equal times are ambiguous, so
      // do not risk removing an assignment that may have happened later.
      const latest = events.filter((item) => ['assigned', 'unassigned'].includes(item.event) && same(item.assignee?.login, login)).at(-1)
      const sameSweepAssignment = latest?.id != null && assignedDuringSweep.get(`${number}:${login.toLowerCase()}`) === latest.id
      if (assigned === null || !Number.isFinite(Date.parse(entry.created_at)) || (assigned >= Date.parse(entry.created_at) && !sameSweepAssignment)) {
        message = `@${login}, this unclaim predates or coincides with the current assignment, so it was skipped.`
      } else {
        await api.request(`/issues/${number}/assignees`, { method: 'DELETE', body: JSON.stringify({ assignees: [login] }) })
        assignedDuringSweep.delete(`${number}:${login.toLowerCase()}`)
        message = `@${login} released this issue.`
      }
    } else {
      message = 'You can only unclaim an issue assigned to you.'
    }
    await comment(number, `${message}\n\n<!-- focus-streak-command:${entry.id} -->`)
  }
  if (eventName === 'issue_comment') return
  const openIssues = (await issues()).filter((issue) => !issue.pull_request && issue.assignees?.length)
  const openPrs = await api.all('/pulls?state=open')
  for (const issue of openIssues) {
    const events = await timeline(issue.number)
    const linked = timelineHasOpenPr(events) || openPrs.some((pr) => bodyLinksIssue(pr.body, issue.number, owner, repo))
    for (const assignee of issue.assignees) {
      if (!releaseEligible(events, assignee.login, linked, now)) continue
      // Re-read both assignment and link evidence immediately before a mutation.
      const current = await api.request(`/issues/${issue.number}`)
      const freshEvents = await timeline(issue.number)
      const freshPrs = await api.all('/pulls?state=open')
      if (current.state !== 'open' || !current.assignees?.some((a) => same(a.login, assignee.login)) || !releaseEligible(freshEvents, assignee.login, timelineHasOpenPr(freshEvents) || freshPrs.some((pr) => bodyLinksIssue(pr.body, issue.number, owner, repo)), now)) continue
      await api.request(`/issues/${issue.number}/assignees`, { method: 'DELETE', body: JSON.stringify({ assignees: [assignee.login] }) })
      await comment(issue.number, `@${assignee.login}, your assignment was released after seven days without a linked open pull request. You can claim an available issue again when you are ready.`)
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'))
  await run(createApi(process.env.GITHUB_TOKEN, process.env.GITHUB_REPOSITORY), process.env.GITHUB_EVENT_NAME, event, process.env.GITHUB_REPOSITORY)
}
