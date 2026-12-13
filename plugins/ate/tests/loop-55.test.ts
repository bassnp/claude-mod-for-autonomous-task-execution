// Phase 22, slice J (validator 1's finding V1a4-1 in attempt 4, evidence/phase-22.validator-1-a4.md; DECISIONS 927): a
// hold (the pause after this phase, or a continue until) that comes due at a checker's PASS read while a halt stands is
// kept until that halt is lifted (`holdOwed`). Every lift that would start the next phase (an approve, a Resume, Clear
// halt) halts `paused after phase <n>` or `until reached: <rule>` in its place, as `passed` does for an unhalted run, and
// that halt's own resume goes on with the next phase, carrying an approval's words. A deny keeps its 🛑 words and the hold
// stays owed; cancelling the pause, or setting until to all, while halted drops what is owed. Each test's name carries
// `V1a4-1` after `PUB P22:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, ateA, endsA, linesA, loopB, rowB, kicksB, turn, bandC, callAA, pressAA } from './kit'

type World = ReturnType<typeof world>
const QA_J = 'qa: QA sign-off: read out/two.txt'
const threeJ = () => filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', QA_J)])
const fourJ = () => filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none'), block(3, 'phase 2', 'none')])
const BAND_J = 'a button press in the ATE band (terminal)'
const TYPED_J = 'a typed reply in the terminal'
const APPROVAL_J = 'I need your YES before the checker returns.\n⏸️ APPROVAL STOP'
const BLOCKED_J = 'Something broke.\n🛑 BLOCKED STOP'
const settleJ = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// The checker's spawn as its own write (the kit's agent start hands ATE no id; loop-54's `tookI`).
const tookJ = (w: World) => {
  const { checkerDue: _due, ...run } = loopB(w)
  const id = `v${w.seen.spawns.length + 1}`
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending: { agentId: id, index: run.baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: [...(run.validators ?? []), id] }))
  return id
}
const passJ = async ($: Engine, w: World, id: string) => {
  await $.turn.complete(turn('All checks pass.\nVERDICT: PASS', { agentId: id, turnId: `${id}t` }))
  await settleJ(w)
}
// Validator 1's sequence: phase 0 passed and phase 1 kicked; phase 1 claimed, its checker out; `hold` sets the pause or the
// rule while phase 1 is checked; the main turn ends on `banner`; the checker's PASS read at that halt moves the run to
// phase 2 with no kick. The hold is owed, not spent: the pause still set, the rule not marked due.
const heldJ = async ($: Engine, on: Parameters<typeof world>[0], banner: string, hold: 'pause' | 'until', files = threeJ()) => {
  const w = world(on, files)
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await passJ($, w, tookJ(w))
  await settleJ(w, 5000)
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const id = tookJ(w)
  if (hold === 'pause') await callAA($, { action: 'pause-after', words: 'pause after this phase' })
  else await callAA($, { action: 'set', setting: 'until', value: 'phase 1', words: 'continue until phase 1' })
  await endsA($, w, banner)
  await passJ($, w, id)
  const run = loopB(w)
  expect([run.baseline, run.pauseAfter ?? null, run.until?.due ?? null, run.holdOwed, rowB(w, 1).status, rowB(w, 2).status, linesA(w, 'hold-reached').length])
    .toEqual([2, hold === 'pause' ? 1 : null, null, { phase: 1, pause: hold === 'pause', until: hold === 'pause' ? null : { rule: 'phase 1', phase: 1 } }, 'done', 'pending', 0])
  return w
}
// The run's halt as stored: its reason, its gate, its maker, the pause, whether a hold is still owed.
const haltJ = (w: World) => [loopB(w).halted, loopB(w).gate, loopB(w).haltBy ?? null, loopB(w).pauseAfter ?? null, loopB(w).holdOwed ?? null]
const reachedJ = (w: World) => linesA(w, 'hold-reached').map(l => [l.phase, l.pause, l.until])

test("PUB P22: V1a4-1 the band's Approve at a stop whose PASS met the pause after this phase halts paused after phase 1 in place of the next phase's kick, its words kept", async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'pause')
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleJ(w)
  expect([haltJ(w), kicksB(w) - kicks, linesA(w, 'clear-kick').length, rowB(w, 2).status, rowB(w, 2).attempts, reachedJ(w)])
    .toEqual([['paused after phase 1', null, 'pause', null, null], 0, 0, 'pending', 0, [[1, true, null]]])
  expect(loopB(w).holdNote).toBe(`APPROVED by the operator (${BAND_J}). Proceed. Continue without asking.`)
})

test("PUB P22: V1a4-1 the pause's own Resume after the approve kicks phase 2 once, carrying the approval's words, and a second resume kicks nothing more", async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'pause')
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleJ(w)
  const kicks = kicksB(w)
  await pressAA(w, ui, 'resume')
  await settleJ(w)
  const args = w.seen.skills.at(-1) ?? ''
  await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' }, wait: false })
  await settleJ(w, 60_000)
  expect([haltJ(w), kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), rowB(w, 2).status, rowB(w, 2).attempts, loopB(w).holdNote ?? null])
    .toEqual([[null, null, null, null, null], 1, [2], 'in-progress', 1, null])
  expect([args.includes('Phase 2 of TODO_RUN.md, attempt 1 of 5'), args.includes(`Note from the operator: APPROVED by the operator (${BAND_J}). Proceed. Continue without asking.`)])
    .toEqual([true, true])
})

test('PUB P22: V1a4-1 a typed approve at a stop whose PASS met the pause after this phase halts paused after phase 1, the message dropped, never passed on to the session', async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'pause')
  const [kicks, submits] = [kicksB(w), w.seen.submits.length]
  const typed = await $.prompt.submit({ text: 'approve', origin: { kind: 'composer' }, wait: false })
  await settleJ(w)
  expect([typeof typed.drop, haltJ(w), kicksB(w) - kicks, w.seen.submits.length - submits, reachedJ(w), loopB(w).holdNote])
    .toEqual(['string', ['paused after phase 1', null, 'pause', null, null], 0, 0, [[1, true, null]], `APPROVED by the operator (${TYPED_J}). Proceed. Continue without asking.`])
})

test('PUB P22: V1a4-1 the Approve at a stop whose PASS met continue until phase 1 halts until reached; its resume sets until back to all and kicks phase 2', async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'until')
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleJ(w)
  const halted = [haltJ(w), loopB(w).until ?? null, kicksB(w) - kicks, reachedJ(w)]
  await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' }, wait: false })
  await settleJ(w)
  expect([halted, haltJ(w), loopB(w).until ?? null, kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), linesA(w, 'until-reset').map(l => l.rule)]).toEqual([
    [['until reached: phase 1', null, 'pause', null, null], { rule: 'phase 1', phase: 1, due: true }, 0, [[1, false, 'phase 1']]],
    [null, null, null, null, null], null, 1, [2], ['phase 1'],
  ])
})

test("PUB P22: V1a4-1 a 🛑 standing at the PASS: its Resume halts paused after phase 1 in place of the next phase's kick, and the pause's resume goes on", async ($, on) => {
  const w = await heldJ($, on, BLOCKED_J, 'pause')
  const kicks = kicksB(w)
  const ui = await bandC($)
  await pressAA(w, ui, 'resume')
  await settleJ(w)
  const halted = [haltJ(w), kicksB(w) - kicks, reachedJ(w)]
  await pressAA(w, ui, 'resume')
  await settleJ(w)
  expect([halted, haltJ(w), kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), rowB(w, 2).attempts])
    .toEqual([[['paused after phase 1', null, 'pause', null, null], 0, [[1, true, null]]], [null, null, null, null, null], 1, [2], 1])
})

test('PUB P22: V1a4-1 a typed resume at a 🛑 standing at the PASS halts on the hold owed there, the word dropped, never passed on to the session', async ($, on) => {
  const w = await heldJ($, on, BLOCKED_J, 'pause')
  const [kicks, submits] = [kicksB(w), w.seen.submits.length]
  const typed = await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' }, wait: false })
  await settleJ(w)
  expect([typeof typed.drop, haltJ(w), kicksB(w) - kicks, w.seen.submits.length - submits])
    .toEqual(['string', ['paused after phase 1', null, 'pause', null, null], 0, 0])
})

test("PUB P22: V1a4-1 ATE's tool's resume at a 🛑 standing at the PASS halts on the rule owed there, its reply naming that halt", async ($, on) => {
  const w = await heldJ($, on, BLOCKED_J, 'until')
  const kicks = kicksB(w)
  const said = await callAA($, { action: 'resume', words: 'go on' })
  await settleJ(w)
  expect([said, haltJ(w), loopB(w).until ?? null, kicksB(w) - kicks]).toEqual([
    'resumed: the halt is lifted, and the run halts again on the hold due at that close: until reached: phase 1',
    ['until reached: phase 1', null, 'pause', null, null], { rule: 'phase 1', phase: 1, due: true }, 0,
  ])
})

test('PUB P22: V1a4-1 a deny at the stop keeps its 🛑 words and kicks nothing, the hold still owed; the 🛑 that follows lifts by its Resume into paused after phase 1', async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'pause')
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'deny' })
  await settleJ(w)
  const denied = [w.seen.submits.at(-1), kicksB(w) - kicks, linesA(w, 'clear-kick').length, loopB(w).holdOwed, loopB(w).pauseAfter]
  await endsA($, w, 'Denied, so I stop.\n🛑 BLOCKED STOP')
  const blocked = loopB(w).halted
  await pressAA(w, ui, 'resume')
  await settleJ(w)
  expect([denied, blocked, haltJ(w), kicksB(w) - kicks, linesA(w, 'clear-kick').length]).toEqual([
    [`DENIED by the operator (${BAND_J}). Do not proceed; end with 🛑 BLOCKED STOP.`, 1, 0, { phase: 1, pause: true, until: null }, 1],
    'blocked', ['paused after phase 1', null, 'pause', null, null], 1, 0,
  ])
})

test('PUB P22: V1a4-1 the pause cancelled while halted at the stop drops the hold owed: the Approve then kicks phase 2', async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'pause')
  const said = await callAA($, { action: 'pause-after-off', words: 'cancel the pause' })
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleJ(w)
  expect([said.startsWith('**ATE · pause after this phase cancelled**'), haltJ(w), kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), reachedJ(w)])
    .toEqual([true, [null, null, null, null, null], 1, [2], []])
})

test('PUB P22: V1a4-1 continue until set to all while halted at the stop drops the rule owed: the Approve then kicks phase 2', async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'until')
  await callAA($, { action: 'set', setting: 'until', value: 'all', words: 'continue until all' })
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleJ(w)
  expect([haltJ(w), loopB(w).until ?? null, kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), reachedJ(w)])
    .toEqual([[null, null, null, null, null], null, 1, [2], []])
})

test("PUB P22: V1a4-1 a hold owed past a deny whose phase then passes with no halt is cleared at that PASS, never left to halt a later lift", async ($, on) => {
  const w = await heldJ($, on, APPROVAL_J, 'until', fourJ())
  const ui = await bandC($)
  await ui.press({ key: 'deny' })
  await settleJ(w)
  await endsA($, w, 'Phase 2 done after all.\n🟡 COMPACTION STOP')
  await passJ($, w, tookJ(w))
  expect([loopB(w).halted, loopB(w).baseline, loopB(w).holdOwed ?? null, rowB(w, 2).status]).toEqual([null, 3, null, 'done'])
})
