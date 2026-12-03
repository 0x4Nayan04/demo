const { test } = await import(process.env.VITEST ? 'vitest' : 'node:test')
import assert from 'node:assert/strict'
import { parseCommand, claimDecision, releaseEligible, bodyLinksIssue, timelineHasOpenPr, run } from './claim.mjs'

const issue = (number, assignees = []) => ({ number, state: 'open', assignees: assignees.map((login) => ({ login })) })
const assigned = (login, date, event = 'assigned') => ({ event, assignee: { login }, created_at: date })
test('only accepts a complete command', () => {
  assert.equal(parseCommand(' /claim\n'), 'claim')
  assert.equal(parseCommand('/unclaim'), 'unclaim')
  for (const body of ['/claim please', 'text /claim', '/CLAIM', '/claim\n/unclaim']) assert.equal(parseCommand(body), null)
})
test('claim requires an open unassigned issue and no other open assignment', () => {
  assert.equal(claimDecision(issue(1), [], 'Ada'), 'assign')
  assert.equal(claimDecision(issue(1, ['bob']), [], 'Ada'), 'assigned')
  assert.equal(claimDecision(issue(1), [issue(2, ['ADA'])], 'ada'), 'already-assigned')
  assert.equal(claimDecision(issue(1), [{ ...issue(2, ['ada']), pull_request: {} }], 'ada'), 'assign')
  assert.equal(claimDecision({ ...issue(1), state: 'closed' }, [], 'ada'), 'closed')
})
test('release uses the latest assignment event and protects linked work', () => {
  const now = Date.parse('2026-12-10T00:00:00Z')
  const old = assigned('Ada', '2026-12-01T00:00:00Z')
  assert.equal(releaseEligible([old], 'ada', false, now), true)
  assert.equal(releaseEligible([old], 'ada', true, now), false)
  assert.equal(releaseEligible([], 'ada', false, now), false)
  assert.equal(releaseEligible([old, assigned('Ada', '2026-12-05T00:00:00Z')], 'ada', false, now), false)
  assert.equal(releaseEligible([old, assigned('Ada', '2026-12-02T00:00:00Z', 'unassigned')], 'ada', false, now), false)
})
test('recognizes closing references and open timeline cross references', () => {
  assert.equal(bodyLinksIssue('Fixes #12', 12, 'org', 'repo'), true)
  assert.equal(bodyLinksIssue('Resolves org/repo#12', 12, 'org', 'repo'), true)
  assert.equal(bodyLinksIssue('Closes https://github.com/org/repo/issues/12', 12, 'org', 'repo'), true)
  assert.equal(bodyLinksIssue('Fixes #123', 12, 'org', 'repo'), false)
  assert.equal(timelineHasOpenPr([{ event: 'cross-referenced', source: { issue: { state: 'open', pull_request: {} } } }]), true)
  assert.equal(timelineHasOpenPr([{ event: 'cross-referenced', source: { issue: { state: 'closed', pull_request: {} } } }]), false)
})
function mockApi(initialIssues, initialComments) {
  const records = structuredClone(initialIssues).map((item) => ({ ...item, url: `https://api.github.com/repos/org/repo/issues/${item.number}` }))
  const comments = structuredClone(initialComments).map((entry) => ({ ...entry, issue_url: `https://api.github.com/repos/org/repo/issues/${entry.number}` }))
  const events = new Map(records.map((item) => [item.number, []]))
  return {
    records, comments, events,
    async all(path) {
      if (path.startsWith('/issues/comments?')) return structuredClone(comments)
      if (path === '/issues?state=all') return structuredClone(records)
      if (path === '/issues?state=open') return structuredClone(records.filter((item) => item.state === 'open'))
      if (path === '/pulls?state=open') return []
      const match = /^\/issues\/(\d+)\/timeline$/.exec(path)
      if (match) return structuredClone(events.get(Number(match[1])))
      throw Error(`unexpected list ${path}`)
    },
    async request(path, options = {}) {
      const match = /^\/issues\/(\d+)(?:\/(assignees|comments))?$/.exec(path)
      if (!match) throw Error(`unexpected request ${path}`)
      const item = records.find((record) => record.number === Number(match[1]))
      if (!match[2]) return structuredClone(item)
      if (match[2] === 'comments') {
        comments.push({ id: 1000 + comments.length, issue_url: item.url, user: { id: 41898282, login: 'github-actions[bot]', type: 'Bot' }, body: JSON.parse(options.body).body })
        return
      }
      const login = JSON.parse(options.body).assignees[0]
      if (options.method === 'POST') item.assignees.push({ login })
      else item.assignees = item.assignees.filter((a) => a.login !== login)
      events.get(item.number).push({ ...assigned(login, '2026-12-10T00:00:00Z', options.method === 'POST' ? 'assigned' : 'unassigned'), id: 100 + events.get(item.number).length })
      return structuredClone(item)
    },
  }
}
const command = (id, number, login, body) => ({ id, number, body, created_at: `2026-12-0${id}T00:00:00Z`, user: { type: 'User', login } })
test('newest event recovers ordered commands, ignores forged markers, and deduplicates trusted replies', async () => {
  const api = mockApi([issue(1), issue(2), issue(3)], [
    command(1, 1, 'ada', '/claim'), command(2, 1, 'bob', '/claim'),
    command(3, 2, 'ada', '/claim'), command(4, 3, 'carol', '/claim'),
    { ...command(5, 3, 'mallory', '<!-- focus-streak-command:4 -->') },
  ])
  await run(api, 'issue_comment', { action: 'created' }, 'org/repo')
  assert.deepEqual(api.records.map((i) => i.assignees.map((a) => a.login)), [['ada'], [], ['carol']])
  assert.equal(api.comments.filter((c) => c.user.type === 'Bot').length, 4)
  await run(api, 'issue_comment', { action: 'created' }, 'org/repo')
  assert.equal(api.comments.filter((c) => c.user.type === 'Bot').length, 4)
})
test('backlog handles a claim followed by unclaim and protects newer assignments', async () => {
  const api = mockApi([issue(1), issue(2, ['bob'])], [command(1, 1, 'ada', '/claim'), command(2, 1, 'ada', '/unclaim'), command(3, 2, 'bob', '/unclaim')])
  api.events.get(2).push(assigned('bob', '2026-12-09T00:00:00Z'))
  await run(api, 'issue_comment', {}, 'org/repo')
  assert.deepEqual(api.records.map((i) => i.assignees.map((a) => a.login)), [[], ['bob']])
  assert.match(api.comments.at(-1).body, /skipped/)
})
test('ignores closed issues and pull requests', async () => {
  const api = mockApi([{ ...issue(1), state: 'closed' }, { ...issue(2), pull_request: {} }], [command(1, 1, 'ada', '/claim'), command(2, 2, 'bob', '/claim')])
  await run(api, 'issue_comment', {}, 'org/repo')
  assert.equal(api.comments.length, 2)
  assert.deepEqual(api.records.map((i) => i.assignees), [[], []])
})
test('scheduled sweep recovers commands before stale assignment release', async () => {
  const api = mockApi([issue(1)], [command(1, 1, 'ada', '/claim')])
  await run(api, 'schedule', {}, 'org/repo', Date.parse('2026-12-11T00:00:00Z'))
  assert.equal(api.records[0].assignees[0].login, 'ada')
  assert.match(api.comments.at(-1).body, /focus-streak-command:1/)
})
