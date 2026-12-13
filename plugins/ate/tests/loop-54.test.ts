// Phase 22, slice I (validator 2's finding F-1 in attempt 3, evidence/phase-22.validator-2-a3.md R2.4): a ⏸️ that ends a
// main turn while the checker works is decided, and the checker's PASS read at that stop moves the run to the next phase
// with no kick (`rekick-skipped`); the approve that lifts the stop then goes on as a resume does, the kick of that phase
// carrying the approval's words (the root). And a phase claimed with no kick of it is started at its claim, its plan items
// raised first, so its pass never completes the run past them (the guard). Each test's name carries `F-1` after
// `PUB P22:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, ateA, endsA, linesA, loopB, rowB, kicksB, turn, bandC } from './kit'

type World = ReturnType<typeof world>
const QA_I = 'qa: QA sign-off: read out/two.txt'
const threeI = () => filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', QA_I)])
const BAND_I = 'a button press in the ATE band (terminal)'
const TYPED_I = 'a typed reply in the terminal'
const settleI = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// The checker's spawn as its own write (the kit's agent start hands ATE no id; loop-46's `tookC`).
const tookI = (w: World) => {
  const { checkerDue: _due, ...run } = loopB(w)
  const id = `v${w.seen.spawns.length + 1}`
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending: { agentId: id, index: run.baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: [...(run.validators ?? []), id] }))
  return id
}
const passI = async ($: Engine, w: World, id: string) => {
  await $.turn.complete(turn('All checks pass.\nVERDICT: PASS', { agentId: id, turnId: `${id}t` }))
  await settleI(w)
}
const raisedI = (w: World) => linesA(w, 'item-raised').map(l => [l.id, l.kind, l.phase])
// Validator 2's sequence up to the answer: phase 0 passed and phase 1 kicked as usual; phase 1 claimed, its checker out;
// the main turn ends on ⏸️ (decided: a halt with the approval gate); the checker's PASS read at the stop moves the run to
// phase 2 with no kick (`rekick-skipped`), phase 2 never started and its QA item never raised.
const stoppedI = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, threeI())
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await passI($, w, tookI(w))
  await settleI(w, 5000)
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const id = tookI(w)
  await endsA($, w, 'I need your YES before the checker returns.\n⏸️ APPROVAL STOP')
  await passI($, w, id)
  const at = [loopB(w).halted, loopB(w).gate, loopB(w).baseline, rowB(w, 2).status, rowB(w, 2).attempts, linesA(w, 'rekick-skipped').at(-1)?.index, raisedI(w)]
  expect(at).toEqual(['approval requested', 'approval', 2, 'pending', 0, 2, []])
  return w
}

test("PUB P22: F-1 the band's Approve after the checker's PASS read at the stop kicks the next phase, its QA item raised, the approval's words on the kick, attempt 1", async ($, on) => {
  const w = await stoppedI($, on)
  const [kicks, submits] = [kicksB(w), w.seen.submits.length]
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleI(w)
  const args = w.seen.skills.at(-1) ?? ''
  expect([loopB(w).halted, kicksB(w) - kicks, w.seen.submits.length - submits, linesA(w, 'clear-kick').map(l => l.index), rowB(w, 2).status, rowB(w, 2).attempts, raisedI(w)])
    .toEqual([null, 1, 0, [2], 'in-progress', 1, [['BL-1', 'qa', 2]]])
  expect([args.includes('Phase 2 of TODO_RUN.md, attempt 1 of 5'), args.includes(`Sent on the operator's approval (${BAND_I})`),
    args.includes(`Note from the operator: APPROVED by the operator (${BAND_I}). Proceed. Continue without asking.`), args.includes('BL-1')])
    .toEqual([true, true, true, true])
})

test("PUB P22: F-1 the band's Approve while a main turn runs owes the next phase's kick to that turn's end, the approval's words kept on it", async ($, on) => {
  const w = await stoppedI($, on)
  await $.turn.start({ text: 'What does the stop wait on?', turnId: 'm1' })
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleI(w)
  const during = [kicksB(w) - kicks, linesA(w, 'clear-kick-skipped').at(-1)?.owed ?? null]
  await $.turn.complete(turn('It waits on your YES.\n⏳ HANDS OFF STOP — waiting on ATE', { turnId: 'm1' }))
  await settleI(w)
  const args = w.seen.skills.at(-1) ?? ''
  expect([during, kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => [l.index, l.owed ?? null]), rowB(w, 2).attempts, raisedI(w)])
    .toEqual([[0, 'turn-end'], 1, [[2, 'turn-end']], 1, [['BL-1', 'qa', 2]]])
  expect(args.includes(`Note from the operator: APPROVED by the operator (${BAND_I}). Proceed. Continue without asking.`)).toBe(true)
})

test('PUB P22: F-1 a typed approve after the checker\'s PASS read at the stop kicks the next phase in place of the message, its QA item raised, attempt 1', async ($, on) => {
  const w = await stoppedI($, on)
  const kicks = kicksB(w)
  const typed = await $.prompt.submit({ text: 'approve', origin: { kind: 'composer' }, wait: false })
  await settleI(w)
  const args = w.seen.skills.at(-1) ?? ''
  expect([typeof typed.drop, loopB(w).halted, kicksB(w) - kicks, linesA(w, 'clear-kick').map(l => l.index), rowB(w, 2).attempts, raisedI(w)])
    .toEqual(['string', null, 1, [2], 1, [['BL-1', 'qa', 2]]])
  expect([args.includes('Phase 2 of TODO_RUN.md, attempt 1 of 5'), args.includes(`Note from the operator: APPROVED by the operator (${TYPED_I}). Proceed.`)])
    .toEqual([true, true])
})

test('PUB P22: F-1 a deny at the same stop keeps its 🛑 words and kicks nothing; phase 2 stays unstarted', async ($, on) => {
  const w = await stoppedI($, on)
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'deny' })
  await settleI(w)
  expect([w.seen.submits.at(-1), kicksB(w) - kicks, linesA(w, 'clear-kick').length, rowB(w, 2).status, raisedI(w)])
    .toEqual([`DENIED by the operator (${BAND_I}). Do not proceed; end with 🛑 BLOCKED STOP.`, 1, 0, 'pending', []])
})

test('PUB P22: F-1 an approve at an ordinary stop, its phase in progress, sends the approval\'s words alone and kicks nothing', async ($, on) => {
  const w = world(on, threeI())
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await endsA($, w, 'May I add a package?\n⏸️ APPROVAL STOP')
  const kicks = kicksB(w)
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleI(w)
  expect([w.seen.submits.at(-1), kicksB(w) - kicks, linesA(w, 'clear-kick').length, rowB(w, 0).attempts])
    .toEqual([`APPROVED by the operator (${BAND_I}). Proceed. Continue without asking.`, 1, 0, 1])
})

test('PUB P22: F-1 the last phase claimed with no kick of it is started at its claim: its QA item raised and the run held at complete-held, not completed', async ($, on) => {
  const w = await stoppedI($, on)
  // The stop lifted with no kick (a stand-in for any lift that kicks nothing: the session then goes on by itself, as at
  // validator 2's stall wake).
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: null, gate: null }))
  await endsA($, w, 'Phase 2 done.\n🟡 COMPACTION STOP')
  const raised = [raisedI(w), rowB(w, 2).status, rowB(w, 2).attempts]
  await passI($, w, tookI(w))
  expect([raised, linesA(w, 'complete-held').map(l => l.items), linesA(w, 'complete').length, loopB(w).armed, typeof loopB(w).waiting, linesA(w, 'end-kick').length])
    .toEqual([[[['BL-1', 'qa', 2]], 'in-progress', 1], [['BL-1']], 0, true, 'string', 1])
})
