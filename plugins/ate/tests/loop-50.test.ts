// Phase 22, slice F2 (research/carried-items.md row 57; lens 4's polish 57): the box's held press where the held answer
// makes the final re-check due. Its toast's tail names the re-check (`heldTail(null, true, true)`), as the tool's answer
// already says (loop-41's `(recheck)` tests); only the words were pinned for the box. The test's name carries its item's
// id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { heldTail } from '../hooks/look'
import { test, world, ROOT, START, RECORD_B, CATEGORIES_D, LAYOUT_D, filesB, block, ateA, endsA, raiseA, loopB, bandC, enterT, turn, callAA } from './kit'

type World = ReturnType<typeof world>
const PASS_G = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
const settleG = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// The phase's checker, its spawn held, written out by the test (loop-41's `tookD`), then its PASS.
const passedG = async ($: Engine, w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no checker due: baseline ${String(run.baseline)}, halted ${String(run.halted)}`)
  const id = `v${w.seen.spawns.length}`
  const rows = (JSON.parse(String(w.files[RECORD_B])) as { phases: { n: number; attempts: number }[] }).phases
  const pending = { agentId: id, index: run.baseline, model: 'haiku', at: Number(w.clock.now()), attempt: rows.find(r => r.n === run.baseline)?.attempts ?? 1 }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  await $.turn.complete(turn(PASS_G, { agentId: id, turnId: `${id}t` }))
  await settleG(w)
}

// ---- 57: the box's held press names the final re-check ----

test("PUB P22: 57 a box press whose held answer makes the final re-check due toasts that the re-check runs after the footer's minute", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none', CATEGORIES_D)]))
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await raiseA($, { ...LAYOUT_D, text: 'which layout' })
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await passedG($, w)
  const waiting = loopB(w).waiting
  // The goal answered in the operator's words through ATE's tool: its step is held for the footer's minute. Then the
  // choice's Type to explain in the box, within that minute: a held press whose go makes the final re-check due.
  await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
  await settleG(w, 10_000)
  const ui = await bandC($)
  await ui.press({ key: 'tab:backlog' })
  await ui.press({ key: 'explain:BL-2' })
  const shown = await enterT(w, ui, 'ex-BL-2', 'flat on a phone, nested elsewhere')
  await ui.unmount()
  expect([waiting, loopB(w).heldStart?.kind ?? null, shown, shown.some(text => text.includes("; the run completes after the footer's minute"))]).toEqual([
    'every phase done; 1 item waits on you (BL-1)', 'wait',
    [`🔵 needs you · RUN: BL-2 answered "flat on a phone, nested elsewhere"${heldTail(null, true, true)}; its Undo takes the answer back until then`], false,
  ])
  expect(heldTail(null, true, true)).toBe("; the final re-check runs after the footer's minute, and the run completes on its PASS")
})
