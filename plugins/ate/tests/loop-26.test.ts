// Phase 18, fix turn N: the review's findings, each a test first.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, RUN_DIR, START, world, filesB, block, armA, endsA, linesA, loopB, rowB, callAA } from './kit'
import type { On } from 'claude-code'

// The claim's repository check (DECISIONS 838 (B) (1)): outside a repository is the engine's own read (`$.session.repo()`
// none), whatever git's words; in a repository, a repository check that fails, whatever its exit, is a failed read. And
// (838 (B) (2)) one failed read at the done page's hold is one `claim-unchecked` line and one toast.
const PAGE_N = `${RUN_DIR}/plan.html`
const PAGE_TEXT_N = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_N = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const claimN = ($: Engine, id: string) => $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)
const checkN = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_N}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
const minuteN = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
const TOAST_N = 'ATE: the check for uncommitted changes could not read git'
// The last phase passed, its done page redrawn, checked and committed, then the hold's minute: the run's baseline, every
// `claim-unchecked` line's why, and how many toasts said the check could not read git.
const doneN = async ($: Engine, on: On, repo: boolean, toplevel: { exitCode: number; stderr: string }) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_N]: PAGE_TEXT_N })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimN($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await minuteN(w)
  const content = PAGE_TEXT_N.replace('<p>The plan.</p>', '<p>The plan, done.</p>')
  w.files[PAGE_N] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_N, content } as never)
  await checkN($, 'd1')
  w.ctl.repo = repo ? { root: ROOT, remote: null, internal: false } : null
  w.ctl.git['rev-parse --show-toplevel'] = toplevel
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: String(w.files[PAGE_N]) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  await endsA($, w, "The page is redrawn, checked and committed.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  await minuteN(w)
  return [loopB(w).baseline, linesA(w, 'claim-unchecked').map(l => l.why), w.seen.toasts.filter(text => text.startsWith(TOAST_N)).length]
}

test("PUB P18: n in a repository, a repository check that fails with git's not-a-repository words is a failed read: one claim-unchecked line and one toast", async ($, on) => {
  expect(await doneN($, on, true, { exitCode: 128, stderr: 'fatal: not a git repository (or any of the parent directories): .git' }))
    .toEqual(['COMPLETE', ['git rev-parse failed: fatal: not a git repository (or any of the parent directories): .git'], 1])
})
test('PUB P18: n in a repository, a repository check git cannot start (gitAt\'s 127) is a failed read: one claim-unchecked line and one toast', async ($, on) => {
  expect(await doneN($, on, true, { exitCode: 127, stderr: 'spawn git ENOENT' }))
    .toEqual(['COMPLETE', ['git rev-parse failed: spawn git ENOENT'], 1])
})
test("PUB P18: n outside a repository (the engine's read finds none), a repository check in git's other words is no claim-unchecked line and no toast", async ($, on) => {
  expect(await doneN($, on, false, { exitCode: 128, stderr: "fatal: ni ceci ni aucun de ses répertoires parents n'est un dépôt git : .git" }))
    .toEqual(['COMPLETE', [], 0])
})
// The phase's own claim (the controller's 04:4x addition to 838 (B), 773 (2)): a check that throws, not a git read that
// fails, is a failed read too, its words in the line and the toast. The throw: setup's stored state off its shape (its
// commit-failed changes no list), which the check reads for setup's own pending writes.
test("PUB P18: n the phase's claim whose uncommitted-changes check throws is taken as it is, with one claim-unchecked line naming the throw and one toast", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = {}
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.store.set(`setup:${ROOT}`, JSON.stringify({ stage: 'commit-failed', work: { changed: 'src/a.ts' } }))
  const taken = String(((await claimN($, 'c1')) as { result?: unknown }).result)
  const whys = linesA(w, 'claim-unchecked').map(l => String(l.why))
  expect([taken.startsWith('ATE took the claim on phase 1'), whys.length, whys[0] !== undefined && whys[0] !== '',
    w.seen.toasts.filter(text => text === `${TOAST_N} (${whys[0]}), so the claim was taken as it is.`).length]).toEqual([true, 1, true, 1])
})
// The readiness row with no office hours (fix turn K's Undone 1; the review's row on `register.tsx:7020`): no office
// hours is the operator's choice of no pop-ups, which the README allows, so the pop-up row is ready, saying how what waits
// reaches them; refine asks "Start now?" only where every row is ready (its §7), so a not-ready row there kept that ask
// from every operator who chose none.
test('PUB P18: n the verify act with no office hours set: the pop-up row is ready, saying no pop-up is shown and how waits reach the operator, and none is tried', async ($, on) => {
  const w = world(on, {})
  await $.session.start(START)
  const text = String(await callAA($, { action: 'verify', claude: { state: 'present', found: '2.1.300' }, named: [] }))
  const row = text.split('\n').find(line => line.includes(': A test pop-up: ')) ?? null
  expect([row, w.seen.runs.filter(argv => argv.some(arg => arg.endsWith('/host/toast.ps1'))).length]).toEqual([
    "- ready: A test pop-up: no office hours are set, so no pop-up is shown: what waits for you reaches you by ATE's band and /ate status (set office hours to be reached by one)",
    0])
})
// V98-4 (validator 98's (c)): the claim's refusal where only the page's check is owed names the checker's one command,
// from the project's root, on the page ATE names; that command, run as written, is the check the claim counts.
test("PUB P18: n the claim's refusal owing the page's check names the checker's one command from the project's root, and that command run as written clears it", async ($, on) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_N]: PAGE_TEXT_N })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const content = PAGE_TEXT_N.replace('<p>The plan.</p>', '<p>The plan, again.</p>')
  w.files[PAGE_N] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-1', file_path: PAGE_N, content } as never)
  const refused = String(((await claimN($, 'c1')) as { result?: unknown }).result)
  const command = /from the project's root: (node "[^"]+\/skills\/ate-plan\/check-plan\.mjs" todo-ops\/RUN\/plan\.html)/.exec(refused)?.[1] ?? null
  if (command !== null) await $.tool.call({ tool: 'Bash', tool_use_id: 'd1', command } as never)
  const taken = String(((await claimN($, 'c2')) as { result?: unknown }).result)
  expect([refused.startsWith('ATE took nothing: the plan page, todo-ops/RUN/plan.html, was written after its last check'), command !== null,
    taken.startsWith('ATE took the claim on phase 1')]).toEqual([true, true, true])
})
// V98-5 (validator 98's (d)): the re-take of a started phase's block on the operator's own act takes its `Needs:` line too.
test("PUB P18: n a started phase's Needs line amended, then the operator's typed resume: the re-take takes its needs with its block", async ($, on) => {
  const plan = `${ROOT}/TODO_RUN.md`
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const before = rowB(w, 1).needs
  w.files[plan] = String(w.files[plan]).replace(block(1, 'none', 'none'), block(1, 'phase 0', 'none'))
  await endsA($, w, "ATE's saved block still holds the old prerequisites.\n🛑 BLOCKED STOP")
  await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
  expect([before, loopB(w).halted, rowB(w, 1).needs, String(rowB(w, 1).snapshot?.block ?? '').includes('- Needs: phase 0'),
    linesA(w, 'plan-taken').map(line => line.retaken)]).toEqual([[], null, [0], true, [[1]]])
})
test('PUB P18: n the done hold says one failed read once: one claim-unchecked line and one toast', async ($, on) => {
  expect(await doneN($, on, true, { exitCode: 124, stderr: 'the read timed out after 15000 ms' }))
    .toEqual(['COMPLETE', ['git rev-parse failed: the read timed out after 15000 ms'], 1])
})
