// Phase 18, fix turn W (DECISIONS 486; Phase 18's contract, each untested rule tested under its planted bug): the four
// rules the final planted-bug run left untested. A throw in `turn.complete` before the turn's decision halts the run in
// the catch's words; a pass that leaves rows and nothing runnable halts saying what waits; a 🟢 at a 🔵 halt with the
// re-kick cap reached changes nothing; the tool's answer that leaves the run waiting names the wait with no ⏳.
import { expect } from 'claude-code/testing'
import { REKICK_CAP } from '../hooks/loop'
import { test, world, ROOT, LEDGER, ledgerAt, turn, armed, filesB, block, armA, raiseA, endsA, loopB, rowB, linesA, kicksB, callAA } from './kit'

test('PUB P18: w a throw in turn.complete before the decision, at a subagent turn end whose store read is refused, passes the answer on, logs hook-failed and halts the armed run', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
  await armed($, 1)
  await w.clock.settle()
  await $.turn.start({ text: 'A subagent of the run.', turnId: 'w1' })
  w.ctl.storeDown = true
  const result = await $.turn.complete(turn('The subagent is done.', { turnId: 'w1', agentId: 'agent-w1' }))
  w.ctl.storeDown = false
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([result, linesA(w, 'hook-failed').map(l => [l.hook, l.halt])]).toEqual([{ text: 'The subagent is done.' }, [['turn.complete', true]]])
  expect(String(loopB(w).halted)).toMatch(/^the turn\.complete hook failed: .+; the turn's banner was not acted on$/)
})

test('PUB P18: w a pass that leaves rows and none runnable, with no open item, halts naming what waits', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 2', 'none'), block(2, 'phase 1', 'none')]))
  await armA($, w)
  const kicks = kicksB(w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const halted = 'nothing runnable: phases 1, 2 wait on phases that are not done'
  expect([loopB(w).halted, rowB(w, 0).status, kicksB(w) - kicks, w.seen.toasts.some(text => text.endsWith(`: ${halted}`))]).toEqual([halted, 'done', 0, true])
})

test('PUB P18: w a 🟢 at a 🔵 halt with the re-kick cap reached leaves the halt, the parked row and the kicks as they were', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  const run = loopB(w)
  const cap = Number(run.cap ?? REKICK_CAP)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, rekicks: cap }))
  await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
  const capped = `re-kick cap ${cap} reached`
  const before = [loopB(w).halted, loopB(w).lastBanner, rowB(w, 0).status]
  const kicks = kicksB(w)
  await endsA($, w, 'Phase 0 done.\n🟢 COMPLETION STOP')
  expect([before, loopB(w).halted, rowB(w, 0).status, rowB(w, 1).status, linesA(w, 'halt-cleared').length, kicksB(w) - kicks]).toEqual([
    [capped, '🔵 HANDOFF STOP', 'parked'], capped, 'parked', 'pending', 0, 0,
  ])
})

test("PUB P18: w the tool's answer of one of two goals a parked phase waits on replies with the wait left, with no ⏳", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await raiseA($, { kind: 'goal', text: 'which font' })
  await endsA($, w, 'This needs BL-1 and BL-2.\n🔵 HANDOFF STOP')
  const parked = [loopB(w).waiting, rowB(w, 0).parkedOn]
  const said = await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
  await w.clock.settle()
  expect([parked, said, loopB(w).waiting]).toEqual([
    ['waiting on you: BL-1, BL-2 (phase 0 waits on them)', ['BL-1', 'BL-2']],
    "**ATE · BL-1 answered \"deep blue\"**\n\nwaiting on you: BL-2 (phase 0 waits on them). The footer's Undo takes the answer back within the minute.",
    'waiting on you: BL-2 (phase 0 waits on them)',
  ])
})
