// Phase 21, slice H (DECISIONS 885 (7), 896): the bar on two traced sends no test pinned (validator 1b's F2). Row 3 of the
// prompt trace, the kept kick (`keptSent`), and row 8, the refresh's kick while the run waits (`waitRekick`), each check
// the no-stacking bar (`kickBarred`) before they send: where a main turn runs when that kick is due, nothing goes and one
// line says why; with nothing barring it, it goes once, as before. The tag in the names, `(prompt)`, picks these tests for
// each row's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RECORD_B, filesB, block, armA, endsA, linesA, loopB, kicksB, turn, beforeAA, heldQ, untilAE1 } from './kit'

type World = ReturnType<typeof world>
const settleH = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}

// ---- Row 3: the kept kick (C78; `keptSent`) ----

// A run of three phases whose skill kick after phase 0's PASS the host refused (C78): an Escape cancels the compaction
// (`compactSkip`) and the skill run after it throws, so the kick is kept due on the stored run (`keptKick`), as loop-3's
// "PUB P13: a kept kick goes as a kick goes, and a skipped one is told" sets it. `refusing` turns the host's refusal on.
const keptH = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const host = { refusing: false, refused: [] as string[] }
  const w = world(beforeAA(on, 'command.run', e => {
    if (!host.refusing || e.command !== 'ate:ate-phase') return
    host.refused.push(String(e.args))
    throw new Error('the session was stopped and nobody has sent input since')
  }), filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')]))
  await armA($, w)
  w.ctl.compactSkip = 'Compaction canceled.'
  host.refusing = true
  await $.turn.complete(turn('Phase 0 is done.\n🟡 COMPACTION STOP'))
  await settleH(w)
  host.refusing = false
  return { w, host }
}

test('PUB P21: H (prompt) row 3 a kept kick due while a main turn runs is not sent, and one skip line says the bar', { timeoutMs: 30_000 }, async ($, on) => {
  const { w, host } = await keptH($, on)
  const kept = [host.refused.length, loopB(w).keptKick === host.refused[0]]
  const kicks = kicksB(w)
  // The operator's message ends with no banner: the kept kick is due 500 ms on. Before then, a main turn starts (the
  // operator's next message), and runs when the kick is due.
  await $.turn.start({ text: 'Go on.', turnId: 'm1' })
  await w.clock.settle()
  await $.turn.complete(turn('Going on.', { turnId: 'm1' }))
  const taken = await untilAE1(() => loopB(w).keptKick === undefined)
  await $.turn.start({ text: 'And check the header too.', turnId: 'm2' })
  await settleH(w)
  await settleH(w, 60_000)
  expect([kept, taken, kicksB(w) - kicks, linesA(w, 'message-rekick-skipped').map(l => [l.kept, l.barred ?? null]), linesA(w, 'message-rekick').length])
    .toEqual([[1, true], true, 0, [[true, 'turn-running']], 0])
})

test('PUB P21: H (prompt) row 3 a kept kick with nothing barring it goes once, as before', { timeoutMs: 30_000 }, async ($, on) => {
  const { w, host } = await keptH($, on)
  const kicks = kicksB(w)
  const skills = w.seen.skills.length
  // The operator's message ends with no banner, and no turn runs 500 ms on: the kept kick goes then, once.
  await $.turn.start({ text: 'Go on.', turnId: 'm1' })
  await w.clock.settle()
  await $.turn.complete(turn('Going on.', { turnId: 'm1' }))
  await settleH(w)
  await settleH(w, 60_000)
  expect([host.refused.length, kicksB(w) - kicks, w.seen.skills.slice(skills), linesA(w, 'message-rekick').map(l => l.kept), linesA(w, 'message-rekick-skipped').length])
    .toEqual([1, 1, [host.refused[0]], [true], 0])
})

// ---- Row 8: the refresh's kick while the run waits (Phase 17 fix turn T11; `waitRekick`) ----

const REFRESH_H = "⏳ HANDS OFF STOP — context refresh (ATE's budget)"
const WAIT_H = 'The run waits on the operator for BL-1: work on what does not need them, then end your turn with 🔵 HANDOFF STOP naming them.'
const sentH = (w: World) => [...w.seen.skills, ...w.seen.submits]

test("PUB P21: H (prompt) row 8 the refresh's kick while the run waits, due while a main turn runs, is not sent: one skip line names the bar; with nothing barring it, it goes once", { timeoutMs: 30_000 }, async ($, on) => {
  // One phase parked on the goal item its 🔵 implies (BL-1): the run waits on the operator. The stored run is given
  // `/ate run`'s default slice budget (the kit's arm sets none), and the session's context is past it (loop-18's T11).
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const waiting = typeof loopB(w).waiting === 'string'
  const before = sentH(w).length
  // The refresh's compaction waits at the kit's gate; once it is over, the run's record is read (the compaction-cycle
  // guard's look, `cycleHandoff`) after the check for a running turn, and that read is slow (the kit's hold). A main turn
  // starts while it is held (the operator's message), so the wait's kick is due while that turn runs.
  let open = () => {}
  w.ctl.compactGate = new Promise<void>(resolve => { open = resolve })
  await $.turn.complete(turn(`Nothing else to do without the region.\n${REFRESH_H}`))
  await w.clock.advance(1000)
  const gated = w.ctl.compactHeld
  let release = () => {}
  const released = new Promise<void>(resolve => { release = resolve })
  const hold = { path: RECORD_B, held: false, released, release: () => release() }
  w.ctl.hold = hold
  w.ctl.compactGate = null
  open()
  const held = await heldQ(hold)
  await $.turn.start({ text: 'Use eu.', turnId: 'm2' })
  hold.release()
  w.ctl.hold = null
  await settleH(w)
  const barred = [sentH(w).length - before, linesA(w, 'rekick-skipped').map(l => l.why), linesA(w, 'compact-deferred').length, w.seen.compacts.length]
  // With nothing barring it: that turn ends past the budget with the refresh's ⏳, and the wait's kick goes once.
  await $.turn.complete(turn(`Noted; still nothing to do without the region.\n${REFRESH_H}`, { turnId: 'm2' }))
  await settleH(w)
  await settleH(w, 60_000)
  const kicks = sentH(w).slice(before)
  const unbarred = [kicks.length, kicks.at(-1)?.includes(WAIT_H), linesA(w, 'rekick').filter(l => l.refresh === true).length, linesA(w, 'rekick-skipped').length]
  expect([waiting, gated, held, barred, unbarred]).toEqual([true, true, true, [0, ['turn-running'], 0, 1], [1, true, 1, 1]])
})
