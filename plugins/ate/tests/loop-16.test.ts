// Phase 17, fix turn T6 (DECISIONS 798 (B), 378 (6), 547, 550): what validator 95's live probe found. A started phase's
// saved block is re-taken from the plan on the operator's own act after the plan's change (step 8); a phase's claim is
// refused while the plan has changed since its page was last redrawn and checked (step 6, the small change); and a clear's
// kick skipped because a turn ran is sent at that turn's end (the Low point 4).
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_DIR, filesB, block, armA, endsA, callAA, linesA, loopB, rowB, kicksB, bandC, turn } from './kit'

const PLAN_T6 = `${ROOT}/TODO_RUN.md`
const KEY_T6 = `loop:${ROOT}`
const RESUMED_T6 = 'resumed: the halt is lifted, and the run goes on'
const NEW_T6 = 'exits 0 and prints 13.'
const typedT6 = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
}
// Phase `n`'s contract amended in the plan: its assertion's words, which its saved block holds as they were.
const amendT6 = (w: ReturnType<typeof world>, n: number) => {
  w.files[PLAN_T6] = String(w.files[PLAN_T6]).replace(`\`node check.mjs ${n}\` exits 0.`, `\`node check.mjs ${n}\` ${NEW_T6}`)
}
const newBlockT6 = (w: ReturnType<typeof world>, n: number) => String(rowB(w, n).snapshot?.block ?? '').includes(NEW_T6)
const retakenT6 = (w: ReturnType<typeof world>) => linesA(w, 'plan-taken').map(line => line.retaken)
const claimT6 = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const TAKEN_T6 = 'ATE took the claim on phase '
const twoT6 = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const blockedT6 = async ($: Engine, w: ReturnType<typeof world>) => {
  await endsA($, w, "ATE's saved block still holds the old count.\n🛑 BLOCKED STOP")
  expect(loopB(w).halted !== null).toBe(true)
}

// ---- 1. A started phase's block, re-taken on the operator's own act (validator 95's step 8; DECISIONS 798 (B) (2)) ----

test("PUB P17: T6 a started phase's contract changed, then the operator's typed resume: its block is re-taken from the plan, and plan-taken names it", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  const before = newBlockT6(w, 0)
  amendT6(w, 0)
  await blockedT6($, w)
  await typedT6($, w, 'resume')
  expect([before, loopB(w).halted, newBlockT6(w, 0), rowB(w, 0).brief, retakenT6(w)]).toEqual([false, null, true, null, [[0]]])
})

test("PUB P17: T6 a started phase's contract changed, then the box's Clear halt: its block is re-taken from the plan", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  amendT6(w, 0)
  await blockedT6($, w)
  const ui = await bandC($)
  await ui.press({ key: 'resume' })
  await w.clock.advance(1000)
  await ui.unmount()
  expect([loopB(w).halted, newBlockT6(w, 0), retakenT6(w)]).toEqual([null, true, [[0]]])
})

test("PUB P17: T6 ATE's tool's resume at a pause, with the operator's message after the plan's change, re-takes the started phase's block", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  await typedT6($, w, 'Phase 0 should print 13; plan it.')
  expect((await callAA($, { action: 'pause', words: 'Phase 0 should print 13; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  amendT6(w, 0)
  await typedT6($, w, 'Yes, the amended phase 0 is right.')
  const said = await callAA($, { action: 'resume', words: 'Yes, the amended phase 0 is right.' })
  expect([said, newBlockT6(w, 0), retakenT6(w)]).toEqual([RESUMED_T6, true, [[0]]])
})

test("PUB P17: T6 the session's own edit of its phase's contract, its own pause and resume through ATE's tool with no operator message after it, and its claim: the old block stays", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  amendT6(w, 0)
  expect((await callAA($, { action: 'pause', words: 'I changed the count.' })).startsWith('paused: the run is halted')).toBe(true)
  const said = await callAA($, { action: 'resume', words: 'I changed the count.' })
  const claimed = await claimT6($, 'c1')
  expect([said, claimed.startsWith(`${TAKEN_T6}0`), newBlockT6(w, 0), retakenT6(w).flat()]).toEqual([RESUMED_T6, true, false, []])
})

test("PUB P17: T6 a done phase's contract changed is never re-taken, by a typed resume either", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
  await endsA($, w, "Phase 0 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0")
  const done = rowB(w, 0).status
  amendT6(w, 0)
  await blockedT6($, w)
  await typedT6($, w, 'resume')
  expect([done, loopB(w).halted, rowB(w, 0).snapshot?.block ?? null, retakenT6(w).flat()]).toEqual(['done', null, null, []])
})

test("PUB P17: T6 a pause's resume after a change to a started phase's contract, by the operator's typed resume, re-takes its block", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Phase 0 should print 13; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  amendT6(w, 0)
  await typedT6($, w, 'resume')
  expect([loopB(w).halted, newBlockT6(w, 0), retakenT6(w)]).toEqual([null, true, [[0]]])
})

// ---- 2. The small change's redraw, enforced (validator 95's step 6; DECISIONS 798 (B) (1), 550) ----

const PAGE_T6 = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T6 = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
// The plan checker's run beneath ATE, as the host answers it (DECISIONS 800 (1)): its output (check-plan.mjs prints one
// line, `Page: PASS` or `Page: FAIL: <reasons>`, and exits 0 only on PASS), whether the result is an error, whether the
// host denies the command, and what happens while it runs.
type CheckerT6 = { output: string; isError: boolean; denied: boolean; between: (() => Promise<unknown>) | null }
const checkersT6 = new WeakMap<object, CheckerT6>()
// The world with the page, and the host's verdict beneath ATE's guards: allowed, so a Write the guards pass goes through.
const pageWorldT6 = (on: Parameters<typeof world>[0]) => {
  const run: CheckerT6 = { output: 'Page: PASS\n', isError: false, denied: false, between: null }
  // Before the world's own answer to every tool call (`{ result: 'written' }`), so the checker's run is answered here.
  on('tool.call', { tool: 'Bash' }, (async () => {
    if (run.between !== null) await run.between()
    return { result: run.output, ...(run.isError ? { isError: true } : {}) }
  }) as never)
  const w = world(on, { ...twoT6(), [PAGE_T6]: PAGE_TEXT_T6 })
  checkersT6.set(w, run)
  on('tool.check', (_$: unknown, e: { tool?: unknown }) => (run.denied && e.tool === 'Bash'
    ? { decision: 'deny' as const, reason: 'the host denies it' } : { decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const checkerT6 = (w: ReturnType<typeof world>) => checkersT6.get(w) as CheckerT6
const REDRAW_T6 = "ATE took nothing: the plan changed after its page, todo-ops/RUN/plan.html, was last redrawn and checked; redraw the page by the " +
  "plan skill's §7 and §8 whole (its check, its four checkers, its last look and its commit), then claim again."
// A page written after the change, with no passing check of that write, owes its check alone (fix turn T8b; DECISIONS 807
// (B)): the same refusal, in the words of that step.
// The add-on's own folder as the engine names it in a kit run, as loop-13's tests read it.
const ADDON_T6 = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const CHECKER_T6 = `${ADDON_T6}/skills/ate-plan/check-plan.mjs`
// The refusal names the checker's one command from the project's root (Phase 18 fix turn N; V98-4).
const CHECK_T6 = 'ATE took nothing: the plan page, todo-ops/RUN/plan.html, was written after its last check, with the plan unchanged since, so only ' +
  `its check is owed: run the plan checker alone on the page until it prints Page: PASS (its one command, from the project's root: node "${CHECKER_T6}" ` +
  'todo-ops/RUN/plan.html), read the final file whole, then publish it; then claim again.'
// The session's redraw: its Write of the page, then the plan checker on it.
const writePageT6 = async ($: Engine, w: ReturnType<typeof world>, words: string) => {
  const content = String(w.files[PAGE_T6] ?? PAGE_TEXT_T6).replace(/<p>The plan[^<]*<\/p>/, `<p>The plan, ${words}.</p>`)
  w.files[PAGE_T6] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w6', file_path: PAGE_T6, content } as never)
}
// The plan checker run on the page through the Bash tool: the host's check, then the run and its result (DECISIONS 800 (1)).
const checkPageT6 = ($: Engine) => $.tool.call({ tool: 'Bash', tool_use_id: 'k6', command: `node "${CHECKER_T6}" todo-ops/RUN/plan.html` } as never)

test("PUB P17: T6 a small change to the plan with no redraw of its page refuses the phase's claim, in words that name the plan skill's redraw", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  const said = await claimT6($, 'c1')
  expect([said, loopB(w).claimed ?? null, linesA(w, 'item-refused').map(line => line.why)]).toEqual([REDRAW_T6, null, [REDRAW_T6.slice('ATE took nothing: '.length, -1)]])
})

test('PUB P17: T6 the page written after the plan\'s change and the plan checker run on it after that write: the claim is taken', async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await writePageT6($, w, 'redrawn')
  await checkPageT6($)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
})

test("PUB P17: T6 the page checked but not written after the plan's change refuses the claim: no write, or a write before the change", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await checkPageT6($)
  const unwritten = await claimT6($, 'c1')
  await writePageT6($, w, 'redrawn early')
  w.files[PLAN_T6] = `${String(w.files[PLAN_T6])}\n- Note: phase 1 counts lines too.\n`
  await checkPageT6($)
  expect([unwritten, await claimT6($, 'c2')]).toEqual([REDRAW_T6, REDRAW_T6])
})

test("PUB P17: T6 the page written but not checked after the plan's change refuses the claim", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await writePageT6($, w, 'redrawn')
  expect(await claimT6($, 'c1')).toBe(CHECK_T6)
})

test("PUB P17: T6 ATE's own status-block write to the page is no redraw: a check after it alone still refuses the claim", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
  amendT6(w, 1)
  const before = String(w.files[PAGE_T6])
  await endsA($, w, "Phase 0 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0")
  const rewritten = String(w.files[PAGE_T6]) !== before
  await checkPageT6($)
  expect([rowB(w, 0).status, rewritten, await claimT6($, 'c2')]).toEqual(['done', true, REDRAW_T6])
})

test('PUB P17: T6 a run armed with no page file refuses no claim after a change', async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  amendT6(w, 1)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
})

test('PUB P17: T6 a store written before the redraw mark, with none, refuses no claim after a change', async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  const { pageMark: _mark, ...old } = loopB(w)
  w.store.set(KEY_T6, JSON.stringify(old))
  amendT6(w, 1)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
})

test("PUB P17: T6 a pause's planning round that redraws and checks the page before its resume leaves the next claim taken", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Add a --lines phase.' })).startsWith('paused: the run is halted')).toBe(true)
  w.files[PLAN_T6] = `${String(w.files[PLAN_T6])}\n${block(2, 'none', 'none')}`
  await writePageT6($, w, 'with phase 2')
  await checkPageT6($)
  await typedT6($, w, 'Yes, add phase 2.')
  expect([await callAA($, { action: 'resume', words: 'Yes, add phase 2.' }), (await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)]).toEqual([RESUMED_T6, true])
})

// The controller's ruling on a security review (DECISIONS 800 (1)): the page is checked only by the checker's own result,
// a passing one, never by the host's leave to run it; and a result marks only the write it checked.
test("PUB P17: T6 a plan checker run on the page whose result is a failure leaves the claim refused; a passing run then is taken", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await writePageT6($, w, 'redrawn')
  const run = checkerT6(w)
  Object.assign(run, { output: 'Error: Exit code 1\nPage: FAIL: the status block is missing\n', isError: true })
  await checkPageT6($)
  const errored = await claimT6($, 'c1')
  Object.assign(run, { output: 'Page: FAIL: the status block is missing\n', isError: false })
  await checkPageT6($)
  const failed = await claimT6($, 'c2')
  Object.assign(run, { output: 'Page: PASS\n', isError: false })
  await checkPageT6($)
  expect([errored, failed, (await claimT6($, 'c3')).startsWith(`${TAKEN_T6}0`)]).toEqual([CHECK_T6, CHECK_T6, true])
})

test('PUB P17: T6 a plan checker command the host denies leaves the claim refused', async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await writePageT6($, w, 'redrawn')
  checkerT6(w).denied = true
  await checkPageT6($)
  expect([linesA(w, 'checker-run').length, await claimT6($, 'c1')]).toEqual([1, CHECK_T6])
})

test("PUB P17: T6 a write of the page between the checker's start and its result leaves the claim refused", async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  amendT6(w, 1)
  await writePageT6($, w, 'redrawn')
  checkerT6(w).between = () => writePageT6($, w, 'redrawn again')
  await checkPageT6($)
  expect(await claimT6($, 'c1')).toBe(CHECK_T6)
})

// The controller's ruling on a security review (DECISIONS 800 (2)): with a mark, a page gone is one not redrawn, and a check
// that cannot be read refuses the claim, keeping nothing.
test('PUB P17: T6 with a redraw mark, the page deleted refuses the claim; redrawn and checked, it is taken', async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  delete w.files[PAGE_T6]
  const gone = await claimT6($, 'c1')
  await writePageT6($, w, 'drawn anew')
  await checkPageT6($)
  expect([gone, (await claimT6($, 'c2')).startsWith(`${TAKEN_T6}0`)]).toEqual([REDRAW_T6, true])
})

test('PUB P17: T6 a redraw check that cannot be read refuses the claim in words that say so, keeping nothing; once it reads, the claim is taken', async ($, on) => {
  const w = pageWorldT6(on)
  await armA($, w)
  const plan = String(w.files[PLAN_T6])
  // The plan's path a folder: it is there, and its read throws.
  delete w.files[PLAN_T6]
  w.files[`${PLAN_T6}/held.md`] = 'held'
  const before = JSON.stringify([loopB(w).pageMark, loopB(w).claimUncommitted ?? null])
  const unread = await claimT6($, 'c1')
  const kept = JSON.stringify([loopB(w).pageMark, loopB(w).claimUncommitted ?? null]) === before
  delete w.files[`${PLAN_T6}/held.md`]
  w.files[PLAN_T6] = plan
  expect([unread.startsWith('ATE took nothing: the redraw check of the plan page could not be read ('), unread.endsWith('); nothing was kept, so claim again to check it afresh.'),
    kept, (await claimT6($, 'c2')).startsWith(`${TAKEN_T6}0`)]).toEqual([true, true, true, true])
})

// ---- 3. The kick a running turn skipped (validator 95's Low point 4; DECISIONS 798 (B) (3)) ----

const kickTurnT6 = (w: ReturnType<typeof world>) => `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`
const resumedInTurnT6 = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.turn.start({ text: kickTurnT6(w), turnId: 'k6' })
  expect((await callAA($, { action: 'pause', words: 'Hold on.' })).startsWith('paused: the run is halted')).toBe(true)
  expect(await callAA($, { action: 'resume', words: 'Go on.' })).toBe(RESUMED_T6)
}
const endedT6 = async ($: Engine, w: ReturnType<typeof world>, answer: string, turnId: string) => {
  await $.turn.complete(turn(answer, { turnId }))
  await w.clock.advance(1000)
  await w.clock.settle()
}

test("PUB P17: T6 a resume through ATE's tool inside the session's turn sends its skipped kick at that turn's end, once: a second turn's end sends none", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  await resumedInTurnT6($, w)
  const kicks = kicksB(w)
  await endedT6($, w, "Resumed.\n⏳ HANDS OFF STOP — the run is resumed; waiting on ATE's kick for phase 0", 'k6')
  const atEnd = kicksB(w) - kicks
  await $.turn.start({ text: kickTurnT6(w), turnId: 'k7' })
  await endedT6($, w, 'Building phase 0.\n⏳ HANDS OFF STOP — awaiting the builder', 'k7')
  expect([linesA(w, 'clear-kick-skipped').map(line => line.barred), atEnd, kicksB(w) - kicks, linesA(w, 'clear-kick').length]).toEqual([['turn-running'], 1, 1, 1])
})

test("PUB P17: T6 where the turn's end itself kicks the run on, the kick the resume skipped is not sent on top", async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  await resumedInTurnT6($, w)
  expect((await claimT6($, 'c1')).startsWith(`${TAKEN_T6}0`)).toBe(true)
  const kicks = kicksB(w)
  await endedT6($, w, "Phase 0 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0", 'k6')
  expect([rowB(w, 0).status, kicksB(w) - kicks, linesA(w, 'clear-kick').length]).toEqual(['done', 1, 0])
})

test('PUB P17: T6 a clear\'s kick skipped while a kick is pending is owed to no turn\'s end', async ($, on) => {
  const w = world(on, twoT6())
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Hold on.' })).startsWith('paused: the run is halted')).toBe(true)
  expect(await callAA($, { action: 'resume', words: 'Go on.' })).toBe(RESUMED_T6)
  const kicks = kicksB(w)
  await $.turn.start({ text: kickTurnT6(w), turnId: 'k6' })
  await endedT6($, w, 'Building phase 0.\n⏳ HANDS OFF STOP — awaiting the builder', 'k6')
  expect([linesA(w, 'clear-kick-skipped').map(line => line.barred), kicksB(w) - kicks, linesA(w, 'clear-kick').length]).toEqual([['kick-pending'], 0, 0])
})
