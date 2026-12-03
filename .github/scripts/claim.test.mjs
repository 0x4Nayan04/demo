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
test('bot, pull request, and non-command comments cause no API requests', async () => {
  const api = { request: () => { throw Error('unexpected API request') } }
  const event = { action: 'created', issue: { number: 1 }, comment: { body: '/claim', user: { type: 'Bot', login: 'bot' } } }
  await run(api, 'issue_comment', event, 'org/repo')
  event.comment.user.type = 'User'; event.issue.pull_request = {}
  await run(api, 'issue_comment', event, 'org/repo')
  delete event.issue.pull_request; event.comment.body = '/claim now'
  await run(api, 'issue_comment', event, 'org/repo')
})
