import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const HEADINGS = ['What changed', 'Why', 'Linked issue', 'Screenshot', 'How I tested it', 'AI usage']
const MARKER = '<!-- focus-streak-pr-policy -->'
const clean = (text = '') => text.replace(/<!--[\s\S]*?-->/g, '').replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]*\1[ \t]*$|(?![\s\S]))/gm, '').replace(/^(?: {4}|\t).+$/gm, '').replace(/`+[^`\n]*`+/g, '')
const meaningful = (text) => {
  const value = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1 screenshot').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^\s*[-*]\s*\[[ xX]\].*$/gm, '').replace(/^[\s\p{P}\p{S}]+|[\s\p{P}\p{S}]+$/gu, '').trim()
  return Boolean(value && !/^(?:todo|tbd|n\/?a|none|placeholder|describe|write here|your answer here|to be filled)$/i.test(value))
}

export function parseBody(body = '') {
  const text = clean(body)
  const sections = new Map()
  const headers = [...text.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)]
  for (let i = 0; i < headers.length; i++) {
    const name = headers[i][1].trim()
    const content = text.slice(headers[i].index + headers[i][0].length, headers[i + 1]?.index ?? text.length)
    sections.set(name, [...(sections.get(name) ?? []), content])
  }
  return { text, headers: headers.map((h) => h[1].trim()), sections }
}

export function checkBody(body) {
  const { text, headers, sections } = parseBody(body)
  const failures = []
  if (HEADINGS.some((h, i) => headers[i] !== h) || headers.length !== HEADINGS.length) failures.push('Use each of the six template headings once and in order.')
  for (const heading of HEADINGS.slice(0, 5)) {
    if (!meaningful((sections.get(heading) ?? []).join('\n'))) failures.push(`Fill in “${heading}” with a real answer.`)
  }
  // Count every reference in a closing-keyword clause, including comma/and lists.
  const clauses = [...text.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b\s*:?[ \t]+([^\n]*)/gi)]
  const refs = clauses.flatMap((m) => [...m[1].matchAll(/(?:[\w.-]+\/[\w.-]+)?#\d+|https?:\/\/github\.com\/[\w.-]+\/[\w.-]+\/issues\/\d+/gi)].map((r) => r[0]))
  const linked = (sections.get('Linked issue') ?? []).join('\n')
  const local = refs.length === 1 && /^#\d+$/.test(refs[0]) && /\b(?:closes|fixes|resolves)\s*:?[ \t]+#\d+\b/i.test(linked)
  if (!local) failures.push('Link exactly one local issue using Closes #N, Fixes #N, or Resolves #N in “Linked issue”.')
  const ai = (sections.get('AI usage') ?? []).join('\n')
  const choices = [...ai.matchAll(/^\s*[-*]\s*\[([ xX])\]\s*(None|Assisted|Mostly generated)\b.*$/gim)].filter((m) => m[1].toLowerCase() === 'x')
  if (choices.length !== 1) failures.push('Select exactly one AI usage choice.')
  if (!/^\s*[-*]\s*\[[xX]\]\s*I have read every line in this PR and can explain it\.?\s*$/im.test(ai)) failures.push('Confirm that you have read and can explain every line.')
  if (choices.length === 1 && choices[0][2].toLowerCase() !== 'none') {
    for (const field of ['Tool and model', 'What the AI did', 'What I did myself']) {
      const match = ai.match(new RegExp(`^${field}:[ \\t]*([\\s\\S]*?)(?=^(?:Tool and model|What the AI did|What I did myself):|^\\s*[-*]\\s*\\[|$(?![\\s\\S]))`, 'im'))
      if (!match || !meaningful(match[1])) failures.push(`Fill in “${field}” for AI-assisted work.`)
    }
  }
  return { failures, issueNumber: local ? Number(refs[0].slice(1)) : null }
}

export function isMaintainer({ permission, labels = [] }) {
  return ['admin', 'maintain'].includes(permission) || labels.includes('maintainer')
}
export function checkIssue(issue, author) {
  if (!issue || issue.pull_request) return { failure: 'The linked number must refer to an issue in this repository.', close: false }
  const assigned = (issue.assignees ?? []).some((a) => a.login.toLowerCase() === author.toLowerCase())
  return assigned ? { failure: null, close: false } : { failure: 'The linked issue must be assigned to the PR author. Claim it before opening a PR.', close: true }
}
export function missingTrailers(commits) {
  return commits.filter((c) => !/^AI-Assisted:\s*\S.*$/im.test(c.commit.message)).map((c) => c.sha.slice(0, 7))
}

async function run() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, 'utf8'))
  const [owner, repo] = process.env.GITHUB_REPOSITORY.split('/')
  const number = event.pull_request.number
  const base = `https://api.github.com/repos/${owner}/${repo}`
  const headers = { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'content-type': 'application/json' }
  async function api(path, options = {}) {
    const response = await fetch(`${base}${path}`, { ...options, headers })
    if (!response.ok) { const error = new Error(`GitHub API ${response.status} for ${path}`); error.status = response.status; throw error }
    return response.status === 204 ? null : response.json()
  }
  async function pages(path) {
    const result = []
    for (let page = 1; ; page++) {
      const data = await api(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`)
      result.push(...data)
      if (data.length < 100) return result
    }
  }
  const pr = await api(`/pulls/${number}`)
  if (pr.state !== 'open') return
  const labels = pr.labels.map((label) => label.name)
  const permission = (await api(`/collaborators/${encodeURIComponent(pr.user.login)}/permission`)).permission
  const bypass = isMaintainer({ permission, labels })
  const result = bypass ? { failures: [], issueNumber: null } : checkBody(pr.body ?? '')
  let shouldClose = false
  let warnings = []
  if (!bypass && result.issueNumber !== null) {
    let issue
    try { issue = await api(`/issues/${result.issueNumber}`) } catch (error) { if (error.status !== 404) throw error }
    const assignment = checkIssue(issue, pr.user.login)
    if (assignment.failure) result.failures.push(assignment.failure)
    shouldClose = assignment.close
  }
  if (!bypass) {
    const missing = missingTrailers(await pages(`/pulls/${number}/commits`))
    if (missing.length) warnings.push(`These commits lack an AI-Assisted trailer: ${missing.join(', ')}. This is a warning only.`)
  }
  const guide = `https://github.com/${owner}/${repo}/blob/${encodeURIComponent(event.repository.default_branch)}/GUIDE.md`
  const message = [MARKER, '### Pull request policy', bypass ? 'Maintainer exemption applies. CI is still required.' : result.failures.length ? 'Please fix the following:' : 'All pull request policy checks passed.', ...result.failures.map((f) => `- ${f}`), ...warnings.map((w) => `- Warning: ${w}`), '', `[PR descriptions](${guide}#pull-request-descriptions) · [AI usage](${guide}#ai-usage) · [Commit footer](${guide}#commit-footer) · [Claiming an issue](${guide}#etiquette)`].join('\n')
  const comments = await pages(`/issues/${number}/comments`)
  // Only edit the authenticated app's own marker comment.
  const own = comments.find((c) => c.body?.includes(MARKER) && c.user?.login === 'github-actions[bot]' && c.user?.type === 'Bot')
  if (own && own.body !== message) await api(`/issues/comments/${own.id}`, { method: 'PATCH', body: JSON.stringify({ body: message }) })
  if (!own) await api(`/issues/${number}/comments`, { method: 'POST', body: JSON.stringify({ body: message }) })
  if (result.failures.length && !labels.includes('needs-fixes')) {
    try { await api('/labels', { method: 'POST', body: JSON.stringify({ name: 'needs-fixes', color: 'd73a4a', description: 'Pull request policy needs fixes' }) }) } catch (error) { if (error.status !== 422) throw error }
    await api(`/issues/${number}/labels`, { method: 'POST', body: JSON.stringify({ labels: ['needs-fixes'] }) })
  } else if (!result.failures.length && labels.includes('needs-fixes')) {
    try { await api(`/issues/${number}/labels/needs-fixes`, { method: 'DELETE' }) } catch (error) { if (error.status !== 404) throw error }
  }
  if (shouldClose) {
    // Recheck mutable state immediately before closing; any API error aborts.
    const current = await api(`/pulls/${number}`)
    const currentPermission = (await api(`/collaborators/${encodeURIComponent(current.user.login)}/permission`)).permission
    const currentIssue = checkBody(current.body ?? '').issueNumber
    if (current.state === 'open' && currentIssue === result.issueNumber && !isMaintainer({ permission: currentPermission, labels: current.labels.map((label) => label.name) })) {
      const issue = await api(`/issues/${currentIssue}`)
      if (checkIssue(issue, current.user.login).close) await api(`/pulls/${number}`, { method: 'PATCH', body: JSON.stringify({ state: 'closed' }) })
    }
  }
  if (result.failures.length) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run().catch((error) => { console.error(error.message); process.exitCode = 1 })
