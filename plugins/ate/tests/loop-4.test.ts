// The kit, file 4 of 4. Its shared head and helpers are in ./kit.ts: the kit was one file until S13b-6 cut it,
// so that no TypeScript file of the add-on is over 1 MiB, where validate skips its whole type check.
import { describe, expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { freshState, printOf } from '../hooks/loop'
import * as LOOP from '../hooks/loop'
import * as HOURS from '../hooks/hours'
import * as BL from '../hooks/backlog'
import { detectBanner } from '../hooks/banner'
import * as LOOK from '../hooks/look'
import { ignoreLines } from '../hooks/setup'
import * as DASH from '../hooks/dash'
import * as CONFIG from '../hooks/config'
import * as STORE from '../hooks/store'
import type { LookAsk, LoopView } from '../types'
import {
  test, ROOT, LEDGER, ledgerAt, haltToast, slash, world, replied, shownOf, bandRows, START, PRESENT, turn, armed, PLAN_TEXT, RUN_DIR, RUN_LEDGER, BACKLOG, PAGE, EVENTS, block, PLAN,
  LEDGER_A, filesA, ateA, armA, raiseA, backlogA, itemsA, linesA, endsA, phaseA, recordA, RECORD_B, filesB, rowB, loopB, itemB, HALTED_B, kicksB, bandC, tabC, heldQ, cycleB, CATEGORIES_D,
  LAYOUT_D, settledD, madeD, backlogE, RUNNING_S, FIELD_T, CATEGORY_T, LAYOUT_T, fieldT, enterT, inputsT, goalT, callAA, setAA, undoAA, pressAA, toastAA, beforeAA, debugAA, filesAB, MIN_AB, WHEN_AB,
  armAB, timesAB, answerAD, waitsAD2, haltsAD2, footAD2b, undoAD2b, sameAD2b, untilAE1, raceF, statusF,
  ringR, hintR, moveR, ESC_R, CHAT_R, WAIT_R, OPEN_C04, skillRuns, actE, boxE, USAGE_SIX,
} from './kit'
import type { BandT, ClassicHooks } from './kit'

describe('PUB P8 S8a: the backlog store, the raise and the needs (part 2)', () => {
  // S10af-1 (2026-10-31; V10-941, docs/SPEC.md L-220): a `heldAnswer` stored by the code before S10ae-1 has no `due`, and
  // reads as holding no step (`AnswerHeld`'s `due`), so the step re-check passes it by.
  test("PUB P10 S10af-1 old record: an answer whose record was stored with no step time, as the code before S10ae-1 stored it, is taken back by its Undo in the minute with its held step, not refused as no longer in the footer", { timeoutMs: 30_000 }, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const { due: _due, ...old } = loopB(w).heldAnswer as Record<string, unknown>
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldAnswer: old }))
    const stored = [typeof _due, 'due' in (loopB(w).heldAnswer ?? {}), (loopB(w).heldStart ?? null) !== null]
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = w.seen.toasts.length
    await ui.press({ key: 'unanswer:BL-1' })
    await w.clock.settle()
    const taken = [w.seen.toasts.slice(before), linesA(w, 'answer-undone').length, itemB(w, 'BL-1').status, rowB(w, 0).status, loopB(w).heldAnswer ?? null, loopB(w).heldStart ?? null]
    await w.clock.advance(DASH.FOOTER_MS)
    await w.clock.settle()
    await ui.unmount()
    expect([stored, taken, kicksB(w) - kicks, linesA(w, 'start-dropped').length]).toEqual([
      ['number', false, true], [[], 1, 'open', 'parked', null, null], 0, 0,
    ])
  })

  test("PUB P10 S10ae-1 one-shot margin: a held step made between two minute ticks has not gone at the end of its minute, and goes by its one-shot 500 ms later, with no tick between", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    await w.clock.advance(DASH.FOOTER_MS)
    await w.clock.settle()
    const atEnd = [kicksB(w) - kicks, loopB(w).heldStart?.due ?? null]
    await w.clock.advance(500)
    await w.clock.settle()
    expect([typeof due, ...atEnd, kicksB(w) - kicks, loopB(w).heldStart ?? null]).toEqual(['number', 0, due, 1, null])
  })

  // S10af-1 (2026-10-31; V10-942): the one-shot's 500 ms margin, read 1 ms before it lands and just past it.
  test("PUB P10 S10af-1 margin: a held step made between two minute ticks has not gone 499 ms past the end of its minute, and goes by its one-shot 500 ms past it, with one kick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    const before = [kicksB(w) - kicks, loopB(w).heldStart?.due ?? null]
    await w.clock.advance(2)
    await w.clock.settle()
    expect([typeof due, ...before, kicksB(w) - kicks, loopB(w).heldStart ?? null]).toEqual(['number', 0, due, 1, null])
  })

  // S10ag-1 (2026-10-31; V10-1141, docs/SPEC.md L-219): validator 68's probe made a test. The answer at 12:01:00.300Z holds
  // a step due at 12:02:00.300Z; the 12:02:00Z minute tick comes 300 ms before it and leaves it, and its one-shot lets it go.
  // Its own limit: first of this file in a kit shard, it pays the process's cold start (~1.2 s alone), past 5000 ms under load.
  test("PUB P10 S10ag-1 tick before the step: a held step whose time falls 300 ms after a minute tick has not gone at that tick, and goes by its one-shot 500 ms past its time, with one kick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(58_300)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    await w.clock.advance(59_800)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, loopB(w).heldStart?.due ?? null]
    await w.clock.advance(1_000)
    await w.clock.settle()
    expect([due, ...atTick, kicksB(w) - kicks, loopB(w).heldStart ?? null]).toEqual([
      Date.parse('2026-10-01T12:02:00.300Z'), 0, Date.parse('2026-10-01T12:02:00.300Z'), 1, null,
    ])
  })

  // S10ah-1 (2026-10-31; V10-1220, docs/SPEC.md L-219): validator 72's probe made a test, its answer 1 ms past the minute.
  // The answer at 12:01:00.001Z holds a step due at 12:02:00.001Z; the 12:02:00Z minute tick comes 1 ms before it and
  // leaves it (read at 12:02:00Z itself, the one time between the tick and the step's), and its one-shot at 12:02:00.501Z
  // lets it go (read at 12:02:00.600Z): so a margin of any size is red.
  // Its own limit: first of this file in a kit shard, it pays the process's cold start (~1.2 s alone), past 5000 ms under load.
  test("PUB P10 S10ah-1 tick just before the step: a held step whose time falls 1 ms after a minute tick has not gone at that tick, and goes by its one-shot 500 ms past its time, with one kick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(58_001)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    await w.clock.advance(59_999)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, loopB(w).heldStart?.due ?? null]
    await w.clock.advance(600)
    await w.clock.settle()
    expect([due, ...atTick, kicksB(w) - kicks, loopB(w).heldStart ?? null]).toEqual([
      Date.parse('2026-10-01T12:02:00.001Z'), 0, Date.parse('2026-10-01T12:02:00.001Z'), 1, null,
    ])
  })

  // S10af-1 (2026-10-31; V10-1004): the one-shot's catch writes its debug line (`noted`). The fault: the run's stored state
  // cannot be read at the moment the one-shot lands (the world's `storeDown` for its key alone), so its step fails before
  // it takes the held step off; the step stays stored, and the next minute tick lets it go.
  test("PUB P10 S10af-1 start failed: a held step whose one-shot fails to start writes the debug line that a held start failed, stays stored, and goes with one kick at the next minute tick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    w.ctl.storeDown = key => key === `loop:${ROOT}`
    await w.clock.advance(2)
    await w.clock.settle()
    w.ctl.storeDown = false
    const failed = [kicksB(w) - kicks, loopB(w).heldStart?.due ?? null, debug.filter(text => text.startsWith('ate: a held start failed')).map(text => text.split(' (')[0])]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([typeof due, failed, kicksB(w) - kicks, loopB(w).heldStart ?? null, linesA(w, 'start-dropped').length]).toEqual([
      'number', [0, due, ['ate: a held start failed']], 1, null, 0,
    ])
  })

  // ---- Phase 10, slice S10ag-2: a held start that fails (V10-1201; DECISIONS 2026-10-31 line 304 (3); docs/SPEC.md L-219,
  // L-220): a step whose start fails once it is off the stored run is put back, or kept by the session and put back at its
  // next minute tick, so it goes or is dropped there, once. ----

  // A new arming of the stored run as it stands: what a lapsed holder's
  // take at an answer writes (register.tsx's gate clear and the wait's end: a new epoch, the run, its held step included,
  // kept), with this session still its holder.
  const anewAG2 = (w: ReturnType<typeof world>) => {
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), epoch: w.clock.now(), pending: null }))
  }

  // The stored run's held step (its kind, rows and time; null where none is), and whether the stored run holds none.
  const stepAG2 = (w: ReturnType<typeof world>) => {
    const step = loopB(w).heldStart ?? null
    return step === null ? null : [step.kind, step.rows, step.due]
  }
  const noStepAG2 = (w: ReturnType<typeof world>) => {
    const text = w.store.get(`loop:${ROOT}`)
    return text !== undefined && (JSON.parse(String(text)) as Record<string, unknown>).heldStart == null
  }
  // The store's read of the run refused while the stored run holds no step: every such read (validator 71's fault), or
  // the first `reads` alone.
  const refusedAG2 = (w: ReturnType<typeof world>, reads = Infinity) => (key: string) => key === `loop:${ROOT}` && noStepAG2(w) && reads-- > 0
  // The debug lines that a held start failed (`noted`).
  const failedAG2 = (debug: string[]) => debug.filter(text => text.startsWith('ate: a held start failed')).length
  // A fault through the 2 ms the held step's one-shot lands in (its time plus 500 ms), for an answer made just now.
  const atShotAG2 = async (w: ReturnType<typeof world>, fault: (key: string) => boolean) => {
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    w.ctl.storeDown = fault
    await w.clock.advance(2)
    await w.clock.settle()
    w.ctl.storeDown = false
  }
  // A run stored halted on a 🔵 at 12:00:02Z: phase 0 parked on BL-1, and phase 1 parked on BL-2 (`two`) or run, BL-2 then
  // a goal that parks nothing.
  const haltsAG2 = async ($: Engine, w: ReturnType<typeof world>, two: boolean) => {
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'goal', text: 'which size' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, two ? 'This needs the size (BL-2).\n🔵 HANDOFF STOP' : 'Phase 1 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
  }
  // BL-1's answer at 12:00:12Z holds a halt step of row 0, due 12:01:12Z; its one-shot fails under validator 71's fault,
  // so the session keeps the step.
  const keptAG2 = async ($: Engine, w: ReturnType<typeof world>) => {
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await atShotAG2(w, refusedAG2(w))
  }

  test("PUB P10 S10ag-2 put back: a held step whose start fails on one read of the run once the step is off the stored run is put back as it was, with one debug line and no kick, and goes with one kick at the next minute tick, once", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await atShotAG2(w, refusedAG2(w, 1))
    const failed = [stepAG2(w), failedAG2(debug), kicksB(w) - kicks]
    await w.clock.advance(47_000)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(13_000)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([held, failed, before, atTick, kicksB(w) - kicks, linesA(w, 'start-dropped').length]).toEqual([
      ['halt', [0], Date.parse('2026-10-01T12:01:12Z')], [held, 1, 0], 0, [1, 'in-progress', null, null], 1, 0,
    ])
  })

  // ---- Phase 10, slice S10ah-2a (2026-10-31; DECISIONS line 311 (2); docs/SPEC.md L-219): a refusal the held step's go
  // would swallow before its own first write lands (the halt's clear unwritten or unread; a wait's backlog or record
  // unread, or its reopen refused) is a failed held start, the step put back; a go with nothing to do for a reason that is
  // no failure, and every other caller of the go, are as they were. ----

  // A world whose store and disk refuse what `f.refuse` names while `f.on`: a read of the run (`get`), a write of the run
  // (`set`, with the value written), a read of a file (`read`) or a write of one (`write`).
  type RefuseAH2a = (kind: 'get' | 'set' | 'read' | 'write', at: string, value?: Record<string, any> | null) => boolean
  const worldAH2a = (on: On) => {
    const f = { on: false, refuse: (() => false) as RefuseAH2a }
    const no = (kind: 'set' | 'read' | 'write') => (e: Record<string, unknown>) => {
      const at = kind === 'set' ? String(e.key) : slash(String(e.path))
      if (f.on && f.refuse(kind, at, e.value as Record<string, any> | null)) throw new Error(`EIO: this ${kind} is refused for this test`)
    }
    const w = world(beforeAA(beforeAA(beforeAA(on, 'store.set', no('set')), 'fs.read', no('read')), 'fs.write', no('write')),
      filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    w.ctl.storeDown = (key: string) => f.on && f.refuse('get', String(key))
    return { w, f }
  }
  const KEY_AH2A = `loop:${ROOT}`
  // The first call that `test` names, and no other; the `n`th call of `kind` at `at`, and no other.
  const onceAH2a = (test: RefuseAH2a): RefuseAH2a => {
    let calls = 0
    return (kind, at, value) => test(kind, at, value) && ++calls === 1
  }
  const nthAH2a = (kind: string, at: string, n: number): RefuseAH2a => {
    let calls = 0
    return (k, where) => k === kind && where === at && ++calls === n
  }
  // BL-1's answer at 12:00:12Z holds its step (a halt step, or with `wait` a wait step) due 12:01:12Z, after `prep`; `early`
  // runs just before the step's one-shot, and `refuse` is on through the 2 ms the one-shot lands in; then the minute ticks
  // of 12:02:00Z and 12:03:00Z pass. Each moment reads the debug lines that a held start failed, the step's kicks, the
  // stored step, whether the run is halted and whether it waits, row 0's status, and the start-dropped lines.
  const goAH2a = async (
    $: Engine, on: On, wait: boolean, refuse: (w: ReturnType<typeof world>) => RefuseAH2a,
    prep = async (_w: ReturnType<typeof world>) => {}, early = (_w: ReturnType<typeof world>) => {},
  ) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    await prep(w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    early(w)
    f.refuse = refuse(w)
    f.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    const read = () => [
      failedAG2(debug), kicksB(w) - kicks, stepAG2(w), loopB(w).halted != null, typeof loopB(w).waiting === 'string', rowB(w, 0).status,
      linesA(w, 'start-dropped').length,
    ]
    const shot = read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    const tick = read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    return { w, held, shot, tick, end: read() }
  }
  const HALT_AH2A = ['halt', [0], Date.parse('2026-10-01T12:01:12Z')]
  const WAIT_AH2A = ['wait', [0], Date.parse('2026-10-01T12:01:12Z')]
  // A step that went at the next minute tick, once: one debug line in all, one kick, no step stored, the run neither
  // halted nor waiting, row 0 in progress, no start-dropped line.
  const WENT_AH2A = [1, 1, null, false, false, 'in-progress', 0]

  // Its own limit: first of this file in a kit shard, it pays the process's cold start (~1.2 s alone), past 5000 ms under load.
  test("PUB P10 S10ah-2a clear refused: a held halt step whose go cannot write the halt's clear is a failed start, never lost: one debug line, the step back on the stored run as it was, no kick and the run still halted, then one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, false, () => onceAH2a((kind, at, value) => kind === 'set' && at === KEY_AH2A && value?.halted === null))
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'answer-unsaved').length]).toEqual([
      HALT_AH2A, [1, 0, HALT_AH2A, true, false, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  test("PUB P10 S10ah-2a clear unread: a held halt step whose go cannot read the run in the clear's own step is a failed start, never lost: one debug line, the step back as it was, no kick and the run still halted, then one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, false, () => nthAH2a('get', KEY_AH2A, 6))
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'answer-unsaved').length]).toEqual([
      HALT_AH2A, [1, 0, HALT_AH2A, true, false, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  test("PUB P10 S10ah-2a wait backlog unread: a held wait step whose go cannot read the backlog at its time is a failed start, never lost: one debug line, the step back as it was, no kick and the run still waiting, then the wait ends with one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, true, () => (kind, at) => kind === 'read' && at === BACKLOG)
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'record-unwritten').length]).toEqual([
      WAIT_AH2A, [1, 0, WAIT_AH2A, false, true, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  test("PUB P10 S10ah-2a wait record unread: a held wait step whose go cannot read the run's record is a failed start, never lost: one debug line, the step back as it was, no kick and the run still waiting, then the wait ends with one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, true, () => nthAH2a('read', RECORD_B, 2))
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'record-unwritten').length]).toEqual([
      WAIT_AH2A, [1, 0, WAIT_AH2A, false, true, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  test("PUB P10 S10ah-2a wait end unwritten: a held wait step whose go cannot write the wait's end to the stored run is a failed start, never lost: one debug line, the step back as it was, no kick and the run still waiting, then the wait ends with one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, true, () => onceAH2a((kind, at, value) => kind === 'set' && at === KEY_AH2A && value != null && typeof value.waiting !== 'string'))
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'record-unwritten').length]).toEqual([
      WAIT_AH2A, [1, 0, WAIT_AH2A, false, true, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  // Its own limit: first of this file in a kit shard, it pays the process's cold start (~1.2 s alone), past 5000 ms under load.
  test("PUB P10 S10ah-2a wait record unwritten: a held wait step whose go cannot write the run's record with the wait's end is a failed start, never lost: one debug line, the step back as it was, no kick and the run still waiting, then the wait ends with one kick at the next minute tick, once", async ($, on) => {
    const got = await goAH2a($, on, true, () => onceAH2a((kind, at) => kind === 'write' && at === RECORD_B))
    expect([got.held, got.shot, got.tick, got.end, linesA(got.w, 'record-unwritten').length]).toEqual([
      WAIT_AH2A, [1, 0, WAIT_AH2A, false, true, 'pending', 0], WENT_AH2A, WENT_AH2A, 1,
    ])
  })

  // THE BOUND 3 (DECISIONS line 311 (2)): the run's record and backlog as they were before BL-1's answer (phase 0 parked
  // on BL-1, open) put back on disk just before the step's time, so the go finds the wait still held by open items. That
  // is no failure.
  test("PUB P10 S10ah-2a still waiting: a held wait step whose go finds the wait still held by open items is no failure: no debug line, the step not put back, no kick, and nothing at the next minute ticks", async ($, on) => {
    const was: Record<string, unknown> = {}
    const got = await goAH2a($, on, true, () => () => false, async w => {
      was.record = w.files[RECORD_B]
      was.backlog = w.files[BACKLOG]
    }, w => {
      w.files[RECORD_B] = was.record as string
      w.files[BACKLOG] = was.backlog as string
    })
    const none = [0, 0, null, false, true, 'parked', 0]
    expect([got.held, got.shot, got.tick, got.end]).toEqual([WAIT_AH2A, none, none, none])
  })

  // THE BOUND 3's other case: the operator's own main turn runs when
  // the held wait step goes, so the wait ends and its kick is skipped (`clear-kick-skipped`, `turn-running`). No failure.
  test("PUB P17: A S10ah-2a kick skipped: a held wait step whose go meets the operator's main turn running ends the wait with its kick skipped, one clear-kick-skipped line naming turn-running: no debug line, the step not put back, and no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await w.clock.advance(2)
    await w.clock.settle()
    expect([held, failedAG2(debug), kicksB(w) - kicks, stepAG2(w), typeof loopB(w).waiting === 'string', linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null)]).toEqual([
      WAIT_AH2A, 0, 0, null, false, ['turn-running'],
    ])
  })

  // THE BOUND 2: another caller of the go (`act`), at a run halted (or, with `wait`, waiting) on BL-1, with `refuse` on
  // through it: its reply's head, the debug lines that a held start failed, its kicks, whether the run is halted and
  // whether it waits, and each named line's count.
  const othersAH2a = async ($: Engine, on: On, wait: boolean, refuse: (w: ReturnType<typeof world>) => RefuseAH2a, act: (w: ReturnType<typeof world>) => Promise<unknown>, names: string[]) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    f.refuse = refuse(w)
    f.on = true
    const said = await act(w).then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    f.on = false
    return [said, failedAG2(debug), kicksB(w) - kicks, loopB(w).halted != null, typeof loopB(w).waiting === 'string', ...names.map(name => linesA(w, name).length)]
  }
  const typedAH2a = ($: Engine, text: string) => $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  // The head of each reply: the answer's in the box, its toast headed by the run's state then, and a typed resume's.
  const SAID_AH2A = (state: string) => JSON.stringify([`${state} · RUN: BL-1 answered "deep blue"`]).slice(0, 60)
  const RESUMED_AH2A = '{"drop":"ATE: the halt is cleared; the ate-phase skill goes '

  test("PUB P10 S10ah-2a others unchanged clear: a box answer at a halted run whose clear the store refuses is answered as it was: its toasts and lines, no debug line, no kick, the run still halted", async ($, on) => {
    const got = await othersAH2a($, on, false, () => onceAH2a((kind, at, value) => kind === 'set' && at === KEY_AH2A && value?.halted === null),
      v => boxE($, v, 'answer BL-1 deep blue'), ['answer-unsaved', 'record-unwritten'])
    expect(got).toEqual([SAID_AH2A('🛑 halted'), 0, 0, true, false, 1, 0])
  })

  test("PUB P10 S10ah-2a others unchanged wait: a box answer at a waiting run whose backlog read at the go fails is answered as it was: its toasts and lines, no debug line, no kick", async ($, on) => {
    const answered = (w: ReturnType<typeof world>) => itemsA(w).find(item => item.id === 'BL-1')?.status !== 'open'
    // Every read of the backlog once BL-1's answer is on disk: the go's (`waitAnswered`) among them.
    const got = await othersAH2a($, on, true, w => (kind, at) => kind === 'read' && at === BACKLOG && answered(w),
      v => boxE($, v, 'answer BL-1 deep blue'), ['answer-unsaved', 'record-unwritten'])
    expect(got).toEqual([SAID_AH2A('🔵 needs you'), 0, 0, false, true, 0, 1])
  })

  test("PUB P10 S10ah-2a others unchanged resume unread: a typed resume whose run's record cannot be read as the run reopens still kicks once, as it did, with no debug line", async ($, on) => {
    const got = await othersAH2a($, on, false, w => onceAH2a((kind, at) => kind === 'read' && at === RECORD_B && loopB(w).halted == null),
      () => typedAH2a($, 'resume'), ['record-unwritten'])
    expect(got).toEqual([RESUMED_AH2A, 0, 1, false, false, 1])
  })

  test("PUB P10 S10ah-2a others unchanged resume unwritten: a typed resume whose run's record cannot be written as the run reopens still kicks once, as it did, with no debug line", async ($, on) => {
    const got = await othersAH2a($, on, false, () => onceAH2a((kind, at) => kind === 'write' && at === RECORD_B),
      () => typedAH2a($, 'resume'), ['record-unwritten'])
    expect(got).toEqual([RESUMED_AH2A, 0, 1, false, false, 1])
  })

  // ---- Phase 10, slice S10ai-1 (2026-11-01; DECISIONS line 314 (5)(a); docs/SPEC.md L-219): the held start's go and its
  // kick. A restart's go that meets a refusal before its first write lands is a failed start (V10-1360); the wait kick of
  // an answer that starts no held step is a button's, skipped behind a running main turn (V10-1364); a held halt step's
  // reopen refused after the halt's clear is no failed start (V10-1365). Each moment reads the world's clock. ----

  // `goAH2a` with the world's clock read at each moment: the one-shot's, and the minute ticks of 12:02:00Z and 12:03:00Z.
  const goAI1 = async ($: Engine, on: On, wait: boolean, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    f.refuse = refuse(w)
    f.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    const read = async () => [
      failedAG2(debug), kicksB(w) - kicks, stepAG2(w), loopB(w).halted != null, typeof loopB(w).waiting === 'string', rowB(w, 0).status,
      linesA(w, 'start-dropped').length, Number(await w.clock.now()),
    ]
    const shot = await read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    const tick = await read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    return { w, held, shot, tick, end: await read() }
  }

  // A run stored with a held step whose time passed at 11:59:30Z: a halt step at a run halted on a 🔵, or with `wait` a wait
  // step at a run waiting on BL-1; its record holds row 0 pending, unparked by an answer, and row 1 done. Its owner is a
  // session gone quiet, so this session's first start is a process start, not a hot reload, and takes the run over, as
  // `PUB P10 S10ad-2a restart`'s does; `refuse` is on through that start, as `worldAH2a` refuses. Each moment reads what
  // `goAI1` reads: at the start, at the minute tick of 12:01:00Z and at that of 12:02:00Z.
  const DUE_AI1 = Date.parse('2026-10-01T11:59:30Z')
  const restartAI1 = async ($: Engine, on: On, wait: boolean, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const debug = debugAA(on)
    const f = { on: false, refuse: (() => false) as RefuseAH2a }
    const no = (kind: 'set' | 'read' | 'write') => (e: Record<string, unknown>) => {
      const at = kind === 'set' ? String(e.key) : slash(String(e.path))
      if (f.on && f.refuse(kind, at, e.value as Record<string, any> | null)) throw new Error(`EIO: this ${kind} is refused for this test`)
    }
    const heldStart = { kind: wait ? 'wait' : 'halt', rows: [0], due: DUE_AI1, epoch: 1, via: 'ate_change' }
    const run = wait
      ? { waiting: 'waiting on you: BL-1 (phase 0 waits on them)' }
      : { halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }
    const stored = { [KEY_AH2A]: { ...freshState(RUN_LEDGER, 0, false), owner: 'dead-sess', beat: 0, epoch: 1, run: 'RUN', ...run, heldStart } }
    const record = recordA([{ ...phaseA(0, 'pending', []), unparked: true }, phaseA(1, 'done', [])])
    const files = { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [RECORD_B]: `${JSON.stringify(record, null, 2)}\n` }
    const w = world(beforeAA(beforeAA(beforeAA(on, 'store.set', no('set')), 'fs.read', no('read')), 'fs.write', no('write')), files, undefined, stored)
    w.ctl.storeDown = (key: string) => f.on && f.refuse('get', String(key))
    const read = async () => [
      failedAG2(debug), kicksB(w), stepAG2(w), loopB(w).halted != null, typeof loopB(w).waiting === 'string', rowB(w, 0).status,
      linesA(w, 'start-dropped').length, Number(await w.clock.now()),
    ]
    f.refuse = refuse(w)
    f.on = true
    await $.session.start(START)
    await w.clock.settle()
    f.on = false
    const start = await read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    const tick = await read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    return { w, start, tick, end: await read() }
  }
  // A step that went by the next minute tick, once: one debug line in all, one kick, no step stored, the run neither halted
  // nor waiting, row 0 in progress, no start-dropped line; then the time.
  const WENT_AI1 = [1, 1, null, false, false, 'in-progress', 0]

  test("PUB P10 S10ai-1 restart halt unsaved: a session started afresh that takes over a run with a held halt step whose time has passed, its go's clear of the halt refused, is a failed start: one debug line, no start-dropped line, the step back on the stored run, no kick, then the step goes once by its next minute tick with one kick", async ($, on) => {
    const got = await restartAI1($, on, false, () => onceAH2a((kind, at, value) => kind === 'set' && at === KEY_AH2A && value?.halted === null))
    expect([got.start, got.tick, got.end, linesA(got.w, 'answer-unsaved').length]).toEqual([
      [1, 0, ['halt', [0], DUE_AI1], true, false, 'pending', 0, Date.parse('2026-10-01T12:00:00Z')],
      [...WENT_AI1, Date.parse('2026-10-01T12:01:00Z')], [...WENT_AI1, Date.parse('2026-10-01T12:02:00Z')], 1,
    ])
  })

  test("PUB P10 S10ai-1 restart wait unread: a session started afresh that takes over a run with a held wait step whose time has passed, its go's read of the run's record refused, is a failed start: one debug line, no start-dropped line, the step back on the stored run, no kick, then the wait ends once by its next minute tick with one kick", async ($, on) => {
    // The second read of the record once the step is off the stored run: the go's (`waitAnswered`); the first, `heldWhy`'s, whole.
    const got = await restartAI1($, on, true, w => {
      let reads = 0
      return (kind, at) => kind === 'read' && at === RECORD_B && noStepAG2(w) && ++reads === 2
    })
    expect([got.start, got.tick, got.end, linesA(got.w, 'record-unwritten').length]).toEqual([
      [1, 0, ['wait', [0], DUE_AI1], false, true, 'pending', 0, Date.parse('2026-10-01T12:00:00Z')],
      [...WENT_AI1, Date.parse('2026-10-01T12:01:00Z')], [...WENT_AI1, Date.parse('2026-10-01T12:02:00Z')], 1,
    ])
  })

  test("PUB P10 S10ai-1 box answer behind a turn: the last open item of a waiting run answered in the box while the main turn runs ends the wait, and its kick is skipped with one clear-kick-skipped line naming turn-running, no kick sent or queued", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    // The operator's own main turn runs (as `PUB P3`'s unlock test starts one), and the answer is typed meanwhile.
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    expect([said, loopB(w).heldStart ?? null, typeof loopB(w).waiting === 'string', kicksB(w) - kicks, linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null),
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([
      SAID_AH2A(RUNNING_S), null, false, 0, ['turn-running'], 0, Date.parse('2026-10-01T12:00:12Z'),
    ])
  })

  test("PUB P10 S10ai-1 halt reopen unwritten: a held halt step whose go clears the halt and then cannot write the run's record as the run reopens kicks once, with one record-unwritten line, no debug line and no step stored, the go's report kept before its first write", async ($, on) => {
    // The first write of the record once the halt's clear (the go's first write, the run's own) has landed: the reopen's.
    const got = await goAI1($, on, false, w => onceAH2a((kind, at) => kind === 'write' && at === RECORD_B && loopB(w).halted == null))
    // Row 0's status is left out: the kick goes on with the run as stored (`clearedKick`), whose record the refused write left as it was.
    const cut = (moment: unknown[]) => moment.filter((_, k) => k !== 5)
    const went = [0, 1, null, false, false, 0]
    expect([got.held, cut(got.shot), cut(got.tick), cut(got.end), linesA(got.w, 'record-unwritten').length]).toEqual([
      HALT_AH2A, [...went, Date.parse('2026-10-01T12:01:12.501Z')], [...went, Date.parse('2026-10-01T12:02:12.501Z')],
      [...went, Date.parse('2026-10-01T12:03:12.501Z')], 1,
    ])
  })

  // ---- Phase 10, slice S10ai-2a (2026-11-01; DECISIONS line 314 (5)(b); docs/SPEC.md L-219, C-49): the go's other
  // callers. Clear halt's press, the terminal message and the SDK host's text, at a halted run and at a waiting run, each
  // under a refusal on the go's path, answer as they did at N `5833aa0`: their reply, lines and kicks, and no failed hook
  // (V10-1361 to V10-1363, V10-1341). Each moment reads the world's clock. ----

  // `othersAH2a` with the world's clock read at the act and once it settles, and the failed hooks counted: another caller of
  // the go (`act`), at a run halted (or, with `wait`, waiting) on BL-1, with `refuse` on
  // through it. With `band` the band is drawn and BL-1 answered by the tool first, so the band draws Clear halt (as in
  // `PUB P10 S10ad-2a halt cleared`), asserted before the act. Its reply's head (`threw` where the act throws), the debug
  // lines that a held start failed, the kicks sent through the ate-phase skill and the prompts passed on, whether the run
  // is halted and whether it waits, its record-unwritten, clear-kick and hook-failed lines, and the two times.
  const othersAI2a = async ($: Engine, on: On, wait: boolean, refuse: (w: ReturnType<typeof world>) => RefuseAH2a,
    act: (ui: Awaited<ReturnType<typeof bandC>> | null) => Promise<unknown>, band = false) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    const ui = band ? await bandC($) : null
    if (band) await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    // The SDK host's text is the operator's; the run stores no authority field.
    // Clear halt is pressed only where drawn.
    expect([!('authority' in loopB(w)), ui === null || (await ui.find({ key: 'resume' })) !== undefined]).toEqual([true, true])
    const skills = w.seen.skills.length
    const submits = w.seen.submits.length
    f.refuse = refuse(w)
    f.on = true
    const at = Number(await w.clock.now())
    const said = await act(ui).then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    f.on = false
    const settled = Number(await w.clock.now())
    await ui?.unmount()
    return [said, failedAG2(debug), w.seen.skills.length - skills, w.seen.submits.length - submits, loopB(w).halted != null,
      typeof loopB(w).waiting === 'string', ...['record-unwritten', 'clear-kick', 'hook-failed'].map(name => linesA(w, name).length), at, settled]
  }
  // At a halted run, the reopen's read or write of the run's record: the first once the halt's clear has landed (as `PUB P10
  // S10ah-2a others unchanged resume unread` and `resume unwritten` refuse a typed resume's).
  const clearedAI2a = (kind: 'read' | 'write') => (w: ReturnType<typeof world>) =>
    onceAH2a((k, at) => k === kind && at === RECORD_B && loopB(w).halted == null)
  // At a waiting run, the reopen's read or write of the run's record. The wait's own reads (R:5174-5175) come first; then
  // the kick checks the ledger (R:5122) right before the reopen reads the record (R:2123). So, once BL-1's answer is on
  // disk, the reopen's read is the first read of the record straight after a read of the ledger, and its write the first
  // write of the record after that read.
  const reopenAI2a = (kind: 'read' | 'write') => (w: ReturnType<typeof world>): RefuseAH2a => {
    let last = ''
    let reopen = false
    let refused = false
    return (k, at) => {
      if (k !== 'read' && k !== 'write') return false
      const ledger = last === `read ${RUN_LEDGER}`
      last = `${k} ${at}`
      if (refused || at !== RECORD_B || itemB(w, 'BL-1').status === 'open') return false
      if (k === 'read' && ledger) reopen = true
      refused = reopen && k === kind
      return refused
    }
  }
  // At a waiting run, the wait's own read: every read of the backlog once BL-1's answer is on disk (validator 78's probe).
  const unreadAI2a = (w: ReturnType<typeof world>): RefuseAH2a => (kind, at) => kind === 'read' && at === BACKLOG && itemB(w, 'BL-1').status !== 'open'
  const sdkAI2a = ($: Engine, text: string) => $.prompt.submit({ text, origin: { kind: 'sdk' }, wait: false })
  const AT_AI2A = Date.parse('2026-10-01T12:00:12Z')
  const PRESSED_AI2A = '{"element":"resume"}'
  const TYPED_AI2A = '{"text":"deep blue"}'
  // At a halt: one kick through the skill, the run no longer halted and not waiting, one record-unwritten line and one
  // clear-kick line, no failed hook. At a waiting run: no kick, the message passed on, the run still waiting, one
  // record-unwritten line, no clear-kick line and no failed hook.
  const KICKED_AI2A = [0, 1, 0, false, false, 1, 1, 0, AT_AI2A, AT_AI2A]
  const ONWARD_AI2A = [0, 0, 1, false, true, 1, 0, 0, AT_AI2A, AT_AI2A]

  test("PUB P10 S10ai-2a button clear unread: Clear halt pressed at a halted run whose kick's reopen cannot read the run's record after the halt's clear kicks once, as it did: one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('read'), ui => ui!.press({ key: 'resume' }), true)).toEqual([PRESSED_AI2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a button clear unwritten: Clear halt pressed at a halted run whose kick's reopen cannot write the run's record after the halt's clear kicks once, as it did: one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('write'), ui => ui!.press({ key: 'resume' }), true)).toEqual([PRESSED_AI2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a message clear unread: a message typed at a halted run that answers BL-1, whose kick's reopen cannot read the run's record after the halt's clear, kicks once as it did: its reply, one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('read'), () => typedAH2a($, 'deep blue'))).toEqual([RESUMED_AH2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a message clear unwritten: a message typed at a halted run that answers BL-1, whose kick's reopen cannot write the run's record after the halt's clear, kicks once as it did: its reply, one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('write'), () => typedAH2a($, 'deep blue'))).toEqual([RESUMED_AH2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a sdk clear unread: the SDK host's text at a halted run that answers BL-1, whose kick's reopen cannot read the run's record after the halt's clear, kicks once as it did: its reply, one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('read'), () => sdkAI2a($, 'deep blue'))).toEqual([RESUMED_AH2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a sdk clear unwritten: the SDK host's text at a halted run that answers BL-1, whose kick's reopen cannot write the run's record after the halt's clear, kicks once as it did: its reply, one record-unwritten line and one clear-kick line, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, false, clearedAI2a('write'), () => sdkAI2a($, 'deep blue'))).toEqual([RESUMED_AH2A, ...KICKED_AI2A])
  })

  test("PUB P10 S10ai-2a message wait unread: a message typed at a waiting run that answers BL-1, whose wait cannot read the run's backlog, goes on as typed, as it did: one record-unwritten line, no kick, the run still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, unreadAI2a, () => typedAH2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  test("PUB P10 S10ai-2a message wait reopen unread: a message typed at a waiting run that answers BL-1, whose wait's kick cannot read the run's record as the run reopens, goes on as typed, as it did: one record-unwritten line, no kick, the run as stored still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, reopenAI2a('read'), () => typedAH2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  test("PUB P10 S10ai-2a message wait reopen unwritten: a message typed at a waiting run that answers BL-1, whose wait's kick cannot write the run's record as the run reopens, goes on as typed, as it did: one record-unwritten line, no kick, the run as stored still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, reopenAI2a('write'), () => typedAH2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  test("PUB P10 S10ai-2a sdk wait unread: the SDK host's text at a waiting run that answers BL-1, whose wait cannot read the run's backlog, goes on as sent, as it did: one record-unwritten line, no kick, the run still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, unreadAI2a, () => sdkAI2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  test("PUB P10 S10ai-2a sdk wait reopen unread: the SDK host's text at a waiting run that answers BL-1, whose wait's kick cannot read the run's record as the run reopens, goes on as sent, as it did: one record-unwritten line, no kick, the run as stored still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, reopenAI2a('read'), () => sdkAI2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  test("PUB P10 S10ai-2a sdk wait reopen unwritten: the SDK host's text at a waiting run that answers BL-1, whose wait's kick cannot write the run's record as the run reopens, goes on as sent, as it did: one record-unwritten line, no kick, the run as stored still waiting, no failed hook", async ($, on) => {
    expect(await othersAI2a($, on, true, reopenAI2a('write'), () => sdkAI2a($, 'deep blue'))).toEqual([TYPED_AI2A, ...ONWARD_AI2A])
  })

  // S10aj-1's census (DECISIONS line 316 (5)(a)): each caller of the go keeps its kick's rule behind the operator's running
  // main turn (`$.turn.start`, as `PUB P10 S10ai-1 typed answer behind a turn`). A button's act (Clear halt, an answer that
  // goes at once, the held step's go) skips its kick with one clear-kick-skipped line naming turn-running; a message's,
  // the SDK host's text's and a resume's kick is no button's and is sent, queued as the engine queues a prompt (R:5110-5111,
  // R:5152). Each stop is read on the world's clock.
  test("PUB P10 S10aj-1 answer at a halt behind a turn: the item a halted run waits on answered in the box while the main turn runs clears the halt, and its kick is skipped with one clear-kick-skipped line naming turn-running, no kick sent and no clear-kick line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await boxE($, w, 'answer BL-1 deep blue')
    await w.clock.settle()
    expect([loopB(w).heldStart ?? null, loopB(w).halted ?? null, kicksB(w) - kicks, linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null),
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([null, null, 0, ['turn-running'], 0, AT_AI2A])
  })

  // A held step's go at its one-shot while the main turn runs: the step held at the answer's stop, then the run at the
  // one-shot's (12:01:12.501Z, the answer at 12:00:12Z plus the footer's minute and 501 ms).
  const behindAJ1 = async ($: Engine, on: On, wait: boolean) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = [stepAG2(w), Number(await w.clock.now())]
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await w.clock.advance(DASH.FOOTER_MS + 501)
    await w.clock.settle()
    return [held, kicksB(w) - kicks, loopB(w).halted != null, typeof loopB(w).waiting === 'string', stepAG2(w),
      linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null), linesA(w, 'clear-kick').length, Number(await w.clock.now())]
  }
  const SHOT_AJ1 = Date.parse('2026-10-01T12:01:12.501Z')

  test("PUB P10 S10aj-1 held halt step behind a turn: a held halt step whose one-shot lands while the main turn runs clears the halt, and its kick is skipped with one clear-kick-skipped line naming turn-running, no kick sent and no clear-kick line", { timeoutMs: 30_000 }, async ($, on) => {
    expect(await behindAJ1($, on, false)).toEqual([[HALT_AH2A, AT_AI2A], 0, false, false, null, ['turn-running'], 0, SHOT_AJ1])
  })

  test("PUB P10 S10aj-1 held wait step behind a turn: a held wait step whose one-shot lands while the main turn runs ends the wait, and its kick is skipped with one clear-kick-skipped line naming turn-running, no kick sent and no clear-kick line", { timeoutMs: 30_000 }, async ($, on) => {
    expect(await behindAJ1($, on, true)).toEqual([[WAIT_AH2A, AT_AI2A], 0, false, false, null, ['turn-running'], 0, SHOT_AJ1])
  })

  test("PUB P10 S10aj-1 clear halt behind a turn: Clear halt pressed at a halted run while the main turn runs clears the halt, and its kick is skipped with one clear-kick-skipped line naming turn-running, no kick sent and no clear-kick line", { timeoutMs: 30_000 }, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([(await ui.find({ key: 'resume' })) !== undefined, Number(await w.clock.now())]).toEqual([true, AT_AI2A])
    const kicks = kicksB(w)
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await ui.press({ key: 'resume' })
    await w.clock.settle()
    const got = [kicksB(w) - kicks, loopB(w).halted ?? null, linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null), linesA(w, 'clear-kick').length,
      Number(await w.clock.now())]
    await ui.unmount()
    expect(got).toEqual([0, null, ['turn-running'], 0, AT_AI2A])
  })

  // The run of `worldAH2a` (no authority field), halted (or, with `wait`, waiting) on BL-1; with `answered`, BL-1 answered by
  // the tool first, so a resume finds a phase to kick (with BL-1 open it clears the halt into a wait). Then the main turn
  // starts and `act` runs. Its reply's head, the kicks sent through the ate-phase skill and the prompts passed on, whether
  // the run is halted and whether it waits, its clear-kick-skipped lines' bars and its clear-kick lines, and the two times.
  const queuedAJ1 = async ($: Engine, on: On, wait: boolean, answered: boolean, act: () => Promise<unknown>) => {
    const { w } = worldAH2a(on)
    if (wait) await waitsAD2($, w)
    else await haltsAD2($, w)
    if (answered) await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([!('authority' in loopB(w)), loopB(w).halted != null, typeof loopB(w).waiting === 'string']).toEqual([true, !wait, wait])
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await w.clock.settle()
    const skills = w.seen.skills.length
    const submits = w.seen.submits.length
    const at = Number(await w.clock.now())
    const said = await act().then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    return [said, w.seen.skills.length - skills, w.seen.submits.length - submits, loopB(w).halted != null, typeof loopB(w).waiting === 'string',
      linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null), linesA(w, 'clear-kick').length, at, Number(await w.clock.now())]
  }
  // One kick through the skill, sent behind the turn; no prompt passed on; the run neither halted nor waiting; no
  // clear-kick-skipped line, one clear-kick line.
  const QUEUED_AJ1 = [RESUMED_AH2A, 1, 0, false, false, [], 1, AT_AI2A, AT_AI2A]
  // The same where the text ended a wait: its reply drops the wait's own note (S10am-3, V10-800).
  const ENDED_AJ1 = ['{"drop":"ATE: the wait is over; the ate-phase skill goes on ', ...QUEUED_AJ1.slice(1)]

  test("PUB P10 S10aj-1 sdk halt behind a turn: the SDK host's text at a halted run that answers BL-1, while the main turn runs, clears the halt and kicks once, its kick sent behind the turn: its reply, one clear-kick line and no clear-kick-skipped line", { timeoutMs: 30_000 }, async ($, on) => {
    expect(await queuedAJ1($, on, false, false, () => sdkAI2a($, 'deep blue'))).toEqual(QUEUED_AJ1)
  })

  test("PUB P10 S10aj-1 message halt behind a turn: a message typed at a halted run that answers BL-1, while the main turn runs, clears the halt and kicks once, its kick sent behind the turn: its reply, one clear-kick line and no clear-kick-skipped line", { timeoutMs: 30_000 }, async ($, on) => {
    expect(await queuedAJ1($, on, false, false, () => typedAH2a($, 'deep blue'))).toEqual(QUEUED_AJ1)
  })

  test("PUB P10 S10aj-1 sdk wait behind a turn: the SDK host's text at a waiting run that answers BL-1, while the main turn runs, ends the wait and kicks once, its kick sent behind the turn: its reply, one clear-kick line and no clear-kick-skipped line", async ($, on) => {
    expect(await queuedAJ1($, on, true, false, () => sdkAI2a($, 'deep blue'))).toEqual(ENDED_AJ1)
  })

  test("PUB P10 S10aj-1 message wait behind a turn: a message typed at a waiting run that answers BL-1, while the main turn runs, ends the wait and kicks once, its kick sent behind the turn: its reply, one clear-kick line and no clear-kick-skipped line", async ($, on) => {
    expect(await queuedAJ1($, on, true, false, () => typedAH2a($, 'deep blue'))).toEqual(ENDED_AJ1)
  })

  // S10aj-2 (DECISIONS line 316 (5)(b)): validator 85's completing go. The run's last item answered with every phase
  // complete, the completion's record write refused once the item is answered (`waitAnswered`'s complete branch, `finish`,
  // `unwritten`): the run halts naming the refusal with one record-unwritten line, and nothing tells the session the run is
  // complete. The reply's and the message's own words there are V10-1481's (item 5's batch A), so these tests hold none.
  const doneAJ2 = (on: On, f: { on: boolean }, answered: (w: ReturnType<typeof world>) => boolean) => {
    const w = world(beforeAA(on, 'fs.write', e => {
      if (!f.on || slash(String(e.path)) !== RECORD_B || !answered(w)) return
      f.on = false
      throw new Error('EIO: the completion is refused for this test')
    }), filesB([block(0, 'none', 'none')]))
    return w
  }
  const lastAJ2 = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  }
  const AT_AJ2 = Date.parse('2026-10-01T12:00:01Z')
  const UNRECORDED_AJ2 = "the run's record could not be written: "
  // The run after the act: halted naming the refusal and still armed, BL-1 answered, its record-unwritten and complete
  // lines, the kicks through the ate-phase skill, and whether the text names the run complete or its 🟢.
  const claimedAJ2 = (w: ReturnType<typeof world>, skills: number, text: string) => [
    String(loopB(w).halted).startsWith(UNRECORDED_AJ2), loopB(w).armed, itemB(w, 'BL-1').status, linesA(w, 'record-unwritten').length,
    linesA(w, 'complete').length, w.seen.skills.length - skills, text.includes('The run is complete'), text.includes('COMPLETION STOP'),
  ]
  const HALTED_AJ2 = [true, true, 'answered', 1, 0, 0, false, false]

  test("PUB P10 S10aj-2 message completes unrecorded: a message that answers the last item with every phase complete, the completion's record write refused, halts the run naming the refusal with one record-unwritten line and no complete line, kicks nothing, and tells the session nothing of a completion", async ($, on) => {
    const f = { on: false }
    const w = doneAJ2(on, f, v => itemB(v, 'BL-1').status !== 'open')
    await lastAJ2($, w)
    expect([loopB(w).waiting, Number(await w.clock.now())]).toEqual(['every phase done; 1 item waits on you (BL-1)', AT_AJ2])
    const skills = w.seen.skills.length
    f.on = true
    const sent = await $.prompt.submit({ text: 'hello', origin: { kind: 'composer' }, wait: false }).then(reply => String(reply?.text ?? ''), () => 'threw')
    await w.clock.settle()
    f.on = false
    expect([...claimedAJ2(w, skills, sent), sent === 'threw', Number(await w.clock.now())]).toEqual([...HALTED_AJ2, false, AT_AJ2])
  })

  test("PUB P10 S10aj-2 box answer completes unrecorded: the last item answered in the box with every phase complete, the completion's record write refused, halts the run naming the refusal with one record-unwritten line and no complete line, kicks nothing, and its toasts do not say the run is complete", async ($, on) => {
    const f = { on: false }
    const w = doneAJ2(on, f, v => itemB(v, 'BL-1').status !== 'open')
    await lastAJ2($, w)
    expect([loopB(w).waiting, Number(await w.clock.now())]).toEqual(['every phase done; 1 item waits on you (BL-1)', AT_AJ2])
    const skills = w.seen.skills.length
    f.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => reply.join('\n'), () => 'threw')
    await w.clock.settle()
    f.on = false
    expect([...claimedAJ2(w, skills, said), said, Number(await w.clock.now())]).toEqual([...HALTED_AJ2,
      `🛑 halted · RUN: the run's record could not be written: no implementation for fs.write\n🛑 halted · RUN: BL-1 answered "deep blue"`, AT_AJ2])
  })

  // The held go (L-219): BL-1 answered through Claude's tool at 12:00:11Z holds a wait step due 12:01:11Z, whose go at the
  // one-shot (12:01:11.501Z) is the completion; a refused write there is the run's halt, no failed start: no debug line,
  // no step put back, no kick, and nothing more at the next minute tick (12:02:11.501Z).
  test("PUB P10 S10aj-2 held go completes unrecorded: the last item answered through Claude's tool with every phase complete holds a wait step; its go at the one-shot, the completion's record write refused, halts the run naming the refusal with one record-unwritten line, no failed start, no step put back and no kick, and nothing more at the next minute tick", async ($, on) => {
    const debug = debugAA(on)
    const f = { on: false }
    const w = doneAJ2(on, f, () => true)
    await lastAJ2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = [stepAG2(w), Number(await w.clock.now())]
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    f.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    const read = async () => [failedAG2(debug), kicksB(w) - kicks, stepAG2(w), loopB(w).armed, String(loopB(w).halted).startsWith(UNRECORDED_AJ2),
      linesA(w, 'record-unwritten').length, linesA(w, 'start-dropped').length, linesA(w, 'complete').length, Number(await w.clock.now())]
    const shot = await read()
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([held, shot, await read()]).toEqual([
      [['wait', [], Date.parse('2026-10-01T12:01:11Z')], Date.parse('2026-10-01T12:00:11Z')],
      [0, 0, null, true, true, 1, 0, 0, Date.parse('2026-10-01T12:01:11.501Z')],
      [0, 0, null, true, true, 1, 0, 0, Date.parse('2026-10-01T12:02:11.501Z')],
    ])
  })

  // The SDK host's text at a halt (R:6966-6968): phase 0 complete with BL-1 open and parking no row, phase 1's kick taken
  // by the turn it starts, the run then stored halted on a 🔵. The text answers BL-1 and unparks nothing, so it clears the
  // halt and its words ride the kick as the operator's note (C-49), sent behind the running turn as a message's kick is.
  test("PUB P10 S10aj-2 sdk note at a halt: the SDK host's text at a halted run that answers BL-1 and unparks no row clears the halt and kicks once, its words riding the kick as the operator's note", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([!('authority' in loopB(w)), loopB(w).halted, rowB(w, 1).status, itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual([
      true, HALTED_B, 'in-progress', 'open', Date.parse('2026-10-01T12:00:11Z'),
    ])
    const skills = w.seen.skills.length
    const submits = w.seen.submits.length
    const said = await sdkAI2a($, 'deep blue').then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    const kick = String(w.seen.skills.at(-1) ?? '')
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, w.seen.submits.length - submits, kick.endsWith('Note from the operator: deep blue'),
      loopB(w).halted ?? null, linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([
      RESUMED_AH2A, 'answered', 1, 0, true, null, 1, Date.parse('2026-10-01T12:00:11Z'),
    ])
  })

  // The Undo of a took answer (R:4156; L-220): with every phase complete, BL-1 answered through the tool at 12:00:01Z holds
  // a wait step of no rows; BL-2, raised then and answered through the tool at 12:00:11Z, takes it on (its time 12:01:11Z),
  // freeing no row; BL-2's Undo at 12:00:21Z keeps the step without BL-2's rows, so it goes at its time and the run, BL-2
  // open again, waits naming BL-2 (12:01:21Z), with no kick.
  test("PUB P10 S10aj-2 undo of a took answer: BL-2's answer that took on BL-1's wait step of no rows, taken back by its Undo, leaves that step held, so at its time the step goes and the run waits naming BL-2, with no kick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const ui = await bandC($)
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await raiseA($, { kind: 'goal', text: 'which font' })
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'serif')
    await w.clock.settle()
    const took = [stepAG2(w), loopB(w).heldAnswer?.id ?? null, loopB(w).heldAnswer?.took ?? null, Number(await w.clock.now())]
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([(await ui.find({ key: 'unanswer:BL-2' })) !== undefined, Number(await w.clock.now())]).toEqual([true, Date.parse('2026-10-01T12:00:21Z')])
    const toasts = await undoAD2b(w, ui, 'BL-2')
    const undone = [toasts, stepAG2(w), itemB(w, 'BL-2').status, Number(await w.clock.now())]
    await w.clock.advance(DASH.FOOTER_MS)
    await w.clock.settle()
    const went = [kicksB(w) - kicks, stepAG2(w), loopB(w).armed, loopB(w).waiting ?? null, linesA(w, 'start-dropped').length, Number(await w.clock.now())]
    await ui.unmount()
    const step = ['wait', [], Date.parse('2026-10-01T12:01:11Z')]
    expect([took, undone, went]).toEqual([
      [step, 'BL-2', true, Date.parse('2026-10-01T12:00:11Z')], [[], step, 'open', Date.parse('2026-10-01T12:00:21Z')],
      [0, null, true, 'every phase done; 1 item waits on you (BL-2)', 0, Date.parse('2026-10-01T12:01:21Z')],
    ])
  })

  // Slice S10ak-1 (part 4's fix round, try 4; DECISIONS line 318 (6)(a)): validator 91's eight whole-kit survivors on the
  // lines of the go's callers and of the go's own, each pinned from its probe, each stop timed by the world's clock.
  // The SDK host's text at a halt (R:6961-6975) that answers nothing goes on as sent, and clears no halt (L-199).
  test("PUB P10 S10ak-1 sdk text at an answered halt: the SDK host's text at a halt whose item the tool answered first answers nothing, so it goes on to the session as sent, the halt kept, with no kick and no clear-kick line", async ($, on) => {
    expect(await queuedAJ1($, on, false, true, () => sdkAI2a($, 'hello'))).toEqual(['{"text":"hello"}', 0, 1, true, false, [], 0, AT_AI2A, AT_AI2A])
  })

  test("PUB P10 S10ak-1 sdk text at a credential halt: the SDK host's text at a halt with one credential open answers nothing, so it goes on as sent, the credential open and the run halted and not waiting, with no wait decision line and no kick", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'credential', text: 'the API key for the store' })
    await endsA($, w, 'This needs the key (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    const waits = () => linesA(w, 'decision').filter(l => l.kind === 'wait').length
    const before: [number, number] = [waits(), w.seen.skills.length]
    expect([itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]).toEqual(['open', HALTED_B, AT_AI2A])
    const said = await sdkAI2a($, 'hello').then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    expect([said, itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', waits() - before[0], w.seen.skills.length - before[1],
      Number(await w.clock.now())]).toEqual([JSON.stringify({ text: `hello\n\n${OPEN_C04('BL-1 (credential)')}` }).slice(0, 60), 'open', HALTED_B, false, 0, 0, AT_AI2A])
  })


  // Phase 0 complete with BL-1 open and parking no row, phase 1's kick sent and still pending (no turn has taken it), the
  // run then stored halted on a 🔵 (12:00:11Z).
  const pendingAK1 = async ($: Engine, on: On) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    return w
  }
  const AT_AK1 = Date.parse('2026-10-01T12:00:11Z')
  // The text's reply, BL-1's status, the kicks through the skill, the halt, the clear-kick-skipped lines' bars, the
  // clear-kick lines and the time, after `act` at the pending kick's halt; and the same before it.
  const pendedAK1 = async ($: Engine, on: On, act: () => Promise<unknown>) => {
    const w = await pendingAK1($, on)
    const skills = w.seen.skills.length
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, linesA(w, 'clear-kick-skipped').length, Number(await w.clock.now())]
    const said = await act().then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    return [before, [said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, loopB(w).halted ?? null, linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null),
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]]
  }

  test("PUB P10 S10ak-1 sdk text with a kick pending: the SDK host's text that answers BL-1 at a halt while phase 1's kick is pending clears the halt and goes on as sent, with no kick, one clear-kick-skipped line naming kick-pending and no clear-kick line", async ($, on) => {
    expect(await pendedAK1($, on, () => sdkAI2a($, 'deep blue'))).toEqual([
      ['open', HALTED_B, 0, AT_AK1], ['{"text":"deep blue"}', 'answered', 0, null, ['kick-pending'], 0, AT_AK1],
    ])
  })

  test("PUB P10 S10ak-1 message with a kick pending: the operator's message that answers BL-1 at a halt while phase 1's kick is pending clears the halt and goes on as typed, with no kick, one clear-kick-skipped line naming kick-pending and no clear-kick line", async ($, on) => {
    expect(await pendedAK1($, on, () => typedAH2a($, 'deep blue'))).toEqual([
      ['open', HALTED_B, 0, AT_AK1], ['{"text":"deep blue"}', 'answered', 0, null, ['kick-pending'], 0, AT_AK1],
    ])
  })

  // The operator's message at a halt (R:7021-7035): S10aj-2's `sdk note at a halt`'s scene, typed. The message answers BL-1
  // and unparks nothing, so it clears the halt and its words ride the kick as the operator's note (L-130).
  test("PUB P10 S10ak-1 message note at a halt: the operator's message at a halted run that answers BL-1 and unparks no row clears the halt and kicks once, its words riding the kick as the operator's note", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).halted, rowB(w, 1).status, itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual([HALTED_B, 'in-progress', 'open', AT_AK1])
    const skills = w.seen.skills.length
    const said = await typedAH2a($, 'deep blue').then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    const kick = String(w.seen.skills.at(-1) ?? '')
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, kick.endsWith('Note from the operator: deep blue'), loopB(w).halted ?? null,
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([RESUMED_AH2A, 'answered', 1, true, null, 1, AT_AK1])
  })

  // The goal's field at a halt behind a running main turn (`answerKick`, R:4320-4337): the kick is skipped, so the toast
  // names no phase going on (L-179: `; phase <n> goes on` only where the press kicked it).
  test("PUB P10 S10ak-1 goal field behind a turn: Enter in the goal's field at a halt while the main turn runs clears the halt with no kick and one clear-kick-skipped line naming turn-running, and its toast never says the phase goes on", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    const drawn = [(await ui.find({ key: 'ans-BL-1' })) !== undefined, loopB(w).halted ?? null, Number(await w.clock.now())]
    const shown = await enterT(w, ui, 'ans-BL-1', 'deep blue')
    const got = [shown.map(text => String(text).includes('goes on')), itemB(w, 'BL-1').status, kicksB(w) - kicks, loopB(w).halted ?? null,
      linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null), Number(await w.clock.now())]
    await ui.unmount()
    expect([drawn, got]).toEqual([[true, HALTED_B, AT_AI2A], [[false], 'answered', 0, null, ['turn-running'], AT_AI2A]])
  })

  // The kick's skill args after a cleared halt (`clearedKick`, R:5139-5146): a note that is the answer's own words is not
  // said again (L-131).
  test("PUB P10 S10ak-1 message note is the answer: a message typed at a halt in BL-1's answer's own words clears the halt and kicks once, the kick ending with that answer and saying its words once", async ($, on) => {
    const { w } = worldAH2a(on)
    await haltsAD2($, w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).halted ?? null, itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual([HALTED_B, 'answered', AT_AI2A])
    const skills = w.seen.skills.length
    const said = await typedAH2a($, 'deep blue').then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
    await w.clock.settle()
    const kick = String(w.seen.skills.at(-1) ?? '')
    expect([said, w.seen.skills.length - skills, kick.endsWith(': BL-1: deep blue'), kick.split('deep blue').length - 1, loopB(w).halted ?? null,
      Number(await w.clock.now())]).toEqual([RESUMED_AH2A, 1, true, 1, null, AT_AI2A])
  })

  // The completing go's refused write (`finish`, R:5248, to `unwritten`, R:1626-1630): the halt carries its caller's
  // changes, so the index reads COMPLETE and `/ate status` counts every phase; the decision, the disarm and the 🟢 do not
  // stand (DECISIONS line 318 (3)(a)).
  test("PUB P10 S10ak-1 completion unrecorded at COMPLETE: a message that answers the last item with every phase complete, the completion's record write refused, halts the run naming the refusal with its index COMPLETE, as /ate status shows it", async ($, on) => {
    const f = { on: false }
    const w = doneAJ2(on, f, v => itemB(v, 'BL-1').status !== 'open')
    await lastAJ2($, w)
    const before = [loopB(w).baseline, (await ateA($, 'status')).text!.split('\n')[0], Number(await w.clock.now())]
    f.on = true
    await $.prompt.submit({ text: 'hello', origin: { kind: 'composer' }, wait: false }).catch(() => null)
    await w.clock.settle()
    f.on = false
    const status = await ateA($, 'status').then(reply => String(reply.text), () => 'threw')
    expect([before, String(loopB(w).halted).startsWith(UNRECORDED_AJ2), loopB(w).armed, loopB(w).baseline, status.split('\n')[0], Number(await w.clock.now())]).toEqual([
      [0, '**ATE · 🔵 needs you · RUN · phase 0: Step 0**', AT_AJ2], true, true, 'COMPLETE', '**ATE · 🛑 halted · RUN · 1/1 done**', AT_AJ2,
    ])
  })

  // Slice S10ak-2 (part 4's fix round, try 4; DECISIONS line 318 (6)(b)): the census of region A, the go's callers on a
  // prompt; each whole-kit survivor pinned as the tip does it, each stop timed by the world's clock.
  // The SDK host's text with no run stored (R:6919-6923, R:6961-6963): nothing to resume or answer, so each goes on as sent.
  const AT_AK2 = Date.parse('2026-10-01T12:00:00Z')
  const sentAK2 = ($: Engine, text: string) => sdkAI2a($, text).then(reply => JSON.stringify(reply ?? null).slice(0, 60), () => 'threw')
  test("PUB P10 S10ak-2 sdk texts with no run: with no run stored, the SDK host's resume, approve and other text each go on to the session as sent", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await $.session.start(START)
    await w.clock.settle()
    expect([w.store.get(`loop:${ROOT}`) ?? null, Number(await w.clock.now())]).toEqual([null, AT_AK2])
    const said = [await sentAK2($, 'resume'), await sentAK2($, 'approve'), await sentAK2($, 'hello')]
    await w.clock.settle()
    expect([said, w.store.get(`loop:${ROOT}`) ?? null, Number(await w.clock.now())]).toEqual([
      ['{"text":"resume"}', '{"text":"approve"}', '{"text":"hello"}'], null, AT_AK2,
    ])
  })

  // The SDK host's resume at a waiting run (R:6921-6923, R:6961): no halt to clear, and a resume is no answer, so it goes on
  // as sent, the run still waiting on BL-1 (the host's resume, unlike a typed one, is never dropped with the wait's words).
  test("PUB P10 S10ak-2 sdk resume at a wait: the SDK host's resume at a run waiting on BL-1 goes on to the session as sent, BL-1 open and the run still waiting, with no answer-too-late line and no kick", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    const skills = w.seen.skills.length
    const said = await sentAK2($, 'resume')
    await w.clock.settle()
    expect([before, [said, itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', linesA(w, 'answer-too-late').length,
      linesA(w, 'item-answered').length, w.seen.skills.length - skills, Number(await w.clock.now())]]).toEqual([
      ['open', null, true, AT_AI2A], ['{"text":"resume"}', 'open', null, true, 0, 0, 0, AT_AI2A],
    ])
  })

  // The SDK host's text at a waiting run that this session may not answer for (R:6963): a run not armed, or one another
  // session holds on a live lease. `change` makes the stored run so; the text answers no item and goes on as sent.
  const otherAK2 = async ($: Engine, on: On, change: (loop: Record<string, any>, now: number) => Record<string, any>) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    w.store.set(`loop:${ROOT}`, JSON.stringify(change(loopB(w), Number(await w.clock.now()))))
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    const skills = w.seen.skills.length
    const said = await sentAK2($, 'deep blue')
    await w.clock.settle()
    return [before, [said, itemB(w, 'BL-1').status, linesA(w, 'item-answered').length, w.seen.skills.length - skills, Number(await w.clock.now())]]
  }
  const OTHER_AK2 = [['open', true, AT_AI2A], ['{"text":"deep blue"}', 'open', 0, 0, AT_AI2A]]

  test("PUB P10 S10ak-2 sdk text at a run not armed: the SDK host's text at a stored run that waits on BL-1 but is not armed answers no item and goes on to the session as sent", async ($, on) => {
    expect(await otherAK2($, on, loop => ({ ...loop, armed: false }))).toEqual(OTHER_AK2)
  })

  // Restated for S13s (C51; L-240): the text goes on with the line naming the holder below it. Its name is kept, since
  // L-219's Covered by holds it.
  // Rewritten for S13ap (2026-11-20): the line names what ATE's tools take there (V13-631).
  test("PUB P10 S10ak-2 sdk text held by another: the SDK host's text at a run waiting on BL-1 that another session holds on a live lease answers no item and goes on to the session as sent", async ($, on) => {
    const line = "ATE: session other-se holds the run RUN here (phase 1 of 2); this session does not drive it, and ATE's tools take only the operator's answer to an item, said in the chat, and a setting's change, which ATE keeps for the session that holds the run; everything else is refused here. An edit here to a file the run guards halts that run as a tamper."
    expect(await otherAK2($, on, (loop, now) => ({ ...loop, owner: 'other-sess', beat: now }))).toEqual([['open', true, AT_AI2A], [JSON.stringify({ text: `deep blue\n\n${line}` }).slice(0, 60), 'open', 0, 0, AT_AI2A]])
  })

  // Slice S10ak-2-2 (the census of region A, its plants 71 to 140, with S10ak-2's whole kits left over): each whole-kit
  // survivor pinned as the tip does it, each stop timed by the world's clock. `sawAK22` acts, then gives the reply, the
  // heads of the kicks' skill args, BL-1's status, the halt, whether the run waits, the toasts, the new lines of the
  // answer's events (each as `event@via`, with `=answer` on an operator line) and the time.
  const LINES_AK22 = ['answer-too-late', 'operator', 'clear-kick', 'clear-kick-skipped', 'hook-failed']
  const sawAK22 = async (w: ReturnType<typeof world>, act: () => Promise<unknown>) => {
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const skills = w.seen.skills.length
    const toasts = w.seen.toasts.length
    const said = await act().then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    const added = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => JSON.parse(l) as Record<string, unknown>)
      .filter(l => LINES_AK22.includes(String(l.event)))
    return [said, w.seen.skills.slice(skills).map(s => s.split(': ')[0]), itemB(w, 'BL-1').status, loopB(w).halted ?? null,
      typeof loopB(w).waiting === 'string', w.seen.toasts.slice(toasts),
      added.map(l => `${String(l.event)}@${String(l.via ?? '')}${l.answer === undefined ? '' : `=${String(l.answer)}`}`), Number(await w.clock.now())]
  }
  const HOST_AK22 = "the session's SDK host"
  const CLEARED_AK22 = '{"drop":"ATE: the halt is cleared; the ate-phase skill goes on with the phase and carries any answer or note you sent."}'
  const WORDS_AK22 = '{"drop":"ATE: 🔵 waiting on you: BL-1 (phase 0 waits on them); type your answer"}'

  // The SDK host's answer at a waiting run (R:6966-6971): no halt to clear, so no answer-too-late line; the wait ends and
  // the kick names the SDK host.
  test("PUB P10 S10ak-2 sdk answer at a wait: the SDK host's text that answers BL-1 at a run waiting on it ends the wait and kicks once through the skill, the kick and its clear-kick line naming the SDK host, with no answer-too-late line", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => sdkAI2a($, 'deep blue'))]).toEqual([
      ['open', true, AT_AI2A],
      [JSON.stringify({ drop: ENDED_AM3 }), [`Sent on the operator's answer (${HOST_AK22})`], 'answered', null, false, [], [`clear-kick@${HOST_AK22}`], AT_AI2A],
    ])
  })

  // The SDK host's answer at a 🔵 halt (R:6966-6968): the halt's clear and its kick each name the SDK host.
  test("PUB P10 S10ak-2 sdk answer at a halt: the SDK host's text that answers BL-1 at a halt clears it and kicks once through the skill, its operator line a clear, and its operator line, kick and clear-kick line each naming the SDK host", async ($, on) => {
    const { w } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => sdkAI2a($, 'deep blue'))]).toEqual([
      ['open', HALTED_B, AT_AI2A],
      [CLEARED_AK22, [`Sent on the operator's resume (${HOST_AK22})`], 'answered', null, false, [], [`operator@${HOST_AK22}=clear`, `clear-kick@${HOST_AK22}`], AT_AI2A],
    ])
  })

  // The same answer while phase 1's kick is pending (R:6966-6968): no kick to send, so the text goes on as sent, its lines
  // naming the SDK host, and the hook never fails.
  test("PUB P10 S10ak-2 sdk answer with a kick pending: the SDK host's text that answers BL-1 at a halt while phase 1's kick is pending goes on as sent, its operator line a clear and its clear-kick-skipped line each naming the SDK host, with no hook-failed line", async ($, on) => {
    const w = await pendingAK1($, on)
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => sdkAI2a($, 'deep blue'))]).toEqual([
      ['open', HALTED_B, AT_AK1],
      ['{"text":"deep blue"}', [], 'answered', null, false, [], [`operator@${HOST_AK22}=clear`, `clear-kick-skipped@${HOST_AK22}`], AT_AK1],
    ])
  })

  // The SDK host's text that answers nothing at a waiting run (R:6965, R:6969): a credential takes only done or skip.
  test("PUB P10 S10ak-2 sdk text at a credential wait: the SDK host's text that answers nothing at a run waiting on a credential goes on as sent, BL-1 open and the run still waiting, with no kick and no hook-failed line", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'credential', text: 'the API key for the store' })
    await endsA($, w, 'This needs the key (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => sdkAI2a($, 'hello'))]).toEqual([
      ['open', true, AT_AI2A],
      [JSON.stringify({ text: `hello\n\n${OPEN_C04('BL-1 (credential)')}` }), [], 'open', null, true, [], [], AT_AI2A],
    ])
  })

  // A typed resume at a waiting run (R:6987-6990, R:7003-7004): dropped with the wait's words, shown by no toast; at a run
  // this session may not drive (not armed, or held by another session on a live lease) it goes on as typed.
  const resumedAK22 = async ($: Engine, on: On, change: (loop: Record<string, any>, now: number) => Record<string, any>) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    w.store.set(`loop:${ROOT}`, JSON.stringify(change(loopB(w), Number(await w.clock.now()))))
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    return [before, await sawAK22(w, () => typedAH2a($, 'resume'))]
  }

  test("PUB P10 S10ak-2 typed resume at a wait: a typed resume at a run waiting on BL-1 is dropped with the wait's words and shows no toast, BL-1 open and the run still waiting", async ($, on) => {
    expect(await resumedAK22($, on, loop => loop)).toEqual([['open', true, AT_AI2A], [WORDS_AK22, [], 'open', null, true, [], [], AT_AI2A]])
  })

  test("PUB P10 S10ak-2 typed resume at a run not armed: a typed resume at a stored run that waits on BL-1 but is not armed is dropped with ATE's line that no run is armed here, and nothing reaches the session", async ($, on) => {
    expect(await resumedAK22($, on, loop => ({ ...loop, armed: false }))).toEqual([['open', true, AT_AI2A], [JSON.stringify({ drop: 'ATE: no run is armed here; there is nothing to resume. To start one: /ate run RUN.' }), [], 'open', null, true, [], [], AT_AI2A]])
  })

  test("PUB P10 S10ak-2 typed resume held by another: a typed resume at a run waiting on BL-1 that another session holds on a live lease is dropped with ATE's line that another session holds this run, and nothing reaches the session", async ($, on) => {
    expect(await resumedAK22($, on, (loop, now) => ({ ...loop, owner: 'other-sess', beat: now }))).toEqual([['open', true, AT_AI2A], [JSON.stringify({ drop: 'ATE: another session holds this run; act there.' }), [], 'open', null, true, [], [], AT_AI2A]])
  })
  // Slice S10ak-2-3 (the census of region A, its last 70 plants, with S10ak-2-2's whole kits left over): each whole-kit
  // survivor pinned as the tip does it, each stop timed by the world's clock, through `sawAK22`'s reading.
  const TYPED_AK23 = 'a typed reply in the terminal'
  const AT_AK23 = Date.parse('2026-10-01T12:00:10Z')

  // A typed resume with no run stored (R:6993-6994, R:7003, R:7021, R:7038): nothing to clear or answer, so it is dropped
  // with ATE's line that no run is armed here (C44, Phase 13 slice S13c-4).
  test("PUB P10 S10ak-2 typed resume with no run: with no run stored, a typed resume is dropped with ATE's line that no run is armed here, and nothing reaches the session", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await $.session.start(START)
    await w.clock.settle()
    expect([w.store.get(`loop:${ROOT}`) ?? null, Number(await w.clock.now())]).toEqual([null, AT_AK2])
    const said = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    expect([said, w.store.get(`loop:${ROOT}`) ?? null, Number(await w.clock.now())]).toEqual([JSON.stringify({ drop: 'ATE: no run is armed here; there is nothing to resume.' }), null, AT_AK2])
  })

  // A typed resume at a ⏸️ (R:6994): an approval stop is answered by approve or deny alone, so the resume is dropped with
  // ATE's line naming them (C44, Phase 13 slice S13c-4).
  test("PUB P10 S10ak-2 typed resume at an approval stop: a typed resume at a ⏸️ is dropped with ATE's line naming approve and deny, the halt and its gate kept, with no operator line and no kick", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'approve the dependency', gate: 'approval', lastBanner: '⏸️ APPROVAL STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [loopB(w).halted ?? null, loopB(w).gate ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, 'resume')), loopB(w).gate ?? null]).toEqual([
      ['approve the dependency', 'approval', AT_AI2A],
      [JSON.stringify({ drop: 'ATE: ⏸️ the run is at an approval stop; type approve or deny.' }), [], 'open', 'approve the dependency', false, [], [], AT_AI2A], 'approval',
    ])
  })

  // A typed slash command at a waiting run (R:7022): a slash command is no answer, so BL-1 stays open and the run waits.
  test("PUB P10 S10ak-2 typed slash command at a wait: a typed slash command at a run waiting on BL-1 goes on as typed and answers nothing, BL-1 open and the run still waiting, with no kick", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, '/help'))]).toEqual([
      ['open', true, AT_AI2A],
      ['{"text":"/help"}', [], 'open', null, true, [], [], AT_AI2A],
    ])
  })

  // A typed answer at a waiting run (R:7025, R:7028-7032): no halt to clear, so no answer-too-late line; the wait ends and
  // the kick names the terminal.
  test("PUB P10 S10ak-2 typed answer at a wait: a typed message that answers BL-1 at a run waiting on it ends the wait and kicks once through the skill, the kick and its clear-kick line naming the terminal, with no answer-too-late line", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, 'deep blue'))]).toEqual([
      ['open', true, AT_AI2A],
      [JSON.stringify({ drop: ENDED_AM3 }), [`Sent on the operator's answer (${TYPED_AK23})`], 'answered', null, false, [], [`clear-kick@${TYPED_AK23}`], AT_AI2A],
    ])
  })

  // Slice S10am-3 (V10-800): a wait's end clears no halt, so the message that ends it is dropped with a note of the wait's
  // own at both writers (the SDK host's, R:7177; the session's, R:7238), and the halt's kicks keep R:184's note.
  // `waitNoteAM3` stops at the wait, then sends, and gives the reply's drop, the kicks sent, whether the last kick
  // carries the answer, BL-1's status, whether the run still waits and the time.
  const ENDED_AM3 = 'ATE: the wait is over; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
  const waitNoteAM3 = async ($: Engine, w: ReturnType<typeof world>, send: () => Promise<unknown>) => {
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', loopB(w).halted ?? null, Number(await w.clock.now())]).toEqual(['open', true, null, AT_AI2A])
    const skills = w.seen.skills.length
    const reply = (await send()) as { drop?: unknown } | undefined
    await w.clock.settle()
    return [reply?.drop ?? null, w.seen.skills.length - skills, (w.seen.skills.at(-1) ?? '').includes('deep blue'), itemB(w, 'BL-1').status,
      typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
  }
  test("PUB P10 S10am-3 wait note sdk: the SDK host's text that answers BL-1 at a run waiting on it, with no halt to clear, is dropped with the wait's own note, never the halt's, and its one kick carries the answer", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await waitNoteAM3($, w, () => sdkAI2a($, 'deep blue'))).toEqual([ENDED_AM3, 1, true, 'answered', false, AT_AI2A])
  })
  test("PUB P10 S10am-3 wait note session: a typed message that answers BL-1 at a run waiting on it, with no halt to clear, is dropped with the wait's own note, never the halt's, and its one kick carries the answer", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await waitNoteAM3($, w, () => typedAH2a($, 'deep blue'))).toEqual([ENDED_AM3, 1, true, 'answered', false, AT_AI2A])
  })

  // A typed answer at a 🔵 halt (R:7025-7027): the halt's clear and its kick each name the terminal.
  test("PUB P10 S10ak-2 typed answer at a halt: a typed message that answers BL-1 at a 🔵 halt clears it and kicks once through the skill, its operator line a clear, and its operator line, kick and clear-kick line each naming the terminal", async ($, on) => {
    const { w } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, 'deep blue'))]).toEqual([
      ['open', HALTED_B, AT_AI2A],
      [CLEARED_AK22, [`Sent on the operator's resume (${TYPED_AK23})`], 'answered', null, false, [], [`operator@${TYPED_AK23}=clear`, `clear-kick@${TYPED_AK23}`], AT_AI2A],
    ])
  })

  // The same answer while phase 1's kick is pending (R:7025-7027): no kick to send, so the message goes on as typed, its lines
  // naming the terminal, and the hook never fails.
  test("PUB P10 S10ak-2 typed answer with a kick pending: a typed message that answers BL-1 at a halt while phase 1's kick is pending goes on as typed, its operator line a clear and its clear-kick-skipped line each naming the terminal, with no hook-failed line", async ($, on) => {
    const w = await pendingAK1($, on)
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, 'deep blue'))]).toEqual([
      ['open', HALTED_B, AT_AK1],
      ['{"text":"deep blue"}', [], 'answered', null, false, [], [`operator@${TYPED_AK23}=clear`, `clear-kick-skipped@${TYPED_AK23}`], AT_AK1],
    ])
  })

  // A typed message that answers nothing at a waiting run (R:7023, R:7028): a credential takes only done or skip.
  test("PUB P10 S10ak-2 typed text at a credential wait: a typed message that answers nothing at a run waiting on a credential goes on as typed, BL-1 open and the run still waiting, with no kick and no hook-failed line", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'credential', text: 'the API key for the store' })
    await endsA($, w, 'This needs the key (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => typedAH2a($, 'hello'))]).toEqual([
      ['open', true, AT_AI2A],
      [JSON.stringify({ text: `hello\n\n${OPEN_C04('BL-1 (credential)')}` }), [], 'open', null, true, [], [], AT_AI2A],
    ])
  })

  // A typed message that names one of the run's validators (R:7038): only a task's notice is read for a validator's.
  test("PUB P10 S10ak-2 typed text naming a validator: a typed message at a running run that names one of its validators goes on to the session as typed, with no notification-consumed line", async ($, on) => {
    const { w } = worldAH2a(on)
    await armA($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), validators: ['val-ak23'] }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [loopB(w).validators, linesA(w, 'notification-consumed').length, Number(await w.clock.now())]
    const said = await typedAH2a($, 'what did val-ak23 find?').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    expect([before, [said, linesA(w, 'notification-consumed').length, Number(await w.clock.now())]]).toEqual([
      [['val-ak23'], 0, AT_AK23],
      ['{"text":"what did val-ak23 find?"}', 0, AT_AK23],
    ])
  })

  // Slice S10ak-3 (the census of region B, the go's answer path, its first 70 plants): each whole-kit survivor pinned as the
  // tip does it, each stop timed by the world's clock. A box answer goes at once, through
  // the go (`answerKick`, R:4320-4337); `sawAK22` gives its reading.
  // The same answer made in the box (Phase 17 slice G, DECISIONS 622 (1)): the toasts it shows, each its own line.
  const boxAK3 = (...toasts: string[]) => JSON.stringify(toasts)
  const GOES_AK3 = `${RUNNING_S} · RUN: BL-1 answered "deep blue"; phase 0 goes on`

  // At a waiting run (R:4324, R:4331-4334): no halt to clear, so no answer-too-late line; the wait ends and its kick and
  // clear-kick line name the typed command.
  test("PUB P10 S10ak-3 box answer at a wait: a box answer of BL-1 at a run waiting on it ends the wait and kicks once through the skill, the kick and its clear-kick line naming the answer field, with no answer-too-late line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => boxE($, w, 'answer BL-1 deep blue'))]).toEqual([
      ['open', true, AT_AI2A],
      [boxAK3(GOES_AK3), [`Sent on the operator's answer (${FIELD_T})`], 'answered', null, false, [GOES_AK3], [`clear-kick@${FIELD_T}`], AT_AI2A],
    ])
  })

  // At a 🔵 halt (R:4324, R:4326-4330): the halt's clear, its kick and its clear-kick line each name the typed command.
  test("PUB P10 S10ak-3 box answer at a halt: a box answer of BL-1 at a 🔵 halt clears it and kicks once through the skill, its operator line a clear, and its operator line, kick and clear-kick line each naming the answer field", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, Number(await w.clock.now())]
    expect([before, await sawAK22(w, () => boxE($, w, 'answer BL-1 deep blue'))]).toEqual([
      ['open', HALTED_B, AT_AI2A],
      [boxAK3(GOES_AK3), [`Sent on the operator's resume (${FIELD_T})`], 'answered', null, false, [GOES_AK3], [`operator@${FIELD_T}=clear`, `clear-kick@${FIELD_T}`], AT_AI2A],
    ])
  })

  test("PUB P15: O6 a box answer at a halt whose kick's start cannot be recorded: the run halts, and the toasts say so and why, not that phase 0 runs next", async ($, on) => {
    let refuse = false
    const w = world(beforeAA(on, 'fs.write', e => {
      if (refuse && /[\\/]run[\\/][^\\/]+\.json$/.test(String(e.path)) && String(e.text).includes('in-progress')) throw new Error('EIO: the record write is refused')
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    refuse = true
    const text = (await boxE($, w, 'answer BL-1 deep blue')).join('\n')
    refuse = false
    const halted = String(loopB(w).halted)
    expect([halted.includes("the run's record could not be written"), text]).toEqual([true, `🛑 halted · RUN phase 0: ${halted}\n🛑 halted · RUN: BL-1 answered "deep blue"`])
  })

  test("PUB P15: O6b a Done press on a credential at a halt whose kick's start cannot be recorded: the run halts, and the press's toast carries the halt's mark, with no tail that the phase goes on", async ($, on) => {
    let refuse = false
    const w = world(beforeAA(on, 'fs.write', e => {
      if (refuse && /[\\/]run[\\/][^\\/]+\.json$/.test(String(e.path)) && String(e.text).includes('in-progress')) throw new Error('EIO: the record write is refused')
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'credential', text: 'the API key for the store' })
    await endsA($, w, 'This needs the key (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    const ui = await bandC($)
    await ui.press({ key: 'tab:backlog' })
    refuse = true
    const shown = await pressAA(w, ui, 'answer:BL-1:done')
    refuse = false
    await ui.unmount()
    const halted = String(loopB(w).halted)
    // The halt's own toast, then the press's: the halt's mark, and no tail that phase 0 goes on.
    expect([halted.includes("the run's record could not be written"), itemB(w, 'BL-1').status, shown]).toEqual([
      true, 'answered', [`🛑 halted · RUN phase 0: ${halted}`, '🛑 halted · RUN: BL-1 answered "done"'],
    ])
  })

  // A read's place counted from a named earlier call (DECISIONS line 401), where no state at the read names it alone: under
  // Claude Code 2.1.326 no stack names a store read's caller, so `placeAK` answers 0 at each read of the run until `since`
  // holds at one, then 1 at that read, 2 at the next, and so on; any other key answers 0. `lineAK` holds once the events
  // file takes a line of `event` (with `id`, where given) past the lines it held at its first call.
  const placeAK = (since: () => boolean) => {
    let reads = 0
    return (key: string) => (key !== `loop:${ROOT}` || (reads === 0 && !since()) ? 0 : ++reads)
  }
  const lineAK = (w: ReturnType<typeof world>, event: string, id?: string) => {
    let from = -1
    return () => {
      const lines = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '')
      if (from < 0) from = lines.length
      return lines.slice(from).some(l => {
        const line = JSON.parse(l) as Record<string, unknown>
        return line.event === event && (id === undefined || line.id === id)
      })
    }
  }

  // At a running run whose stored run is gone when the go reads it (R:4321, R:4324, R:4331): as when a disarm lands between
  // the answer's step and the go. The go finds no run, so it clears and kicks nothing, and the reply says the run goes on.
  // The run is taken out at the go's first read of the run, once: the 2nd read after BL-1's `item-answered` line (the
  // answer's own read of the run comes first).
  test("PUB P10 S10ak-3 run gone at the go: a box answer of BL-1 at a running run whose stored run is gone when the go reads it shows the toast that BL-1 is answered, with no kick and none of the answer's lines", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const gone = { on: false, reads: 0 }
    const place = placeAK(lineAK(w, 'item-answered', 'BL-1'))
    w.ctl.storeDown = (key: string) => {
      if (gone.on && place(key) === 2) {
        gone.reads += 1
        w.store.delete(`loop:${ROOT}`)
      }
      return false
    }
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', rowB(w, 0).status, Number(await w.clock.now())]
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    gone.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    gone.on = false
    await w.clock.settle()
    const added = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => String((JSON.parse(l) as Record<string, unknown>).event))
      .filter(name => LINES_AK22.includes(name))
    expect([before, [said, gone.reads, w.store.get(`loop:${ROOT}`) ?? null, itemB(w, 'BL-1').status, kicksB(w) - kicks, added, Number(await w.clock.now())]]).toEqual([
      ['open', null, false, 'parked', AT_AK1],
      [boxAK3(`${RUNNING_S} · RUN: BL-1 answered "deep blue"`), 1, null, 'answered', 0, [], AT_AK1],
    ])
  })

  // At a running run, neither halted nor waiting (R:4324, R:4331): the go reads the run once, finds no halt to clear and no
  // wait to end, and reads it no more, so a refused later read of the run inside the go (as a wait's own read would be,
  // R:5169) never comes. Each read from the go's first (the 2nd after BL-1's `item-answered` line) to the answer's end is
  // counted, its first let through: a later read turns the test red at the tip, never green by chance.
  // Restated over the box's own path (Phase 17 slice G's turn 12; DECISIONS 561, 627 (1)): the field's Enter reads the
  // run, after BL-1's `item-answered` line, 1st in `answerCommand` (`R:` 7660), 2nd in the go (`answerKick`), once, 3rd in
  // the toast's `pressShown`, then in the band's redraws (a probe copy named each read's callers; the evidence's Part 12).
  // Every read after the go's is refused: the answer stays recorded and the go's decision stands (no halt, no kick, none of
  // the answer's lines), and the press's toast says the answer may have been taken and where to look.
  test("PUB P10 S10ak-3 no wait at a running run: a box answer of BL-1 at a running run, neither halted nor waiting, whose reads of the stored run after the go's first are refused, leaves BL-1 answered with no halt, no kick and none of the answer's lines, and its toast says the answer may have been taken and where to look", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const go = { on: false, reads: 0 }
    const place = placeAK(lineAK(w, 'item-answered', 'BL-1'))
    w.ctl.storeDown = (key: string) => {
      if (!go.on || place(key) < 2) return false
      go.reads += 1
      return go.reads > 1
    }
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', rowB(w, 0).status, Number(await w.clock.now())]
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    go.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    go.on = false
    await w.clock.settle()
    const added = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => String((JSON.parse(l) as Record<string, unknown>).event))
      .filter(name => LINES_AK22.includes(name))
    expect([before, [said, go.reads > 1, loopB(w).halted ?? null, itemB(w, 'BL-1').status, kicksB(w) - kicks, added, Number(await w.clock.now())]]).toEqual([
      ['open', null, false, 'parked', AT_AK1],
      [boxAK3('BL-1 may have been answered, but ATE could not finish the press (no implementation for store.get): the band shows the item; look there before answering again'),
        true, null, 'answered', 0, [], AT_AK1],
    ])
  })

  // Slice S10ak-3-2 (the census of region B, its 71st to 140th plants): each whole-kit survivor that changes what a user or
  // the run sees pinned as the tip does it, each stop timed by the world's clock.
  const AT_AK32 = Date.parse('2026-10-01T12:00:00Z')

  // A held wait step whose run halts between its why and its go (R:4427-4432): the go is given no rows for a wait step, so
  // it never clears a halt that landed meanwhile, and no kick goes. The halt is laid at the go's own read of the run,
  // counted: the 2nd read once the step is taken off the stored run (the take's own read comes first), so a moved read
  // turns the test red at the tip.
  test("PUB P10 S10ak-3 wait step at a halt: a held wait step whose run halts just before its go leaves the halt as it is, its row pending, with no kick and none of a clear's lines, the step gone from the stored run", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    const answered = await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(DASH.FOOTER_MS - 1_000)
    await w.clock.settle()
    const held = loopB(w).heldStart ?? null
    const before = [typeof loopB(w).waiting === 'string', loopB(w).halted ?? null, held === null ? null : [held.kind, held.rows, held.due], rowB(w, 0).status, kicksB(w) - kicks, Number(await w.clock.now())]
    const go = { reads: 0 }
    const place = placeAK(() => (loopB(w).heldStart ?? null) === null)
    w.ctl.storeDown = (key: string) => {
      if (place(key) !== 2) return false
      go.reads += 1
      if (go.reads === 1) w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, waiting: null, gate: null }))
      return false
    }
    await w.clock.advance(1_500)
    await w.clock.settle()
    const lines = linesA(w, 'operator').length + linesA(w, 'clear-kick').length
    expect([answered, before, [go.reads, loopB(w).halted ?? null, rowB(w, 0).status, kicksB(w) - kicks, loopB(w).heldStart ?? null, lines, Number(await w.clock.now())]]).toEqual([
      `**ATE · BL-1 answered "deep blue"**\n\nPhase 0 starts after the footer's minute; its Undo takes the answer back until then.`,
      [true, null, ['wait', [0], AT_AK32 + DASH.FOOTER_MS + 2_000], 'pending', 0, AT_AK32 + DASH.FOOTER_MS + 1_000],
      [1, HALTED_B, 'pending', 0, null, 0, AT_AK32 + DASH.FOOTER_MS + 2_500],
    ])
  })

  // The tool's answer naming one of the item's options (R:4568-4569): its record keeps that it is an option, so the
  // footer's line, once the answer is taken back, reads the option's name, not the operator's own words.
  test("PUB P10 S10ak-3 undo of an option: the tool's undo in the minute of its answer naming one of the item's options leaves the footer's line reading that option's name, never the operator's own words", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none', CATEGORY_T), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, LAYOUT_T)
    const ui = await bandC($)
    const answered = await answerAD($, 'BL-1', 'nested')
    await w.clock.settle()
    const shown = [await footAD2b(ui), (loopB(w).heldAnswer ?? null)?.option ?? null, Number(await w.clock.now())]
    const reply = await undoAA($)
    await w.clock.settle()
    const undone = [reply, await footAD2b(ui), Number(await w.clock.now())]
    await ui.unmount()
    expect([answered, shown, undone]).toEqual([
      `**ATE · BL-1 answered "nested"**\n\nThe run goes on. The footer's Undo takes the answer back within the minute.`,
      [['✓ BL-1 answered "nested" · you asked  [ Undo ]', ['unanswer:BL-1']], true, AT_AK32],
      ['undone: BL-1 answered "nested"', ['↶ BL-1 answered "nested" · you asked · undone', []], AT_AK32],
    ])
  })

  // The tool's answer at a running run whose stored run is gone at the read just after the answer's step (R:4566, R:4569):
  // as when a disarm lands between them. No step is held and the go finds no run, so the reply says the run goes on. The
  // run is taken out at the answer's own read of the run once BL-1 is answered: the 1st read after BL-1's `item-answered`
  // line, which comes after every read of the answer's step and before the held step's and the go's; counted.
  test("PUB P10 S10ak-3 tool answer, run gone: the tool's answer of BL-1 at a running run whose stored run is gone just after the answer's step replies that BL-1 is answered and the run goes on, with no kick and none of the answer's lines", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const at = { on: false, gone: 0 }
    const place = placeAK(lineAK(w, 'item-answered', 'BL-1'))
    w.ctl.storeDown = (key: string) => {
      if (!at.on || key !== `loop:${ROOT}` || at.gone > 0 || itemB(w, 'BL-1').status !== 'answered') return false
      if (place(key) !== 1) return false
      at.gone += 1
      w.store.delete(`loop:${ROOT}`)
      return false
    }
    const before = [itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', rowB(w, 0).status, Number(await w.clock.now())]
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    at.on = true
    const said = await answerAD($, 'BL-1', 'deep blue').then(reply => reply, () => 'threw')
    at.on = false
    await w.clock.settle()
    const added = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => String((JSON.parse(l) as Record<string, unknown>).event))
      .filter(name => LINES_AK22.includes(name))
    expect([before, [said, at.gone, w.store.get(`loop:${ROOT}`) ?? null, itemB(w, 'BL-1').status, kicksB(w) - kicks, added, Number(await w.clock.now())]]).toEqual([
      ['open', null, false, 'parked', AT_AK1],
      ['**ATE · BL-1 answered "deep blue"**\n\nThe run goes on.', 1, null, 'answered', 0, [], AT_AK1],
    ])
  })

  // The tool's answer at a running run that ends (as a completion leaves it: not armed, not halted) at the read just after
  // the answer's step (R:4566, R:4569): no step is held, so the run is read once more, by the go, and a refused other read
  // of it never comes. The run is ended at the same read as `tool answer, run gone`'s, counted; the read after it is the
  // go's, counted; each later read of the run is refused, and counted.
  test("PUB P10 S10ak-3 tool answer, run ended: the tool's answer of BL-1 at a running run that ends just after the answer's step reads the run once more, in the go, so a refused other read of it changes nothing: the reply says the run goes on, with no kick and no record held", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const at = { on: false, ended: 0, go: 0, refused: 0 }
    const place = placeAK(lineAK(w, 'item-answered', 'BL-1'))
    w.ctl.storeDown = (key: string) => {
      if (!at.on || key !== `loop:${ROOT}`) return false
      const n = place(key)
      if (at.ended === 0) {
        if (itemB(w, 'BL-1').status !== 'answered' || n !== 1) return false
        at.ended += 1
        w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, halted: null, waiting: null, gate: null }))
        return false
      }
      if (n === 2) {
        at.go += 1
        return false
      }
      at.refused += 1
      return true
    }
    const before = [itemB(w, 'BL-1').status, loopB(w).armed, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    const kicks = kicksB(w)
    at.on = true
    const said = await answerAD($, 'BL-1', 'deep blue').then(reply => reply, () => 'threw')
    at.on = false
    await w.clock.settle()
    expect([before, [said, at.ended, at.go, at.refused, loopB(w).armed, loopB(w).heldAnswer ?? null, itemB(w, 'BL-1').status, kicksB(w) - kicks, Number(await w.clock.now())]]).toEqual([
      ['open', true, null, false, AT_AK1],
      ['**ATE · BL-1 answered "deep blue"**\n\nThe run goes on.', 1, 1, 0, false, null, 'answered', 0, AT_AK1],
    ])
  })

  // Enter in a goal's field (R:4557, R:4559, R:4574): a goal answered in the operator's own field goes at once, so its toast
  // reads the step it did, never a held one; the press is caught, so a throw shows as such.
  test("PUB P10 S10ak-3 goal field toast: Enter in the field of a goal the run waits on answers it at once, ends the wait with one kick, and its toast says phase 0 goes on, the press never failing", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const kicks = kicksB(w)
    const ui = await bandC($)
    const drawn = [await fieldT(ui, 'ans-BL-1'), itemB(w, 'BL-1').status, loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    const shown = await enterT(w, ui, 'ans-BL-1', 'Jot').then(toasts => toasts, () => 'threw')
    await w.clock.settle()
    await ui.unmount()
    expect([drawn, [shown, itemB(w, 'BL-1').status, loopB(w).halted ?? null, loopB(w).waiting ?? null, kicksB(w) - kicks, linesA(w, 'hook-failed').length, Number(await w.clock.now())]]).toEqual([
      // Rewritten for S13b-7: the first field drawn carries the band's autoFocus (C11).
      [['Input', 'or type it in the chat', 'send', false, true], 'open', null, true, AT_AK32 + 1_000],
      [['🛠️ running · RUN: BL-1 answered "Jot"; phase 0 goes on'], 'answered', null, null, 1, 0, AT_AK32 + 1_000],
    ])
  })

  // Slice S10ak-3-3 (the census of region B, its 141st to 210th plants): each whole-kit survivor that changes what a user
  // or the run sees pinned as the tip does it, each stop timed by the world's clock. `linesAK33` gives the event log's
  // lines written since `count`, each with its bar and its answer.
  const linesAK33 = (w: ReturnType<typeof world>, count: number) => (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count)
    .map(l => JSON.parse(l) as Record<string, unknown>)
    .map(l => `${String(l.event)}${l.barred === undefined ? '' : `/${String(l.barred)}`}${l.answer === undefined ? '' : `=${String(l.answer)}`}`)

  // A held answer's reply (R:4576-4577): a choice answered by the tool off its recommendation in the minute of a held wait
  // step takes the step on (R:4376-4384), and its reply names the follow-up it opened before the step's words.
  test("PUB P10 S10ak-3 held choice follow-up: the tool's answer of a choice off its recommendation, in the minute of a held wait step it takes on, replies naming its opened follow-up before the held step's words", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none', CATEGORY_T), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, LAYOUT_T)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-2).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    const first = await answerAD($, 'BL-2', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(20_000)
    await w.clock.settle()
    const step = () => {
      const held = loopB(w).heldStart ?? null
      return held === null ? null : [held.kind, held.rows, held.due]
    }
    const before = [first, step(), itemB(w, 'BL-1').status, kicksB(w) - kicks, Number(await w.clock.now())]
    const said = await answerAD($, 'BL-1', 'flat').then(reply => reply, () => 'threw')
    await w.clock.settle()
    expect([before, [said, step(), itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', kicksB(w) - kicks, Number(await w.clock.now())]]).toEqual([
      [`**ATE · BL-2 answered "deep blue"**\n\nPhase 0 starts after the footer's minute; its Undo takes the answer back until then.`,
        ['wait', [0], AT_AK32 + 2_000 + DASH.FOOTER_MS], 'open', 0, AT_AK32 + 22_000],
      [`**ATE · BL-1 answered "flat"**\n\nFollow-up FU-1 opened. Phase 0 starts after the footer's minute; its Undo takes the answer back until then.`,
        ['wait', [0], AT_AK32 + 22_000 + DASH.FOOTER_MS], 'answered', true, 0, AT_AK32 + 22_000],
    ])
  })

  // Clear halt's press behind a running main turn (R:5097-5098): its kick is skipped (R:5152), so no kick is sent and
  // the press ends as it began, with no throw.
  test("PUB P10 S10ak-3 resume behind a turn, press caught: Resume pressed at a halt while the main turn runs clears the halt and the press ends with no throw, no kick sent, its operator line then one clear-kick-skipped line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const drawn = [(await ui.find({ key: 'resume' })) !== undefined, loopB(w).halted ?? null, Number(await w.clock.now())]
    const kicks = kicksB(w)
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    const pressed = await ui.press({ key: 'resume' }).then(() => 'ended', () => 'threw')
    await w.clock.settle()
    const got = [pressed, kicksB(w) - kicks, loopB(w).halted ?? null, linesAK33(w, count), Number(await w.clock.now())]
    await ui.unmount()
    expect([drawn, got]).toEqual([
      [true, HALTED_B, AT_AI2A],
      ['ended', 0, null, ['operator=clear', 'clear-kick-skipped/turn-running'], AT_AI2A],
    ])
  })

  // An Approve on an approval pane drawn before the run halted on a 🔵 (R:5094-5097): it answers the halt, so the
  // approval's words go on as typed, and Clear halt's kick is not sent, as only a Clear halt sends it.
  test("PUB P10 S10ak-3 approve at a halt: Approve pressed on the approval pane drawn before the run halted on a 🔵 clears the halt and passes the approval on, with no kick of the phase and no clear-kick line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await endsA($, w, 'May I deploy?\n⏸️ APPROVAL STOP')
    const ui = await $.ui.mount({
      plugin: 'ate', surface: 'terminal', component: 'Pane', requestId: 'ate-gate',
      props: { title: 'ATE approval', isFocused: false, bodyColumns: 60, placement: 'inline', scroll: { offset: 0, bodyRows: 6 }, view: {} },
    })
    const drawn = [(await ui.find({ key: 'approve' })) !== undefined, loopB(w).gate ?? null, loopB(w).halted ?? null, Number(await w.clock.now())]
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, gate: null, lastBanner: '🔵 HANDOFF STOP' }))
    const kicks = kicksB(w)
    const submits = w.seen.submits.length
    const skills = w.seen.skills.length
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const pressed = await ui.press({ key: 'approve' }).then(() => 'ended', () => 'threw')
    await w.clock.settle()
    const got = [pressed, kicksB(w) - kicks, w.seen.submits.slice(submits), w.seen.skills.slice(skills), loopB(w).halted ?? null, loopB(w).gate ?? null,
      linesAK33(w, count), Number(await w.clock.now())]
    await ui.unmount()
    expect([drawn, got]).toEqual([
      [true, 'approval', 'approval requested', AT_AK32 + 1_000],
      ['ended', 1, ['APPROVED by the operator (a button press in the ATE approval pane (terminal)). Proceed. Continue without asking.'], [], null, null,
        ['operator=approve', 'decision-made'], AT_AK32 + 1_000],
    ])
  })

  // A Resume on the band drawn at a 🔵 halt before the run reached an approval stop (R:5096): it clears the stop, and
  // Clear halt's kick is not sent at an approval stop, so the phase BL-1's answer unparked stays pending.
  test("PUB P10 S10ak-3 resume at an approval stop: Resume pressed on the band drawn at a 🔵 halt before the run reached an approval stop clears the stop with no kick, its phase left pending and no clear-kick line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const drawn = [(await ui.find({ key: 'resume' })) !== undefined, loopB(w).halted ?? null, rowB(w, 0).status, Number(await w.clock.now())]
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'approval requested', gate: 'approval', lastBanner: '⏸️ APPROVAL STOP', gateId: 'g2' }))
    const kicks = kicksB(w)
    const skills = w.seen.skills.length
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const pressed = await ui.press({ key: 'resume' }).then(() => 'ended', () => 'threw')
    await w.clock.settle()
    const got = [pressed, kicksB(w) - kicks, w.seen.skills.slice(skills), loopB(w).halted ?? null, loopB(w).gate ?? null, rowB(w, 0).status,
      linesAK33(w, count), Number(await w.clock.now())]
    await ui.unmount()
    expect([drawn, got]).toEqual([
      [true, HALTED_B, 'pending', AT_AI2A],
      ['ended', 0, [], null, null, 'pending', ['operator=clear'], AT_AI2A],
    ])
  })

  // Slice S10ak-3-4 (the census of region B, its last 59 plants: `waitAnswered` after its first two lines): each whole-kit
  // survivor that changes what a user or the run sees pinned as the tip does it, each stop timed by the world's clock.
  // `markAK34` changes the stored run once: at the wait's end's own read of it (R:5169), for a typed answer the 3rd read
  // after its `item-answered` line (the answer's, the go's, then the wait's end's), or with `next` at the read of the run
  // after that one; it counts the read it marks and the change it lays.
  const markAK34 = (w: ReturnType<typeof world>, next: boolean, lay: () => void) => {
    const at = { on: false, marks: 0, laid: 0 }
    const place = placeAK(lineAK(w, 'item-answered'))
    w.ctl.storeDown = (key: string) => {
      if (!at.on || at.laid > 0 || key !== `loop:${ROOT}`) return false
      if (at.marks === 0) {
        if (place(key) !== 3) return false
        at.marks += 1
        if (next) return false
      }
      at.laid += 1
      lay()
      return false
    }
    return at
  }

  // A run gone between the go's read and the wait's end's own (R:4321, R:4331, R:5169-5170), as when a disarm lands
  // between them: the wait's end finds no run and gives nothing back, so the reply is the answer's own and no kick goes.
  test("PUB P10 S10ak-3 run gone at the wait's read: a box answer of BL-1 at a run waiting on it, whose stored run is gone when the wait's end reads it, shows the toast that BL-1 is answered, never that the answer failed, with phase 0 pending, no kick and none of a kick's lines", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const at = markAK34(w, false, () => w.store.delete(`loop:${ROOT}`))
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', rowB(w, 0).status, Number(await w.clock.now())]
    // The box, drawn before the count: its first drawing's `drawn` line is the band's, not the answer's.
    const ui = await bandC($)
    await w.clock.settle()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    at.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue', ui).then(reply => JSON.stringify(reply ?? null), () => 'threw')
    at.on = false
    await w.clock.settle()
    expect([before, [said, at.marks, at.laid, w.store.get(`loop:${ROOT}`) ?? null, itemB(w, 'BL-1').status, rowB(w, 0).status, kicksB(w) - kicks,
      linesAK33(w, count), Number(await w.clock.now())]]).toEqual([
      ['open', true, 'parked', AT_AI2A],
      [boxAK3('🔵 needs you · RUN: BL-1 answered "deep blue"'), 1, 1, null, 'answered', 'pending', 0, ['decision-made', 'item-answered'], AT_AI2A],
    ])
  })

  // A wait ended between the go's read and the wait's end's own (R:4331, R:5169-5170): the wait's end finds no wait, so it
  // gives nothing back and kicks nothing, its phase left pending.
  test("PUB P10 S10ak-3 wait ended at its read: a box answer of BL-1 at a run waiting on it, whose wait has ended when the wait's end reads the run, sends no kick and leaves phase 0 pending, with no clear-kick line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const at = markAK34(w, false, () => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), waiting: null })))
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', rowB(w, 0).status, Number(await w.clock.now())]
    // The box, drawn before the count: its first drawing's `drawn` line is the band's, not the answer's.
    const ui = await bandC($)
    await w.clock.settle()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    at.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue', ui).then(reply => JSON.stringify(reply ?? null), () => 'threw')
    at.on = false
    await w.clock.settle()
    expect([before, [said, at.marks, at.laid, loopB(w).halted ?? null, loopB(w).waiting ?? null, itemB(w, 'BL-1').status, rowB(w, 0).status,
      kicksB(w) - kicks, linesAK33(w, count), Number(await w.clock.now())]]).toEqual([
      ['open', true, 'parked', AT_AI2A],
      [boxAK3(`${RUNNING_S} · RUN: BL-1 answered "deep blue"`), 1, 1, null, null, 'answered', 'pending', 0, ['decision-made', 'item-answered'], AT_AI2A],
    ])
  })

  // The wait's end's refused read (R:5174-5177): its record-unwritten line names why, and the run still waits.
  test("PUB P10 S10ak-3 wait read refused, its reason: a box answer of BL-1 at a run waiting on it, whose backlog cannot be read at the wait's end, writes one record-unwritten line naming why, and the run still waits", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const before = [itemB(w, 'BL-1').status, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    f.refuse = unreadAI2a(w)
    f.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => reply.join('\n'), () => 'threw')
    await w.clock.settle()
    f.on = false
    const reasons = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => JSON.parse(l) as Record<string, unknown>)
      .filter(l => l.event === 'record-unwritten').map(l => l.reason)
    expect([before, [said, reasons, typeof loopB(w).waiting === 'string', Number(await w.clock.now())]]).toEqual([
      ['open', true, AT_AI2A],
      ['🔵 needs you · RUN: BL-1 answered "deep blue"', ['no implementation for fs.read'], true, AT_AI2A],
    ])
  })

  // The wait kept with its text (R:5186-5188): written only on the run it read, and the reply names the text it wrote, or
  // else the wait it read. The run is made another arming (its epoch) at the read of the run after the wait's end's own.
  test("PUB P10 S10ak-3 wait text at another arming: a box answer of BL-2, one of two items a run waits on, whose stored run is another arming by the wait's write, leaves that run with no wait text, and its toast says BL-2 is answered and phase 0 still waits on BL-1", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'qa', text: 'look at the page' })
    await raiseA($, { kind: 'credential', text: 'the API key for the store' })
    await endsA($, w, 'This needs BL-1 and BL-2.\n🔵 HANDOFF STOP')
    const at = markAK34(w, true, () => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), epoch: Number(loopB(w).epoch) + 1, waiting: null })))
    const before = [loopB(w).waiting, typeof loopB(w).epoch, Number(await w.clock.now())]
    // The box, drawn before the count: its first drawing's `drawn` line is the band's, not the answer's.
    const ui = await bandC($)
    await w.clock.settle()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    at.on = true
    const said = await boxE($, w, 'answer BL-2 done', ui).then(reply => reply.join('\n'), () => 'threw')
    at.on = false
    await w.clock.settle()
    expect([before, [said, at.marks, at.laid, loopB(w).waiting ?? null, loopB(w).halted ?? null, linesAK33(w, count), Number(await w.clock.now())]]).toEqual([
      ['waiting on you: BL-1, BL-2 (phase 0 waits on them)', 'number', AT_AK32 + 1_000],
      [`${RUNNING_S} · RUN: BL-2 answered "done"; phase 0 still waits on BL-1`, 1, 1, null, null, ['decision-made', 'item-answered'], AT_AK32 + 1_000],
    ])
  })

  // The same wait kept with its text (R:8286-8288; DECISIONS 649 (2)), read where its words reach the operator's session:
  // the line after a plain message that answered the item (`answeredLine`, R:8323-8328). The box's toast never carries the
  // wait text the end returns, so since 1914's test moved to the box (turn 5) only this one reads it. Phase 0 is parked on
  // a goal and a choice (the record written so, as S10p's wait glyphs does: a 🔵 parks on goals alone), so the message
  // answers the goal, the one item of a waiting kind open, and the run still waits on the choice. The stored run is made
  // another arming at the wait's write, the step's own read of the run (the 2nd read of it after the `item-answered` line;
  // the wait's end's own is the 1st, which a change there would end with no line): the write is refused, and the line
  // names the wait the end read, not the one it could not write.
  test("PUB P10 S10ak-3 message wait text at another arming: an operator's message that answers BL-1, one of two items a run waits on, whose stored run is another arming by the wait's write, leaves that run with no wait text, and its line names the wait the end read", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none', ['- Approved choice categories: names and wording']), block(1, 'phase 0', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'choice', text: 'which font', options: ['sans', 'serif'], recommended: 'sans', category: 'names and wording' })
    await endsA($, w, 'This needs BL-1 and BL-2.\n🔵 HANDOFF STOP')
    const record = JSON.parse(String(w.files[RECORD_B])) as { phases: Record<string, unknown>[] }
    w.files[RECORD_B] = JSON.stringify({ ...record, phases: record.phases.map(phase => (phase.n === 0 ? { ...phase, parkedOn: ['BL-1', 'BL-2'] } : phase)) })
    const place = 2
    const at = { on: false, marks: 0, laid: 0 }
    const read = placeAK(lineAK(w, 'item-answered'))
    w.ctl.storeDown = (key: string) => {
      if (!at.on || at.laid > 0 || key !== `loop:${ROOT}` || read(key) !== place) return false
      at.marks += 1
      at.laid += 1
      w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), epoch: Number(loopB(w).epoch) + 1, waiting: null }))
      return false
    }
    const before = [loopB(w).waiting, typeof loopB(w).epoch, itemB(w, 'BL-1').status]
    const sends = [w.seen.submits.length, w.seen.skills.length]
    at.on = true
    const sent = await $.prompt.submit({ text: 'deep blue', origin: { kind: 'composer' }, wait: false })
    at.on = false
    await w.clock.settle()
    // The message itself is the one submit; no skill runs, so no kick goes.
    expect([before, [sent.text, at.marks, at.laid, loopB(w).waiting ?? null, loopB(w).halted ?? null, itemB(w, 'BL-1').status,
      w.seen.submits.length - (sends[0] ?? 0), w.seen.skills.length - (sends[1] ?? 0)]]).toEqual([
      ['waiting on you: BL-1 (phase 0 waits on them)', 'number', 'open'],
      ['deep blue\n\nATE: BL-1 answered by this message. waiting on you: BL-1 (phase 0 waits on them).', 1, 1, null, null, 'answered', 1, 0],
    ])
  })

  // The halt `nothing runnable` (R:5190-5192): `act`'s halt, its decision line of kind halt
  // and the gate's id and time on the stored run.
  test("PUB P10 S10ak-3 nothing runnable line: a box answer that leaves nothing to wait on and nothing runnable halts the run with one decision line of kind halt naming its reason, the stored halt carrying its gate's id and time", async ($, on) => {
    const w = world(on, cycleB())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const before = [loopB(w).waiting, loopB(w).halted ?? null, Number(await w.clock.now())]
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const said = await boxE($, w, 'answer P0.1 hello').then(reply => reply.join('\n'), () => 'threw')
    await w.clock.settle()
    const halted = 'nothing runnable: phases 1, 2 wait on phases that are not done'
    const decisions = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => JSON.parse(l) as Record<string, unknown>)
      .filter(l => l.event === 'decision').map(l => [l.kind, l.reason])
    expect([before, [said, loopB(w).halted ?? null, String(loopB(w).gateId).startsWith(`${AT_AK32 + 1_000}.`), loopB(w).gateAt ?? null, decisions,
      Number(await w.clock.now())]]).toEqual([
      ['waiting on you: P0.1 (phase 1 waits on them)', null, AT_AK32 + 1_000],
      [`🛑 halted · RUN phase 0: ${halted}\n🛑 halted · RUN: P0.1 answered "hello"`, halted, true, AT_AK32 + 1_000, [['halt', halted]], AT_AK32 + 1_000],
    ])
  })

  // Slice S10ak-4 (the census of region C, its first 70 plants: `unwritten`, `reopened` and the took answer's Undo): each
  // whole-kit survivor that changes what a user or the run sees pinned as the tip does it, each stop timed by the world's
  // clock. `markAK4` changes the stored run once, at the reopen's write's own read of it (R:1330, before its step, R:1337),
  // the `n`th read of the run since `since` holds (`placeAK`): the reopen is the cleared kick's alone, one read after the
  // kick's own; it counts the read it marks. `linesAK4` gives the event log's
  // lines written since `count`, each with its kind, reason and wait text; `runAK4` the stored run's armed flag, halt,
  // wait text, index, arming and validator, or null where none is stored.
  const markAK4 = (w: ReturnType<typeof world>, since: () => boolean, n: number, lay: () => void) => {
    const at = { on: false, marks: 0 }
    const place = placeAK(since)
    w.ctl.storeDown = (key: string) => {
      if (!at.on || at.marks > 0 || key !== `loop:${ROOT}`) return false
      if (place(key) !== n) return false
      at.marks += 1
      lay()
      return false
    }
    return at
  }
  const linesAK4 = (w: ReturnType<typeof world>, count: number) => (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count)
    .map(l => JSON.parse(l) as Record<string, unknown>).map(l => [l.event, l.kind ?? null, l.reason ?? null, l.waiting ?? null])
  const runAK4 = (w: ReturnType<typeof world>) => {
    const stored = w.store.get(`loop:${ROOT}`)
    if (stored == null) return null
    const run = JSON.parse(String(stored)) as Record<string, any>
    return [run.armed, run.halted ?? null, run.waiting ?? null, run.baseline ?? null, run.epoch ?? null, run.pending ?? null]
  }
  // A typed `resume` 10 s on, with `lay` (where given) on the reopen's own read of the run (the 2nd after the resume's
  // `operator` line; the cleared kick's own read comes first): its reply, the marks, the
  // stored run, rows 0 and 1, its kicks and its lines, and the time.
  const resumeAK4 = async ($: Engine, w: ReturnType<typeof world>, lay: ((w: ReturnType<typeof world>) => void) | null = null) => {
    await w.clock.advance(10_000)
    await w.clock.settle()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    const at = markAK4(w, lineAK(w, 'operator'), 2, () => lay?.(w))
    at.on = lay !== null
    const said = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    at.on = false
    await w.clock.settle()
    return [said, at.marks, runAK4(w), rowB(w, 0).status, rowB(w, 1)?.status ?? null, kicksB(w) - kicks, linesAK4(w, count), Number(await w.clock.now())]
  }
  const RESUMED_AK4 = JSON.stringify({ drop: 'ATE: the halt is cleared; the ate-phase skill goes on with the phase and carries any answer or note you sent.' })
  const WAIT_AK4 = 'waiting on you: BL-1 (phase 0 waits on them)'

  // `unwritten` (R:1627-1630): its record-unwritten line names the refusal, and its halt is `act`'s halt, of kind halt
  // (its decision line), the gate's id and time on the stored run (R:5301-5302).
  test("PUB P10 S10ak-4 unwritten lines: a completion whose record write is refused writes one record-unwritten line naming the refusal and halts with one decision line of kind halt naming it, the stored halt carrying its gate's id and time", async ($, on) => {
    const f = { on: false }
    const w = doneAJ2(on, f, v => itemB(v, 'BL-1').status !== 'open')
    await lastAJ2($, w)
    expect([loopB(w).waiting, Number(await w.clock.now())]).toEqual(['every phase done; 1 item waits on you (BL-1)', AT_AJ2])
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    f.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue').then(reply => reply.join('\n'), () => 'threw')
    await w.clock.settle()
    f.on = false
    const halted = "the run's record could not be written: no implementation for fs.write"
    expect([said === 'threw', linesAK4(w, count).filter(l => l[0] === 'record-unwritten' || l[0] === 'decision'), loopB(w).halted ?? null, loopB(w).gateAt ?? null,
      String(loopB(w).gateId).startsWith(`${AT_AJ2}.`), Number(await w.clock.now())]).toEqual([
      false, [['record-unwritten', null, 'no implementation for fs.write', null], ['decision', 'halt', halted, null]], halted, AT_AJ2, true, AT_AJ2,
    ])
  })

  // The reopen's index and wait (R:2126-2129): a resume at a run whose phase 0 is parked on BL-1 stores the wait's text and
  // the ledger's index, the lowest phase not done (loop.ts:200-206), and kicks nothing.
  test("PUB P10 S10ak-4 resume into a wait: a typed resume at a halted run whose phase 0 is parked on BL-1 stores the wait on BL-1 at index 0 and kicks nothing", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    expect([loopB(w).halted, loopB(w).baseline ?? null, Number(await w.clock.now())]).toEqual([HALTED_B, 1, AT_AK32 + 2_000])
    expect(await resumeAK4($, w)).toEqual([
      JSON.stringify({ drop: `ATE: 🔵 ${WAIT_AK4}; type your answer` }), 0, [true, null, WAIT_AK4, 0, AT_AK32, null], 'parked', 'done', 0,
      [['operator', null, null, null], ['decision', 'wait', null, WAIT_AK4]], AT_AI2A,
    ])
  })

  // With every phase done and BL-1 holding COMPLETE, the index is the last phase, read with the run's items (loop.ts:205).
  // S10ak-4 (2026-11-02): named again, a name's word heads kept to the brief's list.
  test("PUB P10 S10ak-4 resume at every phase complete: a typed resume at a halted run whose every phase is complete while BL-1 is open stores the wait on BL-1 at index 0, never COMPLETE, and kicks nothing", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await lastAJ2($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    expect([loopB(w).baseline ?? null, Number(await w.clock.now())]).toEqual([0, AT_AJ2])
    const waits = 'every phase done; 1 item waits on you (BL-1)'
    expect(await resumeAK4($, w)).toEqual([
      JSON.stringify({ drop: `ATE: 🔵 ${waits}; type your answer` }), 0, [true, null, waits, 0, AT_AK32, null], 'done', null, 0,
      [['operator', null, null, null], ['decision', 'wait', null, waits]], AT_AK1,
    ])
  })

  // With nothing runnable and no open item, the reopen is no wait (R:2127, a `none` with no `wait`): the cleared run is
  // kicked at its index (R:5156), as Clear halt's kick is (docs/SPEC.md C-49).
  test("PUB P10 S10ak-4 resume at nothing runnable: a typed resume at a run halted as nothing runnable stores no wait and kicks once at its index, phase 1", async ($, on) => {
    const w = world(on, cycleB())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await boxE($, w, 'answer P0.1 hello')
    await w.clock.settle()
    expect([loopB(w).halted ?? null, Number(await w.clock.now())]).toEqual(['nothing runnable: phases 1, 2 wait on phases that are not done', AT_AK32 + 1_000])
    expect(await resumeAK4($, w)).toEqual([
      RESUMED_AK4, 0, [true, null, null, 1, AT_AK32, null], 'done', 'in-progress', 1, [['operator', null, null, null], ['clear-kick', null, null, null]], AT_AK1,
    ])
  })

  // The reopen writes only on the run its caller read (R:2128): one disarmed, halted, with a validator out or of another
  // arming by the reopen's own read is left as that hand left it, its wait text and index unchanged and the run kept.
  test("PUB P10 S10ak-4 reopen at a disarmed run: a typed resume whose run is disarmed by the reopen's write leaves it disarmed with no wait and its index, and passes on as typed", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    expect(await resumeAK4($, w, v => v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), armed: false })))).toEqual([
      JSON.stringify({ text: 'resume' }), 1, [false, null, null, 1, AT_AK32, null], 'parked', 'done', 1,
      [['operator', null, null, null], ['clear-kick-skipped', null, null, null]], AT_AI2A,
    ])
  })

  test("PUB P10 S10ak-4 reopen at a halted run: a typed resume whose run is halted again by the reopen's write leaves that halt with no wait and its index, and passes on as typed", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    expect(await resumeAK4($, w, v => v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), halted: 'another halt' })))).toEqual([
      JSON.stringify({ text: 'resume' }), 1, [true, 'another halt', null, 1, AT_AK32, null], 'parked', 'done', 1,
      [['operator', null, null, null], ['clear-kick-skipped', null, null, null]], AT_AI2A,
    ])
  })

  test("PUB P10 S10ak-4 reopen with a validator out: a typed resume whose run has a validator out by the reopen's write leaves it with no wait and its index, and passes on as typed", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    expect(await resumeAK4($, w, v => v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), pending: { agentId: 'v1', index: 0 } })))).toEqual([
      JSON.stringify({ text: 'resume' }), 1, [true, null, null, 1, AT_AK32, { agentId: 'v1', index: 0 }], 'parked', 'done', 1,
      [['operator', null, null, null], ['clear-kick-skipped', null, null, null]], AT_AI2A,
    ])
  })

  test("PUB P10 S10ak-4 reopen at another arming: a typed resume whose run is another arming by the reopen's write leaves it with no wait and its index, and kicks it once", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    expect(await resumeAK4($, w, v => v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), epoch: Number(loopB(v).epoch) + 1 })))).toEqual([
      RESUMED_AK4, 1, [true, null, null, 1, AT_AK32 + 1, null], 'parked', 'done', 1, [['operator', null, null, null], ['clear-kick', null, null, null]], AT_AI2A,
    ])
  })

  // The reopen's refusals (R:2132, R:2135): the record-unwritten line names why, and the cleared run is kicked as before.
  const refusedAK4 = async ($: Engine, on: On, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    f.refuse = refuse(w)
    f.on = true
    const got = await resumeAK4($, w)
    f.on = false
    return got
  }
  test("PUB P10 S10ak-4 reopen unwritten, its reason: a typed resume whose reopen cannot write the run's record writes one record-unwritten line naming why, and kicks once", async ($, on) => {
    expect(await refusedAK4($, on, w => onceAH2a((kind, at) => kind === 'write' && at === RECORD_B && loopB(w).halted == null))).toEqual([
      RESUMED_AK4, 0, [true, null, null, 1, AT_AK32, null], 'parked', 'done', 1,
      [['operator', null, null, null], ['record-unwritten', null, 'no implementation for fs.write', null], ['clear-kick', null, null, null]], AT_AI2A,
    ])
  })

  test("PUB P10 S10ak-4 reopen unread, its reason: a typed resume whose reopen cannot read the run's record writes one record-unwritten line naming why, and kicks once", async ($, on) => {
    expect(await refusedAK4($, on, w => onceAH2a((kind, at) => kind === 'read' && at === RECORD_B && loopB(w).halted == null))).toEqual([
      RESUMED_AK4, 0, [true, null, null, 1, AT_AK32, null], 'parked', 'done', 1,
      [['operator', null, null, null], ['record-unwritten', null, 'no implementation for fs.read', null], ['clear-kick', null, null, null]], AT_AI2A,
    ])
  })

  // A wait answered (R:5194) whose run is halted by another hand at the reopen's own read: the reopen writes nothing
  // (R:2128), and the kick reads the run its caller held, still waiting (R:5126-5129): its decision line of kind wait, no
  // kick, the other halt kept.
  test("PUB P10 S10ak-4 answered wait halted at the reopen: a box answer of BL-1 at a run waiting on it, halted by another hand at the reopen's own read, kicks nothing, writes one decision line of kind wait and no clear-kick-skipped line, and the other halt stands", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).waiting, Number(await w.clock.now())]).toEqual([WAIT_AK4, AT_AI2A])
    // The box, drawn before the count: its first drawing's `drawn` line is the band's, not the answer's.
    const ui = await bandC($)
    await w.clock.settle()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const kicks = kicksB(w)
    // The reopen's read: the 5th after BL-1's `item-answered` line (the answer's, the go's, the wait's end's, the kick's).
    const at = markAK4(w, lineAK(w, 'item-answered', 'BL-1'), 5, () => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'another halt', waiting: null })))
    at.on = true
    const said = await boxE($, w, 'answer BL-1 deep blue', ui).then(reply => JSON.stringify(reply ?? null), () => 'threw')
    at.on = false
    await w.clock.settle()
    expect([said, at.marks, runAK4(w), rowB(w, 0).status, kicksB(w) - kicks, linesAK4(w, count).map(l => l[0]), Number(await w.clock.now())]).toEqual([
      boxAK3('🛑 halted · RUN: BL-1 answered "deep blue"'), 1, [true, 'another halt', null, 1, AT_AK32, null], 'pending', 0, ['decision-made', 'item-answered', 'decision'], AT_AI2A,
    ])
  })

  // The held wait step's go (R:5194, `heldGo`) whose run is gone at the reopen's own read, as when a disarm lands between
  // them: the reopen writes nothing (R:2128, `now !== null`) and gives nothing back, so the go is no failed start, nothing
  // is kept for the next minute tick, and nothing is kicked.
  test("PUB P10 S10ak-4 held go at a run gone: a held wait step whose go finds the stored run gone at the reopen's own read is no failed start: no debug line, no kick and no run, at its time and at the next minute tick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = [stepAG2(w), Number(await w.clock.now())]
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    // The reopen's read: the 5th once the step is taken off the stored run (the take's, the go's, the wait's end's, the kick's).
    const at = markAK4(w, () => (loopB(w).heldStart ?? null) === null, 5, () => w.store.delete(`loop:${ROOT}`))
    at.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    at.on = false
    const shot = [at.marks, failedAG2(debug), kicksB(w) - kicks, runAK4(w), Number(await w.clock.now())]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([held, shot, [failedAG2(debug), kicksB(w) - kicks, runAK4(w), Number(await w.clock.now())]]).toEqual([
      [WAIT_AH2A, AT_AI2A], [1, 0, 0, null, Date.parse('2026-10-01T12:01:12.501Z')], [0, 0, null, Date.parse('2026-10-01T12:02:12.501Z')],
    ])
  })

  // The took answer's Undo decides on the held step as it reads it (R:4150-4154; docs/SPEC.md L-220): a held step of
  // another arming, or of another time than the answer's, is not the answer's own, and its Undo is refused.
  const undoAK4 = async ($: Engine, on: On, alter: (step: Record<string, any>) => Record<string, any>) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const step = loopB(w).heldStart as Record<string, any>
    const held = [[step.kind, step.rows, step.due, step.epoch], loopB(w).heldAnswer?.due ?? null, Number(await w.clock.now())]
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStart: alter(step) }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    const drawn = await footAD2b(ui)
    const toasts = await undoAD2b(w, ui, 'BL-1').catch(() => 'threw')
    await ui.unmount()
    return [held, drawn, toasts, linesA(w, 'answer-undone').length, itemB(w, 'BL-1').status, rowB(w, 0).status, loopB(w).heldAnswer?.id ?? null, Number(await w.clock.now())]
  }
  const UNDONE_AK4 = (due: number) => [
    [['halt', [0], due, AT_AK32], due, AT_AI2A], ['✓ BL-1 answered in your words: "deep blue" · you asked  [ Undo ]', ['unanswer:BL-1']],
    ['refused · undo: that change is no longer in the footer. Nothing changed.'], 0, 'answered', 'pending', 'BL-1', AT_AK32 + 22_000,
  ]

  test("PUB P10 S10ak-4 undo at a step of another arming: the Undo in its minute of an answer that holds a step, whose stored step is of another arming, is refused as no longer in the footer, and nothing is taken back", async ($, on) => {
    expect(await undoAK4($, on, step => ({ ...step, epoch: Number(step.epoch) + 1 }))).toEqual(UNDONE_AK4(AT_AI2A + DASH.FOOTER_MS))
  })

  test("PUB P10 S10ak-4 undo at a step of another time: the Undo in its minute of an answer that holds a step, whose stored step is due at another time, is refused as no longer in the footer, and nothing is taken back", async ($, on) => {
    expect(await undoAK4($, on, step => ({ ...step, due: Number(step.due) + 1 }))).toEqual(UNDONE_AK4(AT_AI2A + DASH.FOOTER_MS))
  })

  // A took answer stored with no step time (as the code before S10ae-1 stored it; `PUB P10 S10af-1 old record`), whose step
  // is off the stored run (R:4156-4158): its Undo takes it back, the step none.
  test("PUB P10 S10ak-4 undo of an old took record: the Undo in its minute of an answer that took on a step, stored with no step time and its step off the run, takes the answer back with no step", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'goal', text: 'which size' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const { due: _due, ...old } = loopB(w).heldAnswer as Record<string, unknown>
    const { heldStart: _step, ...run } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, heldAnswer: old }))
    const stored = [old.took, typeof _due, (_step ?? null) !== null, 'heldStart' in loopB(w), Number(await w.clock.now())]
    await w.clock.advance(10_000)
    await w.clock.settle()
    const drawn = await footAD2b(ui)
    const toasts = await undoAD2b(w, ui, 'BL-2').catch(() => 'threw')
    await ui.unmount()
    expect([stored, drawn, toasts, linesA(w, 'answer-undone').length, itemB(w, 'BL-2').status, loopB(w).heldStart ?? null, loopB(w).heldAnswer ?? null,
      Number(await w.clock.now())]).toEqual([
      [true, 'number', true, false, AT_AK32 + 22_000], ['✓ BL-2 answered in your words: "large" · you asked  [ Undo ]', ['unanswer:BL-2']], [], 1, 'open', null, null,
      AT_AK32 + 32_000,
    ])
  })

  // Slice S10ak-4-3 (the census of region C, its 71st to 140th plants: the took answer's Undo, R:4156-4167, and
  // `clearedKick`, R:5116-5128): each whole-kit survivor that changes what a user or the run sees pinned as the tip does
  // it, each stop timed by the world's clock. `stepAK43` gives the stored run's armed flag, halt, held step (its kind, rows
  // and time) and held answer, or null where none is stored.
  const stepAK43 = (w: ReturnType<typeof world>) => {
    const stored = w.store.get(`loop:${ROOT}`)
    if (stored == null) return null
    const run = JSON.parse(String(stored)) as Record<string, any>
    const step = run.heldStart ?? null
    return [run.armed, run.halted ?? null, step === null ? null : [step.kind, step.rows, step.due], run.heldAnswer?.id ?? null]
  }

  // The took answer's Undo (R:4156; docs/SPEC.md L-220): the Undo of an answer that took on an earlier answer's step keeps
  // the run and that step with the earlier answer's rows, and takes this answer alone back.
  test("PUB P10 S10ak-4 undo of a took answer keeps the run: the Undo in its minute of BL-2's answer, which took on BL-1's step, keeps the run armed and halted with BL-1's step of row 0, takes BL-2's answer back and opens BL-2 again", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, false)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    expect([stepAK43(w), Number(await w.clock.now())]).toEqual([[true, HALTED_B, ['halt', [0], AT_AK32 + 82_000], 'BL-2'], AT_AK32 + 22_000])
    await w.clock.advance(10_000)
    await w.clock.settle()
    const drawn = await footAD2b(ui)
    const toasts = await undoAD2b(w, ui, 'BL-2').catch(() => 'threw')
    await ui.unmount()
    expect([drawn, toasts, stepAK43(w), itemB(w, 'BL-2').status, rowB(w, 0).status, Number(await w.clock.now())]).toEqual([
      ['✓ BL-2 answered in your words: "large" · you asked  [ Undo ]', ['unanswer:BL-2']], [], [true, HALTED_B, ['halt', [0], AT_AK32 + 82_000], null], 'open', 'pending',
      AT_AK32 + 32_000,
    ])
  })

  // The Undo's step reads the item as it then stands (R:4160-4162): BL-1 answered through the tool at 12:00:12Z (its halt
  // step of row 0 due 12:01:12Z), `edit` made by another hand, then the Undo pressed at 12:00:22Z. An item no longer as the
  // answer left it is refused as a change (R:4167): the run keeps the answer and its step, the item as that hand left it.
  const changedAK43 = async ($: Engine, w: ReturnType<typeof world>, edit: () => void) => {
    await haltsAD2($, w)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    edit()
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const drawn = await footAD2b(ui)
    const toasts = await undoAD2b(w, ui, 'BL-1').catch(() => 'threw')
    await ui.unmount()
    const item = (backlogA(w).items as Record<string, any>[]).find(each => each.id === 'BL-1') ?? null
    return [drawn, toasts, item === null ? null : [item.status, item.answer ?? null, item.answeredAt ?? null], stepAK43(w), rowB(w, 0).status, linesAK4(w, count),
      Number(await w.clock.now())]
  }
  const itemAK43 = (w: ReturnType<typeof world>, change: (item: Record<string, any>) => Record<string, any> | null) => () => {
    const backlog = backlogA(w)
    const items = (backlog.items as Record<string, any>[]).map(each => (each.id === 'BL-1' ? change(each) : each)).filter(each => each !== null)
    w.files[BACKLOG] = JSON.stringify({ ...backlog, items })
  }
  const CHANGED_AK43 = (why: string, item: unknown) => [
    ['✓ BL-1 answered in your words: "deep blue" · you asked  [ Undo ]', ['unanswer:BL-1']], [`refused · undo: ${why}. Nothing changed.`], item,
    [true, HALTED_B, ['halt', [0], AT_AK32 + 72_000], 'BL-1'], 'pending', [], AT_AK32 + 22_000,
  ]
  const AT_AK43 = new Date(AT_AI2A).toISOString()

  test("PUB P10 S10ak-4 undo of an item opened again: the Undo in its minute of BL-1's answer, its item opened again by another hand, is refused as a change, and the run keeps the answer and its step", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    expect(await changedAK43($, w, itemAK43(w, item => ({ ...item, status: 'open' })))).toEqual(
      CHANGED_AK43('the run changed while ATE read it; ask again', ['open', 'deep blue', AT_AK43]))
  })

  test("PUB P10 S10ak-4 undo of an item answered again: the Undo in its minute of BL-1's answer, its item answered again in other words, is refused as a change, and the run keeps the answer and its step", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    expect(await changedAK43($, w, itemAK43(w, item => ({ ...item, answer: 'pale green' })))).toEqual(
      CHANGED_AK43('the run changed while ATE read it; ask again', ['answered', 'pale green', AT_AK43]))
  })

  test("PUB P10 S10ak-4 undo of an item answered at another time: the Undo in its minute of BL-1's answer, its item answered at another time, is refused as a change, and the run keeps the answer and its step", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    expect(await changedAK43($, w, itemAK43(w, item => ({ ...item, answeredAt: '2026-10-01T11:00:00.000Z' })))).toEqual(
      CHANGED_AK43('the run changed while ATE read it; ask again', ['answered', 'deep blue', '2026-10-01T11:00:00.000Z']))
  })

  test("PUB P10 S10ak-4 undo of an item gone: the Undo in its minute of BL-1's answer, its item taken out of the backlog, is refused as a change, and the run keeps the answer and its step", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    expect(await changedAK43($, w, itemAK43(w, () => null))).toEqual(CHANGED_AK43('the run changed while ATE read it; ask again', null))
  })

  // A backlog write refused at the Undo's step (R:4166): the reply names why, and nothing changes.
  test("PUB P10 S10ak-4 undo, its backlog unwritten: the Undo in its minute of BL-1's answer whose backlog write is refused is told the backlog could not be written, naming why, and the run keeps the answer and its step", async ($, on) => {
    const { w, f } = worldAH2a(on)
    f.refuse = (kind, at) => kind === 'write' && at === BACKLOG
    const got = await changedAK43($, w, () => { f.on = true })
    f.on = false
    expect(got).toEqual(CHANGED_AK43('the backlog could not be written (no implementation for fs.write)', ['answered', 'deep blue', AT_AK43]))
  })

  // A follow-up closed between the Undo's checks (R:4135) and its step's read (R:4162): the change is refused, the
  // follow-up as it now stands. The mark is laid at the second read of the backlog in the press, and counted.
  test("PUB P10 S10ak-4 undo with its follow-up closed: the Undo of a choice answered by Type to explain, its follow-up closed between the Undo's checks and its step, is refused as a change, and the answer and its follow-up stand", async ($, on) => {
    const f = { on: false, reads: 0, marks: 0 }
    let w = null as unknown as ReturnType<typeof world>
    w = world(beforeAA(on, 'fs.read', e => {
      if (!f.on || slash(String(e.path)) !== BACKLOG) return
      f.reads += 1
      if (f.reads !== 2) return
      f.marks += 1
      const backlog = backlogA(w)
      w.files[BACKLOG] = JSON.stringify({ ...backlog, followUps: (backlog.followUps as Record<string, any>[]).map(each => ({ ...each, done: true })) })
    }), filesB([block(0, 'none', 'none', CATEGORY_T), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, LAYOUT_T)
    const ui = await bandC($)
    await ui.press({ key: 'tab:backlog' })
    await ui.press({ key: 'explain:BL-1' })
    await enterT(w, ui, 'ex-BL-1', 'wide on a desk')
    await ui.press({ key: 'tab:focus' })
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([backlogA(w).followUps.map((each: Record<string, any>) => [each.id, each.item, each.done ?? null]), await footAD2b(ui), Number(await w.clock.now())]).toEqual([
      [['FU-1', 'BL-1', false]], ['✓ BL-1 answered in your words: "wide on a desk" · you  [ Undo ]', ['unanswer:BL-1']], AT_AK32 + 10_000,
    ])
    f.on = true
    const toasts = await undoAD2b(w, ui, 'BL-1')
    f.on = false
    await ui.unmount()
    expect([f.reads, f.marks, toasts, itemB(w, 'BL-1').status, backlogA(w).followUps.map((each: Record<string, any>) => [each.id, each.done ?? null]), loopB(w).heldAnswer?.id ?? null,
      Number(await w.clock.now())]).toEqual([
      2, 1, ['refused · undo: the run changed while ATE read it; ask again. Nothing changed.'], 'answered', [['FU-1', true]], 'BL-1', AT_AK32 + 10_000,
    ])
  })

  // The Undo's backlog write lands with its print (R:4164, R:508): the stored run holds the file's print, so a compare in a
  // later session, which has none of this session's own prints (R:2284-2287), takes the file as the add-on's own.
  test("PUB P10 S10ak-4 undo keeps the backlog's print: the Undo in its minute of BL-1's answer stores the backlog file's print as it then stands with the run", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = (w: ReturnType<typeof world>) => ((loopB(w).prints ?? {}) as Record<string, string>)['.ate/backlog/RUN.json'] === printOf(String(w.files[BACKLOG]))
    expect([held(w), Number(await w.clock.now())]).toEqual([true, AT_AI2A])
    await w.clock.advance(10_000)
    await w.clock.settle()
    const toasts = await undoAD2b(w, ui, 'BL-1')
    await ui.unmount()
    expect([toasts, itemB(w, 'BL-1').status, held(w), Number(await w.clock.now())]).toEqual([[], 'open', true, AT_AK32 + 22_000])
  })

  // The go kicks only the run this session drives, read again after its reads (R:5116, R:5149): a run another session
  // drives by the reopen's own read gets no kick from this one, and the typed resume passes on as typed.
  test("PUB P10 S10ak-4 reopen at another session: a typed resume at a run halted as nothing runnable, another session's by the reopen's own read, passes on as typed with no kick, and the run stays that session's", async ($, on) => {
    const w = world(on, cycleB())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await boxE($, w, 'answer P0.1 hello')
    await w.clock.settle()
    expect([loopB(w).halted ?? null, Number(await w.clock.now())]).toEqual(['nothing runnable: phases 1, 2 wait on phases that are not done', AT_AK32 + 1_000])
    expect([await resumeAK4($, w, v => v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), owner: 'another-session' }))), loopB(w).owner]).toEqual([
      [JSON.stringify({ text: 'resume' }), 1, [true, null, null, 1, AT_AK32, null], 'done', 'in-progress', 1, [['operator', null, null, null], ['clear-kick-skipped', null, null, null]], AT_AK1],
      'another-session',
    ])
  })

  // The go's reads and its edit check run only for the run this session drives (R:5120-5122; docs/SPEC.md L-119): a typed
  // resume at a halt with a validator out leaves a hand's edit of the ledger as it is, with no ledger-edited line.
  test("PUB P10 S10ak-4 resume with a validator out: a typed resume at a halted run with a validator out, its ledger edited by hand, passes on as typed with no ledger-edited line, and the edit stands", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pending: { agentId: 'v1', index: 1 } }))
    const at = slash(String(loopB(w).ledgerPath))
    w.files[at] = `${String(w.files[at])}\nan edit by hand\n`
    expect([at.endsWith('/LEDGER.md'), Number(await w.clock.now())]).toEqual([true, AT_AK32 + 2_000])
    expect([await resumeAK4($, w, null), String(w.files[at]).includes('an edit by hand')]).toEqual([
      [JSON.stringify({ text: 'resume' }), 0, [true, null, null, 1, AT_AK32, { agentId: 'v1', index: 1 }], 'parked', 'done', 1,
        [['operator', null, null, null], ['clear-kick-skipped', null, null, null]], AT_AI2A], true,
    ])
  })

  // Slice S10ak-4-5 (the census of region C, its 141st to 210th plants: `clearedKick`'s start refused, its note, its plain
  // prompt and its kick's mark): each whole-kit survivor that changes what a user or the run sees pinned as the tip does
  // it, each stop timed by the world's clock. `refusedAK45` arms cycleB's run, halted as nothing runnable at 12:00:01Z,
  // and takes phase 1's block out of the plan, so the resume's start of phase 1 is refused (R:1554, R:1530).
  // Phase 17 slice N (DECISIONS 732 (B) (1), 734): phase 1's heading as a plan misreads it, not as a phase's, so the plan
  // reads with a fault and a resume changes none of the run's phases, while the plan has no block for phase 1.
  const MISREAD_AL2 = '\n### Phase one: Step 1\n- Needs: none\n'
  const refusedAK45 = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await boxE($, w, 'answer P0.1 hello')
    await w.clock.settle()
    // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1), 734): a resume drops a phase not yet started whose heading the
    // plan no longer has, so phase 1's block is lost to a heading the plan does not read as a phase's (MISREAD_AL2): the
    // plan reads with a fault, the resume changes none of the run's phases, and phase 1's start is refused as before.
    w.files[`${ROOT}/TODO_RUN.md`] = ['# TODO_RUN', '', block(0, 'none', 'none', ['- Prerequisites:', '  - P0.1 goal: the greeting word, hello or hi']),
      MISREAD_AL2, block(2, 'phase 1', 'none')].join('\n')
    return [loopB(w).halted ?? null, Number(await w.clock.now())]
  }
  const NO_BLOCK_AK45 = 'TODO_RUN.md has no block for phase 1'

  // A start the plan refuses halts the run with the refusal as its reason, writes the skipped kick's line and kicks
  // nothing (R:5133-5137; R:1518-1520).
  test("PUB P10 S10ak-4 resume at a phase that cannot start: a typed resume at a halted run whose next phase has no block in the plan halts with that reason as one decision line of kind halt, the gate's time stored, writes one clear-kick-skipped line naming the typed reply, kicks nothing and passes on as typed", async ($, on) => {
    const w = world(on, cycleB())
    expect(await refusedAK45($, w)).toEqual(['nothing runnable: phases 1, 2 wait on phases that are not done', AT_AK32 + 1_000])
    expect([await resumeAK4($, w, null), linesA(w, 'clear-kick-skipped').map(l => l.via ?? null), loopB(w).gateAt ?? null, w.seen.toasts.at(-1) ?? null]).toEqual([
      [JSON.stringify({ text: 'resume' }), 0, [true, NO_BLOCK_AK45, null, 1, AT_AK32, null], 'done', 'pending', 1,
        [['operator', null, null, null], ['decision', 'halt', NO_BLOCK_AK45, null], ['clear-kick-skipped', null, null, null]], AT_AK1],
      [TYPED_AK23], AT_AK1, `🛑 halted · RUN phase 1: ${NO_BLOCK_AK45}`,
    ])
  })

  // The note that comes with a resume is said after the answer it carries, unless it is the answer's own words
  // (R:5139, R:5142; BUG-001, L-131).
  test("PUB P10 S10ak-4 message note beside the answer: a message typed at a halt in other words than BL-1's answer clears the halt and kicks once, its args line carrying the answer and then the message as the note", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).halted ?? null, itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual([HALTED_B, 'answered', AT_AI2A])
    const skills = w.seen.skills.length
    const said = await typedAH2a($, 'use the blue one').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    const kick = String(w.seen.skills.at(-1) ?? '')
    expect([said, w.seen.skills.length - skills, kick.endsWith(': BL-1: deep blue Note from the operator: use the blue one'), loopB(w).halted ?? null,
      Number(await w.clock.now())]).toEqual([RESUMED_AK4, 1, true, null, AT_AI2A])
  })

  // The plain prompt of a run whose record holds no plan (R:5144-5147): the answer once, a note of its own words not said
  // again, and the orientation last, its first words the cause (L-90, L-106).
  test("PUB P10 S10ak-4 plain prompt after a cleared halt: a message typed at a halt of a run whose record holds no plan, in BL-1's answer's own words, is the plain prompt carrying the answer once, no note, and the orientation last, its first words the clear's cause", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await answerAD($, 'BL-1', 'deep blue')
    w.files[RECORD_B] = JSON.stringify({ ...(JSON.parse(String(w.files[RECORD_B])) as Record<string, unknown>), plan: null })
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).halted ?? null, itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual([HALTED_B, 'answered', AT_AI2A])
    const kicks: [number, number] = [w.seen.skills.length, w.seen.submits.length]
    const said = await typedAH2a($, 'deep blue').then(reply => String((reply as { text?: string } | undefined)?.text ?? 'none'), () => 'threw')
    await w.clock.settle()
    const parts = said.split('\n\n')
    expect([w.seen.skills.length - kicks[0], w.seen.submits.length - kicks[1], parts.length, said.startsWith('ATE loop: read todo-ops/RUN/LEDGER.md, do exactly ONE phase - phase 0 of'),
      parts[0]?.endsWith('\nThe operator answered (2026-10-01T12:00:02.000Z): BL-1: deep blue'), said.split('deep blue').length - 1, said.includes('Note from the operator'),
      parts[1]?.startsWith("Sent on the operator's resume (a typed reply in the terminal): the operator wants the run to go on. Continue without asking."),
      loopB(w).halted ?? null, Number(await w.clock.now())]).toEqual([0, 1, 2, true, true, 1, false, true, null, AT_AI2A])
  })

  // A kick is pending until the main-loop turn that starts with it (BUG-002, R:568-570): its mark is its first line, the
  // args line (R:5157, L-142), which that turn's start takes (R:7174). So while that turn runs, a typed resume at a halt
  // is queued as the run's kick, not skipped as one pending.
  test("PUB P10 S10ak-4 resume while the kick's turn runs: a cleared kick's mark is its args line, which its own turn takes at its start, so a typed resume at a halt while that turn runs kicks again, one clear-kick line each and no clear-kick-skipped line", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    const skills = w.seen.skills.length
    const first = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    const kick = String(w.seen.skills.at(-1) ?? '')
    expect([first, w.seen.skills.length - skills, kick.startsWith("Sent on the operator's resume (a typed reply in the terminal)"), loopB(w).halted ?? null,
      Number(await w.clock.now())]).toEqual([RESUMED_AK4, 1, true, null, AT_AI2A])
    await $.turn.start({ text: kick, turnId: 'k1' })
    // The run halted again while that turn runs, as a 🔵 halt is stored.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g2' }))
    await w.clock.advance(1_000)
    await w.clock.settle()
    const second = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    expect([second, w.seen.skills.length - skills, loopB(w).halted ?? null, linesA(w, 'clear-kick').length, linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null),
      Number(await w.clock.now())]).toEqual([RESUMED_AK4, 2, null, 2, [], AT_AI2A + 1_000])
  })

  // S10ak-4-7 (DECISIONS line 318 (6)(d)): `finish`'s own lines and its write (R:5245).
  // The world's clock starts at 12:00:00Z (`AT_AK47`).
  const AT_AK47 = Date.parse('2026-10-01T12:00:00Z')

  test("PUB P10 S10ak-4 completion's stored run: the completed run keeps the completion's banner and holds no deferred compaction's mark or moment", async ($, on) => {
    // The deferred compaction's own turn ends on the last phase's 🟢 (R:7258: the mark is that turn's; `decide` reads it at a ⏳ alone).
    const w = world(on, { [LEDGER]: ledgerAt('COMPLETE', 3) }, undefined, {
      [`loop:${ROOT}`]: { ...freshState(LEDGER, 3), moment: { kind: 'compacting', cause: 'pass', from: 2, next: 3 }, compactDue: { refresh: false, tries: 1, turn: 't' } },
    })
    expect([loopB(w).moment?.kind ?? null, loopB(w).compactDue?.turn ?? null, Number(await w.clock.now())]).toEqual(['compacting', 't', AT_AK47])
    await $.turn.complete(turn('Phase 3 done.\n🟢 COMPLETION STOP'))
    await w.clock.advance(1000)
    const run = loopB(w)
    // Rebased for Phase 17 slice F's turn 6 (DECISIONS 693 (3)): the end's one kick, saying the run is complete, is counted apart.
    const ends = w.seen.submits.filter(text => text.includes("The last phase passed. Commit the plan's files, by path. The run is complete")).length
    expect([run.armed, run.baseline, run.lastBanner ?? null, run.moment ?? null, run.compactDue ?? null, run.checkerDue ?? null, w.seen.toasts,
      linesA(w, 'complete').length, w.seen.compacts.length, w.seen.submits.length - ends, ends, Number(await w.clock.now())])
      .toEqual([false, 'COMPLETE', '🟢 COMPLETION STOP', null, null, null, ['🟢 done · LEDGER: every phase done; disarmed'], 1, 0, 0, 1, AT_AK47 + 1_000])
  })

  // Slice S10al-2 (part 4's fix round, try 5: the plants and pins, its first half; DECISIONS 2026-11-03, line 325 (6)(b)
  // and line 326 (8)): V10-1880 and V10-1860 to V10-1862 pinned as the tip does it, R:5134's refusal at each caller a
  // button's kick reaches, and S10al-1's greens that no test held, each stop timed by the world's clock.
  const TWO_AL2 = 'deep blue\nwith a white border'
  const saidAL2 = (reply: Promise<unknown>) => reply.then(r => JSON.stringify(r ?? null).slice(0, 60), () => 'threw')
  // S10aj-2's `sdk note at a halt` scene (validator 105's): phase 1 kicked and its turn begun, the run then stored halted
  // on a 🔵 with BL-1 open, 10 s on; the stop's state and time.
  const haltAL2 = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    return [!('authority' in loopB(w)), loopB(w).halted, itemB(w, 'BL-1').status, Number(await w.clock.now())]
  }

  // L-199: the SDK host's text that answers BL-1 and unparks no row rides the kick whole as the note (R:6967; loop.ts's
  // `kickArgs` keeps the note as typed).
  test("PUB P10 S10al-2 sdk note of two lines: the SDK host's text of two lines at a halt, answering BL-1 and unparking no row, clears the halt and kicks once, the whole text riding the kick as the operator's note", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    const skills = w.seen.skills.length
    const said = await saidAL2(sdkAI2a($, TWO_AL2))
    await w.clock.settle()
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, String(w.seen.skills.at(-1) ?? '').endsWith(`Note from the operator: ${TWO_AL2}`),
      loopB(w).halted ?? null, linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([RESUMED_AH2A, 'answered', 1, true, null, 1, AT_AK1])
  })

  // L-179 and L-218: an answer in the operator's own words that frees nothing and holds no step goes at once (R:4571), so
  // the wait is read again: the last item answered with nothing runnable halts the run; another still open keeps the wait,
  // its text as the scheduler reads it then. cycleB's run waits on P0.1 from 12:00:01Z.
  const WAITS_AL2 = 'waiting on you: P0.1 (phase 1 waits on them)'
  const NOTHING_AL2 = 'nothing runnable: phases 1, 2 wait on phases that are not done'
  test("PUB P10 S10al-2 nothing runnable: Claude's tool answering the last item a waiting run waits on, with nothing then runnable, halts the run as nothing runnable at once, with no step and no kick, its reply saying the run halts, and two minute ticks on it is still so", async ($, on) => {
    const w = world(on, cycleB())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    expect([loopB(w).halted ?? null, loopB(w).waiting ?? null, itemB(w, 'P0.1').status, Number(await w.clock.now())]).toEqual([null, WAITS_AL2, 'open', AT_AK32 + 1_000])
    const said = await answerAD($, 'P0.1', 'hello')
    await w.clock.settle()
    const read = async () => [loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).heldStart ?? null, kicksB(w) - kicks, Number(await w.clock.now())]
    const first = await read()
    await w.clock.advance(120_000)
    await w.clock.settle()
    expect([itemB(w, 'P0.1').status, said.includes(`The run halts: ${NOTHING_AL2}`), first, await read()]).toEqual([
      'answered', true, [NOTHING_AL2, null, null, 0, AT_AK32 + 1_000], [NOTHING_AL2, null, null, 0, AT_AK32 + 121_000],
    ])
  })

  test("PUB P10 S10al-2 still waiting: Claude's tool answering one of the two items a waiting run waits on keeps the wait, its text naming the item still open alone, with no step and no kick, and its reply names that wait", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none', ['- Prerequisites:', '  - P0.1 goal: the greeting word, hello or hi', '  - P0.2 goal: the farewell word, bye or ciao']),
      block(1, 'phase 0, P0.1, P0.2', 'none')]))
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    expect([loopB(w).halted ?? null, loopB(w).waiting ?? null, Number(await w.clock.now())]).toEqual([null, 'waiting on you: P0.1, P0.2 (phase 1 waits on them)', AT_AK32 + 1_000])
    const said = await answerAD($, 'P0.1', 'hello')
    await w.clock.settle()
    expect([itemB(w, 'P0.1').status, loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).heldStart ?? null, kicksB(w) - kicks,
      said.includes('waiting on you: P0.2 (phase 1 waits on them)'), Number(await w.clock.now())]).toEqual([
      'answered', null, 'waiting on you: P0.2 (phase 1 waits on them)', null, 0, true, AT_AK32 + 1_000,
    ])
  })

  // L-123 and L-219: a phase whose start is refused (R:5133-5137) is never kicked, whichever caller's kick it is: the run
  // halts naming the refusal, one clear-kick-skipped line, no clear-kick line and no kick. Phase 1 needs phase 0 and P0.1,
  // so once phase 0 passes the run waits on P0.1 alone (12:00:01Z), and P0.1's answer frees phase 1, never kicked.
  const ZERO_AL2 = ['- Prerequisites:', '  - P0.1 goal: the greeting word, hello or hi']
  const freesAL2 = () => filesB([block(0, 'none', 'none', ZERO_AL2), block(1, 'phase 0, P0.1', 'none')])
  // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1), 734): phase 1's heading misread (MISREAD_AL2), not removed, so
  // the plan reads with a fault, the resume drops no phase, and phase 1's start is refused as before.
  const noBlockAL2 = (w: ReturnType<typeof world>) => { w.files[`${ROOT}/TODO_RUN.md`] = ['# TODO_RUN', '', block(0, 'none', 'none', ZERO_AL2), MISREAD_AL2].join('\n') }
  // What a refused start leaves: the halt, the stored step, the kicks since `kicks`, the clear-kick-skipped and clear-kick
  // lines since `lines`, the held start's failures, phase 1's row and the time.
  const refusalAL2 = async (w: ReturnType<typeof world>, debug: string[], kicks: number, lines: number[]) => [
    loopB(w).halted ?? null, stepAG2(w), kicksB(w) - kicks, linesA(w, 'clear-kick-skipped').length - lines[0]!, linesA(w, 'clear-kick').length - lines[1]!,
    failedAG2(debug), rowB(w, 1).status, Number(await w.clock.now()),
  ]
  test("PUB P10 S10al-2 held wait step at a plan with no block: Claude's tool answering the one item a waiting run waits on holds a wait step; the plan then loses phase 1's block, and at the step's one-shot its start is refused, so the run halts naming the plan with one clear-kick-skipped line, no clear-kick line, no kick and no failed start", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, freesAL2())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    const lines = [linesA(w, 'clear-kick-skipped').length, linesA(w, 'clear-kick').length]
    expect([loopB(w).halted ?? null, loopB(w).waiting ?? null, rowB(w, 0).status, rowB(w, 1).status, Number(await w.clock.now())]).toEqual([
      null, WAITS_AL2, 'done', 'pending', AT_AK32 + 1_000])
    const said = await answerAD($, 'P0.1', 'hello')
    await w.clock.settle()
    expect([said.includes("Phase 1 starts after the footer's minute"), stepAG2(w), Number(await w.clock.now())]).toEqual([
      true, ['wait', [], AT_AK32 + 1_000 + DASH.FOOTER_MS], AT_AK32 + 1_000])
    noBlockAL2(w)
    await w.clock.advance(DASH.FOOTER_MS + 600)
    await w.clock.settle()
    expect(await refusalAL2(w, debug, kicks, lines)).toEqual([NO_BLOCK_AK45, null, 0, 1, 0, 0, 'pending', AT_AK32 + 1_600 + DASH.FOOTER_MS])
  })

  test("PUB P10 S10al-2 clear halt at a plan with no block: Clear halt pressed at a run halted as nothing runnable whose plan has lost phase 1's block has its start refused, so the run halts naming the plan with one clear-kick-skipped line, no clear-kick line and no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, cycleB())
    expect(await refusedAK45($, w)).toEqual([NOTHING_AL2, AT_AK32 + 1_000])
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    const lines = [linesA(w, 'clear-kick-skipped').length, linesA(w, 'clear-kick').length]
    expect([(await ui.find({ key: 'resume' })) !== undefined, Number(await w.clock.now())]).toEqual([true, AT_AK32 + 11_000])
    const said = await saidAL2(ui.press({ key: 'resume' }))
    await w.clock.settle()
    await ui.unmount()
    expect([said, ...(await refusalAL2(w, debug, kicks, lines))]).toEqual([PRESSED_AI2A, NO_BLOCK_AK45, null, 0, 1, 0, 0, 'pending', AT_AK32 + 11_000])
  })

  test("PUB P10 S10al-2 box answer at a plan with no block: a box answer of the one item a waiting run waits on ends the wait at once, and the start of the phase it frees, whose block the plan has lost, is refused, so the run halts naming the plan with one clear-kick-skipped line, no clear-kick line and no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, freesAL2())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const kicks = kicksB(w)
    const lines = [linesA(w, 'clear-kick-skipped').length, linesA(w, 'clear-kick').length]
    noBlockAL2(w)
    expect([loopB(w).waiting ?? null, rowB(w, 1).status, Number(await w.clock.now())]).toEqual([WAITS_AL2, 'pending', AT_AK32 + 1_000])
    await boxE($, w, 'answer P0.1 hello')
    await w.clock.settle()
    expect([itemB(w, 'P0.1').status, loopB(w).waiting ?? null, ...(await refusalAL2(w, debug, kicks, lines))]).toEqual([
      'answered', null, NO_BLOCK_AK45, null, 0, 1, 0, 0, 'pending', AT_AK32 + 1_000])
  })

  // Where the kick's phase was kicked before (a parked row unparked), its snapshot is kept and the plan is not read again
  // (R:1527-1529), so the start a halt's kick meets is refused only by the record's write (R:1532): here the write of
  // the run's record at the phase's start, the `n`th since the hook is on, refused once and counted.
  const unrecordedAL2 = (n: number, seen: { writes: number; laid: number }): RefuseAH2a => (kind, at) => {
    if (kind !== 'write' || at !== RECORD_B) return false
    seen.writes += 1
    if (seen.writes !== n) return false
    seen.laid += 1
    return true
  }
  const UNRECORDED_AL2 = "the run's record could not be written: no implementation for fs.write"
  // What a refused start at a halt's kick leaves: the refusals laid, the halt, the stored step, the kicks since `kicks`,
  // the clear-kick-skipped, clear-kick and record-unwritten lines since `lines`, the held start's failures, phase 0's row
  // and the time.
  const unstartedAL2 = async (w: ReturnType<typeof world>, debug: string[], seen: { laid: number }, kicks: number, lines: number[]) => [
    seen.laid, loopB(w).halted ?? null, stepAG2(w), kicksB(w) - kicks, linesA(w, 'clear-kick-skipped').length - lines[0]!,
    linesA(w, 'clear-kick').length - lines[1]!, linesA(w, 'record-unwritten').length - lines[2]!, failedAG2(debug), rowB(w, 0).status, Number(await w.clock.now()),
  ]
  test("PUB P10 S10al-2 held halt step unrecorded: Claude's tool answering BL-1 at a halt holds a halt step; at its one-shot the halt clears and the start of the phase it unparked cannot be recorded, so the run halts naming the refusal with one clear-kick-skipped line, no clear-kick line, no kick and no failed start", async ($, on) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    expect([loopB(w).halted ?? null, stepAG2(w), rowB(w, 0).status, Number(await w.clock.now())]).toEqual([HALTED_B, ['halt', [0], AT_AI2A + DASH.FOOTER_MS], 'pending', AT_AI2A])
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    const kicks = kicksB(w)
    const lines = [linesA(w, 'clear-kick-skipped').length, linesA(w, 'clear-kick').length, linesA(w, 'record-unwritten').length]
    expect([stepAG2(w) !== null, Number(await w.clock.now())]).toEqual([true, AT_AI2A + DASH.FOOTER_MS + 499])
    const seen = { writes: 0, laid: 0 }
    f.refuse = unrecordedAL2(2, seen)
    f.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    expect(await unstartedAL2(w, debug, seen, kicks, lines)).toEqual([1, UNRECORDED_AL2, null, 0, 1, 0, 0, 0, 'pending', AT_AI2A + DASH.FOOTER_MS + 501])
  })

  test("PUB P10 S10al-2 box answer at a halt unrecorded: a box answer of BL-1 at a halt clears it at once, and the start of the phase it unparked cannot be recorded, so the run halts naming the refusal with one clear-kick-skipped line, no clear-kick line and no kick", async ($, on) => {
    const debug = debugAA(on)
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    const lines = [linesA(w, 'clear-kick-skipped').length, linesA(w, 'clear-kick').length, linesA(w, 'record-unwritten').length]
    expect([loopB(w).halted ?? null, itemB(w, 'BL-1').status, rowB(w, 0).status, Number(await w.clock.now())]).toEqual([HALTED_B, 'open', 'parked', AT_AI2A])
    const seen = { writes: 0, laid: 0 }
    f.refuse = unrecordedAL2(3, seen)
    f.on = true
    await boxE($, w, 'answer BL-1 deep blue')
    await w.clock.settle()
    f.on = false
    expect([itemB(w, 'BL-1').status, ...(await unstartedAL2(w, debug, seen, kicks, lines))]).toEqual(['answered', 1, UNRECORDED_AL2, null, 0, 1, 0, 0, 0, 'pending', AT_AI2A])
  })

  // L-128: Clear halt's kick is skipped while another is pending (`clear-kick-skipped`, `barred`), the halt drawn by the
  // add-on itself (a hot reload redraws the stored run before the band mounts; S10al-1's p12).
  test("PUB P10 S10al-2 clear halt with a kick pending: Clear halt pressed at a halt drawn while phase 1's kick is pending clears the halt with no kick and one clear-kick-skipped line barred kick-pending", async ($, on) => {
    const w = await pendingAK1($, on)
    const skills0 = w.seen.skills.length
    await $.session.start(START)
    await w.clock.settle()
    const reloaded = [w.seen.skills.length - skills0, loopB(w).halted ?? null]
    const ui = await bandC($)
    expect([(await ui.find({ key: 'resume' })) !== undefined, Number(await w.clock.now())]).toEqual([true, AT_AK1])
    const skills = w.seen.skills.length
    const submits = w.seen.submits.length
    const toasts = await pressAA(w, ui, 'resume').catch((error: unknown) => `threw: ${String(error).slice(0, 120)}`)
    await w.clock.settle()
    const got = [reloaded, toasts, w.seen.skills.length - skills, w.seen.submits.length - submits, loopB(w).halted ?? null,
      linesA(w, 'clear-kick-skipped').map(l => l.barred ?? null), linesA(w, 'clear-kick').length, Number(await w.clock.now())]
    await ui.unmount()
    expect(got).toEqual([[0, HALTED_B], [], 0, 0, null, ['kick-pending'], 0, AT_AK1])
  })

  // L-19 (with L-128's kick queued behind the running turn): a halt cleared behind the operator's own running turn kicks
  // once, queued; that turn then ends with no banner, and the run halts `no banner at turn end` (S10al-1's p15; the
  // design question goes to the operator's look, DECISIONS line 326 (6)).
  const endedAL2 = async ($: Engine, on: On, answered: boolean, act: ($: Engine) => Promise<unknown>) => {
    const { w } = worldAH2a(on)
    await haltsAD2($, w)
    if (answered) await answerAD($, 'BL-1', 'deep blue')
    await w.clock.advance(10_000)
    await w.clock.settle()
    await $.turn.start({ text: 'Which colour did we pick?', turnId: 'q1' })
    await w.clock.settle()
    const kicks = kicksB(w)
    const before = [loopB(w).halted ?? null, itemB(w, 'BL-1').status, Number(await w.clock.now())]
    await act($).catch(() => null)
    await w.clock.settle()
    const cleared = [kicksB(w) - kicks, loopB(w).halted ?? null, linesA(w, 'clear-kick').length, Number(await w.clock.now())]
    await $.turn.complete(turn('Blue, I think.', { turnId: 'q1' }))
    await w.clock.settle()
    return [before, cleared, [loopB(w).halted ?? null, loopB(w).armed, kicksB(w) - kicks, Number(await w.clock.now())]]
  }
  test("PUB P10 S10al-2 typed resume behind a turn: a typed resume clears a halt behind the operator's running turn and kicks once, queued; that turn then ends with no banner and the run halts no banner at turn end", async ($, on) => {
    expect(await endedAL2($, on, true, e => typedAH2a(e, 'resume'))).toEqual([
      [HALTED_B, 'answered', AT_AI2A], [1, null, 1, AT_AI2A], ['no banner at turn end', true, 1, AT_AI2A]])
  })
  test("PUB P10 S10al-2 message behind a turn: a message that answers BL-1 clears a halt behind the operator's running turn and kicks once, queued; that turn then ends with no banner and the run halts no banner at turn end", async ($, on) => {
    expect(await endedAL2($, on, false, e => typedAH2a(e, 'deep blue'))).toEqual([
      [HALTED_B, 'open', AT_AI2A], [1, null, 1, AT_AI2A], ['no banner at turn end', true, 1, AT_AI2A]])
  })

  // L-220 and dash.ts:231-232: after an Undo, the band's Backlog tab counts the run's open items (S10al-1's p11a and p9b).
  const tabAL2 = async (ui: Awaited<ReturnType<typeof bandC>>) => (bandRows(await ui.drawn())[0] ?? '').split('  ').find(tab => tab.startsWith('Backlog')) ?? null
  const openTabAL2 = (w: ReturnType<typeof world>) => {
    const n = itemsA(w).filter(item => item.status === 'open').length
    return `Backlog${n > 0 ? [...String(n)].map(digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('') : ''}`
  }
  // BL-1 answered through the tool 10 s after `haltsAD2`'s halt (12:00:12Z), and the clock 10 s on again; then the
  // Undo of it pressed, asserted drawn first: the tab before and after, the run's open items read the same way, the
  // press's toasts, BL-1's status and the time.
  const undoneAL2 = async ($: Engine, w: ReturnType<typeof world>, ui: Awaited<ReturnType<typeof bandC>>, lay?: () => void) => {
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([(await ui.find({ key: 'unanswer:BL-1' })) !== undefined, Number(await w.clock.now())]).toEqual([true, AT_AI2A + 10_000])
    const before = [await tabAL2(ui), openTabAL2(w)]
    lay?.()
    const toasts = await pressAA(w, ui, 'unanswer:BL-1').catch((error: unknown) => `threw: ${String(error).slice(0, 120)}`)
    await w.clock.settle()
    return [before, [await tabAL2(ui), openTabAL2(w)], toasts, itemB(w, 'BL-1').status, Number(await w.clock.now())]
  }
  test("PUB P10 S10al-2 undo of its own step, the tab: the Undo of an answer that took no step and holds its own parks its row again, and the band's Backlog tab counts the run's open items again", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    const got = await undoneAL2($, w, ui)
    await ui.unmount()
    expect([got, rowB(w, 0).status]).toEqual([[['Backlog', 'Backlog'], ['Backlog¹', 'Backlog¹'], [], 'open', AT_AI2A + 10_000], 'parked'])
  })

  // The run armed anew as it stands (`anewAG2`: the run kept under a new epoch) at the Undo's read of the run's record
  // (R:4190, the read in `reparkedRows`), once and counted: it arms anew before the record's write (R:4195), so row 0 is
  // left pending, and the new arming's own write draws the band (S10al-1's p9b). Under Claude Code 2.1.326 no stack names a
  // read's caller (DECISIONS line 401), so the read is found by its state: the first read of the record once the Undo's
  // step has saved the run without `heldAnswer` (its earlier read, R:5191, comes while the run still holds it).
  test("PUB P10 S10al-2 undo at a new arming, the tab: the Undo of an answer whose run is armed anew as it stands at the Undo's record read leaves row 0 pending, and the band's Backlog tab counts the run's open items again", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const ui = await bandC($)
    const seen = { reads: 0 }
    f.refuse = (kind, at) => {
      if (kind !== 'read' || at !== RECORD_B || seen.reads > 0 || (loopB(w).heldAnswer ?? null) !== null) return false
      seen.reads += 1
      anewAG2(w)
      return false
    }
    const got = await undoneAL2($, w, ui, () => { f.on = true })
    f.on = false
    await w.clock.settle()
    const after = [seen.reads, await tabAL2(ui), openTabAL2(w), rowB(w, 0).status, Number(await w.clock.now())]
    await ui.unmount()
    expect([got, after]).toEqual([[['Backlog', 'Backlog'], ['Backlog¹', 'Backlog¹'], [], 'open', AT_AI2A + 10_000], [1, 'Backlog¹', 'Backlog¹', 'pending', AT_AI2A + 10_000]])
  })

  // Slice S10al-2-2 (part 4's fix round, try 5: the plants and pins, its second part; DECISIONS 2026-11-03, line 325 (6)(b),
  // and 2026-11-04, line 327 (6)): validator 97's m06, m07, m15, m17 and m18 pinned as the tip does them, with m18's two
  // branches, each stop timed by the world's clock.
  // The run's holder made another session whose lease lapsed two minutes ago by the world's clock. Reachable, by validator
  // 105's read of the code: the owner is written only by a session start's takeover (R:6739-6740, `mayTakeOver`, which
  // takes no halted run) and by the gate's clear (R:5063), so a session that started while that holder was live meets its
  // lapsed lease at a later message. Laid in the store, as the older lapsed-holder tests lay it.
  const quietAL22 = async (w: ReturnType<typeof world>) => {
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'dead-sess', beat: Number(await w.clock.now()) - 120_000 }))
  }
  // waitsAD2's run, waiting on BL-1, 10 s on; the stop's state and time.
  const waitAL22 = async ($: Engine, w: ReturnType<typeof world>) => {
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    return [loopB(w).halted ?? null, typeof loopB(w).waiting, itemB(w, 'BL-1').status, Number(await w.clock.now())]
  }
  const AT_AL22 = Date.parse('2026-10-01T12:00:12Z')
  // The halt's clear write (the run stored with no halt) refused by the store once, each refusal laid counted.
  const clearRefusedAL22 = (seen: { laid: number }): RefuseAH2a => (kind, at, value) => {
    if (seen.laid > 0 || kind !== 'set' || at !== KEY_AH2A || value?.halted !== null) return false
    seen.laid += 1
    return true
  }

  // L-130 (BUG-001): the operator's message that answers BL-1 and unparks no row rides the kick whole as the note (R:7026).
  test("PUB P10 S10al-2 message note of two lines: the operator's message of two lines at a halt, answering BL-1 and unparking no row, clears the halt and kicks once, the whole text riding the kick as the operator's note", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    const skills = w.seen.skills.length
    const said = await saidAL2(typedAH2a($, TWO_AL2))
    await w.clock.settle()
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, String(w.seen.skills.at(-1) ?? '').endsWith(`Note from the operator: ${TWO_AL2}`),
      loopB(w).halted ?? null, linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([RESUMED_AH2A, 'answered', 1, true, null, 1, AT_AK1])
  })

  // L-130 ("A halt the message cannot clear leaves the text as typed") and L-199: the SDK host's text that answers BL-1 at
  // a halt whose clear the store refuses goes on as sent, the halt kept; the refusal comes before any kick is asked
  // (R:6966-6967: `clearedKick` is called only once the clear is saved).
  test("PUB P10 S10al-2 sdk text at a halt whose clear is refused: the SDK host's text at a halt, answering BL-1 with the halt's clear refused once by the store, goes on as sent with no kick and no clear-kick line, the halt kept", async ($, on) => {
    const { w, f } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    const [skills, seen] = [w.seen.skills.length, { laid: 0 }]
    f.refuse = clearRefusedAL22(seen)
    f.on = true
    const said = await saidAL2(sdkAI2a($, 'deep blue'))
    await w.clock.settle()
    f.on = false
    expect([said.startsWith('{"text":"deep blue"'), seen.laid, itemB(w, 'BL-1').status, w.seen.skills.length - skills, loopB(w).halted ?? null,
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([true, 1, 'answered', 0, HALTED_B, 0, AT_AK1])
  })

  // L-130 (the comment at R:7016-7020): the operator's message the same, typed (R:7025-7026).
  test("PUB P10 S10al-2 message at a halt whose clear is refused: the operator's message at a halt, answering BL-1 with the halt's clear refused once by the store, goes on as typed with no kick and no clear-kick line, the halt kept", async ($, on) => {
    const { w, f } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    const [skills, seen] = [w.seen.skills.length, { laid: 0 }]
    f.refuse = clearRefusedAL22(seen)
    f.on = true
    const said = await saidAL2(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    f.on = false
    expect([said.startsWith('{"text":"deep blue"'), seen.laid, itemB(w, 'BL-1').status, w.seen.skills.length - skills, loopB(w).halted ?? null,
      linesA(w, 'clear-kick').length, Number(await w.clock.now())]).toEqual([true, 1, 'answered', 0, HALTED_B, 0, AT_AK1])
  })

  // L-179 (design note 4, E(4); the comment at R:6985-6986): a typed `resume` at a run waiting on BL-1 whose holder's lease
  // lapsed is dropped with the wait's words, `waitWords` reading the lease by the world's clock (R:6989, called at R:7003).
  // Its other call, R:7001, comes after a clear that was saved: the clear refuses a live holder (R:5007 to R:3468) and
  // takes a lapsed one's run (R:5063), so there the lease is this session's own, read the same at any clock.
  test("PUB P10 S10al-2 resume at a wait whose holder went quiet: a typed resume at a run waiting on BL-1, held by another session whose lease lapsed, is dropped with the wait's words; BL-1 stays open, the run still waits, the owner is unchanged, and there is no kick and no submit", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await waitAL22($, w)).toEqual([null, 'string', 'open', AT_AL22])
    await quietAL22(w)
    expect([loopB(w).owner, AT_AL22 - Number(loopB(w).beat), Number(await w.clock.now())]).toEqual(['dead-sess', 120_000, AT_AL22])
    const [skills, submits, waiting] = [w.seen.skills.length, w.seen.submits.length, loopB(w).waiting]
    const said = await saidAL2(typedAH2a($, 'resume'))
    await w.clock.settle()
    expect([said.startsWith('{"drop":"ATE: 🔵 '), itemB(w, 'BL-1').status, loopB(w).waiting === waiting, loopB(w).halted ?? null, loopB(w).owner,
      w.seen.skills.length - skills, w.seen.submits.length - submits, Number(await w.clock.now())]).toEqual([true, 'open', true, null, 'dead-sess', 0, 0, AT_AL22])
  })

  // L-130 (BUG-001; R-24 and R:5061-5063): at a 🔵 halt whose other holder's lease lapsed, the operator's message answers
  // BL-1, takes the run over with the halt's clear, and kicks once with its words as the note (R:7022, by the world's clock).
  test("PUB P10 S10al-2 message at a halt whose holder went quiet: the operator's message at a halt held by another session whose lease lapsed answers BL-1, takes the run over with the halt's clear, and kicks once with its words as the note", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    await quietAL22(w)
    expect([loopB(w).owner, AT_AK1 - Number(loopB(w).beat), loopB(w).halted, Number(await w.clock.now())]).toEqual(['dead-sess', 120_000, HALTED_B, AT_AK1])
    const skills = w.seen.skills.length
    const said = await saidAL2(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, String(w.seen.skills.at(-1) ?? '').endsWith('Note from the operator: deep blue'),
      loopB(w).halted ?? null, loopB(w).owner !== 'dead-sess', Number(loopB(w).beat), linesA(w, 'clear-kick').length, Number(await w.clock.now())])
      .toEqual([RESUMED_AH2A, 'answered', 1, true, null, true, AT_AK1, 1, AT_AK1])
  })

  // L-130 and L-179: at a run waiting on BL-1 whose other holder's lease lapsed, the operator's message answers BL-1 (R:7022,
  // by the world's clock, its wait branch R:7028).
  // 2026-11-04, slice S10al-2-3 (DECISIONS line 328 (3)): narrowed to BL-1 answered and the world's clock. The wait's end at
  // a lapsed holder (the kick, phase 0's row, the reply) is F5's, a candidate for S10al-3, and held by no test.
  test("PUB P10 S10al-2 message at a wait whose holder went quiet: the operator's message at a run waiting on BL-1, held by another session whose lease lapsed, answers BL-1", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await waitAL22($, w)).toEqual([null, 'string', 'open', AT_AL22])
    await quietAL22(w)
    expect([loopB(w).owner, AT_AL22 - Number(loopB(w).beat), rowB(w, 0).status, Number(await w.clock.now())]).toEqual(['dead-sess', 120_000, 'parked', AT_AL22])
    await saidAL2(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    expect([itemB(w, 'BL-1').status, Number(await w.clock.now())]).toEqual(['answered', AT_AL22])
  })

  // 2026-11-04, slice S10al-2-3b (DECISIONS line 329 (7), line 327 (4)): L-123 and C-49, a phase whose start is refused
  // (R:5133-5137) is never kicked at a caller whose kick is no button's (`button` false: the SDK host's resume R:6928 and
  // text R:6967 and the operator's message R:7026 at a halt's kick; the SDK host's text R:6970 and the message R:7031 at a
  // wait's end), each on S10al-2-3's probe: the run halts naming the refusal, with one clear-kick-skipped line naming this
  // session's owner, no clear-kick line and no skill; the act's own prompt is its one submit. No reply, text passed on,
  // line or toast is read: at a wait's end they are F4's (line 329 (3)), and no rule names the text's path after a refused
  // start at a halt's kick.
  const markAL23 = (w: ReturnType<typeof world>) => ({ owner: loopB(w).owner ?? null, skills: w.seen.skills.length,
    submits: w.seen.submits.length, skipped: linesA(w, 'clear-kick-skipped').length, kick: linesA(w, 'clear-kick').length })
  // What a refused start leaves since the mark: the halt, whether the run waits, the skills and the submits added, the
  // clear-kick-skipped lines added, whether the last one names the owner the store held at the mark, the clear-kick lines
  // added and the time.
  const refusedAL23 = async (w: ReturnType<typeof world>, m: ReturnType<typeof markAL23>) => [
    loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', w.seen.skills.length - m.skills, w.seen.submits.length - m.submits,
    linesA(w, 'clear-kick-skipped').length - m.skipped, m.owner !== null && linesA(w, 'clear-kick-skipped').at(-1)?.owner === m.owner,
    linesA(w, 'clear-kick').length - m.kick, Number(await w.clock.now()),
  ]
  // At a wait's end, a plan with no block (S10al-2-3's a2 and a3): phase 0 passed, the run waits on P0.1 (12:00:01Z), and
  // the plan then loses phase 1's block; phase 1 needs phase 0 and P0.1 and was never kicked.
  const waitNoBlockAL23 = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    noBlockAL2(w)
    return [!('authority' in loopB(w)), loopB(w).halted ?? null, loopB(w).waiting ?? null, itemB(w, 'P0.1').status, rowB(w, 1).status, Number(await w.clock.now())]
  }
  // refusedAK45's halt (S10al-2-3's b1 and b2): nothing runnable, phase 1 never kicked and its block gone (12:00:01Z).
  const edgeAL23 = async ($: Engine, w: ReturnType<typeof world>) => {
    expect(await refusedAK45($, w)).toEqual([NOTHING_AL2, AT_AK32 + 1_000])
    await w.clock.settle()
    return [!('authority' in loopB(w)), loopB(w).halted ?? null, rowB(w, 1).status, Number(await w.clock.now())]
  }

  test("PUB P10 S10al-2 typed resume at a plan with no block: a typed resume at a run halted as nothing runnable whose plan has lost phase 1's block clears the halt and has its start refused, so the run halts naming the plan with one clear-kick-skipped line of this session, no clear-kick line and no skill", async ($, on) => {
    const w = world(on, cycleB())
    expect(await edgeAL23($, w)).toEqual([true, NOTHING_AL2, 'pending', AT_AK32 + 1_000])
    const m = markAL23(w)
    await saidAL2(typedAH2a($, 'resume'))
    await w.clock.settle()
    expect(await refusedAL23(w, m)).toEqual([NO_BLOCK_AK45, false, 0, 1, 1, true, 0, AT_AK32 + 1_000])
  })

  test("PUB P10 S10al-2 sdk text at a halt unrecorded: the SDK host's text answering BL-1 at a 🔵 halt clears it, and the start of the phase it unparked cannot be recorded, so the run halts naming the refusal with one clear-kick-skipped line of this session, no clear-kick line and no skill", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([!('authority' in loopB(w)), loopB(w).halted ?? null, itemB(w, 'BL-1').status, rowB(w, 0).status, Number(await w.clock.now())]).toEqual([
      true, HALTED_B, 'open', 'parked', AT_AI2A])
    const [m, seen] = [markAL23(w), { writes: 0, laid: 0 }]
    // The 3rd write of the run's record from here is the start's: the answer's, the reopen's, the start's.
    f.refuse = unrecordedAL2(3, seen)
    f.on = true
    await saidAL2(sdkAI2a($, 'deep blue'))
    await w.clock.settle()
    f.on = false
    expect([itemB(w, 'BL-1').status, seen.laid, ...(await refusedAL23(w, m))]).toEqual(['answered', 1, UNRECORDED_AL2, false, 0, 1, 1, true, 0, AT_AI2A])
  })

  test("PUB P10 S10al-2 message clearing a halt at a plan with no block: the operator's message at a run halted as nothing runnable whose plan has lost phase 1's block clears the halt and has its start refused, so the run halts naming the plan with one clear-kick-skipped line of this session, no clear-kick line and no skill", async ($, on) => {
    const w = world(on, cycleB())
    expect(await edgeAL23($, w)).toEqual([true, NOTHING_AL2, 'pending', AT_AK32 + 1_000])
    const m = markAL23(w)
    await saidAL2(typedAH2a($, 'go on'))
    await w.clock.settle()
    expect(await refusedAL23(w, m)).toEqual([NO_BLOCK_AK45, false, 0, 1, 1, true, 0, AT_AK32 + 1_000])
  })

  test("PUB P10 S10al-2 sdk text ending a wait at a plan with no block: the SDK host's text answering the one item a waiting run waits on ends the wait, and the start of the phase it frees, whose block the plan has lost, is refused, so the run halts naming the plan with one clear-kick-skipped line of this session, no clear-kick line and no skill", async ($, on) => {
    const w = world(on, freesAL2())
    expect(await waitNoBlockAL23($, w)).toEqual([true, null, WAITS_AL2, 'open', 'pending', AT_AK32 + 1_000])
    const m = markAL23(w)
    await saidAL2(sdkAI2a($, 'hello'))
    await w.clock.settle()
    expect([itemB(w, 'P0.1').status, ...(await refusedAL23(w, m))]).toEqual(['answered', NO_BLOCK_AK45, false, 0, 1, 1, true, 0, AT_AK32 + 1_000])
  })

  test("PUB P10 S10al-2 message ending a wait at a plan with no block: the operator's message answering the one item a waiting run waits on ends the wait, and the start of the phase it frees, whose block the plan has lost, is refused, so the run halts naming the plan with one clear-kick-skipped line of this session, no clear-kick line and no skill", async ($, on) => {
    const w = world(on, freesAL2())
    expect(await waitNoBlockAL23($, w)).toEqual([true, null, WAITS_AL2, 'open', 'pending', AT_AK32 + 1_000])
    const m = markAL23(w)
    await saidAL2(typedAH2a($, 'hello'))
    await w.clock.settle()
    expect([itemB(w, 'P0.1').status, ...(await refusedAL23(w, m))]).toEqual(['answered', NO_BLOCK_AK45, false, 0, 1, 1, true, 0, AT_AK32 + 1_000])
  })

  // Slice S10al-2-4 (part 4's fix round, try 5: the plants and pins, its fourth part; DECISIONS 2026-11-04, line 327 (6) and
  // line 328 (5)): validator 107's b4325-text-empty, validator 108's r2131-held and R:6963's clock argument pinned as the
  // tip does them, each stop timed by the world's clock.
  // The words of the add-on's `$.ui.log` lines, seen through the world's `on` as each `ui.log` handler is called; it adds
  // no handler (in `goAH2a`'s scene its own `debugAA` is the one called).
  const wordsAL24 = (on: On) => {
    const lines: string[] = []
    return { on: beforeAA(on, 'ui.log', e => { lines.push(String(e.text)) }), lines }
  }
  // The reopen's write of the run's record refused once (once the halt is cleared, as `refusedAK4`'s first test refuses
  // it), then the next read of the run, once: by the code the `record-unwritten` line's own read (`log`, R:663, through
  // `load`), in `reopened`'s try as `clearedKick` calls it. Under Claude Code 2.1.326 no stack names it (DECISIONS line
  // 401), so the refused read's state is kept instead of its frames: the events the file took since the hook's first call,
  // the resume's `operator` line and no `record-unwritten` or `clear-kick` line yet. Each refusal laid counted.
  const lineReadAL24 = (w: ReturnType<typeof world>, seen: { laid: number; lines: unknown[][] }): RefuseAH2a => {
    let wrote = false
    let read = false
    let from = -1
    return (kind, at) => {
      if (from < 0) from = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
      if (!wrote && kind === 'write' && at === RECORD_B && loopB(w).halted == null) {
        wrote = true
        seen.laid += 1
        return true
      }
      if (wrote && !read && kind === 'get' && at === KEY_AH2A) {
        read = true
        seen.laid += 1
        seen.lines.push(linesAK4(w, from).map(l => l[0]))
        return true
      }
      return false
    }
  }
  // A typed `resume` 10 s on, with `refuse` on through its act (`resumeAK4`'s act, without its `markAK4`, which takes the
  // store's read for itself): the stop's state and time asserted before it; then the reply (a throw read as `threw`),
  // the skills and the submits it added, apart, the event lines since the stop, the stored run and the time.
  const resumeAL24 = async ($: Engine, w: ReturnType<typeof world>, f: { on: boolean; refuse: RefuseAH2a }, refuse: RefuseAH2a) => {
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([loopB(w).halted ?? null, !('authority' in loopB(w)), rowB(w, 0).status, Number(await w.clock.now())]).toEqual([HALTED_B, true, 'parked', AT_AI2A])
    const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
    const [skills, submits] = [w.seen.skills.length, w.seen.submits.length]
    f.refuse = refuse
    f.on = true
    const said = await saidAL2(typedAH2a($, 'resume'))
    f.on = false
    await w.clock.settle()
    return [said, w.seen.skills.length - skills, w.seen.submits.length - submits, linesAK4(w, count), runAK4(w), Number(await w.clock.now())]
  }

  // L-219 (THE RULE (1); R:4325, noted at R:4403): the held start's one debug line names the refusal its go met. The
  // other two catches (R:6780, R:6791) print the same `noted` line; no event line carries the words (the throw's words
  // reach `noted` alone).
  test("PUB P10 S10al-2 held start's unsaved clear, its words: a held halt step whose go cannot write the halt's clear writes one debug line that a held start failed, naming the refusal: the halt's clear could not be saved", async ($, on) => {
    const words = wordsAL24(on)
    const seen = { laid: 0 }
    const got = await goAH2a($, words.on, false, () => clearRefusedAL22(seen), async w => {
      expect([loopB(w).halted ?? null, itemB(w, 'BL-1').status, stepAG2(w), Number(await w.clock.now())]).toEqual([HALTED_B, 'open', null, Date.parse('2026-10-01T12:00:02Z')])
    })
    expect([words.lines.filter(t => t.startsWith('ate: a held start failed')), (got.w.files[EVENTS] ?? '').split('\n').filter(l => l.includes('could not be saved')),
      seen.laid, got.shot, got.tick, Number(await got.w.clock.now())]).toEqual([
      ["ate: a held start failed (the halt's clear could not be saved)"], [], 1, [1, 0, HALT_AH2A, true, false, 'pending', 0], WENT_AH2A,
      Date.parse('2026-10-01T12:03:12.501Z'),
    ])
  })

  // L-59 and the reopen's rule (R:2116-2120; R:2131-2137): outside the held start's go a refused reopen throws nothing. Where
  // the run's record cannot be written and the `record-unwritten` line's own read of the run is then refused once, the
  // catch writes the line naming that refusal (R:2135) and returns null, so the cleared run is kicked as before (R:5126).
  // Validator 108's V10-1941, on `refusedAK4`'s scene; nothing of the record's or the ledger's files is read here.
  test("PUB P10 S10al-2 reopen unwritten, its line's read refused: a typed resume whose reopen cannot write the run's record, and whose record-unwritten line then cannot read the run once, writes that line naming the second refusal, answers as cleared and kicks once", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const seen = { laid: 0, lines: [] as unknown[][] }
    const got = await resumeAL24($, w, f, lineReadAL24(w, seen))
    expect([...got, seen.laid, seen.lines]).toEqual([
      RESUMED_AH2A, 1, 0, [['operator', null, null, null], ['record-unwritten', null, 'no implementation for store.get', null], ['clear-kick', null, null, null]],
      [true, null, null, 1, AT_AK32, null], AT_AI2A, 2, [['operator']],
    ])
  })

  // L-199 with L-130 (R-24 and R:5061-5063): the SDK host's text, as the operator's message does, at a 🔵 halt whose other
  // holder's lease lapsed answers BL-1, takes the run over with the halt's clear, and kicks once with its words as the
  // note, the text itself sent on as no prompt (R:6963, the lease read by the world's clock; R:6966-6968).
  test("PUB P10 S10al-2 sdk text at a halt whose holder went quiet: the SDK host's text at a halt held by another session whose lease lapsed answers BL-1, takes the run over with the halt's clear, and kicks once with its words as the note", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await haltAL2($, w)).toEqual([true, HALTED_B, 'open', AT_AK1])
    await quietAL22(w)
    expect([loopB(w).owner, AT_AK1 - Number(loopB(w).beat), loopB(w).halted, Number(await w.clock.now())]).toEqual(['dead-sess', 120_000, HALTED_B, AT_AK1])
    const [skills, submits] = [w.seen.skills.length, w.seen.submits.length]
    const said = await saidAL2(sdkAI2a($, 'deep blue'))
    await w.clock.settle()
    expect([said, itemB(w, 'BL-1').status, w.seen.skills.length - skills, w.seen.submits.length - submits,
      String(w.seen.skills.at(-1) ?? '').endsWith('Note from the operator: deep blue'), loopB(w).halted ?? null, loopB(w).owner !== 'dead-sess',
      Number(loopB(w).beat), linesA(w, 'clear-kick').length, Number(await w.clock.now())])
      .toEqual([RESUMED_AH2A, 'answered', 1, 0, true, null, true, AT_AK1, 1, AT_AK1])
  })

  // ---- PUB P10 S10al-3 (Phase 10, part 4's fix round, try 5: F1, V10-2000's class; DECISIONS lines 325 (6)(c), 326 (2)
  // and 333): the held step's go acts on its own arming alone. Each test arms the run anew at one read the go acts on after
  // `heldWhy`'s check, and holds L-219 (a step whose arming is gone is dropped with one `start-dropped` line, `another-arming`,
  // and no kick) and L-94 (the check made again after the reads, nothing awaited before the submit): from the lay on, one
  // line, no kick, no draw, and the new arming's stored run, record, ledger and backlog as the lay left them. ----
  const KEY_AL3 = `loop:${ROOT}`
  // A read the go makes, by a moment at or before it and its place from it (DECISIONS line 401: under Claude Code 2.1.326
  // no stack names a store read's caller): the `nth` read (1 the first) of the run (`get`), of the run's record (`read`) or
  // of the ledger file (`ledger`) at or after the moment `from` (the moments are `hookAL3`'s).
  type LayAL3 = { at: 'get' | 'read' | 'ledger'; from: 'take' | 'heldWhy' | 'waitEnd' | 'operator' | 'started' | 'answered' | 'hook'; nth?: number }
  type SeenAL3 = { at: number; other: boolean; count: number; laid: number; writes: number; facts: string; snap: unknown[] }
  // What a write of the run changes but its heartbeat: armed, halted, waiting, the held step and answer, the index, the
  // arming, the owner, the gate, a validator out and the gate's kind.
  const factsAL3 = (s: Record<string, any> | null | undefined) => JSON.stringify(s == null ? null : [s.armed, s.halted ?? null, s.waiting ?? null,
    s.heldStart ?? null, s.heldAnswer ?? null, s.baseline ?? null, s.epoch ?? null, s.owner ?? null, s.gateId ?? null, s.pending ?? null, s.gate ?? null])
  const eventsAL3 = (w: ReturnType<typeof world>) => (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').map(l => JSON.parse(l) as Record<string, unknown>)
  // At the lay: the event lines, the record, the ledger, the backlog, the kicks and the draws.
  const snapAL3 = (w: ReturnType<typeof world>) => [eventsAL3(w).length, w.files[RECORD_B], w.files[RUN_LEDGER], w.files[BACKLOG] ?? null, kicksB(w), w.seen.status.length]
  // Before the read `lay` names, the run armed anew: this session's new arming (the stored run, its marks dropped, owned here,
  // `beat` and `epoch` the lay's time, no validator out), or with `other` another session's arming on a live lease. Each
  // write of the run after it that changes more than its heartbeat is counted. The moments: `take`, the stored run holds no
  // `heldStart` (the take written); `heldWhy`, the 1st read of the record once the take is written (heldWhy's recordFor);
  // `waitEnd`, the 2nd (waitAnswered's recordFor); `operator`, the go's `operator` line; `started`, the 1st read of the
  // record once it holds row 0 `in-progress` (startPhase's mark: skillArgs' recordFor); `answered`, BL-1's `item-answered`
  // line; `hook`, the hook's start. `seen.count` counts the reads of the lay's kind at or after its moment.
  const hookAL3 = (w: ReturnType<typeof world>, lay: LayAL3, seen: SeenAL3): RefuseAH2a => {
    const taken = () => (loopB(w).heldStart ?? null) === null
    const line = lay.from === 'operator' || lay.from === 'answered' ? lineAK(w, lay.from === 'operator' ? 'operator' : 'item-answered') : () => true
    let records = 0
    return (kind, at, value) => {
      if (seen.laid > 0) {
        if (kind === 'set' && at === KEY_AL3 && factsAL3(value) !== seen.facts) seen.writes += 1
        return false
      }
      if (kind === 'read' && at === RECORD_B && (lay.from === 'started' ? rowB(w, 0).status === 'in-progress' : taken())) records += 1
      if (kind !== (lay.at === 'get' ? 'get' : 'read') || at !== (lay.at === 'read' ? RECORD_B : lay.at === 'ledger' ? RUN_LEDGER : KEY_AL3)) return false
      const since = lay.from === 'take' ? taken() : lay.from === 'heldWhy' || lay.from === 'started' ? records >= 1 : lay.from === 'waitEnd' ? records >= 2 : line()
      if (!since || ++seen.count !== (lay.nth ?? 1)) return false
      const { moment: _moment, checkerDue: _due, goOwed: _owed, ...stored } = loopB(w)
      w.store.set(KEY_AL3, JSON.stringify({ ...stored, ...(stored.compactDue == null ? {} : { compactDue: null }), owner: seen.other ? 'other-sess' : w.ctl.session, beat: seen.at, pending: null, epoch: seen.at }))
      seen.laid = 1
      seen.facts = factsAL3(loopB(w))
      seen.snap = snapAL3(w)
      return false
    }
  }
  // The stop before the go: the time, the stored step, halted, waiting, row 0's status and unparked mark, and the kicks
  // since the answer (`kicks`).
  const stopAL3 = async (w: ReturnType<typeof world>, kicks: number) => [Number(await w.clock.now()), stepAG2(w), loopB(w).halted ?? null,
    typeof loopB(w).waiting === 'string', rowB(w, 0).status, rowB(w, 0).unparked === true, kicksB(w) - kicks]
  // Since the lay: the time, the event lines (each its event and why), the writes, whether the stored run, the record, the
  // ledger and the backlog are as the lay left them, the kicks, the draws, the debug lines that a held start failed, and
  // the stored step.
  const sinceAL3 = async (w: ReturnType<typeof world>, seen: SeenAL3, debug: string[]) => {
    const [lines, record, ledger, backlog, kicks, draws] = seen.snap as [number, unknown, unknown, unknown, number, number]
    return [Number(await w.clock.now()), eventsAL3(w).slice(lines).map(e => [e.event, e.why ?? null]), seen.writes, factsAL3(loopB(w)) === seen.facts,
      w.files[RECORD_B] === record, w.files[RUN_LEDGER] === ledger, (w.files[BACKLOG] ?? null) === backlog, kicksB(w) - kicks, w.seen.status.length - draws,
      failedAG2(debug), stepAG2(w)]
  }
  // A held step's go, started as `start`, with the run armed anew where `lay` names: BL-1's answer through the tool holds
  // its step (`goAL1`'s scenes: a halt step at a 🔵 halt, or a wait step at a run waiting on BL-1, answered at 12:00:12Z, by
  // the minute tick at 12:00:59.900Z, or by a hot reload with the stored time moved to 12:00:05Z); at a restart, `restartAI1`'s
  // run, held by a session gone quiet, its step due at 11:59:30Z. The stop is read before the go, the lay's facts at it, and
  // what changed since at the go's end and at the next minute tick.
  const goAL3 = async ($: Engine, on: On, kind: 'halt' | 'wait', start: 'shot' | 'tick' | 'reload' | 'restart', lay: LayAL3, other = false, edit = false) => {
    const debug = debugAA(on)
    let made: { w: ReturnType<typeof world>; f: { on: boolean; refuse: RefuseAH2a } }
    let kicks = 0
    if (start === 'restart') {
      const f = { on: false, refuse: (() => false) as RefuseAH2a }
      const no = (k: 'set' | 'read' | 'write') => (e: Record<string, unknown>) => {
        const at = k === 'set' ? String(e.key) : slash(String(e.path))
        if (f.on && f.refuse(k, at, e.value as Record<string, any> | null)) throw new Error(`EIO: this ${k} is refused for this test`)
      }
      const heldStart = { kind, rows: [0], due: DUE_AI1, epoch: 1, via: 'ate_change' }
      const run = kind === 'wait' ? { waiting: 'waiting on you: BL-1 (phase 0 waits on them)' } : { halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }
      const stored = { [KEY_AL3]: { ...freshState(RUN_LEDGER, 0, false), owner: 'dead-sess', beat: 0, epoch: 1, run: 'RUN', ...run, heldStart } }
      const record = recordA([{ ...phaseA(0, 'pending', []), unparked: true }, phaseA(1, 'done', [])])
      const files = { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [RECORD_B]: `${JSON.stringify(record, null, 2)}\n` }
      const w = world(beforeAA(beforeAA(beforeAA(on, 'store.set', no('set')), 'fs.read', no('read')), 'fs.write', no('write')), files, undefined, stored)
      w.ctl.storeDown = (key: string) => f.on && f.refuse('get', String(key))
      made = { w, f }
    } else {
      made = worldAH2a(on)
      if (kind === 'wait') await waitsAD2($, made.w)
      else await haltsAD2($, made.w)
      await made.w.clock.advance(start === 'tick' ? 57_900 : 10_000)
      await made.w.clock.settle()
      kicks = kicksB(made.w)
      await answerAD($, 'BL-1', 'deep blue')
      await made.w.clock.settle()
      if (start === 'reload') made.w.store.set(KEY_AL3, JSON.stringify({ ...loopB(made.w), heldStart: { ...loopB(made.w).heldStart, due: Date.parse('2026-10-01T12:00:05Z') } }))
      else {
        await made.w.clock.advance(DASH.FOOTER_MS + (start === 'tick' ? 99 : 499))
        await made.w.clock.settle()
      }
    }
    const { w, f } = made
    const stop = await stopAL3(w, kicks)
    // With `edit`, the ledger edited by hand before the go, so the cleared kick's edit check (`ledgerChecked`) finds it.
    if (edit) w.files[RUN_LEDGER] = `${w.files[RUN_LEDGER] ?? ''}\n<!-- an edit by hand -->\n`
    const seen: SeenAL3 = { at: stop[0] as number + 1, other, count: 0, laid: 0, writes: 0, facts: '', snap: [] }
    f.refuse = hookAL3(w, lay, seen)
    f.on = true
    if (start === 'reload' || start === 'restart') await $.session.start(START)
    else await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    const went = await sinceAL3(w, seen, debug)
    await w.clock.advance(60_000)
    await w.clock.settle()
    const tick = await sinceAL3(w, seen, debug)
    return { stop, laid: seen.laid, went, tick: [tick[1], tick[2], tick[3], tick[7], tick[9], tick[10]] }
  }
  // What L-219 and L-94 hold, `start`'s times: the stop before the go (`kind`'s step, held at its time, row 0 pending and
  // unparked, no kick yet); the lay made once; at the go's end one `start-dropped` line naming `another-arming` and nothing
  // else, no write, the new arming's run, record, ledger and backlog as the lay left them, no kick, no draw, no failed start,
  // no step stored; and at the next minute tick, the same, but where this session's new arming still waits with nothing
  // left to wait on (`swept`): that tick's sweep ends the wait with one kick (S13y, C63; docs/SPEC.md L-245).
  const DROP_AL3 = (kind: 'halt' | 'wait', start: 'shot' | 'tick' | 'reload' | 'restart', swept = false) => {
    const [before, due, go] = {
      shot: ['2026-10-01T12:01:12.499Z', '2026-10-01T12:01:12Z', '2026-10-01T12:01:12.501Z'],
      tick: ['2026-10-01T12:01:59.999Z', '2026-10-01T12:01:59.900Z', '2026-10-01T12:02:00.001Z'],
      reload: ['2026-10-01T12:00:12Z', '2026-10-01T12:00:05Z', '2026-10-01T12:00:12Z'],
      restart: ['2026-10-01T12:00:00Z', '2026-10-01T11:59:30Z', '2026-10-01T12:00:00Z'],
    }[start].map(Date.parse)
    const dropped = [['start-dropped', 'another-arming']]
    return {
      stop: [before, [kind, [0], due], kind === 'halt' ? HALTED_B : null, kind === 'wait', 'pending', true, 0],
      laid: 1,
      went: [go, dropped, 0, true, true, true, true, 0, 0, 0, null],
      tick: swept ? [[...dropped, ['clear-kick', null]], 0, false, 1, 0, null] : [dropped, 0, true, 0, 0, null],
    }
  }

  test("PUB P10 S10al-3 halt clear armed anew: a held halt step whose run this session arms anew at the clear's read of the run (resolveGate) is dropped another-arming, the new arming's halt kept, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'shot', { at: 'get', from: 'heldWhy', nth: 3 })).toEqual(DROP_AL3('halt', 'shot'))
  })
  test("PUB P10 S10al-3 halt act armed by another: a held halt step whose run another session arms anew at the act's read of its lease (operatorAct) is dropped another-arming with no refusal line, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'tick', { at: 'get', from: 'heldWhy', nth: 2 }, true)).toEqual(DROP_AL3('halt', 'tick'))
  })
  test("PUB P10 S10al-3 halt clear armed by another: a held halt step whose run another session arms anew at the clear's read of the run is dropped another-arming, its halt not cleared, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'reload', { at: 'get', from: 'heldWhy', nth: 3 }, true)).toEqual(DROP_AL3('halt', 'reload'))
  })
  test("PUB P10 S10al-3 wait end armed anew: a held wait step whose run this session arms anew at the wait end's read of the run (waitAnswered) is dropped another-arming, the new arming still waiting, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'shot', { at: 'get', from: 'heldWhy', nth: 2 })).toEqual(DROP_AL3('wait', 'shot', true))
  })
  test("PUB P10 S10al-3 wait end's record at a restart: a restart's held wait step whose run this session arms anew at the wait end's read of the record is dropped another-arming, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'restart', { at: 'read', from: 'take', nth: 2 })).toEqual(DROP_AL3('wait', 'restart', true))
  })
  test("PUB P10 S10al-3 halt kick's first read: a held halt step whose run this session arms anew after the clear, at the cleared kick's first read (driven), is dropped another-arming, nothing written since and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'tick', { at: 'get', from: 'operator' })).toEqual(DROP_AL3('halt', 'tick'))
  })
  test("PUB P10 S10al-3 wait kick's first read: a held wait step whose run this session arms anew at the cleared kick's first read (driven) is dropped another-arming, the new arming still waiting, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'reload', { at: 'get', from: 'waitEnd' })).toEqual(DROP_AL3('wait', 'reload', true))
  })
  test("PUB P10 S10al-3 halt reopen: a restart's held halt step whose run this session arms anew after the clear, at the reopen's read, is dropped another-arming, nothing written since and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'restart', { at: 'get', from: 'operator', nth: 2 })).toEqual(DROP_AL3('halt', 'restart'))
  })
  test("PUB P10 S10al-3 wait reopen: a held wait step whose run this session arms anew at the reopen's read, before the wait's end is written, is dropped another-arming, the new arming still waiting, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'shot', { at: 'get', from: 'waitEnd', nth: 2 })).toEqual(DROP_AL3('wait', 'shot', true))
  })
  test("PUB P10 S10al-3 halt kick's second read: a held halt step whose run this session arms anew at the cleared kick's second read (driven, after its reads) is dropped another-arming, nothing written since and no kick (L-219, L-94)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'reload', { at: 'get', from: 'started' })).toEqual(DROP_AL3('halt', 'reload'))
  })
  test("PUB P10 S10al-3 wait kick's second read: a restart's held wait step whose run this session arms anew at the cleared kick's second read (driven, after its reads) is dropped another-arming, nothing written since and no kick (L-219, L-94)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'restart', { at: 'get', from: 'started' })).toEqual(DROP_AL3('wait', 'restart'))
  })
  test("PUB P10 S10al-3 halt last read: a held halt step whose run this session arms anew at answerKick's read after the cleared kick (R:4328), its last read before the submit, is dropped another-arming, nothing written since and no kick (L-219, L-94)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'shot', { at: 'get', from: 'started', nth: 2 })).toEqual(DROP_AL3('halt', 'shot'))
  })
  test("PUB P10 S10al-3 wait last read: a held wait step whose run another session arms anew at the go's first read after the cleared kick's second read, its last before the submit, is dropped another-arming, nothing written since and no kick (L-219, L-94)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'tick', { at: 'get', from: 'started', nth: 2 }, true)).toEqual(DROP_AL3('wait', 'tick'))
  })
  test("PUB P10 S10al-3 halt last read at a reload: a held halt step whose run this session arms anew at the go's first read after the cleared kick's second read, its last before the submit, is dropped another-arming, nothing written since and no kick (L-219, L-94)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'reload', { at: 'get', from: 'started', nth: 2 })).toEqual(DROP_AL3('halt', 'reload'))
  })
  // The go's first read of the ledger since the hook (`from` 'hook') is the cleared kick's edit check's (ledgerChecked;
  // S10al-3b's trace, 2026-11-04, and S13g-7's); the go reads the ledger again after it.
  test("PUB P10 S10al-3 halt edit check armed anew: a held halt step whose run this session arms anew at the cleared kick's edit check's read of a ledger edited by hand (ledgerChecked) is dropped another-arming with no ledger-edited line, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'halt', 'shot', { at: 'ledger', from: 'hook' }, false, true)).toEqual(DROP_AL3('halt', 'shot'))
  })
  test("PUB P10 S10al-3 wait edit check armed by another: a held wait step whose run another session arms anew at the cleared kick's edit check's read of a ledger edited by hand (ledgerChecked) is dropped another-arming with no ledger-edited line, nothing written and no kick (L-219)", async ($, on) => {
    expect(await goAL3($, on, 'wait', 'tick', { at: 'ledger', from: 'hook' }, true, true)).toEqual(DROP_AL3('wait', 'tick'))
  })
  // O5 (V10-1541; DECISIONS line 355 (2)): another session takes the run at the go's first read of it after the take, its
  // halt and arming kept, as [ Take the run here ] at a halt moves the lease alone. The clear's check once refused the go
  // there, the step dropped with no line; it counts there now (C51; docs/SPEC.md L-239), and its kick is the holder's.
  test("PUB P15: O5 a held halt step whose run another session takes at the go's first read after its take, its halt and arming kept: the halt is cleared and the kick is held for the holder, with no refusal and nothing dropped", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    const kicks = kicksB(w)
    const lines = eventsAL3(w).length
    const beat = Number(await w.clock.now())
    const stop = [stepAG2(w), loopB(w).halted ?? null, loopB(w).epoch]
    let laid = 0
    f.refuse = (kind, key) => {
      if (laid > 0 || kind !== 'get' || key !== KEY_AL3 || (loopB(w).heldStart ?? null) !== null) return false
      laid += 1
      w.store.set(KEY_AL3, JSON.stringify({ ...loopB(w), owner: 'other-sess', mark: 'other-mark', beat }))
      return false
    }
    f.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    f.on = false
    expect([stop, laid, loopB(w).owner, loopB(w).epoch, loopB(w).halted ?? null, loopB(w).heldStart ?? null, loopB(w).heldStep?.why ?? null,
      kicksB(w) - kicks, eventsAL3(w).slice(lines).map(e => [e.event, e.why ?? e.holder ?? null])]).toEqual([
      [['halt', [0], Date.parse('2026-10-01T12:01:12Z')], HALTED_B, Date.parse('2026-10-01T12:00:00Z')], 1, 'other-sess', Date.parse('2026-10-01T12:00:00Z'),
      null, null, 'clear-kick', 0, [['operator', null], ['holder-step-held', 'other-sess']]])
  })

  // ---- PUB P10 S10al-3-2 (Phase 10, part 4's fix round, try 5: F4 and F5 at the wait's end; DECISIONS lines 327 (4),
  // 328 (4), 329 (3), (4) and (6), and 333 (2)(b)). F4: a start the plan refuses at a wait's end, or at an answer's halt
  // kick, halts the run, and the reply or the line names that halt (L-177, L-130, L-204). F5: an answer at a wait whose
  // holder's lease lapsed, in a session that does not hold the run, takes the run as the gate's clear takes it at a halt,
  // and the wait's end kicks the runnable phase (L-179, R-24); a live holder keeps it. ----
  // The note a message that ends a wait is dropped with (S10am-3, V10-800).
  const KICKED_AL32 = 'ATE: the wait is over; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
  type MarkAL32 = { skills: number; submits: number; lines: number; draws: number; toasts: number }
  const markAL32 = (w: ReturnType<typeof world>): MarkAL32 => ({
    skills: w.seen.skills.length, submits: w.seen.submits.length, lines: eventsAL3(w).length, draws: w.seen.status.length, toasts: w.seen.toasts.length })
  const linesAL32 = (w: ReturnType<typeof world>, m: MarkAL32, event: string) => eventsAL3(w).slice(m.lines).filter(e => e.event === event).length
  // Since the mark: the kicks as skills and as submits, the clear-kick-skipped, clear-kick and start-dropped lines, whether
  // the band drew, the last toast and the time.
  const sinceAL32 = async (w: ReturnType<typeof world>, m: MarkAL32) => [w.seen.skills.length - m.skills, w.seen.submits.length - m.submits,
    linesAL32(w, m, 'clear-kick-skipped'), linesAL32(w, m, 'clear-kick'), linesAL32(w, m, 'start-dropped'), w.seen.status.length > m.draws,
    w.seen.toasts.length - m.toasts, Number(await w.clock.now())]
  const sayAL32 = (reply: Promise<unknown>) => reply.then(r => JSON.stringify(r ?? null).slice(0, 400), () => 'threw')
  const HALT1_AL32 = `🛑 halted · RUN phase 1: ${NO_BLOCK_AK45}`
  // P0.1's answer in the box at the halt, its toast after the halt's (Phase 17 slice G).
  const ANSWERED_AL32 = '🛑 halted · RUN: P0.1 answered "hello"'

  // F4 at a wait's end: freesAL2's run waits on P0.1, and its plan has no block for phase 1 (noBlockAL2).
  // `shown`: the toasts the act shows, the halt's among them (an answer in the box shows its own after it).
  const refusedAL32 = (name: string, act: ($: Engine, w: ReturnType<typeof world>) => Promise<unknown>, want: (said: string) => unknown, saidWant: unknown, typed: boolean,
    shown = [HALT1_AL32]) => {
    test(`PUB P10 S10al-3-2 ${name}`, async ($, on) => {
      const w = world(on, freesAL2())
      await armA($, w)
      await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
      noBlockAL2(w)
      expect([!('authority' in loopB(w)), loopB(w).waiting ?? null, rowB(w, 1).status, itemB(w, 'P0.1').status, Number(await w.clock.now())]).toEqual([true, WAITS_AL2, 'pending', 'open', AT_AK32 + 1_000])
      const [m, owner] = [markAL32(w), loopB(w).owner]
      const said = await sayAL32(act($, w))
      await w.clock.settle()
      expect([want(said), itemB(w, 'P0.1').status, loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).owner === owner, rowB(w, 1).status, ...(await sinceAL32(w, m)), String(w.seen.toasts.at(-1))])
        .toEqual([saidWant, 'answered', NO_BLOCK_AK45, null, true, 'pending', 0, typed ? 1 : 0, 1, 0, 0, true, shown.length, AT_AK32 + 1_000, shown.at(-1)])
    })
  }
  refusedAL32("answer at a wait's end the plan refuses: the box's toasts name the halt (L-177)", ($, w) => boxE($, w, 'answer P0.1 hello'), s => s,
    JSON.stringify([HALT1_AL32, ANSWERED_AL32]), false, [HALT1_AL32, ANSWERED_AL32])
  refusedAL32("SDK host's text at a wait's end the plan refuses: the line after the text names the item and the halt (L-199, L-204, L-130)", $ => sdkAI2a($, 'hello'), s => s,
    JSON.stringify({ text: `hello\n\nATE: P0.1 answered by this message. The run halts: ${NO_BLOCK_AK45}.` }), true)
  refusedAL32("message at a wait's end the plan refuses: the line after the message names the item and the halt (L-130, L-204)", $ => typedAH2a($, 'hello'), s => s,
    JSON.stringify({ text: `hello\n\nATE: P0.1 answered by this message. The run halts: ${NO_BLOCK_AK45}.` }), true)

  // F4 at an answer's halt kick (b4): phase 2 parked on P0.1 while phase 1, never kicked, needs it; a 🔵 halt over the run,
  // phase 1's block gone. P0.1's answer unparks row 2, and the scheduler's choice, phase 1, the plan refuses.
  test("PUB P10 S10al-3-2 answer at a halt whose kick the plan refuses: the box's toasts name the halt (L-177, L-123)", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none', ZERO_AL2), block(1, 'phase 0, P0.1', 'none'), block(2, 'phase 0', 'none')]))
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await endsA($, w, 'This needs the greeting (P0.1).\n🔵 HANDOFF STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1), 734): phase 1's heading misread (MISREAD_AL2), not removed, so
    // the plan reads with a fault, the resume drops no phase, and phase 1's start is refused as before.
    w.files[`${ROOT}/TODO_RUN.md`] = ['# TODO_RUN', '', block(0, 'none', 'none', ZERO_AL2), MISREAD_AL2, block(2, 'phase 0', 'none')].join('\n')
    expect([rowB(w, 0).status, rowB(w, 1).status, rowB(w, 2).status, loopB(w).halted ?? null, itemB(w, 'P0.1').status, Number(await w.clock.now())]).toEqual([
      'done', 'pending', 'parked', HALTED_B, 'open', AT_AK32 + 2_000])
    const [m, owner] = [markAL32(w), loopB(w).owner]
    const said = await sayAL32(boxE($, w, 'answer P0.1 hello'))
    await w.clock.settle()
    expect([said, itemB(w, 'P0.1').status, loopB(w).halted ?? null, loopB(w).owner === owner, rowB(w, 1).status, rowB(w, 2).status, ...(await sinceAL32(w, m)), String(w.seen.toasts.at(-1))]).toEqual([
      JSON.stringify([HALT1_AL32, ANSWERED_AL32]), 'answered', NO_BLOCK_AK45, true, 'pending', 'pending', 0, 0, 1, 0, 0, true, 2, AT_AK32 + 2_000, ANSWERED_AL32])
  })

  // F5: waitAL22's run waits on BL-1, its holder's lease lapsed (quietAL22), in a session that does not hold it. Each run
  // write that changes more than its heartbeat is counted (`writes`).
  const lapsedAL32 = (name: string, act: ($: Engine, w: ReturnType<typeof world>) => Promise<unknown>, want: (said: string) => unknown, saidWant: unknown,
    kicks: [number, number], tool = false, toasts = 0) => {
    test(`PUB P10 S10al-3-2 ${name}`, async ($, on) => {
      const { w, f } = worldAH2a(on)
      expect(await waitAL22($, w)).toEqual([null, 'string', 'open', AT_AL22])
      await quietAL22(w)
      expect([!('authority' in loopB(w)), loopB(w).owner, AT_AL22 - Number(loopB(w).beat), rowB(w, 0).status, Number(await w.clock.now())]).toEqual([true, 'dead-sess', 120_000, 'parked', AT_AL22])
      const [m, epoch, writes] = [markAL32(w), loopB(w).epoch, { n: 0, facts: factsAL3(loopB(w)) }]
      f.refuse = (kind, at, value) => {
        if (kind === 'set' && at === KEY_AL3 && factsAL3(value) !== writes.facts) [writes.n, writes.facts] = [writes.n + 1, factsAL3(value)]
        return false
      }
      f.on = true
      const said = await sayAL32(act($, w))
      await w.clock.settle()
      if (tool) {
        await w.clock.advance(DASH.FOOTER_MS + 600)
        await w.clock.settle()
      }
      const now = async () => [itemB(w, 'BL-1').status, loopB(w).owner === w.ctl.session, loopB(w).epoch !== epoch, loopB(w).halted ?? null,
        loopB(w).waiting ?? null, rowB(w, 0).status, writes.n > 0, ...(await sinceAL32(w, m))]
      const first = await now()
      await w.clock.advance(60_000)
      await w.clock.settle()
      const then = await now()
      f.on = false
      const at = AT_AL22 + (tool ? DASH.FOOTER_MS + 600 : 0)
      const [skills, submits] = kicks
      expect([want(said), first, then]).toEqual([saidWant,
        ['answered', true, true, null, null, 'in-progress', true, skills, submits, 0, 1, 0, true, toasts, at],
        ['answered', true, true, null, null, 'in-progress', true, skills, submits, 0, 1, 0, true, toasts, at + 60_000]])
    })
  }
  lapsedAL32('message at a wait whose holder went quiet: the wait ends, the run is taken, and the kick takes the message\'s place (L-179, R-24, L-130)',
    $ => typedAH2a($, 'deep blue'), s => s, JSON.stringify({ drop: KICKED_AL32 }), [1, 0])
  lapsedAL32("SDK host's text at a wait whose holder went quiet: the wait ends, the run is taken, and the kick takes the text's place (L-179, R-24, L-199)",
    $ => sdkAI2a($, 'deep blue'), s => s, JSON.stringify({ drop: KICKED_AL32 }), [1, 0])
  // The box's answer field, at its own Enter (DECISIONS 627 (3)).
  lapsedAL32('answer at a wait whose holder went quiet: the wait ends, the run is taken, and phase 0 is kicked (L-179, R-24, L-177)',
    ($, w) => boxE($, w, 'answer BL-1 deep blue'), s => s, JSON.stringify([`${RUNNING_S} · RUN: BL-1 answered "deep blue"; phase 0 goes on`]), [1, 0], false, 1)
  lapsedAL32("tool's answer at a wait whose holder went quiet: its held go takes the run on its own arming and kicks phase 0 (L-179, R-24, L-219)",
    $ => answerAD($, 'BL-1', 'deep blue'), s => s.includes("Phase 0 starts after the footer's minute"), true, [1, 0], true)

  // A live holder keeps the run: the answer is refused as every act is, nothing is answered, taken or kicked (L-177, R-24).
  // Restated by S13p (DECISIONS line 403; docs/SPEC.md L-238): there, a typed answer counts but for an SDK host's.
  // Now an SDK
  // host's typed `/ate answer` is answered with the six commands' usage and changes nothing, the holder keeping the run.
  test("PUB P10 S10al-3-2 answer at a wait whose holder is live: an SDK host's typed /ate answer gets the five commands' usage, the holder keeps the run, and nothing is answered or kicked (L-177, R-24)", async ($, on) => {
    const { w } = worldAH2a(on)
    expect(await waitAL22($, w)).toEqual([null, 'string', 'open', AT_AL22])
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess', beat: AT_AL22 }))
    const [m, epoch] = [markAL32(w), loopB(w).epoch]
    expect((await $.command.run({ command: 'ate', args: 'answer BL-1 deep blue', origin: { kind: 'sdk' }, presentation: PRESENT })).text).toBe(USAGE_SIX)
    await w.clock.settle()
    expect([itemB(w, 'BL-1').status, loopB(w).owner, loopB(w).epoch === epoch, typeof loopB(w).waiting, rowB(w, 0).status, ...(await sinceAL32(w, m))]).toEqual([
      'open', 'other-sess', true, 'string', 'parked', 0, 0, 0, 0, 0, false, 0, AT_AL22])
  })

  // ---- PUB P10 S10al-3-2 pins (S10al-3-2b's pass, 2026-11-04: its cases (E), (F) and (I)): the take at a lapsed
  // holder's wait's end is one write by `change` (R-24, L-179), so a refused take fails the held go's start and puts its
  // step back, and the others' kick is skipped with the answer kept; a run changed before the take's write is taken by no
  // second owner; and the holder's own session come back changes nothing. Each counts the lines, the run writes that
  // change more than its heartbeat, the refused writes, the kicks and the toasts. ----
  type FAL32b = { on: boolean; refuse: RefuseAH2a; writes: number; facts: string; refused: number }
  const worldAL32b = (on: On) => {
    const f: FAL32b = { on: false, refuse: () => false, writes: 0, facts: '', refused: 0 }
    const w = world(beforeAA(on, 'store.set', (e: Record<string, unknown>) => {
      if (!f.on || String(e.key) !== KEY_AL3) return
      const value = e.value as Record<string, any> | null
      if (f.refuse('set', KEY_AL3, value)) {
        f.refused += 1
        throw new Error('EIO: this set is refused for this test')
      }
      if (factsAL3(value) !== f.facts) [f.writes, f.facts] = [f.writes + 1, factsAL3(value)]
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    w.ctl.storeDown = (key: string) => f.on && f.refuse('get', String(key))
    return { w, f }
  }
  // waitAL22's run, waiting on BL-1, held by `dead-sess`, its lease lapsed 120 s; the stop asserted, then the count begins.
  const sceneAL32b = async ($: Engine, w: ReturnType<typeof world>, f: FAL32b) => {
    expect(await waitAL22($, w)).toEqual([null, 'string', 'open', AT_AL22])
    await quietAL22(w)
    expect([!('authority' in loopB(w)), loopB(w).owner, AT_AL22 - Number(loopB(w).beat), rowB(w, 0).status, itemB(w, 'BL-1').status, Number(await w.clock.now())])
      .toEqual([true, 'dead-sess', 120_000, 'parked', 'open', AT_AL22]);
    [f.facts, f.writes, f.refused, f.on] = [factsAL3(loopB(w)), 0, 0, true]
    return { m: markAL32(w), epoch: loopB(w).epoch }
  }
  const nowAL32b = async (w: ReturnType<typeof world>, f: FAL32b, s: { m: MarkAL32; epoch: unknown }) => ({ item: itemB(w, 'BL-1').status,
    owner: loopB(w).owner === w.ctl.session ? 'me' : String(loopB(w).owner), newEpoch: loopB(w).epoch !== s.epoch, halted: loopB(w).halted ?? null,
    waits: typeof loopB(w).waiting === 'string', row: rowB(w, 0).status, skills: w.seen.skills.length - s.m.skills, submits: w.seen.submits.length - s.m.submits,
    lines: eventsAL3(w).slice(s.m.lines).map(e => String(e.event)), writes: f.writes, refused: f.refused, drew: w.seen.status.length > s.m.draws,
    toasts: w.seen.toasts.length - s.m.toasts, at: Number(await w.clock.now()) })
  const ANSWERED_AL32b = ['decision-made', 'item-answered']
  const keptAL32b = (owner: string, newEpoch: boolean, submits: number, lines: string[], writes: number, refused: number, at: number) => ({ item: 'answered',
    owner, newEpoch, halted: null, waits: true, row: 'pending', skills: 0, submits, lines, writes, refused, drew: true, toasts: 0, at })
  // The take's write: the run stored as this session's while it still waits; refused once.
  const takeRefusedAL32b = (w: ReturnType<typeof world>): RefuseAH2a => {
    let calls = 0
    return (kind, at, value) => kind === 'set' && at === KEY_AL3 && value?.owner === w.ctl.session && typeof value?.waiting === 'string' && ++calls === 1
  }
  const GO_AL32b = DASH.FOOTER_MS + 600

  test("PUB P10 S10al-3-2 pin take refused at the held go: the take's write refused once fails the go's start and puts its step back, and the minute tick's go takes the run and kicks once (L-219, R-24, L-179)", async ($, on) => {
    const debug = debugAA(on)
    const { w, f } = worldAL32b(on)
    const s = await sceneAL32b($, w, f)
    f.refuse = takeRefusedAL32b(w)
    const said = await sayAL32(answerAD($, 'BL-1', 'deep blue'))
    await w.clock.settle()
    await w.clock.advance(GO_AL32b)
    await w.clock.settle()
    const [got, failed] = [await nowAL32b(w, f, s), failedAG2(debug)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    const later = await nowAL32b(w, f, s)
    f.on = false
    expect([said.includes("Phase 0 starts after the footer's minute"), failed, got, later]).toEqual([true, 1,
      keptAL32b('dead-sess', false, 0, [...ANSWERED_AL32b, 'start-held'], 3, 1, AT_AL22 + GO_AL32b),
      { item: 'answered', owner: 'me', newEpoch: true, halted: null, waits: false, row: 'in-progress', skills: 1, submits: 0,
        lines: [...ANSWERED_AL32b, 'start-held', 'clear-kick'], writes: 6, refused: 1, drew: true, toasts: 0, at: AT_AL22 + GO_AL32b + 60_000 }])
  })

  test("PUB P10 S10al-3-2 pin take refused at a message: the take's write refused once, the message goes on as sent, the answer kept, the kick skipped and the wait kept, the same a minute on (L-130, L-204, C-58)", async ($, on) => {
    const { w, f } = worldAL32b(on)
    const s = await sceneAL32b($, w, f)
    f.refuse = takeRefusedAL32b(w)
    const said = await sayAL32(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    const got = await nowAL32b(w, f, s)
    await w.clock.advance(60_000)
    await w.clock.settle()
    const later = await nowAL32b(w, f, s)
    f.on = false
    const kept = (at: number) => keptAL32b('dead-sess', false, 1, [...ANSWERED_AL32b, 'clear-kick-skipped'], 0, 1, at)
    expect([said, got, later]).toEqual([JSON.stringify({ text: 'deep blue' }), kept(AT_AL22), kept(AT_AL22 + 60_000)])
  })

  test("PUB P10 S10al-3-2 pin run taken before the take's write: another session's take on a live lease after the wait's read gets no second owner, no write and no kick, the answer kept (L-179, R-24, L-58)", async ($, on) => {
    const { w, f } = worldAL32b(on)
    const s = await sceneAL32b($, w, f)
    const seen: SeenAL3 = { at: AT_AL22, other: true, count: 0, laid: 0, writes: 0, facts: '', snap: [] }
    f.refuse = hookAL3(w, { at: 'get', from: 'answered', nth: 2 }, seen)
    const said = await sayAL32(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    const got = await nowAL32b(w, f, s)
    await w.clock.advance(60_000)
    await w.clock.settle()
    const later = await nowAL32b(w, f, s)
    f.on = false
    const kept = (at: number) => keptAL32b('other-sess', true, 1, [...ANSWERED_AL32b, 'clear-kick-skipped'], 0, 0, at)
    // Restated for S13s (C51; L-240): the run another session took on a live lease, the message carries the line naming it.
    // Rewritten for S13ap (2026-11-20): the line names what ATE's tools take there (V13-631).
    const line = "ATE: session other-se holds the run RUN here (phase 1 of 2); this session does not drive it, and ATE's tools take only the operator's answer to an item, said in the chat, and a setting's change, which ATE keeps for the session that holds the run; everything else is refused here. An edit here to a file the run guards halts that run as a tamper."
    expect([said, seen.laid, seen.writes, got, later]).toEqual([JSON.stringify({ text: `deep blue\n\n${line}` }), 1, 0, kept(AT_AL22), kept(AT_AL22 + 60_000)])
  })

  test("PUB P10 S10al-3-2 pin holder back after the take: the lapsed holder's own session's message answers nothing and its turn's end changes nothing, and a minute on the taker still drives, its beat moved (L-130, R-24, L-179)", async ($, on) => {
    const { w, f } = worldAL32b(on)
    const s = await sceneAL32b($, w, f)
    const said = await sayAL32(typedAH2a($, 'deep blue'))
    await w.clock.settle()
    const took = await nowAL32b(w, f, s)
    const [me, beat] = [w.ctl.session, Number(loopB(w).beat)];
    [f.facts, f.writes] = [factsAL3(loopB(w)), 0]
    const s2 = { m: markAL32(w), epoch: loopB(w).epoch }
    // S13k: the lapsed holder's session is another process, by its own mark while it speaks (an id turned under this
    // process's mark is a /resume away, whose passed turn is told, C23); this process's mark comes back with its id.
    const taker = loopB(w).mark
    w.store.set(KEY_AL3, JSON.stringify({ ...loopB(w), mark: 'dead-process' }))
    w.ctl.session = 'dead-sess'
    const back = await sayAL32(typedAH2a($, 'hello again'))
    await w.clock.settle()
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const holder = { ...(await nowAL32b(w, f, s2)), owner: loopB(w).owner === me ? 'taker' : String(loopB(w).owner) }
    w.store.set(KEY_AL3, JSON.stringify({ ...loopB(w), mark: taker }))
    w.ctl.session = me
    await w.clock.advance(60_000)
    await w.clock.settle()
    const later = await nowAL32b(w, f, s2)
    f.on = false
    expect([said, took, back, holder, later.owner, later.newEpoch, later.row, later.skills, later.lines, later.writes, Number(loopB(w).beat) > beat, later.at]).toEqual([
      JSON.stringify({ drop: KICKED_AL32 }),
      { item: 'answered', owner: 'me', newEpoch: true, halted: null, waits: false, row: 'in-progress', skills: 1, submits: 0,
        lines: [...ANSWERED_AL32b, 'clear-kick'], writes: 2, refused: 0, drew: true, toasts: 0, at: AT_AL22 },
      // Restated for S13s (C51; L-240): the run another session took, its message carries the line naming that holder.
      // Rewritten for S13ap (2026-11-20): the line names what ATE's tools take there (V13-631).
      JSON.stringify({ text: "hello again\n\nATE: session sess-1 holds the run RUN here (phase 0 of 2); this session does not drive it, and ATE's tools take only the operator's answer to an item, said in the chat, and a setting's change, which ATE keeps for the session that holds the run; everything else is refused here. An edit here to a file the run guards halts that run as a tamper." }),
      { item: 'answered', owner: 'taker', newEpoch: false, halted: null, waits: false, row: 'in-progress', skills: 0, submits: 1, lines: [], writes: 0,
        refused: 0, drew: false, toasts: 0, at: AT_AL22 + 1_000 },
      'me', false, 'in-progress', 0, [], 0, true, AT_AL22 + 61_000])
  })

  // ---- Phase 10, slice S10al-3-3 (2026-11-04; DECISIONS lines 326 (3) and (4), 333 (2)(c) and 341; docs/SPEC.md L-58,
  // L-71 and L-220): a `change` step whose save is refused after its effect wrote takes back what its effect wrote (the
  // run's record and ledger, the backlog and its page), never over a later write and never a file it made, while the
  // grant folder's own writes stand; and an Undo that takes an answer back draws once, whether its rows park again or not. ----
  // The host's check names no `console`, so the print goes through globalThis's, typed here.
  const infoAL33 = (name: string, value: unknown) => (globalThis as unknown as { console: { log: (line: string) => void } }).console.log(`S10al-3-3|${name}|${JSON.stringify(value)}`)
  // The first write of the run's key after a write of `path`, and no other: the step's save, refused after its effect wrote.
  const savedAL33 = (path: string): RefuseAH2a => {
    let wrote = false
    let calls = 0
    return (kind, at) => {
      if (kind === 'write' && at === path) wrote = true
      return kind === 'set' && at === KEY_AH2A && wrote && ++calls === 1
    }
  }
  // As `savedAL33`, and after it each write of `back`: the take-back's own write refused too.
  const backAL33 = (path: string, back: string): RefuseAH2a => {
    const saved = savedAL33(path)
    let refused = false
    return (kind, at, value) => {
      if (!refused && saved(kind, at, value)) {
        refused = true
        return true
      }
      return refused && kind === 'write' && at === back
    }
  }
  // As `savedAL33`, with another process's write of `text` to `later` as the save is refused: after the effect's write,
  // before the take-back.
  const laterAL33 = (w: ReturnType<typeof world>, path: string, later: string, text: string): RefuseAH2a => {
    const saved = savedAL33(path)
    return (kind, at, value) => {
      if (!saved(kind, at, value)) return false
      w.files[later] = text
      return true
    }
  }
  // The record written, then the ledger's write refused once: an effect that fails after its first write.
  const ledgerAL33 = (): RefuseAH2a => {
    let wrote = false
    let calls = 0
    return (kind, at) => {
      if (kind === 'write' && at === RECORD_B) wrote = true
      return kind === 'write' && at === RUN_LEDGER && wrote && ++calls === 1
    }
  }
  // The backlog written, then its page's write refused once: an effect that fails after its first write (b and d).
  const pageAL33 = (): RefuseAH2a => {
    let wrote = false
    let calls = 0
    return (kind, at) => {
      if (kind === 'write' && at === BACKLOG) wrote = true
      return kind === 'write' && at === PAGE && wrote && ++calls === 1
    }
  }
  const countAL33 = (w: ReturnType<typeof world>) => (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
  const eventsAL33 = (w: ReturnType<typeof world>, n: number) =>
    (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(n).map(l => String((JSON.parse(l) as Record<string, unknown>).event))
  const threwAL33 = (error: unknown) => `threw: ${String(error).slice(0, 120)}`
  // BL-1 answered through the tool 10 s on, and the clock 10 s on again (`haltsAD2`'s halt: 12:00:12Z and 12:00:22Z).
  const answeredAL33 = async ($: Engine, w: ReturnType<typeof world>) => {
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
  }
  // The band's Backlog tab as drawn, and as the run's open items in the file would draw it (dash.ts:231).
  const tabAL33 = async (ui: Awaited<ReturnType<typeof bandC>>) => (bandRows(await ui.drawn())[0] ?? '').split('  ').find(tab => tab.startsWith('Backlog')) ?? null
  const openTabAL33 = (w: ReturnType<typeof world>) => {
    const n = itemsA(w).filter(item => item.status === 'open').length
    return `Backlog${n > 0 ? [...String(n)].map(digit => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(digit)]).join('') : ''}`
  }
  // Presses `id`'s answer Undo, its button drawn first at the clock's time: the draws, the tab, the toasts and the item.
  const undoAL33 = async (w: ReturnType<typeof world>, ui: Awaited<ReturnType<typeof bandC>>, id: string, name: string) => {
    const at = Number(await w.clock.now())
    expect([(await ui.find({ key: `unanswer:${id}` })) !== undefined, at]).toEqual([true, at])
    const draws = w.seen.status.length
    const toasts = await pressAA(w, ui, `unanswer:${id}`).catch(threwAL33)
    await w.clock.settle()
    const got = { at, tab: await tabAL33(ui), open: openTabAL33(w), draws: w.seen.status.length - draws, toasts, status: itemB(w, id).status, now: Number(await w.clock.now()) }
    infoAL33(name, got)
    return got
  }
  // The Undo of BL-1's answer, its row 0 parked again by `recorded`'s step (R:1337), `refuse` on through the press: what
  // it read before the press (12:00:22Z) and after.
  const recordedAL33 = async ($: Engine, on: On, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    const before = { record: w.files[RECORD_B], ledger: w.files[RUN_LEDGER], print: loopB(w).ledgerPrint ?? null, row: rowB(w, 0).status, lines: countAL33(w), at: Number(await w.clock.now()) }
    const draws = w.seen.status.length
    f.refuse = refuse(w)
    f.on = true
    const toasts = await pressAA(w, ui, 'unanswer:BL-1').catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const after = {
      record: w.files[RECORD_B] === before.record, recordNow: w.files[RECORD_B], ledger: w.files[RUN_LEDGER] === before.ledger,
      print: (loopB(w).ledgerPrint ?? null) === before.print, row: rowB(w, 0).status, unwritten: linesA(w, 'record-unwritten').map(l => String(l.reason)),
      lines: eventsAL33(w, before.lines), toasts, draws: w.seen.status.length - draws, tab: await tabAL33(ui), open: openTabAL33(w), status: itemB(w, 'BL-1').status,
    }
    await ui.unmount()
    return { before, after }
  }
  // A second raise (BL-2) on an armed run, its backlog step's save (R:1417) under `refuse`: what it read before the raise
  // (12:00:00Z) and after.
  const raisedAL33 = async ($: Engine, on: On, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const { w, f } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await w.clock.settle()
    const before = { backlog: w.files[BACKLOG], page: w.files[PAGE], prints: JSON.stringify(loopB(w).prints ?? null), raised: linesA(w, 'item-raised').length, lines: countAL33(w), at: Number(await w.clock.now()) }
    f.refuse = refuse(w)
    f.on = true
    const said = await raiseA($, { kind: 'goal', text: 'which size' }).catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const after = {
      backlog: w.files[BACKLOG] === before.backlog, backlogNow: w.files[BACKLOG], page: w.files[PAGE] === before.page,
      prints: JSON.stringify(loopB(w).prints ?? null) === before.prints, said, lines: eventsAL33(w, before.lines), items: itemsA(w).map(item => item.id),
      raised: linesA(w, 'item-raised').length,
    }
    return { before, after }
  }
  // The Undo of BL-1's answer whose own step (R:4146) writes the backlog, `refuse` on through the press; what it read
  // before (12:00:22Z) and after, then a minute on (the held step due 12:01:12Z).
  const undoneAL33 = async ($: Engine, on: On, refuse: (w: ReturnType<typeof world>) => RefuseAH2a) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    const kicks = kicksB(w)
    const before = { backlog: w.files[BACKLOG], page: w.files[PAGE], run: JSON.stringify(loopB(w)), step: stepAG2(w), status: itemB(w, 'BL-1').status, lines: countAL33(w), at: Number(await w.clock.now()) }
    f.refuse = refuse(w)
    f.on = true
    const toasts = await pressAA(w, ui, 'unanswer:BL-1').catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const after = {
      backlog: w.files[BACKLOG] === before.backlog, backlogNow: w.files[BACKLOG], page: w.files[PAGE] === before.page, run: JSON.stringify(loopB(w)) === before.run,
      toasts: String(toasts).startsWith('threw:'), lines: eventsAL33(w, before.lines), status: itemB(w, 'BL-1').status, held: loopB(w).heldAnswer?.id ?? null,
    }
    await w.clock.advance(60_000)
    await w.clock.settle()
    const minute = { kicks: kicksB(w) - kicks, tab: await tabAL33(ui), open: openTabAL33(w), now: Number(await w.clock.now()) }
    await ui.unmount()
    return { before, after, minute }
  }

  test("PUB P10 S10al-3-3 record step refused: an Undo whose row is parked again, `recorded`'s save (R:1337) refused after its effect wrote, has the record and the ledger taken back, the step's rejection noted once by the Undo, no line of the step's own, and one draw (L-58, L-220)", async ($, on) => {
    const { before, after } = await recordedAL33($, on, () => savedAL33(RECORD_B))
    infoAL33('record step refused', [before.row, before.at, after])
    expect([before.row, before.at, after.record, after.ledger, after.print, after.row, after.unwritten.length, /store\.set/.test(after.unwritten[0] ?? ''), after.lines, after.toasts, after.draws, after.tab, after.status])
      .toEqual(['pending', AT_AI2A + 10_000, true, true, true, 'pending', 1, true, ['record-unwritten', 'decision-made', 'answer-undone'], [], 1, after.open, 'open'])
  })
  test("PUB P10 S10al-3-3 record take-back refused: as the record step refused, with the record's own take-back write refused too, the ledger is taken back, the record holds the effect's write, and the step's rejection is as it was (L-58)", async ($, on) => {
    const { before, after } = await recordedAL33($, on, () => backAL33(RECORD_B, RECORD_B))
    infoAL33('record take-back refused', [before.row, before.at, after])
    expect([before.row, before.at, after.record, after.ledger, after.row, after.unwritten.length, /store\.set/.test(after.unwritten[0] ?? ''), after.lines, after.toasts, after.draws, after.tab])
      .toEqual(['pending', AT_AI2A + 10_000, false, true, 'parked', 1, true, ['put-back-failed', 'record-unwritten', 'decision-made', 'answer-undone'], [], 1, after.open])
  })

  test('PUB P13: a refused put-back is logged', async ($, on) => {
    // As the record take-back kin: one put-back-failed line naming the record from the root and the refusal.
    const seen: { w?: ReturnType<typeof world> } = {}
    const { after } = await recordedAL33($, on, w => {
      seen.w = w
      return backAL33(RECORD_B, RECORD_B)
    })
    const put = seen.w === undefined ? [] : linesA(seen.w, 'put-back-failed').map(l => [l.file, /fs\.write/.test(String(l.error))])
    expect([put, after.record, after.ledger, after.row, after.unwritten.length, after.lines.filter(l => l !== 'put-back-failed')])
      .toEqual([[[RECORD_B.slice(ROOT.length + 1), true]], false, true, 'parked', 1, ['record-unwritten', 'decision-made', 'answer-undone']])
  })
  test('PUB P10 S10al-3-3 record later write: as the record step refused, with another process writing the record after the effect and before the take-back, that write stands and the ledger is taken back (L-58, point 2)', async ($, on) => {
    let later = ''
    const { before, after } = await recordedAL33($, on, w => {
      later = `${String(w.files[RECORD_B])}\n`
      return laterAL33(w, RECORD_B, RECORD_B, later)
    })
    infoAL33('record later write', [before.at, after])
    expect([before.at, after.recordNow === later, after.ledger, after.unwritten.length, after.draws, after.tab]).toEqual([AT_AI2A + 10_000, true, true, 1, 1, after.open])
  })
  test("PUB P10 S10al-3-3 record effect fails: an Undo whose row is parked again, the record written and then the ledger's write refused, has the record taken back, the step's failure noted once by the Undo, and one draw (L-58)", async ($, on) => {
    const { before, after } = await recordedAL33($, on, () => ledgerAL33())
    infoAL33('record effect fails', [before.row, before.at, after])
    expect([before.row, before.at, after.record, after.ledger, after.print, after.row, after.unwritten.length, /fs\.write/.test(after.unwritten[0] ?? ''), after.lines, after.toasts, after.draws, after.tab])
      .toEqual(['pending', AT_AI2A + 10_000, true, true, true, 'pending', 1, true, ['record-unwritten', 'decision-made', 'answer-undone'], [], 1, after.open])
  })
  test("PUB P10 S10al-3-3 backlog step refused: a raise whose backlog step's save (R:1417) is refused after its effect wrote has the backlog and its page taken back, the stored prints unchanged, and its rejection reaches the tool's hook, which is skipped with one hook-failed line and no item-raised line (L-58)", async ($, on) => {
    const { before, after } = await raisedAL33($, on, () => savedAL33(BACKLOG))
    infoAL33('backlog step refused', [before.at, before.raised, after])
    expect([before.at, before.raised, after.backlog, after.page, after.prints, after.said, after.lines, after.items, after.raised])
      .toEqual([AT_AK32, 1, true, true, true, 'undefined', ['hook-failed'], ['BL-1'], 1])
  })
  test("PUB P10 S10al-3-3 backlog take-back refused: as the backlog step refused, with the backlog's own take-back write refused too, the page is taken back, the backlog holds the effect's write, and the rejection is as it was (L-58)", async ($, on) => {
    const { before, after } = await raisedAL33($, on, () => backAL33(BACKLOG, BACKLOG))
    infoAL33('backlog take-back refused', [before.at, after])
    expect([before.at, after.backlog, after.page, after.prints, after.said, after.lines, after.items]).toEqual([AT_AK32, false, true, true, 'undefined', ['put-back-failed', 'hook-failed'], ['BL-1', 'BL-2']])
  })
  test('PUB P10 S10al-3-3 backlog later write: as the backlog step refused, with another process writing the backlog after the effect and before the take-back, that write stands and the page is taken back (L-58, point 2)', async ($, on) => {
    let later = ''
    const { before, after } = await raisedAL33($, on, w => {
      later = `${String(w.files[BACKLOG])}\n`
      return laterAL33(w, BACKLOG, BACKLOG, later)
    })
    infoAL33('backlog later write', [before.at, after])
    expect([before.at, after.backlogNow === later, after.page, after.said, after.lines]).toEqual([AT_AK32, true, true, 'undefined', ['hook-failed']])
  })
  test("PUB P10 S10al-3-3 pin made files stand: a raise whose backlog step's save is refused where the page and the .ate folder's .gitignore were gone leaves the two files it made standing, and the next raise lands and the turn's end finds no change by another hand (L-71; DECISIONS line 341 (2))", async ($, on) => {
    const { w, f } = worldAH2a(on)
    const ignore = `${ROOT}/.ate/.gitignore`
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await w.clock.settle()
    delete w.files[PAGE]
    delete w.files[ignore]
    const before = [w.files[PAGE] === undefined, w.files[ignore] === undefined, linesA(w, 'item-raised').length, Number(await w.clock.now())]
    f.refuse = savedAL33(BACKLOG)
    f.on = true
    const said = await raiseA($, { kind: 'goal', text: 'which size' }).catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const made = [w.files[PAGE] !== undefined, w.files[ignore] !== undefined, said, linesA(w, 'item-raised').length]
    const next = await raiseA($, { kind: 'goal', text: 'which shape' }).catch(threwAL33)
    await w.clock.settle()
    await endsA($, w, 'Working.\n⏳ HANDS OFF STOP')
    const after = [linesA(w, 'item-raised').length, /governance surface changed/.test(String(loopB(w).halted ?? ''))]
    infoAL33('pin made files stand', [before, made, next, after])
    expect([before, made, after]).toEqual([[true, true, 1, AT_AK32], [true, true, 'undefined', 1], [2, false]])
  })
  test("PUB P10 S10al-3-3 undo step refused: an Undo whose own step's save (R:4146) is refused after its effect wrote has the backlog and its page taken back, keeps the answer and its held step, the press rejecting with no line, and a minute on the step goes at its time on the answer the backlog holds (L-58, L-220)", async ($, on) => {
    const { before, after, minute } = await undoneAL33($, on, () => savedAL33(BACKLOG))
    infoAL33('undo step refused', [before.status, before.step, before.at, after, minute])
    expect([before.status, before.step, before.at, after.backlog, after.page, after.run, after.toasts, after.lines, after.status, after.held, minute.kicks, minute.tab])
      .toEqual(['answered', ['halt', [0], AT_AI2A + 60_000], AT_AI2A + 10_000, true, true, true, true, [], 'answered', 'BL-1', 1, minute.open])
  })
  test("PUB P10 S10al-3-3 undo take-back refused: as the undo step refused, with the backlog's own take-back write refused too, the page is taken back, the backlog holds the effect's write, and the press rejects as it did (L-58)", async ($, on) => {
    const { before, after } = await undoneAL33($, on, () => backAL33(BACKLOG, BACKLOG))
    infoAL33('undo take-back refused', [before.at, after])
    expect([before.at, after.backlog, after.page, after.run, after.toasts, after.lines, after.status, after.held]).toEqual([AT_AI2A + 10_000, false, true, true, true, ['put-back-failed'], 'open', 'BL-1'])
  })
  test('PUB P10 S10al-3-3 undo later write: as the undo step refused, with another process writing the backlog after the effect and before the take-back, that write stands and the page is taken back (L-58, point 2)', async ($, on) => {
    let later = ''
    const { before, after } = await undoneAL33($, on, w => {
      later = `${String(w.files[BACKLOG])}\n`
      return laterAL33(w, BACKLOG, BACKLOG, later)
    })
    infoAL33('undo later write', [before.at, after])
    expect([before.at, after.backlogNow === later, after.page, after.run, after.toasts, after.lines]).toEqual([AT_AI2A + 10_000, true, true, true, true, []])
  })
  test("PUB P10 S10al-3-3 pin arm grants stand: an arm whose grant step (R:2816) is refused at its own write after `appendGrant` wrote leaves the grant written standing, the arm's own step standing, and the arm failed (L-71, R6-1; DECISIONS line 341 (1))", async ($, on) => {
    const { w, f } = worldAH2a(on)
    const grants = `${ROOT}/.ate/grants.jsonl`
    w.files[`${ROOT}/package.json`] = JSON.stringify({ name: 'toy', dependencies: { express: '^5' } })
    w.files[grants] = `${JSON.stringify({ at: '2026-10-01T00:00:00Z', kind: 'baseline', names: ['express'], via: 'arm' })}\n`
    await $.session.start(START)
    const before = [String(w.files[grants]).split('\n').filter(l => l !== '').length, Number(await w.clock.now())]
    f.refuse = savedAL33(grants)
    f.on = true
    const said = await ateA($, 'arm todo-ops/RUN/LEDGER.md reserve=deps grant=busboy').then(reply => String(reply.text).split('\n')[0], threwAL33)
    f.on = false
    await w.clock.settle()
    const stored = w.store.get(KEY_AH2A) === undefined ? null : loopB(w)
    const after = [String(w.files[grants]).split('\n').filter(l => l !== '').length, said, stored === null ? null : [stored.armed, Object.keys(stored.prints ?? {}).filter(name => name.includes('grants'))]]
    infoAL33('pin arm grants stand', [before, after])
    expect([before, after]).toEqual([[1, AT_AK32], [2, '**ATE · /ate arm failed**', [true, ['.ate/grants.jsonl']]]])
  })
  test('PUB P10 S10al-3-3 undo draws once, rows parked again: the Undo of an answer whose row is parked again draws once, its tab at the run open items (L-220, dash.ts:231)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    const got = await undoAL33(w, ui, 'BL-1', 'undo draws once, rows parked again')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status, rowB(w, 0).status]).toEqual([AT_AI2A + 10_000, 1, got.open, [], 'open', 'parked'])
  })
  test('PUB P10 S10al-3-3 undo draws once, no rows: the Undo of a took answer that holds no rows draws once, its tab at the run open items (L-220, dash.ts:231)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, false)
    const ui = await bandC($)
    await answeredAL33($, w)
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    const got = await undoAL33(w, ui, 'BL-2', 'undo draws once, no rows')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status]).toEqual([AT_AK32 + 32_000, 1, got.open, [], 'open'])
  })
  test('PUB P10 S10al-3-3 undo draws once, no step: the Undo of an answer at a running run that freed nothing and holds no step draws once, its tab at the run open items (L-220, dash.ts:231)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    const ui = await bandC($)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    const got = await undoAL33(w, ui, 'BL-1', 'undo draws once, no step')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status]).toEqual([AT_AK32 + 20_000, 1, got.open, [], 'open'])
  })
  test('PUB P10 S10al-3-3 undo draws once, none parked: the Undo of an answer whose row another hand parked again draws once, its tab at the run open items (L-220, dash.ts:231)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    const record = JSON.parse(String(w.files[RECORD_B])) as Record<string, any>
    const { unparked: _unparked, ...row } = record.phases[0]
    record.phases[0] = { ...row, status: 'parked' }
    w.files[RECORD_B] = `${JSON.stringify(record, null, 2)}\n`
    const got = await undoAL33(w, ui, 'BL-1', 'undo draws once, none parked')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status]).toEqual([AT_AI2A + 10_000, 1, got.open, [], 'open'])
  })
  test('PUB P10 S10al-3-3 undo draws once, took none parked: the Undo of a took answer whose own row another hand parked again draws once, its tab at the run open items (L-220, dash.ts:231)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    const ui = await bandC($)
    await answeredAL33($, w)
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const record = JSON.parse(String(w.files[RECORD_B])) as Record<string, any>
    const { unparked: _unparked, ...row } = record.phases[1]
    record.phases[1] = { ...row, status: 'parked' }
    w.files[RECORD_B] = `${JSON.stringify(record, null, 2)}\n`
    await w.clock.advance(10_000)
    await w.clock.settle()
    const got = await undoAL33(w, ui, 'BL-2', 'undo draws once, took none parked')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status]).toEqual([AT_AK32 + 32_000, 1, got.open, [], 'open'])
  })
  test("PUB P10 S10al-3-3 undo draws once, record unwritten: the Undo of an answer whose rows are parked again but whose record write is refused draws once, with one record-unwritten line, its tab at the run open items (L-220, dash.ts:231)", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    f.refuse = onceAH2a((kind, at) => kind === 'write' && at === RECORD_B)
    f.on = true
    const got = await undoAL33(w, ui, 'BL-1', 'undo draws once, record unwritten')
    f.on = false
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status, linesA(w, 'record-unwritten').length]).toEqual([AT_AI2A + 10_000, 1, got.open, [], 'open', 1])
  })
  test("PUB P10 S10al-3-3 undo draws once, record unread: the Undo of an answer whose record cannot be read when its rows are parked again draws once, with one record-unwritten line, its tab at the run open items (L-220, dash.ts:231)", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    f.refuse = onceAH2a((kind, at) => kind === 'read' && at === RECORD_B && (loopB(w).heldAnswer ?? null) === null)
    f.on = true
    const got = await undoAL33(w, ui, 'BL-1', 'undo draws once, record unread')
    f.on = false
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status, linesA(w, 'record-unwritten').length]).toEqual([AT_AI2A + 10_000, 1, got.open, [], 'open', 1])
  })
  test('PUB P10 S10al-3-3 undo refused draws as now: an Undo whose step finds the item answered again in other words is refused with its why, changes nothing and draws nothing (L-220)', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    await answeredAL33($, w)
    const backlog = backlogA(w)
    backlog.items = (backlog.items as Record<string, any>[]).map(item => (item.id === 'BL-1' ? { ...item, answer: 'other words' } : item))
    w.files[BACKLOG] = `${JSON.stringify(backlog, null, 2)}\n`
    const got = await undoAL33(w, ui, 'BL-1', 'undo refused draws as now')
    await ui.unmount()
    expect([got.at, got.draws, got.tab, got.toasts, got.status]).toEqual([AT_AI2A + 10_000, 0, got.open, [toastAA('the run changed while ATE read it; ask again')], 'answered'])
  })
  test("PUB P10 S10al-3-3 backlog effect fails: a raise whose backlog step's effect writes the backlog and then has its page's write refused has the backlog taken back, the stored prints unchanged, and the raise refused with the backlog's failure and no item-raised line (L-58; R:486)", async ($, on) => {
    const { before, after } = await raisedAL33($, on, () => pageAL33())
    infoAL33('backlog effect fails', [before.at, before.raised, after])
    expect([before.at, before.raised, after.backlog, after.page, after.prints, /the backlog could not be written/.test(after.said), after.items, after.raised])
      .toEqual([AT_AK32, 1, true, true, true, true, ['BL-1'], 1])
  })
  test("PUB P10 S10al-3-3 undo effect fails: an Undo whose own step's effect writes the backlog and then has its page's write refused has the backlog taken back, keeps the answer and its held step, is refused with the backlog's failure, and a minute on the step goes at its time on the answer the backlog holds (L-58; R:486)", async ($, on) => {
    const { before, after, minute } = await undoneAL33($, on, () => pageAL33())
    infoAL33('undo effect fails', [before.status, before.at, after, minute])
    expect([before.status, before.at, after.backlog, after.page, after.run, after.toasts, after.status, after.held, minute.kicks, minute.tab])
      .toEqual(['answered', AT_AI2A + 10_000, true, true, true, false, 'answered', 'BL-1', 1, minute.open])
  })
  test("PUB P10 S10al-3-3 items look put back: as the backlog step refused, the Backlog tab drawn after the take-back, with no read between, shows the items as the add-on kept them before the raise (L-58; `lookItems`, R:64)", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await w.clock.settle()
    const ui = await bandC($)
    await pressAA(w, ui, 'tab:backlog')
    const before = { rows: await tabC(ui), backlog: w.files[BACKLOG], at: Number(await w.clock.now()) }
    f.refuse = savedAL33(BACKLOG)
    f.on = true
    const said = await raiseA($, { kind: 'goal', text: 'which size' }).catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const after = { rows: await tabC(ui), backlog: w.files[BACKLOG] === before.backlog, said }
    await ui.unmount()
    infoAL33('items look put back', [before.at, before.rows, after])
    expect([before.at, before.rows.some(row => row.includes('which colour')), after.backlog, after.said, after.rows]).toEqual([AT_AK32, true, true, 'undefined', before.rows])
  })

  // ---- Phase 10, slice S10al-3-3 (2026-11-04; DECISIONS line 344 (3) and (4); docs/SPEC.md L-58 and L-71): each fs read
  // the take-back adds before the effect's first write (`taking`), refused, fails its step before any write; held while
  // another process's write lands, the take-back writes back the text it read, the other's; and a taken-back file is no
  // change by another hand at the next compare. ----
  // The take-back's before-read of `at` (`taking`'s, R:557 at the fix), told by its place among the reads of `at` while
  // the refusal is on: the stack cannot tell it in the kit, where setting `Error.stackTraceLimit` throws "Attempted to
  // assign to readonly property" (u9-99x1). It is the ledger's second read (a read before the step's writer comes first)
  // and the page's first, each just after `ownTarget`'s `fs.exists` (R:1345) and `taking`'s own (R:557) (u9-99x1).
  const takingReadAL33d = (at: string) => (at === RUN_LEDGER ? 2 : 1)
  // The take-back's before-read of `at`, refused once.
  const beforeReadAL33d = (at: string): RefuseAH2a => nthAH2a('read', at, takingReadAL33d(at))
  // As `savedAL33(path)`, with another process's write of `text` to `at` landing while the take-back's before-read of `at`
  // is held by the world's own hold (`ctl.hold`, LT:97 and 223-234): set in that read's before-hook and released once the
  // write has landed, so the read reads that text. Each read of `at` goes into `seq`, that one as `held`.
  const heldReadAL33d = (w: ReturnType<typeof world>, path: string, at: string, text: string, seq: string[] = []): RefuseAH2a => {
    const saved = savedAL33(path)
    let reads = 0
    return (kind, where, value) => {
      if (kind === 'read' && where === at) {
        reads += 1
        seq.push(reads === takingReadAL33d(at) ? 'held' : 'read')
        if (reads === takingReadAL33d(at)) {
          const released = Promise.resolve().then(() => {
            w.files[at] = text
          })
          w.ctl.hold = { path: at, held: false, released, release: () => undefined }
        }
      }
      return saved(kind, where, value)
    }
  }
  // `on` with each `fs.exists` of `at` put into `rec.seq` once `rec.on` is set (the refusal laid).
  const existsAL33d = (on: On, at: string, rec: { on: boolean; seq: string[] }) => beforeAA(on, 'fs.exists', e => {
    if (rec.on && slash(String(e.path)) === at) rec.seq.push('exists')
  })
  // The last three entries of `seq` up to the held or refused read: `taking`'s read follows the two `fs.exists`.
  const upToAL33d = (seq: string[], mark: string) => seq.slice(0, seq.indexOf(mark) + 1).slice(-3)
  // `inner` with each read of `at` put into `seq`: `refused` where `inner` refuses it, else `read` (u9-99x2).
  const seenAL33d = (inner: RefuseAH2a, at: string, seq: string[]): RefuseAH2a => (kind, where, value) => {
    const refused = inner(kind, where, value)
    if (kind === 'read' && where === at) seq.push(refused ? 'refused' : 'read')
    return refused
  }

  test("PUB P10 S10al-3-3 record ledger before-read refused: an Undo whose row is parked again, the ledger's before-read refused, goes on, that read's failure noted once in the debug log: the record written, the ledger rendered from it, the row parked, no record-unwritten line, one draw (L-58, L-15, L-119)", async ($, on) => {
    const debug = debugAA(on)
    const rec = { on: false, seq: [] as string[] }
    const wrote: string[] = []
    const got: { w?: ReturnType<typeof world> } = {}
    const { before, after } = await recordedAL33($, existsAL33d(beforeAA(on, 'fs.write', e => {
      if (rec.on && slash(String(e.path)) === RUN_LEDGER) wrote.push(String(e.text))
    }), RUN_LEDGER, rec), w => {
      got.w = w
      rec.on = true
      return seenAL33d(beforeReadAL33d(RUN_LEDGER), RUN_LEDGER, rec.seq)
    })
    const rendered = wrote.length > 0 && got.w?.files[RUN_LEDGER] === wrote[0]
    const notes = debug.filter(l => l.includes('the ledger could not be read for its take-back')).length
    infoAL33('pass P1 record ledger before-read refused', [rec.seq, before.row, before.at, wrote.length, rendered, notes, after])
    expect([upToAL33d(rec.seq, 'refused'), before.row, after.record, after.ledger, rendered, after.print, after.row, after.unwritten.length, after.toasts, after.draws, after.status, notes])
      .toEqual([['exists', 'exists', 'refused'], 'pending', false, false, true, false, 'parked', 0, [], 1, 'open', 1])
  })

  test("PUB P10 S10al-3-3 record ledger before-read refused, save refused: as the record ledger before-read refused, with `recorded`'s save refused after its effect wrote: the record taken back, the ledger's render standing, the row pending, one record-unwritten line, one draw, that read's failure noted once (L-58, L-15, L-119)", async ($, on) => {
    const debug = debugAA(on)
    const rec = { on: false, seq: [] as string[] }
    const wrote: string[] = []
    const got: { w?: ReturnType<typeof world> } = {}
    const { before, after } = await recordedAL33($, existsAL33d(beforeAA(on, 'fs.write', e => {
      if (rec.on && slash(String(e.path)) === RUN_LEDGER) wrote.push(String(e.text))
    }), RUN_LEDGER, rec), w => {
      got.w = w
      rec.on = true
      const seen = seenAL33d(beforeReadAL33d(RUN_LEDGER), RUN_LEDGER, rec.seq)
      const saved = savedAL33(RECORD_B)
      return (kind, at, value) => {
        const refused = seen(kind, at, value)
        return saved(kind, at, value) || refused
      }
    })
    const standing = wrote.length > 0 && got.w?.files[RUN_LEDGER] === wrote[0]
    const notes = debug.filter(l => l.includes('the ledger could not be read for its take-back')).length
    infoAL33('record ledger before-read refused, save refused', [rec.seq, before.row, before.at, wrote.length, standing, notes, after])
    expect([upToAL33d(rec.seq, 'refused'), before.row, after.record, after.ledger, standing, after.row, after.unwritten.length, after.draws, notes])
      .toEqual([['exists', 'exists', 'refused'], 'pending', true, false, true, 'pending', 1, 1, 1])
  })
  test("PUB P10 S10al-3-3 record ledger before-read held: as the record step refused, another process's write of the ledger landing while its before-read is held: the take-back writes back the text read, the other's, and the record is taken back (L-58, point 2)", async ($, on) => {
    const rec = { on: false, seq: [] as string[] }
    let other = ''
    let ww: ReturnType<typeof world> | undefined
    const { before, after } = await recordedAL33($, existsAL33d(on, RUN_LEDGER, rec), w => {
      ww = w
      rec.on = true
      other = `${String(w.files[RUN_LEDGER])}\n<!-- another hand -->\n`
      return heldReadAL33d(w, RECORD_B, RUN_LEDGER, other, rec.seq)
    })
    const ledger = ww?.files[RUN_LEDGER] === other
    infoAL33('pass P2 record ledger before-read held', [before.at, rec.seq, ww?.ctl.hold?.held ?? null, ledger, after.record, after.row, after.unwritten, after.draws])
    expect([upToAL33d(rec.seq, 'held'), ww?.ctl.hold?.held, ledger, after.record, after.row, after.unwritten.length, /store\.set/.test(after.unwritten[0] ?? ''), after.draws])
      .toEqual([['exists', 'exists', 'held'], true, true, true, 'pending', 1, true, 1])
  })
  test("PUB P10 S10al-3-3 page before-read refused: a raise whose backlog step's before-read of the page is refused fails its effect before any write: the backlog, the page and the stored prints as they were, the raise refused with the backlog's failure, no item-raised line (L-58)", async ($, on) => {
    const rec = { on: false, seq: [] as string[] }
    const { before, after } = await raisedAL33($, existsAL33d(on, PAGE, rec), () => {
      rec.on = true
      return seenAL33d(beforeReadAL33d(PAGE), PAGE, rec.seq)
    })
    infoAL33('pass P3 page before-read refused', [rec.seq, before.at, after])
    expect([upToAL33d(rec.seq, 'refused'), after.backlog, after.page, after.prints, /the backlog could not be written/.test(String(after.said)), after.items, after.raised]).toEqual([['exists', 'exists', 'refused'], true, true, true, true, ['BL-1'], 1])
  })
  test("PUB P10 S10al-3-3 page before-read held: as the backlog step refused, another process's write of the page landing while its before-read is held: the take-back writes back the other's text, and the backlog is taken back (L-58, point 2)", async ($, on) => {
    const rec = { on: false, seq: [] as string[] }
    let other = ''
    let ww: ReturnType<typeof world> | undefined
    const { before, after } = await raisedAL33($, existsAL33d(on, PAGE, rec), w => {
      ww = w
      rec.on = true
      other = `${String(w.files[PAGE])}\n<!-- another hand -->\n`
      return heldReadAL33d(w, BACKLOG, PAGE, other, rec.seq)
    })
    const page = ww?.files[PAGE] === other
    infoAL33('pass P4 page before-read held', [before.at, rec.seq, ww?.ctl.hold?.held ?? null, page, after.backlog, after.prints, after.said, after.lines])
    expect([upToAL33d(rec.seq, 'held'), ww?.ctl.hold?.held, page, after.backlog, after.prints, after.said, after.lines])
      .toEqual([['exists', 'exists', 'held'], true, true, true, true, 'undefined', ['hook-failed']])
  })
  test("PUB P10 S10al-3-3 undo page before-read refused: an Undo whose own step's before-read of the page is refused fails its effect before any write: the backlog, the page and the run as they were, the press refused with the backlog's failure, the answer and its step kept, and a minute on the step goes (L-58, L-220)", async ($, on) => {
    const rec = { on: false, seq: [] as string[] }
    const { before, after, minute } = await undoneAL33($, existsAL33d(on, PAGE, rec), () => {
      rec.on = true
      return seenAL33d(beforeReadAL33d(PAGE), PAGE, rec.seq)
    })
    infoAL33('pass P5 undo page before-read refused', [rec.seq, before.at, after, minute])
    expect([upToAL33d(rec.seq, 'refused'), after.backlog, after.page, after.run, after.toasts, after.status, after.held, minute.kicks, minute.tab]).toEqual([['exists', 'exists', 'refused'], true, true, true, false, 'answered', 'BL-1', 1, minute.open])
  })
  test("PUB P10 S10al-3-3 undo page before-read held: as the undo step refused, another process's write of the page landing while its before-read is held: the take-back writes back the other's text, and the backlog is taken back (L-58, point 2)", async ($, on) => {
    const rec = { on: false, seq: [] as string[] }
    let other = ''
    let ww: ReturnType<typeof world> | undefined
    const { before, after } = await undoneAL33($, existsAL33d(on, PAGE, rec), w => {
      ww = w
      rec.on = true
      other = `${String(w.files[PAGE])}\n<!-- another hand -->\n`
      return heldReadAL33d(w, BACKLOG, PAGE, other, rec.seq)
    })
    const page = ww?.files[PAGE] === other
    infoAL33('pass P6 undo page before-read held', [before.at, rec.seq, ww?.ctl.hold?.held ?? null, page, after.backlog, after.run, after.toasts, after.status, after.held])
    expect([upToAL33d(rec.seq, 'held'), ww?.ctl.hold?.held, page, after.backlog, after.run, after.toasts, after.status, after.held])
      .toEqual([['exists', 'exists', 'held'], true, true, true, true, true, 'answered', 'BL-1'])
  })
  test("PUB P10 S10al-3-3 taken back at the next compare: after a raise whose backlog step's save is refused and whose files are taken back, the next raise lands and a turn's end finds no change by another hand (L-71)", async ($, on) => {
    const { w, f } = worldAH2a(on)
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await w.clock.settle()
    const backlog = w.files[BACKLOG]
    const page = w.files[PAGE]
    f.refuse = savedAL33(BACKLOG)
    f.on = true
    const said = await raiseA($, { kind: 'goal', text: 'which size' }).catch(threwAL33)
    f.on = false
    await w.clock.settle()
    const taken = [w.files[BACKLOG] === backlog, w.files[PAGE] === page, said, linesA(w, 'item-raised').length]
    const next = await raiseA($, { kind: 'goal', text: 'which shape' }).catch(threwAL33)
    await w.clock.settle()
    await endsA($, w, 'Working.\n⏳ HANDS OFF STOP')
    const halted = String(loopB(w).halted ?? null)
    infoAL33('pass P7 taken back at the next compare', [taken, next, linesA(w, 'item-raised').length, itemsA(w).map(item => item.id), halted.slice(0, 160)])
    expect([taken, linesA(w, 'item-raised').length, /changed by something other|governance surface changed/.test(halted)]).toEqual([[true, true, 'undefined', 1], 2, false])
  })

  test("PUB P10 S10ag-2 kept by the session: a held step whose start fails once it is off the stored run, where the store refuses its put-back too, is kept by the session, with one debug line, no step stored and no kick, and is put back and goes with one kick at the next minute tick, once", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const kicks = kicksB(w)
    await keptAG2($, w)
    const failed = [failedAG2(debug), stepAG2(w), kicksB(w) - kicks]
    await w.clock.advance(47_000)
    await w.clock.settle()
    const before = [kicksB(w) - kicks, stepAG2(w)]
    await w.clock.advance(13_000)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, stepAG2(w), rowB(w, 0).status, loopB(w).halted, linesA(w, 'start-dropped').length]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([failed, before, atTick, kicksB(w) - kicks, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [1, null, 0], [0, null], [1, null, 'in-progress', null, 0], 1, null, 0, 1,
    ])
  })

  test("PUB P10 S10ag-2 wait: a held wait step whose start fails on one read of the run once it is off the stored run is put back as it was, and at the next minute tick the run's wait ends with one kick, once", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await atShotAG2(w, refusedAG2(w, 1))
    const failed = [stepAG2(w), failedAG2(debug), kicksB(w) - kicks, typeof loopB(w).waiting]
    await w.clock.advance(60_000)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).waiting ?? null, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([held, failed, atTick, kicksB(w) - kicks, linesA(w, 'start-dropped').length]).toEqual([
      ['wait', [0], Date.parse('2026-10-01T12:01:12Z')], [held, 1, 0, 'string'], [1, 'in-progress', null, null], 1, 0,
    ])
  })

  // The record's read made to fail as `PUB P10 S10ae-1 record unread` makes it, through the 2 ms the one-shot lands in.
  test("PUB P10 S10ag-2 record unread: a held step whose run's record cannot be read at its time is a failed start, never a drop: one debug line, no start-dropped line, the step on the stored run, and one kick at the next minute tick once the record reads again", async ($, on) => {
    const debug = debugAA(on)
    const fail = { on: false, reads: 0 }
    const w = world(beforeAA(on, 'fs.read', e => {
      if (!fail.on || slash(String(e.path)) !== RECORD_B) return
      fail.reads += 1
      throw new Error('the record read fails for this test')
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    fail.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    fail.on = false
    const failed = [fail.reads > 0, failedAG2(debug), linesA(w, 'start-dropped').length, stepAG2(w), kicksB(w) - kicks]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([failed, kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted, stepAG2(w), linesA(w, 'start-dropped').length]).toEqual([
      [true, 1, 0, held, 0], 1, 'in-progress', null, null, 0,
    ])
  })

  // S10ah-1 (2026-10-31; V10-1240, docs/SPEC.md L-219): validator 73's probe made a test. `record unread`'s failing read,
  // through the 2 ms the one-shot lands in, for a held wait step, in the run `wait` holds: the step is put back, never lost.
  test("PUB P10 S10ah-1 wait unread: a held wait step whose run's record cannot be read at its time is a failed start, never lost: one debug line, no start-dropped line, the step on the stored run, and the wait ends with one kick at the next minute tick", async ($, on) => {
    const debug = debugAA(on)
    const fail = { on: false, reads: 0 }
    const w = world(beforeAA(on, 'fs.read', e => {
      if (!fail.on || slash(String(e.path)) !== RECORD_B) return
      fail.reads += 1
      throw new Error('the record read fails for this test')
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    fail.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    fail.on = false
    const failed = [fail.reads > 0, failedAG2(debug), linesA(w, 'start-dropped').length, stepAG2(w), kicksB(w) - kicks, typeof loopB(w).waiting]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([held, failed, kicksB(w) - kicks, rowB(w, 0).status, loopB(w).waiting ?? null, stepAG2(w), linesA(w, 'start-dropped').length]).toEqual([
      ['wait', [0], Date.parse('2026-10-01T12:01:12Z')], [true, 1, 0, held, 0, 'string'], 1, 'in-progress', null, null, 0,
    ])
  })

  // S10ai-1 (2026-11-01; DECISIONS line 314 (5)(a); V10-1401, docs/SPEC.md L-219): validator 78's probe made a test.
  // `wait unread`'s fault narrowed to the held start's own read of the run's record (`heldWhy`'s, the first read of the
  // record once the one-shot lands), the go's reads left whole; `wait unread`, its fault on every read, stays as it is.
  test("PUB P10 S10ai-1 wait why unread: a held wait step whose held start's first read of the run's record fails at its time, the go's reads whole, is a failed start: one debug line, no start-dropped line, the step on the stored run and no kick, then the wait ends with one kick at the next minute tick", async ($, on) => {
    const debug = debugAA(on)
    const fail = { on: false, reads: 0 }
    const w = world(beforeAA(on, 'fs.read', e => {
      if (!fail.on || slash(String(e.path)) !== RECORD_B) return
      fail.reads += 1
      if (fail.reads === 1) throw new Error('the record read fails for this test')
    }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    fail.on = true
    await w.clock.advance(2)
    await w.clock.settle()
    fail.on = false
    const at = Number(await w.clock.now())
    const shot = [fail.reads > 0, failedAG2(debug), linesA(w, 'start-dropped').length, stepAG2(w), kicksB(w) - kicks, typeof loopB(w).waiting, at]
    await w.clock.advance(60_000)
    await w.clock.settle()
    const end = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).waiting ?? null, stepAG2(w), linesA(w, 'start-dropped').length, Number(await w.clock.now())]
    expect([held, shot, end]).toEqual([
      ['wait', [0], Date.parse('2026-10-01T12:01:12Z')], [true, 1, 0, held, 0, 'string', Date.parse('2026-10-01T12:01:12.501Z')],
      [1, 'in-progress', null, null, 0, Date.parse('2026-10-01T12:02:12.501Z')],
    ])
  })

  // BL-2's answer at 12:01:22.501Z, in the minute after BL-1's step was kept, unparks row 1 and holds a step of its own due
  // 12:02:22.501Z; the 12:02:00Z tick puts BL-1's step back into it.
  test("PUB P10 S10ag-2 answer since: a step kept by the session, put back at the next minute tick after a new answer of its arming that unparked another row, is joined into that answer's step, both rows at the new answer's time, and goes then with one kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    const kicks = kicksB(w)
    await keptAG2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const due = Date.parse('2026-10-01T12:02:22.501Z')
    const second = [stepAG2(w), loopB(w).heldAnswer?.took ?? null]
    await w.clock.advance(38_000)
    await w.clock.settle()
    const record = loopB(w).heldAnswer ?? null
    const atTick = [stepAG2(w), record?.id, record?.took, record?.due, kicksB(w) - kicks]
    await w.clock.advance(22_499)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(2)
    await w.clock.settle()
    expect([second, atTick, before, kicksB(w) - kicks, loopB(w).halted, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [['halt', [1], due], false], [['halt', [0, 1], due], 'BL-2', true, due, 0], 0, 1, null, null, 0, 1,
    ])
  })

  test("PUB P10 S10ag-2 undo since: the Undo of a new answer that took on a step kept by the session, pressed in its minute after the step is put back, keeps the step without that answer's row, so the earlier answer's phase starts at the step's time with one kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    const ui = await bandC($)
    const kicks = kicksB(w)
    await keptAG2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const due = Date.parse('2026-10-01T12:02:22.501Z')
    await w.clock.advance(48_000)
    await w.clock.settle()
    const toasts = await undoAD2b(w, ui, 'BL-2')
    const after = [toasts, stepAG2(w), itemB(w, 'BL-2').status, rowB(w, 1).status, linesA(w, 'answer-undone').length, kicksB(w) - kicks]
    await w.clock.advance(12_501)
    await w.clock.settle()
    await ui.unmount()
    expect([after, kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [[], ['halt', [0], due], 'open', 'parked', 1, 0], 1, 'in-progress', null, null, 0, 1,
    ])
  })

  // ---- Phase 10, slice S10ah-2b: the Undo's step decides on the answer's record as the step reads it (DECISIONS lines 308
  // (2) and 311 (3); docs/SPEC.md L-220), so an Undo whose checks came before a minute tick's put-back joined a step the
  // session keeps into its answer keeps that step without the answer's rows (V10-1300, V10-1320). ----

  // BL-1's step kept by the session at its one-shot (`keptAG2`, 12:01:12.501Z); BL-2 answered through the tool at
  // 12:01:30.001Z, unparking row 1 (`rows`) or nothing; BL-2's Undo pressed at 12:01:59.901Z and held at its follow-up read
  // of the backlog (`raceF`), past its checks; the clock moved to 12:02:00.001Z, whose minute tick puts BL-1's step back
  // joined into BL-2's answer, then `by` more; then the Undo let go. The tests that use it carry a limit of their own, as
  // S10ae-1's do: `heldQ` and `untilAE1` wait on real time.
  const acrossAH2b = async ($: Engine, on: On, rows: boolean, by: number) => {
    const debug = debugAA(on)
    const race = raceF(on)
    const w = world(race.on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, rows)
    const ui = await bandC($)
    const kicks = kicksB(w)
    await keptAG2($, w)
    const kept = [stepAG2(w), failedAG2(debug), kicksB(w) - kicks]
    await w.clock.advance(17_500)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    await w.clock.advance(29_900)
    await w.clock.settle()
    const drawn = (await ui.find({ key: 'unanswer:BL-2' })) !== undefined
    race.arm()
    const before = w.seen.toasts.length
    const pressing = drawn ? ui.press({ key: 'unanswer:BL-2' }) : Promise.resolve()
    const held = await heldQ(race.hold)
    await w.clock.advance(100)
    const joined = await untilAE1(() => loopB(w).heldAnswer?.took === true)
    const record = loopB(w).heldAnswer ?? null
    const atJoin = [stepAG2(w), record?.took ?? null, record?.due ?? null]
    if (by > 0) await w.clock.advance(by)
    const went = by > 0 && (await untilAE1(() => kicksB(w) - kicks > 0))
    race.release()
    await pressing
    await w.clock.settle()
    return { w, ui, debug, kicks, kept, drawn, held, joined, atJoin, went, toasts: w.seen.toasts.slice(before) }
  }

  test("PUB P10 S10ah-2b undo across the join: the Undo of a newer answer that unparked a row, its checks made before the minute tick's put-back joined a step the session keeps into that answer and its step made after, is taken and keeps the step without that answer's row at the joined time, so the earlier answer's phase starts then with one kick, and a minute later no second", { timeoutMs: 30_000 }, async ($, on) => {
    const got = await acrossAH2b($, on, true, 0)
    const { w, ui, kicks } = got
    const due = Date.parse('2026-10-01T12:02:30.001Z')
    const undone = [got.toasts, stepAG2(w), loopB(w).heldAnswer ?? null, itemB(w, 'BL-2').status, rowB(w, 1).status, linesA(w, 'answer-undone').length, kicksB(w) - kicks]
    await w.clock.advance(30_499)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(2)
    await w.clock.settle()
    const went = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted ?? null, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    await ui.unmount()
    expect([got.kept, got.drawn, got.held, got.joined, got.atJoin, undone, before, went, kicksB(w) - kicks, linesA(w, 'start-dropped').length, failedAG2(got.debug)]).toEqual([
      [null, 1, 0], true, true, true, [['halt', [0, 1], due], true, due], [[], ['halt', [0], due], null, 'open', 'parked', 1, 0], 0, [1, 'in-progress', null, null], 1, 0, 1,
    ])
  })

  test("PUB P10 S10ah-2b nothing freed across the join: the Undo of a newer answer that unparked nothing, its checks made before the minute tick's put-back joined a step the session keeps into that answer and its step made after, is taken and keeps the step at the joined time, so the earlier answer's phase starts then with one kick, and a minute later no second", { timeoutMs: 30_000 }, async ($, on) => {
    const got = await acrossAH2b($, on, false, 0)
    const { w, ui, kicks } = got
    const due = Date.parse('2026-10-01T12:02:30.001Z')
    const undone = [got.toasts, stepAG2(w), loopB(w).heldAnswer ?? null, itemB(w, 'BL-2').status, linesA(w, 'answer-undone').length, kicksB(w) - kicks]
    await w.clock.advance(30_499)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(2)
    await w.clock.settle()
    const went = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted ?? null, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    await ui.unmount()
    expect([got.kept, got.drawn, got.held, got.joined, got.atJoin, undone, before, went, kicksB(w) - kicks, linesA(w, 'start-dropped').length, failedAG2(got.debug)]).toEqual([
      [null, 1, 0], true, true, true, [['halt', [0], due], true, due], [[], ['halt', [0], due], null, 'open', 1, 0], 0, [1, 'in-progress', null, null], 1, 0, 1,
    ])
  })

  test("PUB P10 S10ah-2b gone across the join: the Undo of a newer answer that unparked nothing, its checks made before the minute tick's put-back joined a step the session keeps into that answer and its step made after that step went, is refused as no longer in the footer, and the answer stands with the one kick", { timeoutMs: 30_000 }, async ($, on) => {
    const got = await acrossAH2b($, on, false, 60_000)
    const { w, ui, kicks } = got
    const due = Date.parse('2026-10-01T12:02:30.001Z')
    const refused = [got.toasts, itemB(w, 'BL-2').status, linesA(w, 'answer-undone').length, kicksB(w) - kicks, rowB(w, 0).status, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    await ui.unmount()
    expect([got.kept, got.drawn, got.held, got.joined, got.atJoin, got.went, refused, kicksB(w) - kicks, failedAG2(got.debug)]).toEqual([
      [null, 1, 0], true, true, true, [['halt', [0], due], true, due], true,
      [['refused · undo: that change is no longer in the footer. Nothing changed.'], 'answered', 0, 1, 'in-progress', null], 1, 1,
    ])
  })

  test("PUB P10 S10ah-2b no join between: the Undo of a newer answer that unparked a row, pressed before the minute tick puts back a step the session keeps, takes that answer's own step off with it, and the kept step is put back as it was at that tick and goes then with one kick, once", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    const ui = await bandC($)
    const kicks = kicksB(w)
    await keptAG2($, w)
    await w.clock.advance(17_500)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    const toasts = await undoAD2b(w, ui, 'BL-2')
    const undone = [toasts, stepAG2(w), loopB(w).heldAnswer ?? null, itemB(w, 'BL-2').status, rowB(w, 1).status, linesA(w, 'answer-undone').length]
    await w.clock.advance(20_000)
    await w.clock.settle()
    const atTick = [kicksB(w) - kicks, rowB(w, 0).status, loopB(w).halted ?? null, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    await ui.unmount()
    expect([undone, atTick, kicksB(w) - kicks, linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [[], null, null, 'open', 'parked', 1], [1, 'in-progress', null, null], 1, 0, 1,
    ])
  })

  // BL-1 a choice that parks nothing and BL-2 the goal phase 0 is parked on, the run stored halted: BL-2's answer through the
  // tool holds the step the session keeps; BL-1's by Type to explain at 12:01:22.501Z frees nothing and holds no step, so
  // the 12:02:00Z tick puts BL-2's step back at BL-1's time, 12:02:22.501Z, and with BL-1's via, which the halt's clear names.
  test("PUB P10 S10ag-2 nothing freed since: a step kept by the session, put back after a new answer of its arming that frees nothing, takes that answer's time and via, waits its minute, is kept at its Undo in that minute, and goes with one kick 500 ms past its time", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none', CATEGORY_T), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, LAYOUT_T)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-2).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    const ui = await bandC($)
    const kicks = kicksB(w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'deep blue')
    await w.clock.settle()
    const first = loopB(w).heldStart ?? null
    await atShotAG2(w, refusedAG2(w))
    await w.clock.advance(10_000)
    await w.clock.settle()
    await ui.press({ key: 'tab:backlog' })
    await ui.press({ key: 'explain:BL-1' })
    await enterT(w, ui, 'ex-BL-1', 'nested, but flat on a phone')
    const due = Date.parse('2026-10-01T12:02:22.501Z')
    const record = loopB(w).heldAnswer ?? null
    const second = [stepAG2(w), record?.id, record?.due ?? null, typeof record?.via, record?.via !== first?.via]
    await w.clock.advance(38_000)
    await w.clock.settle()
    const atTick = [stepAG2(w), loopB(w).heldStart?.via === record?.via, loopB(w).heldAnswer?.took, loopB(w).heldAnswer?.due, kicksB(w) - kicks]
    await w.clock.advance(10_000)
    await w.clock.settle()
    const toasts = await undoAD2b(w, ui, 'BL-1')
    const after = [toasts, stepAG2(w), itemB(w, 'BL-1').status, kicksB(w) - kicks]
    await w.clock.advance(12_499)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(2)
    await w.clock.settle()
    await ui.unmount()
    const cleared = linesA(w, 'operator').filter(l => l.answer === 'clear').map(l => l.via === record?.via)
    expect([second, atTick, after, before, kicksB(w) - kicks, cleared, rowB(w, 0).status, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [null, 'BL-1', null, 'string', true], [['halt', [0], due], true, true, due, 0], [[], ['halt', [0], due], 'open', 0], 0, 1, [true], 'in-progress', null, 0, 1,
    ])
  })

  // Phase 0 parked on BL-1 and phase 1 on BL-2, the run waiting: BL-1's answer holds a wait step of row 0, which the session
  // keeps; the run is then stored halted on a 🔵, and BL-2's answer at 12:01:22.501Z holds a halt step of row 1.
  test("PUB P10 S10ag-2 kind since: a wait step kept by the session, put back after the run halted and a new answer of its arming held a halt step, takes that step's kind, so the halt clears with one kick at the new answer's time", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'goal', text: 'which size' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'This needs the size (BL-2).\n🔵 HANDOFF STOP')
    const kicks = kicksB(w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const first = stepAG2(w)
    await atShotAG2(w, refusedAG2(w))
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await w.clock.advance(10_000)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const due = Date.parse('2026-10-01T12:02:22.501Z')
    const second = stepAG2(w)
    await w.clock.advance(38_000)
    await w.clock.settle()
    const atTick = [stepAG2(w), kicksB(w) - kicks]
    await w.clock.advance(22_499)
    await w.clock.settle()
    const before = kicksB(w) - kicks
    await w.clock.advance(2)
    await w.clock.settle()
    expect([first, second, atTick, before, kicksB(w) - kicks, loopB(w).halted, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      ['wait', [0], Date.parse('2026-10-01T12:01:12Z')], ['halt', [1], due], [['halt', [0, 1], due], 0], 0, 1, null, null, 0, 1,
    ])
  })

  // The new arming at 12:01:22.501Z (the stored run kept under a new epoch, as a lapsed holder's take at an answer writes
  // it); BL-2's answer then holds a step of row 1 in it, due 12:02:22.501Z.
  test("PUB P10 S10ag-2 another arming since: a step kept by the session, after a new arming of the run as it stands and a new answer that holds a step in the new arming, is dropped at the next minute tick with one start-dropped line, another-arming, and no kick, and the new arming's step goes at its own time", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    await keptAG2($, w)
    const epoch = loopB(w).epoch
    await w.clock.advance(10_000)
    await w.clock.settle()
    anewAG2(w)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const due = Date.parse('2026-10-01T12:02:22.501Z')
    const second = [stepAG2(w), loopB(w).epoch !== epoch, loopB(w).heldStart?.epoch === loopB(w).epoch]
    await w.clock.advance(38_000)
    await w.clock.settle()
    const atTick = [linesA(w, 'start-dropped').map(l => [l.why, l.rows]), kicksB(w) - kicks, stepAG2(w)]
    await w.clock.advance(23_000)
    await w.clock.settle()
    expect([second, atTick, kicksB(w) - kicks, loopB(w).halted, stepAG2(w), linesA(w, 'start-dropped').length, failedAG2(debug)]).toEqual([
      [['halt', [1], due], true, true], [[['another-arming', [0]]], 0, ['halt', [1], due]], 1, null, null, 1, 1,
    ])
  })

  // S10ag-1 (V10-1120; docs/SPEC.md L-219): a run waiting on BL-1 and
  // BL-2; BL-1's answer holds a wait step of row 0; 10 s on, a new arming of the run as it stands (`anewAG2`); BL-2's
  // answer then holds a wait step of its own arming alone, taking nothing on from the earlier arming's.
  test("PUB P17: A S10ag-1 wait answer after a new arming: in a run waiting on two items, after BL-1's answer holds a wait step and the run is armed anew as it stands, BL-2's answer holds a wait step of the new arming with its own rows alone and takes nothing on", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'goal', text: 'which size' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'This needs the size (BL-2).\n🔵 HANDOFF STOP')
    const waits = [rowB(w, 0).status, rowB(w, 1).status, typeof loopB(w).waiting]
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const first = loopB(w).heldStart ?? null
    await w.clock.advance(10_000)
    await w.clock.settle()
    anewAG2(w)
    await w.clock.settle()
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const step = loopB(w).heldStart ?? null
    expect([waits, first === null ? null : [first.kind, first.rows], step?.kind ?? null, step?.rows ?? null, step?.epoch === loopB(w).epoch, loopB(w).heldAnswer?.took ?? null]).toEqual([
      ['parked', 'parked', 'string'], ['wait', [0]], 'wait', [1], true, false,
    ])
  })

  // The halt cleared by hand before the step's time, so it no longer goes (`not-halted`); its one-shot's reads of the run
  // with no step stored are the start's own (its `load`), then the `start-dropped` line's (`log`), and the second fails.
  test("PUB P10 S10ag-2 line unwritten: a held step whose start-dropped line cannot be written, its read of the run refused, is put back with one debug line and no line, and the next minute tick writes one start-dropped line, with no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = stepAG2(w)
    await w.clock.advance(DASH.FOOTER_MS + 499)
    await w.clock.settle()
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: null, gateId: null }))
    let reads = 0
    w.ctl.storeDown = key => key === `loop:${ROOT}` && noStepAG2(w) && ++reads === 2
    await w.clock.advance(2)
    await w.clock.settle()
    w.ctl.storeDown = false
    const failed = [reads >= 2, stepAG2(w), failedAG2(debug), linesA(w, 'start-dropped').length, kicksB(w) - kicks]
    await w.clock.advance(60_000)
    await w.clock.settle()
    const atTick = [linesA(w, 'start-dropped').map(l => [l.why, l.rows]), kicksB(w) - kicks, stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([failed, atTick, linesA(w, 'start-dropped').length, kicksB(w) - kicks, failedAG2(debug)]).toEqual([
      [true, held, 1, 0, 0], [[['not-halted', [0]]], 0, null], 1, 0, 1,
    ])
  })

  // With no run stored, the add-on's lines go to the debug log (`log`), the `start-dropped` line too.
  test("PUB P10 S10ag-2 disarmed since: a step kept by the session, after a disarm that leaves no run stored, is dropped at the next minute tick with one start-dropped line, another-arming, and no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const kicks = kicksB(w)
    await keptAG2($, w)
    await actE($, 'disarm')
    await w.clock.settle()
    const stored = w.store.get(`loop:${ROOT}`) !== undefined
    const dropsAG2 = () => debug.filter(text => text.includes('"event":"start-dropped"')).map(text => {
      const line = JSON.parse(text.slice('ate: '.length)) as Record<string, unknown>
      return [line.at, line.kind, line.rows, line.why]
    })
    await w.clock.advance(47_498)
    await w.clock.settle()
    const before = dropsAG2().length
    await w.clock.advance(60_002)
    await w.clock.settle()
    expect([stored, before, dropsAG2(), kicksB(w) - kicks, failedAG2(debug)]).toEqual([
      false, 0, [['2026-10-01T12:02:00.000Z', 'halt', [0], 'another-arming']], 0, 1,
    ])
  })

  // The minute tick's reads of the run, the session keeping a step of the earlier arming after a new arming of the run as
  // it stands (`anewAG2`): a settlement's, the keep's put-back (`heldBack`), its `start-dropped` line's (`log`), then the
  // take-off's; the third fails.
  test("PUB P10 S10ag-2 kept line unwritten: a step kept by the session whose start-dropped line cannot be written at the next minute tick, after a new arming, is kept again with one more debug line and no line, and the tick after writes one start-dropped line, another-arming, with no kick", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAG2($, w, true)
    await keptAG2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    anewAG2(w)
    await w.clock.settle()
    const kicks = kicksB(w)
    await w.clock.advance(37_498)
    await w.clock.settle()
    let reads = 0
    w.ctl.storeDown = key => key === `loop:${ROOT}` && ++reads === 3
    await w.clock.advance(2)
    await w.clock.settle()
    w.ctl.storeDown = false
    const atTick = [reads >= 3, linesA(w, 'start-dropped').length, failedAG2(debug), stepAG2(w)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    const atNext = [linesA(w, 'start-dropped').map(l => [l.why, l.rows]), failedAG2(debug)]
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([atTick, atNext, linesA(w, 'start-dropped').length, kicksB(w) - kicks]).toEqual([
      [true, 0, 2, null], [[['another-arming', [0]]], 2], 1, 0,
    ])
  })

  // S10ag-3 (2026-10-31): a run of the step's arming stored not armed, so the put-back's drop
  // gives heldWhy's own why (R:4457), not another arming's.
  test("PUB P10 S10ag-2 complete since: a step kept by the session, after Clear halt kicks its phase and the run completes, is dropped at the next minute tick with one start-dropped line, complete, and no kick of its own", async ($, on) => {
    const debug = debugAA(on)
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const ui = await bandC($)
    const kicks = kicksB(w)
    await keptAG2($, w)
    await ui.press({ key: 'resume' }).catch(() => undefined)
    await w.clock.settle()
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    // Rebased for Phase 17 slice F's turn 6 (DECISIONS 693 (3)): the end's one kick, saying the run is complete, is counted apart.
    const ends = () => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes("The last phase passed. Commit the plan's files, by path. The run is complete")).length
    const done = [loopB(w).armed, loopB(w).baseline, kicksB(w) - kicks - ends(), linesA(w, 'start-dropped').length]
    await w.clock.advance(60_000)
    await w.clock.settle()
    await ui.unmount()
    expect([done, linesA(w, 'start-dropped').map(l => [l.kind, l.rows, l.why]), kicksB(w) - kicks - ends(), ends(), failedAG2(debug)]).toEqual([
      [false, 'COMPLETE', 1, 0], [['halt', [0], 'complete']], 1, 1, 1,
    ])
  })

  // ---- Phase 10, slice S10ae-4: the held start's pins (V10-841 to V10-843; DECISIONS 2026-10-31, slice S10ae-4's brief;
  // docs/SPEC.md L-219, L-220): a test for each of validator 53's planted bugs that the held start's tests did not kill. ----

  test("PUB P10 S10ae-4 v-approval-held: an answer through the tool that unparks a row of a run halted on an approval stop holds no step, its reply names no start after the minute, and nothing is dropped at the minute's end", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'Ready to push.\n⏸️ APPROVAL STOP')
    const gate = [loopB(w).gate, loopB(w).halted !== null, rowB(w, 0).status]
    const kicks = kicksB(w)
    const answered = String(await answerAD($, 'BL-1', 'deep blue'))
    await w.clock.settle()
    const held = loopB(w).heldStart ?? null
    await w.clock.advance(DASH.FOOTER_MS + 500)
    await w.clock.settle()
    expect([gate, held, linesA(w, 'start-held').length, answered.includes("after the footer's minute"), linesA(w, 'start-dropped').map(l => l.why), kicksB(w) - kicks, loopB(w).gate]).toEqual([
      ['approval', true, 'parked'], null, 0, false, [], 0, 'approval',
    ])
  })

  test("PUB P10 S10ae-4 v-wait-complete: an answer through the tool that ends a wait whose end completes the run holds a wait step, so the run waits through the minute, its reply says the run completes after it, and it completes when the step goes", async ($, on) => {
    // Rebased for Phase 17 slice F (DECISIONS 700 (3)): the reply at a held end says the run completes after the minute.
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const waiting = loopB(w).waiting ?? null
    const answered = await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = loopB(w).heldStart ?? null
    await w.clock.advance(DASH.FOOTER_MS - 1_000)
    await w.clock.settle()
    const before = [loopB(w).armed, loopB(w).waiting ?? null]
    await w.clock.advance(1_500)
    await w.clock.settle()
    expect([typeof waiting, answered, held === null ? null : [held.kind, held.rows], before[0], before[1], loopB(w).armed, loopB(w).baseline, loopB(w).heldStart ?? null]).toEqual([
      'string', `**ATE · BL-1 answered "deep blue"**\n\nThe run completes after the footer's minute; its Undo takes the answer back until then.`, ['wait', []], true, "the run completes after the footer's minute", false, 'COMPLETE', null,
    ])
  })

  // The new arming is the run kept under a new epoch (`anewAG2`).
  test("PUB P10 S10ae-4 v-was-any-arming: after a new arming of the run as it stands in the minute, a new answer that frees nothing takes on no step of the earlier arming, which is dropped at its time as another arming's with no kick", async ($, on) => {
    // A halted run, so an answer that unparks no row frees nothing (a waiting run's answer ends its wait).
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    await raiseA($, { kind: 'goal', text: 'which size' })
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    anewAG2(w)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const step = loopB(w).heldStart ?? null
    const kept = [step !== null, step?.epoch === loopB(w).epoch, step?.rows ?? null]
    await w.clock.advance(DASH.FOOTER_MS)
    await w.clock.settle()
    expect([kept, linesA(w, 'start-held').map(l => l.id), linesA(w, 'start-dropped').map(l => [l.kind, l.why]), kicksB(w) - kicks, loopB(w).heldStart ?? null]).toEqual([
      [true, false, [0]], ['BL-1'], [['halt', 'another-arming']], 0, null,
    ])
  })

  // S10af-1 (2026-10-31; V10-921, docs/SPEC.md L-219): the frees-rows case after a new arming. Phase 0 parked on BL-1 and
  // phase 1 on BL-2, the run stored halted; BL-1's answer holds a halt step of row 0, a new arming follows, and
  // BL-2's answer unparks row 1. By the code, the new step takes the one place the run keeps a held step, so the earlier
  // arming's step is not there at its time and writes no line (V10-922 names that line as missing; not this slice's).
  // The new arming is the run kept under a new epoch (`anewAG2`).
  test("PUB P10 S10af-1 rows after a new arming: after a new arming of the run as it stands in the minute, a new answer through the tool that frees rows holds a step of its own rows in the new arming, and the earlier arming's step goes nowhere, so one kick goes at the new answer's minute", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await raiseA($, { kind: 'goal', text: 'which size' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await endsA($, w, 'This needs the size (BL-2).\n🔵 HANDOFF STOP')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    const parked = [rowB(w, 0).status, rowB(w, 1).status]
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const first = loopB(w).heldStart ?? null
    await w.clock.advance(10_000)
    await w.clock.settle()
    anewAG2(w)
    await w.clock.settle()
    const kicks = kicksB(w)
    await answerAD($, 'BL-2', 'large')
    await w.clock.settle()
    const step = loopB(w).heldStart ?? null
    const taken = [step?.kind ?? null, step?.rows ?? null, step?.epoch === loopB(w).epoch, step?.epoch !== first?.epoch, loopB(w).heldAnswer?.took ?? null]
    // The earlier arming's one-shot lands first, 10 s before the new answer's.
    await w.clock.advance(DASH.FOOTER_MS - 10_000 + 500)
    await w.clock.settle()
    const atFirst = [kicksB(w) - kicks, loopB(w).heldStart?.rows ?? null]
    await w.clock.advance(10_000)
    await w.clock.settle()
    expect([parked, first === null ? null : [first.kind, first.rows], taken, atFirst, kicksB(w) - kicks, linesA(w, 'start-held').map(l => l.id), linesA(w, 'start-dropped').length, loopB(w).heldStart ?? null]).toEqual([
      ['parked', 'parked'], ['halt', [0]], ['halt', [1], true, true, false], [0, [1]], 1, ['BL-1', 'BL-2'], 0, null,
    ])
  })

  test("PUB P10 S10ae-4 v-freed-no-rows: in a running run, the Undo of an answer whose unparked phase the run's own kick started in the minute is refused as that answer has started the phase, and the phase keeps running", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    const running = [rowB(w, 0).status, rowB(w, 1).status, loopB(w).halted, loopB(w).waiting ?? null]
    const ui = await bandC($)
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const held = loopB(w).heldStart ?? null
    await w.clock.advance(10_000)
    await w.clock.settle()
    // Phase 1 passes, and the run's own kick starts phase 0, which the answer unparked.
    await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
    const started = [rowB(w, 0).status, kicksB(w) - kicks]
    const same = sameAD2b(w)
    const toasts = await undoAD2b(w, ui, 'BL-1')
    await ui.unmount()
    expect([running, held, started, toasts, same(), itemB(w, 'BL-1').status, rowB(w, 0).status]).toEqual([
      ['parked', 'in-progress', null, null], null, ['in-progress', 1], [toastAA('that answer has started phase 0')], [true, true, 0], 'answered', 'in-progress',
    ])
  })

  test("PUB P10 S10ae-4 v-other-session-takes: a session that is not the run's holder leaves a held step past its time on the stored run, and the holder's minute tick then lets it go with one kick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    const due = loopB(w).heldStart?.due ?? null
    // The step's one-shot lands in a session that is not the run's holder: it leaves the step stored.
    w.ctl.session = 'sess-2'
    await w.clock.advance(DASH.FOOTER_MS + 500)
    await w.clock.settle()
    const left = [loopB(w).heldStart?.due ?? null, kicksB(w) - kicks, rowB(w, 0).status]
    // Back in the holder, its next minute tick (12:02:00Z) takes the step.
    w.ctl.session = 'sess-1'
    await w.clock.advance(60_000)
    await w.clock.settle()
    expect([typeof due, left, kicksB(w) - kicks, rowB(w, 0).status, loopB(w).heldStart ?? null]).toEqual(['number', [due, 0, 'pending'], 1, 'in-progress', null])
  })

  test("PUB P10 S10ae-4 v-reload-past-due: a hot reload past the held step's time lets the step go at once, with one kick, not at the next minute tick", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await waitsAD2($, w)
    const kicks = kicksB(w)
    await answerAD($, 'BL-1', 'deep blue')
    await w.clock.settle()
    await w.clock.advance(10_000)
    await w.clock.settle()
    // The kit keeps the first one-shot across a second start, which a hot reload cancels: the stored time moves to
    // 12:00:05Z, past, so only the reload itself can send the step before the tick at 12:01:00Z.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStart: { ...loopB(w).heldStart, due: Date.parse('2026-10-01T12:00:05Z') } }))
    await $.session.start(START)
    await w.clock.settle()
    const reloaded = [kicksB(w) - kicks, loopB(w).heldStart ?? null, rowB(w, 0).status]
    await w.clock.advance(DASH.FOOTER_MS)
    await w.clock.settle()
    expect([reloaded, kicksB(w) - kicks, linesA(w, 'start-dropped').length]).toEqual([[1, null, 'in-progress'], 1, 0])
  })

  // ---- Phase 10, slice S10ab-f: the backlog's lost write (V10-401; DECISIONS 2026-10-28) ----
  // Each test holds one backlog writer between its read and its write, runs another writer to its end, then lets the first
  // finish: both writes must stand.

  // Rewritten for S13ar (2026-11-22): the reply names the whole banner to end on, as the reader takes it (V13-870).
  const RAISED_F = 'ATE took BL-2 (goal) for phase 0: it waits for the operator. Work on what does not need it, and end the turn 🔵 HANDOFF STOP naming BL-2 only when nothing else can go on.'

  test("PUB P10 S10ab race raise: an item raised through the backlog tool while an Auto-answer after change waits between its read of the backlog and its write is kept, and the open choice's time still moves", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const moving = setAA($, 'auto_answer_after', '4 h')
    const held = [await heldQ(race.hold), loopB(w).timerMinutes]
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = await moving
    await w.clock.settle()
    expect([held, raised, reply, statusF(w, 'BL-1'), statusF(w, 'BL-2'), ...timesAB(w, 'BL-1')]).toEqual([
      [true, 240], RAISED_F, `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, 'open', 'open', 240 * MIN_AB,
    ])
  })

  test("PUB P10 S10ab race times: an Auto-answer after change made while a raise waits between its read of the backlog and its write still moves the open choice's time, and the item is raised", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'which region' })
    const held = [await heldQ(race.hold), statusF(w, 'BL-2')]
    const reply = await setAA($, 'auto_answer_after', '4 h')
    const moved = timesAB(w, 'BL-1')
    race.release()
    const raised = await raising
    await w.clock.settle()
    expect([held, reply, moved, raised, statusF(w, 'BL-1'), statusF(w, 'BL-2'), ...timesAB(w, 'BL-1')]).toEqual([
      [true, 'missing'], `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, [240 * MIN_AB], RAISED_F, 'open', 'open', 240 * MIN_AB,
    ])
  })

  test('PUB P10 S10ab race sweep: an item raised while the sweep waits between its read of the backlog and its write is kept, and the due choice is settled once', { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    // BL-1 is due 60 min after its proposal, and its own clock's sweep comes 500 ms after that.
    await w.clock.advance(60 * MIN_AB)
    const due = statusF(w, 'BL-1')
    race.arm()
    const tick = w.clock.advance(1000)
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    await tick
    await w.clock.settle()
    expect([due, held, raised, statusF(w, 'BL-1'), statusF(w, 'BL-2'), settledD(w)]).toEqual([
      'open', true, RAISED_F, 'settled', 'open', [['BL-1', 'timer']],
    ])
  })

  test('PUB P10 S10ab race answer: an item raised while a box answer waits between its read of the backlog and its write is kept, and the answer stands', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    expect([held, raised, reply, statusF(w, 'BL-1'), itemB(w, 'BL-1').answer, statusF(w, 'BL-2')]).toEqual([
      true, RAISED_F, `${RUNNING_S} · RUN: BL-1 answered "flat"`, 'answered', 'flat', 'open',
    ])
  })

  test("PUB P10 S10am-2 answer item gone: an answer whose item another hand took from the backlog's file between the answer's first read and its step's read is refused with a plain refusal naming the item, and writes nothing (V10-661)", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = await heldQ(race.hold)
    // Another hand's edit lands while the answer waits between its first read and its step's read: BL-1 is gone.
    const file = backlogA(w)
    w.files[BACKLOG] = `${JSON.stringify({ ...file, items: (file.items as Record<string, any>[]).filter(item => item.id !== 'BL-1') }, null, 2)}\n`
    const edited = w.files[BACKLOG]
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    expect([held, reply, linesA(w, 'command-refused').map(l => [l.why, l.id]), linesA(w, 'item-answered').length, w.files[BACKLOG] === edited, statusF(w, 'BL-1')]).toEqual([
      true, 'refused · answer: no item BL-1 in the backlog of RUN. Nothing changed.', [['unknown-id', 'BL-1']], 0, true, 'missing',
    ])
  })

  // ---- Phase 10, slice S10ab-f2: the arm's backlog write and the raise's caps (V10-401; DECISIONS 2026-10-28) ----
  // The arm's backlog is written from a read in its own step, and the raise's two caps are checked again on its step's read.
  // Rewritten for S13ar (2026-11-22): the reply names the whole banner to end on, as the reader takes it (V13-870).
  const tookF = (id: string) => `ATE took ${id} (goal) for phase 0: it waits for the operator. Work on what does not need it, and end the turn 🔵 HANDOFF STOP naming ${id} only when nothing else can go on.`

  test("PUB P10 S10ab race arm: a goal raised through the backlog tool while the holder's /ate arm waits between its read of the backlog for Phase 0's seed and its write is kept, and the arm is refused as the run is armed, changing nothing", async ($, on) => {
    // The arm's survey reads the backlog's file first, for its print; the seed's read is the second.
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const arming = ateA($, 'arm todo-ops/RUN/LEDGER.md')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, raised, reply, itemsA(w).map(item => [item.id, item.status]), linesA(w, 'item-raised').map(l => l.id), linesA(w, 'arm').length,
      linesA(w, 'command-refused').map(l => l.why)]).toEqual([
      true, tookF('BL-1'), ARMED_F('phase 0 of 3'), [['P0.1', 'open'], ['P0.2', 'open'], ['BL-1', 'open']], ['P0.1', 'P0.2', 'BL-1'], 1, ['armed'],
    ])
  })

  test('PUB P10 S10ab race cap: of two raises side by side with 19 open items raised through the tool in the phase, the one whose step comes second is refused at the cap of 20, and 20 stay open', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    for (let k = 1; k <= 19; k++) await raiseA($, { kind: 'goal', text: `question ${k}` })
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'question 20' })
    const held = await heldQ(race.hold)
    const other = await raiseA($, { kind: 'goal', text: 'question 21' })
    const left = w.files[BACKLOG]
    race.release()
    const refused = await raising
    await w.clock.settle()
    const open = itemsA(w).filter(item => item.source === 'tool' && item.status === 'open').map(item => item.id)
    expect([held, other, refused, w.files[BACKLOG] === left, open.length, open.at(-1), linesA(w, 'item-refused').map(l => l.why)]).toEqual([
      true, tookF('BL-20'), 'ATE took nothing: phase 0 already holds 20 open items raised through the tool.', true, 20, 'BL-20',
      ['phase 0 already holds 20 open items raised through the tool'],
    ])
  })

  test("PUB P10 S10ab race full: of two raises side by side where the backlog's file has room for one item and not two, the one whose step comes second is refused at the file's cap, and the file stays as the first left it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    await actE($, 'disarm')
    // A file an item and a half under the cap of 1 MiB, written between a disarm and an arm, so the arm takes it as the run's.
    const file = backlogA(w)
    const shell = (...texts: string[]) => ({ ...file, items: [...file.items, ...texts.map((text, k) => ({ ...file.items[1], id: `BL-${9 + k}`, text }))] })
    const size = (value: unknown) => JSON.stringify(value, null, 2).length + 1
    const one = size(shell('', 'which region')) - size(shell(''))
    w.files[BACKLOG] = `${JSON.stringify(shell('x'.repeat(1_048_576 - size(shell('')) - Math.round(one * 1.5))), null, 2)}\n`
    await armA($, w)
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'which colour for the header' })
    const held = await heldQ(race.hold)
    const other = await raiseA($, { kind: 'goal', text: 'which region' })
    const left = w.files[BACKLOG]
    race.release()
    const refused = await raising
    await w.clock.settle()
    expect([
      held, other, refused, w.files[BACKLOG] === left, itemsA(w).map(item => item.id),
      linesA(w, 'backlog-full').map(({ at, ...rest }) => rest), linesA(w, 'item-refused').length,
    ]).toEqual([
      true, tookF('BL-1'), 'ATE took nothing: the backlog is at its cap.', true, ['P0.1', 'P0.2', 'BL-9', 'BL-1'],
      [{ event: 'backlog-full', why: 'the backlog is at its cap' }], 0,
    ])
  })

  // ---- Phase 10, slice S10ab-f3: the rest of the backlog's writers under a race (V10-401; DECISIONS 2026-10-28) ----
  // Each test holds one writer at its read of the backlog's file outside its step, runs another writer to its reply, then
  // lets the first finish: both changes stand, and where the other made the held one's change first, it writes nothing.

  // A turn's end with its answer, on to the clock's next second as `endsA` runs it, not awaited, so a read it makes is held.
  const endingF = ($: Engine, w: ReturnType<typeof world>, answer: string) => (async () => {
    await $.turn.complete(turn(answer))
    await w.clock.advance(1000)
  })()
  const doneF = ($: Engine, id: string) => raiseA($, { action: 'followup-done', id })
  const MARKED_F = "ATE marked FU-1 done; the operator's QA look checks it."
  // BL-1's answer in the box, its toast.
  const ANSWERED_F = `${RUNNING_S} · RUN: BL-1 answered "flat"`
  // Rewritten for S13ar (2026-11-22): the reply names the whole banner to end on, as the reader takes it (V13-870).
  const took1F = (id: string) => `ATE took ${id} (goal) for phase 1: it waits for the operator. Work on what does not need it, and end the turn 🔵 HANDOFF STOP naming ${id} only when nothing else can go on.`
  // A choice answered, so FU-1 is open.
  const followF = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    return (await boxE($, w, 'answer BL-1 flat')).join('\n')
  }

  test("PUB P10 S10ab race times answer: an answer made while an Auto-answer after change waits between its read of the backlog and its write stands, and the answered choice's time is not moved", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const moving = setAA($, 'auto_answer_after', '4 h')
    const held = await heldQ(race.hold)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    race.release()
    const reply = await moving
    await w.clock.settle()
    const time = timesAB(w, 'BL-1')
    // Past the time the move would have given it, nothing settles the answered choice.
    await w.clock.advance(240 * MIN_AB)
    await w.clock.settle()
    expect([held, answer, reply, statusF(w, 'BL-1'), itemB(w, 'BL-1').answer, time, settledD(w)]).toEqual([
      true, ANSWERED_F, `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, 'answered', 'flat', [60 * MIN_AB], [],
    ])
  })

  test('PUB P10 S10ab race sweep answer: an answer made while the sweep waits between its read of the backlog and its write stands, and the timer settles nothing', { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    // BL-1 is due 60 min after its proposal, and its own clock's sweep comes 500 ms after that.
    await w.clock.advance(60 * MIN_AB)
    race.arm()
    const tick = w.clock.advance(1000)
    const held = await heldQ(race.hold)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    race.release()
    await tick
    await w.clock.settle()
    expect([held, answer, statusF(w, 'BL-1'), itemB(w, 'BL-1').answer, settledD(w), String(w.files[`${RUN_DIR}/DECISIONS.md`]).includes('settled by the quiet timer')]).toEqual([
      true, ANSWERED_F, 'answered', 'flat', [], false,
    ])
  })

  test("PUB P10 S10ab race kick: a goal raised while a phase's first kick waits between its read of the backlog and its write of the plan items is kept, and the plan items are raised once", async ($, on) => {
    // The 🟡's turn end reads the backlog's file five times before the kick's own read, by its count.
    const race = raceF(on, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which colour for the header' })
    race.release()
    await ending
    await w.clock.settle()
    expect([held, raised, loopB(w).baseline, itemsA(w).map(item => [item.id, item.text, item.source, item.status]), linesA(w, 'item-raised').map(l => l.id)]).toEqual([
      true, took1F('BL-1'), 1, [
        ['P0.1', 'STRIPE_KEY, the test key', 'plan', 'open'], ['P0.2', 'the greeting word, hello or hi', 'plan', 'open'],
        ['BL-1', 'which colour for the header', 'tool', 'open'], ['BL-2', 'TOY_KEY, a key the operator sets', 'plan', 'open'], ['BL-3', 'which region, us or eu', 'plan', 'open'],
      ], ['P0.1', 'P0.2', 'BL-1', 'BL-2', 'BL-3'],
    ])
  })

  test("PUB P10 S10ab race kick same: where a phase's plan items are raised through the tool while its first kick waits between its read of the backlog and its write, the kick writes nothing and no item is raised twice", async ($, on) => {
    const race = raceF(on, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const held = await heldQ(race.hold)
    const key = await raiseA($, { kind: 'credential', text: 'TOY_KEY, a key the operator sets' })
    const region = await raiseA($, { kind: 'goal', text: 'which region, us or eu' })
    race.release()
    await ending
    await w.clock.settle()
    expect([held, key, region, itemsA(w).map(item => [item.id, item.source]), linesA(w, 'item-raised').map(l => l.id)]).toEqual([
      true, took1F('BL-1').replace('(goal)', '(credential)'), took1F('BL-2'), [['P0.1', 'plan'], ['P0.2', 'plan'], ['BL-1', 'tool'], ['BL-2', 'tool']], ['P0.1', 'P0.2', 'BL-1', 'BL-2'],
    ])
  })

  test('PUB P10 S10ab race implied: a goal raised while a 🔵 naming no item waits between its read of the backlog and its write of the implied item is kept, and the phase parks on the implied one', async ($, on) => {
    // The 🔵's turn end reads the backlog's file twice before the implied item's read, by its count.
    const race = raceF(on, 3)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'I looked for the deploy target.\n\nWhich region should it deploy to?\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which colour for the header' })
    race.release()
    await ending
    await w.clock.settle()
    expect([
      held, raised, itemsA(w).slice(2, 4).map(item => [item.id, item.text, item.source, item.status, item.parks]),
      linesA(w, 'item-implied').map(l => [l.id, l.phase]), linesA(w, 'parked').map(l => [l.phase, l.items]),
    ]).toEqual([
      true, tookF('BL-1'), [['BL-1', 'which colour for the header', 'tool', 'open', []], ['BL-2', 'Which region should it deploy to?', 'banner', 'open', [0]]],
      [['BL-2', 0]], [[0, ['BL-2']]],
    ])
  })

  test("PUB P10 S10ab race implied same: where a goal of the implied item's text is raised while a 🔵 naming no item waits between its read of the backlog and its write, the 🔵 writes nothing and parks on the goal raised", async ($, on) => {
    const race = raceF(on, 3)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'I looked for the deploy target.\n\nWhich region should it deploy to?\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'Which region should it deploy to?' })
    race.release()
    await ending
    await w.clock.settle()
    expect([
      held, raised, itemsA(w).slice(2, 3).map(item => [item.id, item.source, item.parks]), linesA(w, 'item-implied').length,
      linesA(w, 'parked').map(l => [l.phase, l.items]), linesA(w, 'item-raised').filter(l => l.id === 'BL-1').length,
    ]).toEqual([true, tookF('BL-1'), [['BL-1', 'tool', [0]]], 0, [[0, ['BL-1']]], 1])
  })

  test("PUB P10 S10ab race parks: a goal raised while a park waits between its read of the backlog and its write of the items' parks is kept, and each item's parks are the record's", async ($, on) => {
    // The 🔵's turn end reads the backlog's file five times before the parks' read, by its count.
    const race = raceF(on, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'This needs P0.2 answered first.\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which colour for the header' })
    race.release()
    await ending
    await w.clock.settle()
    expect([held, raised, itemsA(w).map(item => [item.id, item.status, item.parks]), linesA(w, 'parked').map(l => [l.phase, l.items])]).toEqual([
      true, took1F('BL-1'), [['P0.1', 'open', []], ['P0.2', 'open', [0]], ['BL-1', 'open', []], ['BL-2', 'open', []], ['BL-3', 'open', []]], [[0, ['P0.2']]],
    ])
  })

  test("PUB P10 S10ab race done: a goal raised while a follow-up's done waits between its read of the backlog and its write is kept, and the follow-up is done", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    const opened = await followF($, w)
    race.arm()
    const marking = doneF($, 'FU-1')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const marked = await marking
    await w.clock.settle()
    expect([opened, held, raised, marked, backlogA(w).followUps.map((each: Record<string, any>) => [each.id, each.done]), statusF(w, 'BL-2'), linesA(w, 'followup-done').map(l => l.id)]).toEqual([
      ANSWERED_F, true, RAISED_F, MARKED_F, [['FU-1', true]], 'open', ['FU-1'],
    ])
  })

  test('PUB P10 S10ab race same: of two raises of one text side by side, the one whose step comes second raises nothing and names the item the first took', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const first = raiseA($, { kind: 'goal', text: 'which region' })
    const held = await heldQ(race.hold)
    const second = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = await first
    await w.clock.settle()
    expect([held, second, reply, itemsA(w).map(item => item.id), linesA(w, 'item-raised').map(l => l.id)]).toEqual([
      true, tookF('BL-1'), 'ATE already holds this as BL-1 (goal); nothing new was raised.', ['P0.1', 'P0.2', 'BL-1'], ['P0.1', 'P0.2', 'BL-1'],
    ])
  })

  test('PUB P10 S10ab race dones: of two dones of one follow-up side by side, the one whose step comes second is refused, and the follow-up is done once', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await followF($, w)
    race.arm()
    const first = doneF($, 'FU-1')
    const held = await heldQ(race.hold)
    const second = await doneF($, 'FU-1')
    race.release()
    const reply = await first
    await w.clock.settle()
    expect([held, second, reply, backlogA(w).followUps.map((each: Record<string, any>) => [each.id, each.done]), linesA(w, 'followup-done').map(l => l.id)]).toEqual([
      true, MARKED_F, 'ATE took nothing: FU-1 is no open follow-up.', [['FU-1', true]], ['FU-1'],
    ])
  })

  test("PUB P10 S10ab race times next: after an item raised while an Auto-answer after change waits between its read of the backlog and its write, the next item raised takes the next id", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const moving = setAA($, 'auto_answer_after', '4 h')
    const held = await heldQ(race.hold)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = await moving
    await w.clock.settle()
    const after = await raiseA($, { kind: 'goal', text: 'which colour for the header' })
    expect([held, raised, reply, after, statusF(w, 'BL-1'), statusF(w, 'BL-2'), statusF(w, 'BL-3'), backlogA(w).next]).toEqual([
      true, RAISED_F, `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, tookF('BL-3'), 'open', 'open', 'open', 4,
    ])
  })

  // ---- Phase 10, slice S10ab-f2b: the holder's /ate arm over its armed run, refused at a moved clock (V10-401; DECISIONS 2026-10-28) ----
  // Each test arms, moves the clock on, as every real re-arm finds it, and holds the holder's /ate arm between its survey
  // and its step (`raceF`) while another writer of the add-on's, or another hand, changes a file; then lets it finish.
  const ARM_F = 'arm todo-ops/RUN/LEDGER.md'
  const DLOG_F = `${ROOT}/.ate/decisions/RUN.jsonl`
  const MESSAGES_F = `${ROOT}/.ate/OPERATOR_MESSAGES.md`
  const REFUSED_F = "**ATE · arm refused**\n\nthe run's record could not be written (.ate/backlog/RUN.json was changed by something other than this add-on). Nothing was armed."
  // The holder's plain /ate arm over its armed run is refused, read in the arm's step, and nothing changes (C43; L-07).
  const ARMED_F = (phase: string) => replied('ATE · arm refused', `a run is armed here (${phase}); go on with resume if it is ` +
    'halted, or ask the session to stop the run first to arm it afresh (a fresh arm starts the attempts and parks again from the ledger). Nothing changed.')
  // Armed as `armAB` arms, answering the first arm's reply.
  const armRF = async ($: Engine, w: ReturnType<typeof world>) => {
    await $.session.start(START)
    const text = (await ateA($, ARM_F)).text
    await w.clock.settle()
    await w.clock.advance(20_000)
    return text
  }
  // The first arming's epoch; then the clock `advance` ms on and the holder's /ate arm started, held by `race`.
  const heldArmF = async ($: Engine, w: ReturnType<typeof world>, race: ReturnType<typeof raceF>, advance = 1000) => {
    const e1 = loopB(w).epoch as number
    await w.clock.advance(advance)
    race.arm()
    const arming = ateA($, ARM_F)
    return { e1, arming, held: await heldQ(race.hold) }
  }
  // The world's `on`, with the nth check that `path` exists after `arm()` answered at once but handed back only at
  // `release()`, as `raceF` holds a read: a writer outside any step held there waits with what it has written.
  const gateF = (on: On, path: string, nth: number) => {
    const raw = on as unknown as (...args: unknown[]) => unknown
    let release: () => void = () => undefined
    const released = new Promise<void>(resolve => {
      release = resolve
    })
    const hold = { armed: false, held: false, checks: 0 }
    const wrapped = ((event: string, ...rest: unknown[]) => {
      if (event !== 'fs.exists') return raw(event, ...rest)
      const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
      return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
        const result = handler(...args)
        if (!hold.armed || hold.held || slash(String((args[1] as { path: string }).path)) !== path || ++hold.checks < nth) return result
        hold.held = true
        return released.then(() => result)
      })
    }) as unknown as On
    return { on: wrapped, hold, arm: () => { hold.armed = true }, release: () => release() }
  }
  // The re-arm as it left the run: whether the stored loop's epoch moved on from the first arming's, whether it is the
  // record's, and each file in `.ate/` whose print the stored loop does not hold, but for the settings files and the
  // hover help's schema beside them, which no survey holds (docs/SPEC.md L-224, L-225).
  const rearmedF = (w: ReturnType<typeof world>, e1: number) => {
    const loop = loopB(w)
    const settings = [`${ROOT}/.ate/config.json`, `${ROOT}/.ate/config.local.json`, `${ROOT}/.ate/config.schema.json`]
    const unheld = Object.keys(w.files).filter(p => p.startsWith(`${ROOT}/.ate/`) && !settings.includes(p) && loop.prints?.[p.slice(ROOT.length + 1)] !== printOf(String(w.files[p])))
    return [loop.epoch !== e1, loop.epoch === JSON.parse(String(w.files[RECORD_B])).epoch, unheld.map(p => p.slice(ROOT.length + 1))]
  }
  // A turn's end after the re-arm: the loop's halt, or null, and the files each `tamper` line names.
  const goesOnF = async ($: Engine, w: ReturnType<typeof world>) => {
    await endsA($, w, 'Working.\n⏳ HANDS OFF STOP')
    return [loopB(w).halted, linesA(w, 'tamper').map(l => l.changed)]
  }

  test("PUB P10 S10ab race rearm: a goal raised through the backlog tool while the holder's /ate arm, at a clock moved since the run was armed, waits between its survey and its step is kept, the re-arm is refused as the run is armed, and the next turn's end goes on", async ($, on) => {
    // The arm's survey reads the backlog's file first, for its print; the seed's read is the second.
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const { e1, arming, held } = await heldArmF($, w, race)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, raised, reply, linesA(w, 'arm').length, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, tookF('BL-1'), ARMED_F('phase 0 of 3'), 1, ['armed'], 'open', [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm survey: a goal raised through the backlog tool while the holder's /ate arm, at a moved clock, waits at its survey's own read of the backlog is kept, the re-arm is refused as the run is armed, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 1)
    const w = world(race.on, filesA())
    await armA($, w)
    const { e1, arming, held } = await heldArmF($, w, race)
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, raised, reply, linesA(w, 'arm').length, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, tookF('BL-1'), ARMED_F('phase 0 of 3'), 1, ['armed'], 'open', [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm hand: where another hand changes the backlog's file while the holder's /ate arm, at a moved clock, waits between its survey and its step, the re-arm is refused and writes nothing, and the next turn's end halts on that file alone", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const { arming, held } = await heldArmF($, w, race)
    const before = [w.files[RUN_LEDGER], w.files[RECORD_B], w.store.get(`loop:${ROOT}`)]
    w.files[BACKLOG] = `${w.files[BACKLOG]}\n`
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const after = [w.files[RUN_LEDGER], w.files[RECORD_B], w.store.get(`loop:${ROOT}`)]
    expect([held, reply, linesA(w, 'command-refused').map(l => l.why), linesA(w, 'arm').length, after, await goesOnF($, w)]).toEqual([
      true, ARMED_F('phase 0 of 3'), ['armed'], 1, before, ['governance surface changed: .ate/backlog/RUN.json', [['.ate/backlog/RUN.json']]],
    ])
  })

  test("PUB P10 S10ab race rearm answer: an answer made while the holder's /ate arm, at a moved clock, waits between its survey and its step stands and writes its decision log, the re-arm is refused as the run is armed and leaves the loop's epoch as it was, no .ate/ file is one the loop does not hold, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesAB())
    await armRF($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    const { e1, arming, held } = await heldArmF($, w, race)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, answer, reply, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), w.files[DLOG_F] !== undefined, rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, ANSWERED_F, ARMED_F('phase 0 of 3'), ['armed'], 'answered', true, [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm sweep: a choice settled by the quiet timer while the holder's /ate arm, at a moved clock, waits between its survey and its step stays settled and writes its decision log, the re-arm is refused as the run is armed and leaves the loop's epoch as it was, no .ate/ file is one the loop does not hold, and the next turn's end goes on", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesAB())
    await armRF($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    // BL-1 is due 60 min after its proposal, and its own clock's sweep comes 500 ms after that, in the re-arm's window.
    const { e1, arming, held } = await heldArmF($, w, race, 60 * MIN_AB)
    await w.clock.advance(1000)
    const settled = settledD(w)
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, settled, reply, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), w.files[DLOG_F] !== undefined, rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, [['BL-1', 'timer']], ARMED_F('phase 0 of 3'), ['armed'], 'settled', true, [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm message: an operator's message saved while the holder's /ate arm, at a moved clock, waits between its survey and its step is kept in the operator's messages, the re-arm is refused as the run is armed and leaves the loop's epoch as it was, no .ate/ file is one the loop does not hold, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const { e1, arming, held } = await heldArmF($, w, race)
    const text = 'Use the fixture in tests/, not the live service.'
    const sent = (await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })).text
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, sent, reply, linesA(w, 'command-refused').map(l => l.why), (w.files[MESSAGES_F] ?? '').includes(text), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, `${text}\n\n${OPEN_C04('P0.1 (credential), P0.2 (goal)')}`, ARMED_F('phase 0 of 3'), ['armed'], true, [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm made: where the holder's /ate arm, at a moved clock, makes its step after an answer's decision log is written and before that print is merged into the run, the answer stands, the re-arm is refused as the run is armed and leaves the loop's epoch as it was, no .ate/ file is one the loop does not hold, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    // The answer's decision row held after its log is written, at its `.gitignore` check: the answer's second, after its backlog's.
    const gate = gateF(race.on, `${ROOT}/.ate/.gitignore`, 2)
    const w = world(gate.on, filesAB())
    await armRF($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    const { e1, arming, held } = await heldArmF($, w, race)
    gate.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const logged = (await heldQ(gate.hold)) && w.files[DLOG_F] !== undefined
    race.release()
    const reply = (await arming).text
    gate.release()
    const answer = (await answering).join('\n')
    await w.clock.settle()
    expect([held, logged, reply, answer, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, true, ARMED_F('phase 0 of 3'), ANSWERED_F, ['armed'], 'answered', [false, true, []], [null, []],
    ])
  })

  // ---- Phase 10, slice S10ab-f2c: the run's record while the holder's /ate arm, refused, waits (V10-401; DECISIONS 2026-10-28) ----
  test("PUB P10 S10ab race rearm turn: where a turn's end writes the run's record while the holder's /ate arm, at a moved clock, waits between its survey and its step, the re-arm is refused with nothing written, the record and the ledger stay as that turn's end left them, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const { e1, arming, held } = await heldArmF($, w, race)
    // A 🟡 in the window: the running loop marks phase 0 done and writes the record and the ledger.
    await endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const left = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const after = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    expect([held, reply, linesA(w, 'command-refused').map(l => l.why), linesA(w, 'arm').length, loopB(w).epoch === e1, after, JSON.parse(String(w.files[RECORD_B])).phases[0].status, await goesOnF($, w)]).toEqual([
      true, ARMED_F('phase 1 of 3'), ['armed'], 1, true, left, 'done', [null, []],
    ])
  })

  // Slice S10am-3 (DECISIONS line 258 (3); TODO line 807): since C43, a plain re-arm over the armed run, whose record a
  // turn's end saved since its survey, is refused as the run is armed, in the same step (L-07).
  test("PUB P10 S10am-3 rearm save refusal: where a turn's end saves the run's record while the holder's /ate arm, at a moved clock, waits between its survey and its step, the arm is refused as the run is armed, never as something other than this add-on, and tried again it is refused the same", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const { e1, arming, held } = await heldArmF($, w, race)
    await endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const refused = [held, reply, linesA(w, 'command-refused').map(l => [l.why, l.reason]), linesA(w, 'arm').length, loopB(w).epoch === e1]
    const again = (await ateA($, ARM_F)).text
    await w.clock.settle()
    expect([refused, again, linesA(w, 'command-refused').length, linesA(w, 'arm').length, rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      [true, ARMED_F('phase 1 of 3'), [['armed', undefined]], 1, true], ARMED_F('phase 1 of 3'), 2, 1, [false, true, []], [null, []],
    ])
  })

  // Slice S10am-3-2 (V10-760; TODO line 825): L-214's "An arm checks its backlog's write (its compare, its targets and its
  // cap) before it writes anything", its targets part: a page that is a link landing outside the session's folder.
  test("PUB P10 S10am-3 arm target: an /ate arm whose BACKLOG.md is a link that lands outside the session's folder is refused on its backlog's targets before it writes anything, so the run's record, the ledger, the backlog's file and the page stand as they were and no loop is saved", async ($, on) => {
    // With no loop stored, the add-on's lines go to the debug log.
    const debug: Record<string, unknown>[] = []
    on('ui.log', (_$, e) => {
      const text = String(e.text)
      if (text.startsWith('ate: ')) debug.push(JSON.parse(text.slice('ate: '.length)) as Record<string, unknown>)
      return { value: undefined }
    })
    const w = world(on, { ...filesA(), [PAGE]: 'a page left from before' })
    w.ctl.links[PAGE] = 'C:\\elsewhere\\BACKLOG.md'
    const kept = () => [w.files[RUN_LEDGER], w.files[RECORD_B] ?? null, w.files[BACKLOG] ?? null, w.files[PAGE], w.files[EVENTS] ?? null, w.store.get(`loop:${ROOT}`) ?? null]
    const before = kept()
    const outside = "todo-ops/RUN/BACKLOG.md is not written: it does not land where it is written inside the session's folder, or the engine does not place it"
    const reply = await armA($, w)
    const lines = (name: string) => debug.filter(l => l.event === name)
    expect([before, reply, lines('command-refused').map(l => [l.verb, l.why, l.reason]), lines('arm').length, kept()]).toEqual([
      [LEDGER_A, null, null, 'a page left from before', null, null],
      `**ATE · arm refused**\n\nthe run's record could not be written (${outside}). Nothing was armed.`, [['arm', 'record', outside]], 0, before,
    ])
  })

  // Slice S10am-3-2 (the lead n10, S10am-1-2's probe; DECISIONS line 355 (4); L-177's `Phase <n> runs next`): the row an
  // answer unparks was kicked before its park, so its kick reads its kept snapshot, not the plan as it is now.
  test("PUB P10 S10am-3 unpark snapshot: a box answer that unparks a phase kicked before its park, in a 🔵-halted run whose plan has since lost that phase's block, kicks that phase once from its kept snapshot: the toast says it goes on, the halt is cleared, and its snapshot is still its first kick's", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await haltsAD2($, w)
    const kept = rowB(w, 0).snapshot
    w.files[`${ROOT}/TODO_RUN.md`] = ['# TODO_RUN', '', block(1, 'none', 'none')].join('\n')
    const before = [rowB(w, 0).status, typeof kept, loopB(w).halted !== null, itemB(w, 'BL-1').status]
    const kicks = kicksB(w)
    const said = (await boxE($, w, 'answer BL-1 deep blue')).join('\n')
    await w.clock.settle()
    expect([before, said!.endsWith('; phase 0 goes on'), kicksB(w) - kicks, String(w.seen.skills.at(-1)).includes('Phase 0 of TODO_RUN.md, attempt 1 of 5: Step 0.'),
      rowB(w, 0).status, rowB(w, 0).snapshot, loopB(w).halted ?? null, linesA(w, 'clear-kick-skipped').length]).toEqual([
      ['parked', 'object', true, 'open'], true, 1, true, 'in-progress', kept, null, 0,
    ])
  })

  // ---- Phase 10, slice S10ab-f4: the planted bugs' cases (V10-401; DECISIONS 2026-10-28) ----
  test("PUB P10 S10ab race rearm back: where another hand changed the backlog's file before the holder's /ate arm, at a moved clock, and puts back the add-on's own text while the re-arm waits between its survey and its step, the re-arm is refused as the run is armed, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    const own = w.files[BACKLOG]
    w.files[BACKLOG] = `${own}\n`
    const { e1, arming, held } = await heldArmF($, w, race)
    // Put back in the window: the file shows the print the stored loop holds, which the survey did not see.
    w.files[BACKLOG] = own!
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, reply, linesA(w, 'arm').length, linesA(w, 'command-refused').map(l => l.why), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, ARMED_F('phase 0 of 3'), 1, ['armed'], [false, true, []], [null, []],
    ])
  })

  // ---- Phase 10, slice S10ab-g3: validator 33's drops v9 and v4 (V10-440 to V10-444; DECISIONS 2026-10-28) ----
  test("PUB P10 S10ab race run hand: where another hand changes the backlog's file while an /ate run that creates its run's record waits between its survey and its step, the run is refused and writes no approval row: DECISIONS.md and the decisions log stay as they were", async ($, on) => {
    const race = raceF(on, 2)
    // A backlog file left from before, so the arm's survey and its seed read it; no run's record yet, so the run creates it.
    const w = world(race.on, { ...filesA(), [BACKLOG]: backlogE('RUN', []) })
    await $.session.start(START)
    await ($ as unknown as { classic: ClassicHooks }).classic
      .UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
    const before = [w.files[`${RUN_DIR}/DECISIONS.md`], w.files[DLOG_F], w.files[RECORD_B], w.files[RUN_LEDGER], w.store.get(`loop:${ROOT}`)]
    race.arm()
    const running = ateA($, 'run RUN')
    const held = await heldQ(race.hold)
    w.files[BACKLOG] = `${w.files[BACKLOG]}\n`
    race.release()
    const reply = (await running).text
    await w.clock.settle()
    const after = [w.files[`${RUN_DIR}/DECISIONS.md`], w.files[DLOG_F], w.files[RECORD_B], w.files[RUN_LEDGER], w.store.get(`loop:${ROOT}`)]
    expect([held, reply, after]).toEqual([
      true, REFUSED_F.replace('arm refused', 'run refused').replace('Nothing was armed.', 'Nothing changed.'), before,
    ])
  })

  test("PUB P10 S10ab race rearm other: where the session armed on another run arms this one, and that run's raise through the backlog tool writes its backlog's file while this arm waits between its survey and its step, the arm is refused as a run is armed here, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    // Another run, ALT, beside RUN in one folder; RUN's backlog file is left from before, so its arm's survey and its seed read it.
    const w = world(race.on, {
      ...filesA(), [`${ROOT}/TODO_ALT.md`]: PLAN.replace(/RUN/g, 'ALT'), [`${ROOT}/todo-ops/ALT/LEDGER.md`]: LEDGER_A.replace(/RUN/g, 'ALT'),
      [BACKLOG]: backlogE('RUN', []),
    })
    await $.session.start(START)
    await ateA($, 'arm todo-ops/ALT/LEDGER.md')
    await w.clock.settle()
    const { arming, held } = await heldArmF($, w, race)
    // ALT's raise in the window: the stored loop is still ALT's, so its step writes ALT's backlog and keeps that print.
    const raised = await raiseA($, { kind: 'goal', text: 'which region' })
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, raised, reply, linesA(w, 'arm').length, linesA(w, 'command-refused').map(l => l.why), loopB(w).run, await goesOnF($, w)]).toEqual([
      true, tookF('BL-1'), ARMED_F('phase 0 of 3'), 1, ['armed'], 'ALT', [null, []],
    ])
  })

  // ---- Phase 10, slice S10ab-g3b: validator 33's drops v3 and v5 (V10-440 to V10-444; DECISIONS 2026-10-28) ----
  test("PUB P10 S10ab race rearm lapsed: where another session's armed loop of this run has a lapsed lease, and another hand puts back the print that loop holds while this session's /ate arm waits between its survey and its step, the arm is refused, naming the takeover by /ate run, and writes nothing", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    // The loop made another session's, as that session left it; its lease lapses before this session's arm.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess' }))
    const own = w.files[BACKLOG]
    w.files[BACKLOG] = `${own}\n`
    const { arming, held } = await heldArmF($, w, race, 60_000)
    const before = [w.files[RUN_LEDGER], w.files[RECORD_B], w.store.get(`loop:${ROOT}`)]
    // Put back in the window: the file shows the print the other session's loop holds, which the survey did not see.
    w.files[BACKLOG] = own!
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const after = [w.files[RUN_LEDGER], w.files[RECORD_B], w.store.get(`loop:${ROOT}`)]
    expect([held, reply, linesA(w, 'command-refused').map(l => l.why), linesA(w, 'arm').length, after]).toEqual([
      true, replied('ATE · arm refused', 'the run RUN (phase 0 of 3) is armed here, and the session that held it is gone; /ate run RUN takes it over ' +
        'here, or ask the session to stop the run first. Nothing changed.'), ['armed'], 1, before,
    ])
  })

  test("PUB P10 S10ab race rearm complete: where a 🟢 left the run's loop neither armed nor halted, and another hand puts back the print that loop holds while /ate arm again waits between its survey and its step, the arm is refused, and the ledger and the run's record stay as they were", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesB([block(0, 'none', 'none')]))
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟢 COMPLETION STOP')
    const left = [loopB(w).armed, loopB(w).halted]
    const own = w.files[BACKLOG]
    w.files[BACKLOG] = `${own}\n`
    const { arming, held } = await heldArmF($, w, race)
    const before = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    // Put back in the window: the file shows the print the stored loop holds, which the survey did not see.
    w.files[BACKLOG] = own!
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const after = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    // S13ac (V13-540, L-249): the 🟢 left every phase done, so the arm is refused at its baseline, before its step's compare.
    expect([left, held, reply, linesA(w, 'arm').length, after]).toEqual([
      [false, null], true, replied('ATE · arm refused', 'every phase of TODO_RUN.md is done; nothing to run. Nothing was armed.'), 1, before,
    ])
  })

  // Fix slice F8: the case above with a phase not done, so the arm reaches its step.
  test("PUB P15: F8 rearm a finished loop: where the run's loop is stored neither armed nor halted with a phase not done, and another hand puts back the print that loop holds while /ate arm again waits between its survey and its step, the arm is refused on the backlog's file, as a fresh arm on its survey's prints alone, and the ledger and the run's record stay as they were", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    // The loop as a 🟢 leaves it, but with the plan's phases not done, so its baseline does not refuse the arm (L-249). The
    // step's prune removes that finished loop's key before its compare (rule 8b), as at any arm.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, halted: null }))
    const own = w.files[BACKLOG]
    w.files[BACKLOG] = `${own}\n`
    const { arming, held } = await heldArmF($, w, race)
    const before = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    // Put back in the window: the file shows the print the stored loop holds, which the survey did not see.
    w.files[BACKLOG] = own!
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    const after = [w.files[RUN_LEDGER], w.files[RECORD_B]]
    expect([held, reply, linesA(w, 'arm').length, after]).toEqual([
      true, REFUSED_F, 1, before,
    ])
  })

  // ---- Phase 10, slice S10ab-g3c: validator 33's drops v10 and v6 (V10-440 to V10-445; DECISIONS 2026-10-28) ----
  test("PUB P10 S10ab race rearm earlier: where an answer's decision row begun under the run's first arming is written after another plain re-arm and while the holder's /ate arm, at a moved clock, waits between its survey and its step, both re-arms are refused as the run is armed, the answer's print stays the run's own, and the next turn's end goes on", async ($, on) => {
    const race = raceF(on, 2)
    // The answer's decision row held at its first check of the log, before its print goes into the memory and its write.
    const gate = gateF(race.on, DLOG_F, 1)
    const w = world(gate.on, filesAB())
    await armRF($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    gate.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const begun = (await heldQ(gate.hold)) && w.files[DLOG_F] === undefined && statusF(w, 'BL-1') === 'answered'
    // Another plain re-arm in between, refused as the run is armed (C43); then the holder's own /ate arm, held at its survey.
    await w.clock.advance(1000)
    const second = (await ateA($, ARM_F)).text
    await w.clock.settle()
    const { e1, arming, held } = await heldArmF($, w, race)
    gate.release()
    const answer = (await answering).join('\n')
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([begun, second, held, answer, reply, linesA(w, 'arm').length, linesA(w, 'command-refused').map(l => l.why), rearmedF(w, e1), await goesOnF($, w)]).toEqual([
      true, ARMED_F('phase 0 of 3'), true, ANSWERED_F, ARMED_F('phase 0 of 3'), 1, ['armed', 'armed'], [false, true, []], [null, []],
    ])
  })

  test("PUB P10 S10ab race times twice: of two Auto-answer after changes side by side, the second's times move waits for the first's, so the open choice's time is the second's minutes, as the run's", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const moving = setAA($, 'auto_answer_after', '4 h')
    const held = await heldQ(race.hold)
    // The second change while the first's move waits between its read of the backlog and its write: its own move waits
    // on the sweeps' queue, so its reply does not come before the first's move is let go.
    const landed = { held: false }
    const second = setAA($, 'auto_answer_after', '30 min').then(text => {
      landed.held = true
      return text
    })
    const early = await heldQ(landed)
    race.release()
    const replies = [await moving, await second]
    await w.clock.settle()
    expect([held, early, replies, loopB(w).timerMinutes, ...timesAB(w, 'BL-1')]).toEqual([
      true, false, [`Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, `Auto-answer after 30 min; ${WHEN_AB}; kept in .ate/config.local.json`], 30, 30 * MIN_AB,
    ])
  })

  test("PUB P10 S10ab race dones later: of two dones of one follow-up side by side at a moved clock, the one whose step comes second leaves the follow-up's done time as the first step wrote it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await followF($, w)
    race.arm()
    const first = doneF($, 'FU-1')
    const held = await heldQ(race.hold)
    await w.clock.advance(1000)
    const second = await doneF($, 'FU-1')
    const doneAt = (backlogA(w).followUps as Record<string, any>[])[0]?.doneAt
    race.release()
    const reply = await first
    await w.clock.settle()
    expect([held, second, reply, typeof doneAt, (backlogA(w).followUps as Record<string, any>[]).map(each => [each.id, each.done, each.doneAt === doneAt])]).toEqual([
      true, MARKED_F, 'ATE took nothing: FU-1 is no open follow-up.', 'string', [['FU-1', true, true]],
    ])
  })

  // ---- Phase 10, slice S10ab-f4b: the planted bugs' cases (V10-401; DECISIONS 2026-10-28) ----
  // A writer whose change another write made first writes nothing: with the clock moved after that write and before the
  // held writer's step, a write of the step's read unchanged would draw BACKLOG.md again at the later time.
  test("PUB P10 S10ab resume kick: /ate run of a run whose phase in hand had its first kick raises none of that phase's plan items again, one answered since among them", async ($, on) => {
    const w = world(on, filesA())
    await armA($, w)
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await boxE($, w, 'answer BL-2 us')
    await actE($, 'disarm')
    const kicked = (JSON.parse(String(w.files[`${ROOT}/.ate/run/RUN.json`])).phases as Record<string, any>[]).map(phase => [phase.n, phase.status, phase.snapshot !== null])
    await ($ as unknown as { classic: ClassicHooks }).classic
      .UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
    await w.clock.advance(1000)
    const resumed = String((await ateA($, 'run RUN')).text)
    await w.clock.settle()
    expect([kicked, resumed.split('\n')[0] === '**ATE · \u{1F6E0}\u{FE0F} running · RUN · phase 1: Step 1**', linesA(w, 'run-resumed').length, itemsA(w).map(item => [item.id, item.status]), linesA(w, 'item-raised').map(l => l.id)]).toEqual([
      [[0, 'done', true], [1, 'in-progress', true], [2, 'pending', false]], true, 1,
      [['P0.1', 'open'], ['P0.2', 'open'], ['BL-1', 'open'], ['BL-2', 'answered']], ['P0.1', 'P0.2', 'BL-1', 'BL-2'],
    ])
  })

  test("PUB P10 S10ab race kick later: where a phase's plan items are raised through the tool while its first kick waits between its read of the backlog and its write, at a clock moved since, the kick writes nothing and BACKLOG.md stays as the raises left it", async ($, on) => {
    const race = raceF(on, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const held = await heldQ(race.hold)
    await raiseA($, { kind: 'credential', text: 'TOY_KEY, a key the operator sets' })
    await raiseA($, { kind: 'goal', text: 'which region, us or eu' })
    await w.clock.advance(1000)
    const page = w.files[PAGE]
    race.release()
    await ending
    await w.clock.settle()
    expect([held, w.files[PAGE] === page, itemsA(w).map(item => [item.id, item.source])]).toEqual([
      true, true, [['P0.1', 'plan'], ['P0.2', 'plan'], ['BL-1', 'tool'], ['BL-2', 'tool']],
    ])
  })

  test("PUB P10 S10ab race implied later: where a goal of the implied item's text is raised while a 🔵 naming no item waits between its read of the backlog and its write, at a clock moved since, the 🔵 writes the backlog's file twice, for the parks and the next phase's kick alone", async ($, on) => {
    const writes: string[] = []
    const race = raceF(beforeAA(on, 'fs.write', e => {
      if (slash(String(e.path)) === BACKLOG) writes.push(String(e.text))
    }), 3)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'I looked for the deploy target.\n\nWhich region should it deploy to?\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    await raiseA($, { kind: 'goal', text: 'Which region should it deploy to?' })
    await w.clock.advance(1000)
    const before = writes.length
    race.release()
    await ending
    await w.clock.settle()
    expect([held, writes.length - before, itemsA(w).slice(2).map(item => [item.id, item.source, item.parks]), linesA(w, 'item-implied').length]).toEqual([
      true, 2, [['BL-1', 'tool', [0]], ['BL-2', 'plan', []], ['BL-3', 'plan', []]], 0,
    ])
  })

  test("PUB P10 S10ab race parks later: where a second 🔵 writes the items' parks while a park waits between its read of the backlog and its write, at a clock moved since, the first writes nothing and BACKLOG.md stays as the second left it", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'This needs P0.2 answered first.\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    const landed = { held: false }
    const second = endingF($, w, 'This still needs P0.2 answered first.\n🔵 HANDOFF STOP').then(() => {
      landed.held = true
    })
    const early = await heldQ(landed)
    await w.clock.advance(1000)
    const page = w.files[PAGE]
    race.release()
    await ending
    await second
    await w.clock.settle()
    expect([held, early, w.files[PAGE] === page, itemsA(w).map(item => [item.id, item.parks])]).toEqual([
      true, true, true, [['P0.1', []], ['P0.2', [0, 1]]],
    ])
  })

  test("PUB P10 S10ab race sweep later: where the due choice is answered while the sweep waits between its read of the backlog and its write, at a clock moved since, the sweep writes nothing and BACKLOG.md stays as the answer left it", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await w.clock.advance(60 * MIN_AB)
    race.arm()
    const tick = w.clock.advance(1000)
    const held = await heldQ(race.hold)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    await w.clock.advance(1000)
    const page = w.files[PAGE]
    race.release()
    await tick
    await w.clock.settle()
    expect([held, answer, w.files[PAGE] === page, statusF(w, 'BL-1'), settledD(w)]).toEqual([true, ANSWERED_F, true, 'answered', []])
  })

  test("PUB P10 S10ab race times later: where the open choice is answered while an Auto-answer after change waits between its read of the backlog and its write, at a clock moved since, the change writes nothing and BACKLOG.md stays as the answer left it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const moving = setAA($, 'auto_answer_after', '4 h')
    const held = await heldQ(race.hold)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    await w.clock.advance(1000)
    const page = w.files[PAGE]
    race.release()
    const reply = await moving
    await w.clock.settle()
    expect([held, answer, reply, w.files[PAGE] === page, statusF(w, 'BL-1')]).toEqual([true, ANSWERED_F, `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, true, 'answered'])
  })

  test('PUB P10 S10ab race same later: of two raises of one text side by side, at a clock moved after the first step, the one whose step comes second writes nothing and BACKLOG.md stays as the first left it', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const first = raiseA($, { kind: 'goal', text: 'which region' })
    const held = await heldQ(race.hold)
    const second = await raiseA($, { kind: 'goal', text: 'which region' })
    await w.clock.advance(1000)
    const page = w.files[PAGE]
    race.release()
    const reply = await first
    await w.clock.settle()
    expect([held, second, reply, w.files[PAGE] === page, itemsA(w).map(item => item.id)]).toEqual([
      true, tookF('BL-1'), 'ATE already holds this as BL-1 (goal); nothing new was raised.', true, ['P0.1', 'P0.2', 'BL-1'],
    ])
  })

  test('PUB P10 S10ab race cap later: of two raises side by side with 19 open items raised through the tool in the phase, at a clock moved after the first step, the one whose step comes second writes nothing and BACKLOG.md stays as the first left it', async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    for (let k = 1; k <= 19; k++) await raiseA($, { kind: 'goal', text: `question ${k}` })
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'question 20' })
    const held = await heldQ(race.hold)
    const other = await raiseA($, { kind: 'goal', text: 'question 21' })
    await w.clock.advance(1000)
    const left = w.files[BACKLOG]
    const page = w.files[PAGE]
    race.release()
    const refused = await raising
    await w.clock.settle()
    const open = itemsA(w).filter(item => item.source === 'tool' && item.status === 'open').map(item => item.id)
    expect([held, other, refused, w.files[BACKLOG] === left, w.files[PAGE] === page, open.length, open.at(-1), linesA(w, 'item-refused').map(l => l.why)]).toEqual([
      true, tookF('BL-20'), 'ATE took nothing: phase 0 already holds 20 open items raised through the tool.', true, true, 20, 'BL-20',
      ['phase 0 already holds 20 open items raised through the tool'],
    ])
  })

  test("PUB P10 S10ab race full later: of two raises side by side where the backlog's file has room for one item and not two, at a clock moved after the first step, the one whose step comes second writes nothing and BACKLOG.md stays as the first left it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    await actE($, 'disarm')
    // As `race full`: a file an item and a half under the cap of 1 MiB, written between a disarm and an arm.
    const file = backlogA(w)
    const shell = (...texts: string[]) => ({ ...file, items: [...file.items, ...texts.map((text, k) => ({ ...file.items[1], id: `BL-${9 + k}`, text }))] })
    const size = (value: unknown) => JSON.stringify(value, null, 2).length + 1
    const one = size(shell('', 'which region')) - size(shell(''))
    w.files[BACKLOG] = `${JSON.stringify(shell('x'.repeat(1_048_576 - size(shell('')) - Math.round(one * 1.5))), null, 2)}\n`
    await armA($, w)
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'which colour for the header' })
    const held = await heldQ(race.hold)
    const other = await raiseA($, { kind: 'goal', text: 'which region' })
    await w.clock.advance(1000)
    const left = w.files[BACKLOG]
    const page = w.files[PAGE]
    race.release()
    const refused = await raising
    await w.clock.settle()
    expect([
      held, other, refused, w.files[BACKLOG] === left, w.files[PAGE] === page, itemsA(w).map(item => item.id),
      linesA(w, 'backlog-full').map(({ at, ...rest }) => rest), linesA(w, 'item-refused').length,
    ]).toEqual([
      true, tookF('BL-1'), 'ATE took nothing: the backlog is at its cap.', true, true, ['P0.1', 'P0.2', 'BL-9', 'BL-1'],
      [{ event: 'backlog-full', why: 'the backlog is at its cap' }], 0,
    ])
  })

  // ---- Phase 10, slice S10ab-g4: two answers of one item side by side (V10-500, V10-540; DECISIONS 2026-10-28) ----
  // Each holds an answer at its read of the backlog while another answer, or the sweep, runs to its end, then lets it go
  // on: its step reads the item again, as `followup-done` reads its follow-up, and an item answered meanwhile takes none.

  // The refusal of an item answered already, dated as its answer in the file.
  // Phase 17 slice G: in the box, as its toast; the held answer's toasts also hold the other answer's, shown while it waits.
  const lateG = (w: ReturnType<typeof world>) =>
    refusalToastG(`BL-1 was answered on ${String(itemB(w, 'BL-1').answeredAt).slice(0, 10)}; it cannot be answered again. Nothing changed.`)
  const refusalToastG = (why: string) => `refused · answer: ${why}`
  const boxG = (word: string, tail = '') => `${RUNNING_S} · RUN: BL-1 answered "${word}"${tail}`
  // An item's MADE rows, by its text, each as its act's own words: the timer's, a command's or a message's, with the answer.
  // The box's answer is `answer <id>`.
  const actsG = (w: ReturnType<typeof world>, text: string) => madeD(w).filter(l => l.includes(`| ${text} |`))
    .map(l => /settled by the quiet timer on "[^"]*"|(?:\/ate |\| )answer BL-\d+ "[^"]*"|the operator's message for BL-\d+ "[^"]*"/.exec(l)?.[0].replace(/^\| /, '') ?? l)

  test("PUB P10 S10ab race two answers: of two answers of one choice side by side, with different options, the one whose step comes second is refused as answered already and writes nothing, and the item keeps the first's answer", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    const first = String((await boxE($, w, 'answer BL-1 nested')).join('\n')).split('\n')[0]
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    expect([
      held, first, reply, linesA(w, 'command-refused').map(l => [l.verb, l.why, l.id]), itemB(w, 'BL-1').answer, backlogA(w).followUps,
      actsG(w, 'which layout'), linesA(w, 'item-answered').map(l => l.id),
    ]).toEqual([
      [true, 'open'], boxG('nested'), `${boxG('nested')}\n${lateG(w)}`, [['answer', 'answered', 'BL-1']], 'nested', [], ['answer BL-1 "nested"'], ['BL-1'],
    ])
  })

  test("PUB P10 S10ab race one option twice: of two answers of one choice side by side, each with the same option other than its recommendation, the one whose step comes second is refused and one follow-up is opened", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    const first = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    expect([
      held, first, reply, linesA(w, 'command-refused').map(l => l.why), backlogA(w).followUps.map((f: Record<string, any>) => [f.id, f.item, f.used, f.chosen]),
      actsG(w, 'which layout'), linesA(w, 'item-answered').map(l => l.id),
    ]).toEqual([
      [true, 'open'], ANSWERED_F, `${ANSWERED_F}\n${lateG(w)}`, ['answered'], [['FU-1', 'BL-1', 'nested', 'flat']], ['answer BL-1 "flat"'], ['BL-1'],
    ])
  })

  test("PUB P10 S10ab race settled answer: an answer held at its read while the sweep settles the same choice is taken over the settlement, with its follow-up from the settlement, and both rows stand", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await w.clock.advance(60 * MIN_AB)
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    await w.clock.advance(1000)
    const settled = [statusF(w, 'BL-1'), settledD(w)]
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    const item = itemB(w, 'BL-1')
    expect([
      held, settled, reply, [item.status, item.answer, item.answeredBy], backlogA(w).followUps.map((f: Record<string, any>) => [f.id, f.item, f.used, f.chosen, f.done]),
      actsG(w, 'which layout'), settledD(w),
    ]).toEqual([
      [true, 'open'], ['settled', [['BL-1', 'timer']]], ANSWERED_F, ['answered', 'flat', 'operator'], [['FU-1', 'BL-1', 'nested', 'flat', false]],
      ['settled by the quiet timer on "nested"', 'answer BL-1 "flat"'], [['BL-1', 'timer']],
    ])
  })

  // The same race through the band's field, in words that name none of the choice's options: the step's own read finds the
  // choice settled, which takes one answer still, in the operator's own words too (L-177).
  // S10ad-2b (2026-10-30): the field's answer in the operator's own words in an armed run has the footer's [ Undo ], so its
  // toast ends with L-220's words (DECISIONS 2026-10-30, slice S10ad-2b's brief (4)(f); docs/SPEC.md L-220).
  test("PUB P10 S10ab race settled words: an answer in the operator's own words through the band's field, held at its read while the choice's own timer settles it, is taken over the settlement, with its follow-up from the settlement, and both rows stand", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await w.clock.advance(60 * MIN_AB)
    const words = 'flat, with a gap between the rows'
    const ui = await bandC($)
    await ui.press({ key: 'tab:backlog' })
    await ui.press({ key: 'explain:BL-1' })
    const open = await inputsT(ui)
    race.arm()
    const before = w.seen.toasts.length
    const entering = ui.input({ key: 'ex-BL-1', text: words })
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    await w.clock.advance(1000)
    const settled = [statusF(w, 'BL-1'), settledD(w)]
    race.release()
    await entering
    await w.clock.settle()
    const shown = w.seen.toasts.slice(before)
    await ui.unmount()
    const item = itemB(w, 'BL-1')
    expect([
      open, held, settled, [item.status, item.answer, item.answeredBy], backlogA(w).followUps.map((f: Record<string, any>) => [f.id, f.item, f.used, f.chosen, f.done]),
      actsG(w, 'which layout'), madeD(w).filter(l => l.includes(`(${FIELD_T})`)).length, linesA(w, 'item-answered').map(l => [l.id, l.from]), settledD(w), shown,
    ]).toEqual([
      ['ex-BL-1'], [true, 'open'], ['settled', [['BL-1', 'timer']]], ['answered', words, 'operator'], [['FU-1', 'BL-1', 'nested', words, false]],
      // Rewritten for Phase 17 slice G's turn 4 (DECISIONS 623 (4)): the box's field names no typed verb in its row.
      ['settled by the quiet timer on "nested"', `answer BL-1 "${words}"`], 1, [['BL-1', FIELD_T]], [['BL-1', 'timer']],
      [`${RUNNING_S} · RUN: BL-1 answered "${words}"; the footer's Undo takes the answer back within the minute`],
    ])
  })

  test("PUB P10 S10ab race message answer: an operator's message held at its read while a box answer answers its item answers nothing, the item keeps the box's answer, and the message's line names only the items still open", async ($, on) => {
    const shown: string[] = []
    on('ui.log', (_, e) => {
      if (String(e.text).startsWith('ATE:')) shown.push(String(e.text))
      return { value: undefined }
    })
    const race = raceF(on)
    const w = world(race.on, filesB([block(0, 'none', 'none', CATEGORIES_D), block(1, 'phase 0', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'qa', text: 'look at the page' })
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await endsA($, w, 'This needs BL-1.\n🔵 HANDOFF STOP')
    const waiting = loopB(w).waiting
    const before = shown.length
    race.arm()
    const saying = $.prompt.submit({ text: 'done', origin: { kind: 'composer' }, wait: false })
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    const command = String((await boxE($, w, 'answer BL-1 skip')).join('\n')).split('\n')[0]
    race.release()
    const said = await saying
    await w.clock.settle()
    const item = itemB(w, 'BL-1')
    expect([
      waiting, held, command, [item.answer, item.via], said.text, said.drop, shown.slice(before), linesA(w, 'item-answered').map(l => [l.id, l.via]),
      actsG(w, 'look at the page'), backlogA(w).followUps,
    ]).toEqual([
      'waiting on you: BL-1 (phase 0 waits on them)', [true, 'open'], boxG('skip', '; phase 0 goes on'), ['skip', 'command'], `done\n\n${OPEN_C04('BL-2 (choice)')}`, undefined,
      [], [['BL-1', 'command']], ['answer BL-1 "skip"'], [],
    ])
  })

  // ---- Phase 10, slice S10ab-h: the answer's late step at a moved clock, and the message's failed write (V10-580, V10-602; DECISIONS 2026-10-29, the way on after the fifth try and the fix round's slices) ----
  // As `race same later` compares it: the second writer's step comes after the clock has moved, and BACKLOG.md, which
  // carries its render time, shows any write the step makes.
  test("PUB P10 S10ab race choice later: of two answers of one choice side by side, at a clock moved after the first step, the one whose step comes second writes nothing and BACKLOG.md stays as the first left it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    race.arm()
    const answering = boxE($, w, 'answer BL-1 flat')
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    const first = String((await boxE($, w, 'answer BL-1 nested')).join('\n')).split('\n')[0]
    await w.clock.advance(1000)
    await w.clock.settle()
    const page = w.files[PAGE]
    race.release()
    const reply = (await answering).join('\n')
    await w.clock.settle()
    expect([held, first, reply, typeof page === 'string' && page.includes('Rendered by ATE'), w.files[PAGE] === page]).toEqual([
      [true, 'open'], boxG('nested'), `${boxG('nested')}\n${lateG(w)}`, true, true,
    ])
  })

  test("PUB P10 S10ab race message later: an operator's message held at its read while a box answer answers its item, at a clock moved after the box's step, writes nothing and BACKLOG.md stays as the box's answer left it", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesB([block(0, 'none', 'none', CATEGORIES_D), block(1, 'phase 0', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'qa', text: 'look at the page' })
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await endsA($, w, 'This needs BL-1.\n🔵 HANDOFF STOP')
    race.arm()
    const saying = $.prompt.submit({ text: 'done', origin: { kind: 'composer' }, wait: false })
    const held = [await heldQ(race.hold), statusF(w, 'BL-1')]
    const command = String((await boxE($, w, 'answer BL-1 skip')).join('\n')).split('\n')[0]
    await w.clock.advance(1000)
    await w.clock.settle()
    const page = w.files[PAGE]
    race.release()
    const said = await saying
    await w.clock.settle()
    expect([held, command, said.text, typeof page === 'string' && page.includes('Rendered by ATE'), w.files[PAGE] === page]).toEqual([
      [true, 'open'], boxG('skip', '; phase 0 goes on'), `done\n\n${OPEN_C04('BL-2 (choice)')}`, true, true,
    ])
  })

  test("PUB P10 S10ab message write refused: an operator's message that would answer the one item waiting, after another hand changed the backlog's file, is refused at its step's write, logs one record-unwritten line naming why, and answers nothing, with no ATE: line", async ($, on) => {
    const shown: string[] = []
    on('ui.log', (_, e) => {
      if (String(e.text).startsWith('ATE:')) shown.push(String(e.text))
      return { value: undefined }
    })
    const w = world(on, filesB([block(0, 'none', 'none', CATEGORIES_D), block(1, 'phase 0', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'qa', text: 'look at the page' })
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    await endsA($, w, 'This needs BL-1.\n🔵 HANDOFF STOP')
    const before = shown.length
    // Another hand changes BL-2's text in the file (docs/SPEC.md L-171): BL-1 stays open and the only item waiting, so the
    // message's read takes it, and its step's write is refused (L-214).
    w.files[BACKLOG] = String(w.files[BACKLOG]).replace('"which layout"', '"which layout, edited"')
    const edited = w.files[BACKLOG]
    const said = await $.prompt.submit({ text: 'done', origin: { kind: 'composer' }, wait: false })
    await w.clock.settle()
    const why = '.ate/backlog/RUN.json was changed by something other than this add-on'
    expect([
      String(edited).includes('"which layout, edited"'), linesA(w, 'record-unwritten').map(l => l.reason), shown.slice(before), linesA(w, 'item-answered').length,
      statusF(w, 'BL-1'), w.files[BACKLOG] === edited, actsG(w, 'look at the page'), said.text, said.drop,
    ]).toEqual([
      true, [`the backlog could not be written: ${why}`], [], 0, 'open', true, [], 'done', undefined,
    ])
  })

  // ---- Phase 10, slice S10ab-h2: the arm's check of the backlog's cap, and the holder's /ate arm of a halted loop, refused (V10-560, V10-561; DECISIONS 2026-10-29, the way on after the fifth try and the fix round's slices) ----
  test("PUB P10 S10ab arm past cap: an /ate arm whose seed takes a backlog file left from before past its cap is refused before it writes anything: the ledger, the run's record and the backlog's file stay as they were, and no loop is saved", async ($, on) => {
    // A backlog file of the run left from before, holding no plan item, under the cap of 1 MiB by less than the seed's
    // P0.1 and P0.2 add: the arm's first read takes it, and its step's write would pass the cap.
    const item = (text: string) => ({ id: 'BL-1', kind: 'goal', phase: 1, text, source: 'tool', by: null, proposedAt: '2026-01-01T00:00:00.000Z', status: 'open', parks: [] })
    const size = (text: string) => backlogE('RUN', [item(text)]).length
    const file = backlogE('RUN', [item('x'.repeat(1_048_576 - size('') - 100))])
    // With no loop stored, the add-on's lines go to the debug log, not to the events file.
    const debug: Record<string, unknown>[] = []
    on('ui.log', (_, e) => {
      if (String(e.text).startsWith('ate: ')) debug.push(JSON.parse(String(e.text).slice('ate: '.length)) as Record<string, unknown>)
      return { value: undefined }
    })
    const w = world(on, { ...filesA(), [BACKLOG]: file })
    const files = () => [w.files[RUN_LEDGER], w.files[RECORD_B], w.files[BACKLOG], w.files[PAGE], w.files[EVENTS]]
    const before = files()
    const reply = await armA($, w)
    await w.clock.settle()
    const why = 'the backlog would be 1048982 characters, over its cap of 1048576'
    expect([
      file.length, reply, debug.filter(l => l.event === 'command-refused').map(({ at, ...rest }) => rest), files(), w.store.get(`loop:${ROOT}`),
      debug.filter(l => l.event === 'arm').length,
    ]).toEqual([
      1_048_476, `**ATE · arm refused**\n\nthe run's record could not be written (${why}). Nothing was armed.`,
      [{ event: 'command-refused', verb: 'arm', why: 'record', reason: why }], before, undefined, 0,
    ])
  })

  test("PUB P10 S10ab race halted rearm: an answer made while the holder's /ate arm of a loop a 🛑 halted, at a moved clock, waits between its survey and its step stands and writes its decision log, the re-arm is refused as the run is armed and leaves the loop's epoch as it was, no .ate/ file is one the loop does not hold, and the halt is kept", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesAB())
    await armRF($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    // A halt keeps the loop armed; an answer clears a halt only where it unparks a row, and a choice parks none.
    await endsA($, w, 'The build is broken.\n🛑 BLOCKED STOP')
    const halt = [loopB(w).armed, loopB(w).halted]
    const { e1, arming, held } = await heldArmF($, w, race)
    const answer = (await boxE($, w, 'answer BL-1 flat')).join('\n')
    const halted = loopB(w).halted
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([halt, held, answer, halted, reply, linesA(w, 'command-refused').map(l => l.why), statusF(w, 'BL-1'), w.files[DLOG_F] !== undefined, rearmedF(w, e1),
      loopB(w).halted]).toEqual([
      [true, 'blocked'], true, '🛑 halted · RUN: BL-1 answered "flat"', 'blocked', ARMED_F('phase 0 of 3'), ['armed'], 'answered', true, [false, true, []], 'blocked',
    ])
  })

  // ---- Phase 10, slice S10ab-g5: a choice raised while Auto-answer after changes (V10-524; DECISIONS 2026-10-28) ----
  // The raise is held at its read of the backlog, its run loaded already, while the change runs to its end; with no other
  // open choice, the change's times move finds nothing to move and makes no step, so only the raise's own step can give the
  // choice the new minutes.
  test("PUB P10 S10ab race choice minutes: a choice raised while an Auto-answer after change is made between its read of the backlog and its write, with no other open choice, takes the new minutes for its time, and is not settled at the old minutes' time", { timeoutMs: 30_000 }, async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    race.arm()
    const raising = raiseA($, { ...LAYOUT_D, text: 'which layout' })
    const held = [await heldQ(race.hold), loopB(w).timerMinutes, statusF(w, 'BL-1')]
    const reply = await setAA($, 'auto_answer_after', '4 h')
    race.release()
    const raised = await raising
    await w.clock.settle()
    const due = new Date(Date.parse(String(itemB(w, 'BL-1').proposedAt)) + 240 * MIN_AB).toISOString()
    const time = timesAB(w, 'BL-1')
    // Past the old minutes' time, and the 500 ms after it where a clock set from them would sweep, nothing settles it.
    await w.clock.advance(61 * MIN_AB)
    await w.clock.settle()
    expect([held, reply, loopB(w).timerMinutes, raised, time, statusF(w, 'BL-1'), settledD(w)]).toEqual([
      [true, 60, 'missing'], `Auto-answer after 4 h; ${WHEN_AB}; kept in .ate/config.local.json`, 240,
      `ATE took BL-1 (choice, "Test layout"): it settles on "nested" at ${due} unless the operator answers first; go on with the recommendation.`,
      [240 * MIN_AB], 'open', [],
    ])
  })

  // Slice S10ab-g7b: the same race with the minutes lowered, read between the minute's ticks, so only the choice's own
  // clock, set from the step's minutes, can settle it (docs/SPEC.md L-188 and L-211).
  test("PUB P10 S10ab race choice clock: a choice raised while an Auto-answer after change lowers the run's minutes between its read of the backlog and its write is settled by its own clock at the new minutes' time, between the minute's ticks", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesAB())
    await armAB($, w)
    race.arm()
    const raising = raiseA($, { ...LAYOUT_D, text: 'which layout' })
    const held = [await heldQ(race.hold), loopB(w).timerMinutes, statusF(w, 'BL-1')]
    const reply = await setAA($, 'auto_answer_after', '30 min')
    race.release()
    const raised = await raising
    await w.clock.settle()
    const due = new Date(Date.parse(String(itemB(w, 'BL-1').proposedAt)) + 30 * MIN_AB).toISOString()
    const time = timesAB(w, 'BL-1')
    await w.clock.advance(30 * MIN_AB + 1000)
    await w.clock.settle()
    expect([held, reply, loopB(w).timerMinutes, raised, time, statusF(w, 'BL-1'), settledD(w)]).toEqual([
      [true, 60, 'missing'], `Auto-answer after 30 min; ${WHEN_AB}; kept in .ate/config.local.json`, 30,
      `ATE took BL-1 (choice, "Test layout"): it settles on "nested" at ${due} unless the operator answers first; go on with the recommendation.`,
      [30 * MIN_AB], 'settled', [['BL-1', 'timer']],
    ])
  })

  test("PUB P10 S10ab race kick store: where a phase's plan items are raised through the tool while its first kick waits between its read of the backlog and its write, at a clock moved since, the kick's step saves no loop, so a store that cannot be written in that step leaves the run going on", async ($, on) => {
    // The store's writes fail from the kick's step's own read of the backlog's file to the next read of the store: a save
    // that step made would come between them.
    const flip = { released: false, read: false, failing: false, failed: 0 }
    const failing = beforeAA(on, 'store.set', () => {
      if (!flip.failing) return
      flip.failed++
      throw new Error('EIO: the store could not be written')
    })
    const watched = beforeAA(beforeAA(failing, 'fs.read', e => {
      if (!flip.released || flip.read || slash(String(e.path)) !== BACKLOG) return
      flip.read = true
      flip.failing = true
    }), 'store.get', () => {
      flip.failing = false
    })
    const race = raceF(watched, 6)
    const w = world(race.on, filesA())
    await armA($, w)
    race.arm()
    const ending = endingF($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    const held = await heldQ(race.hold)
    await raiseA($, { kind: 'credential', text: 'TOY_KEY, a key the operator sets' })
    await raiseA($, { kind: 'goal', text: 'which region, us or eu' })
    await w.clock.advance(1000)
    flip.released = true
    race.release()
    await ending
    await w.clock.settle()
    expect([held, flip.read, flip.failed, loopB(w).halted, itemsA(w).map(item => [item.id, item.source])]).toEqual([
      true, true, 0, null, [['P0.1', 'plan'], ['P0.2', 'plan'], ['BL-1', 'tool'], ['BL-2', 'tool']],
    ])
  })

  test("PUB P10 S10ab race full rearm: a raise held at its read of the backlog while the holder's /ate arm, at a moved clock, is refused as the run is armed, where the backlog's file has no room for the raise's item, is refused at the file's cap with its backlog-full line, and the file stays as it was", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    await actE($, 'disarm')
    // A file half an item under the cap of 1 MiB, written between a disarm and an arm, so the arm takes it as the run's.
    const file = backlogA(w)
    const shell = (...texts: string[]) => ({ ...file, items: [...file.items, ...texts.map((text, k) => ({ ...file.items[1], id: `BL-${9 + k}`, text }))] })
    const size = (value: unknown) => JSON.stringify(value, null, 2).length + 1
    const one = size(shell('', 'which colour for the header')) - size(shell(''))
    w.files[BACKLOG] = `${JSON.stringify(shell('x'.repeat(1_048_576 - size(shell('')) - Math.round(one * 0.5))), null, 2)}\n`
    await armA($, w)
    const e1 = loopB(w).epoch
    await w.clock.advance(1000)
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'which colour for the header' })
    const held = await heldQ(race.hold)
    const rearm = (await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text
    await w.clock.settle()
    const left = w.files[BACKLOG]
    race.release()
    const refused = await raising
    await w.clock.settle()
    expect([
      held, rearm, loopB(w).epoch !== e1, refused, w.files[BACKLOG] === left,
      linesA(w, 'backlog-full').map(({ at, ...rest }) => rest), linesA(w, 'item-refused').length,
    ]).toEqual([
      true, ARMED_F('phase 0 of 3'), false, 'ATE took nothing: the backlog is at its cap.', true,
      [{ event: 'backlog-full', why: 'the backlog is at its cap' }], 0,
    ])
  })

  // 2026-11-05, slice S10am-3-3 (V10-603's census, R:3920): the raise's checks are made on its own read, before any step.
  test("PUB P10 S10am-3-3 raise refused own read: a proposal the raise refuses on its own read of the backlog, held at that read while the holder's /ate arm, at a moved clock, is refused as the run is armed, is refused for its own reason with its item-refused line and writes nothing, as its refusal makes no step", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    const e1 = loopB(w).epoch
    await w.clock.advance(1000)
    race.arm()
    const raising = raiseA($, { kind: 'wish', text: 'which colour for the header' })
    const held = await heldQ(race.hold)
    const rearm = (await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text
    await w.clock.settle()
    const left = w.files[BACKLOG]
    race.release()
    const refused = await raising
    await w.clock.settle()
    expect([
      held, rearm, loopB(w).epoch !== e1, refused, w.files[BACKLOG] === left,
      linesA(w, 'item-refused').map(({ at, ...rest }) => rest),
    ]).toEqual([
      true, ARMED_F('phase 0 of 3'), false, 'ATE took nothing: kind must be goal, credential, qa or choice.', true,
      [{ event: 'item-refused', why: 'kind must be goal, credential, qa or choice' }],
    ])
  })

  // Fix slice F8 (the recheck's `raise-own-read-unchecked`): the one-raise check on the raise's own read makes no step, so
  // a run gone by the time a step would run never changes its answer.
  test("PUB P15: F8 raise own read during a disarm: a raise that repeats an open goal, held at its own read of the backlog while ATE's tool's stop removes the run, keeps its own read's answer, that ATE already holds it as BL-1, and writes nothing", async ($, on) => {
    const race = raceF(on)
    const w = world(race.on, filesA())
    await armA($, w)
    const first = await raiseA($, { kind: 'goal', text: 'which region' })
    race.arm()
    const raising = raiseA($, { kind: 'goal', text: 'which region' })
    const held = await heldQ(race.hold)
    await actE($, 'disarm')
    await w.clock.settle()
    const left = w.files[BACKLOG]
    race.release()
    const again = await raising
    await w.clock.settle()
    expect([held, first, w.store.get(`loop:${ROOT}`) ?? null, again, w.files[BACKLOG] === left, linesA(w, 'item-raised').map(l => l.id)]).toEqual([
      true, tookF('BL-1'), null, 'ATE already holds this as BL-1 (goal); nothing new was raised.', true, ['P0.1', 'P0.2', 'BL-1'],
    ])
  })

  // 2026-11-05, slice S10am-3-4 (V10-603's census, R:1569): a 🔵's implied item that repeats an open one is found on the
  // 🔵's own read, before any step.
  test("PUB P10 S10am-3-3 implied repeat own read: a 🔵 naming no item whose implied item repeats an open goal, held at its read of the backlog while the holder's /ate arm, at a moved clock, runs to its end, parks on that goal from its own read and makes no step, so its park is dropped as stale and is never a halt on the backlog's write", async ($, on) => {
    // The 🔵's turn end reads the backlog's file twice before the implied item's read, by its count.
    const race = raceF(on, 3)
    const w = world(race.on, filesA())
    const first = await armA($, w)
    const raised = await raiseA($, { kind: 'goal', text: 'Which region should it deploy to?' })
    const e1 = loopB(w).epoch
    await w.clock.advance(1000)
    race.arm()
    const ending = endingF($, w, 'I looked for the deploy target.\n\nWhich region should it deploy to?\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    // A fresh arming in the window, by a disarm first: a plain arm over the armed run is refused (C43; L-07).
    await actE($, 'disarm')
    const rearm = (await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text
    await w.clock.settle()
    const left = w.files[BACKLOG]
    const kicks = kicksB(w)
    race.release()
    await ending
    await w.clock.settle()
    await w.clock.advance(1000)
    await w.clock.settle()
    expect([
      held, raised, rearm, loopB(w).epoch !== e1, w.files[BACKLOG] === left, kicksB(w) - kicks,
      itemsA(w).map(item => [item.id, item.source, item.status, item.parks]), linesA(w, 'item-implied').length,
      linesA(w, 'item-raised').map(l => l.id), linesA(w, 'parked').length, linesA(w, 'decision').length,
      linesA(w, 'record-unwritten').length, linesA(w, 'decision-dropped').map(l => l.kind),
      [loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).baseline], [rowB(w, 0).status, rowB(w, 0).parkedOn ?? null],
    ]).toEqual([
      true, tookF('BL-1'), first, true, true, 0,
      [['P0.1', 'plan', 'open', []], ['P0.2', 'plan', 'open', []], ['BL-1', 'tool', 'open', []]], 0,
      ['P0.1', 'P0.2', 'BL-1'], 0, 0,
      0, ['park'],
      [null, null, 0], ['in-progress', null],
    ])
  })

  // 2026-11-25, fix slice F3e (O7; DECISIONS 362 (2), 503): an answer that lands while a 🔵 parks its phase is gone on with,
  // as an answer after the park is: the run waits on it, and the next minute's sweep unparks the phase and ends the wait.
  // The 🔵's turn end reads the backlog's file twice before its implied item's read (the third: window 1), and the
  // scheduler's read is the fourth (window 2), by their count. Phases 1 and 2 need phase 0, so no skip-ahead runs.
  const PLAN_O7 = ['# TODO_RUN', '', block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')].join('\n')
  const o7F = async ($: Engine, on: On, nth: number) => {
    const race = raceF(on, nth)
    const w = world(race.on, { ...filesA(), [`${ROOT}/TODO_RUN.md`]: PLAN_O7 })
    await armA($, w)
    const raised = await raiseA($, { kind: 'goal', text: 'Which region should it deploy to?' })
    await w.clock.advance(1000)
    race.arm()
    const ending = endingF($, w, 'I looked for the deploy target.\n\nWhich region should it deploy to?\n🔵 HANDOFF STOP')
    const held = await heldQ(race.hold)
    await boxE($, w, 'answer BL-1 the eu region')
    await w.clock.settle()
    const answered = statusF(w, 'BL-1') !== 'open'
    const kicks = kicksB(w)
    race.release()
    await ending
    await w.clock.settle()
    const parked = [loopB(w).halted ?? null, typeof loopB(w).waiting, rowB(w, 0).status, rowB(w, 0).parkedOn ?? null, kicksB(w) - kicks]
    await w.clock.advance(60_000)
    await w.clock.settle()
    return [
      held, raised, answered, parked,
      linesA(w, 'sweep-unparked').map(l => [l.rows, l.items]), kicksB(w) - kicks,
      [loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).baseline, rowB(w, 0).status],
    ]
  }
  const O7_F = [
    true, tookF('BL-1'), true, [null, 'string', 'parked', ['BL-1'], 0],
    [[[0], ['BL-1']]], 1,
    [null, null, 0, 'in-progress'],
  ]
  test("PUB P15: O7 window 1: an answer that lands between a 🔵's read of the item it parks on and the scheduler's read leaves the run waiting on that item, not halted, and the next minute's sweep unparks the phase and ends the wait with one kick", async ($, on) => {
    expect(await o7F($, on, 3)).toEqual(O7_F)
  })
  test("PUB P15: O7 window 2: an answer that lands between the scheduler's read and the park's write leaves the run waiting on that item, and the next minute's sweep unparks the phase and ends the wait with one kick", async ($, on) => {
    expect(await o7F($, on, 4)).toEqual(O7_F)
  })

  // `/ate run`'s refusal of a run armed here, in its check 5's words (R's runCommand), whether check 5 or the arm's step
  // meets the armed loop (fix slice F8; docs/SPEC.md L-07, L-214).
  const RUN_ARMED_F = replied('ATE · run refused', 'a run is armed here (phase 0 of 3); ask the session to stop the run first, or go on with resume if it is halted. Nothing changed.')
  test("PUB P10 S10ab race run twice: of two /ate runs side by side, where the second waits between its survey and its step while the first runs to its end, the second is refused in its step as a run is armed here, in /ate run's own words, writes no approval row and saves no loop", async ($, on) => {
    const race = raceF(on, 2)
    // A backlog file left from before, so each run's survey and seed read it; no run's record yet, so each run creates it.
    const w = world(race.on, { ...filesA(), [BACKLOG]: backlogE('RUN', []) })
    await $.session.start(START)
    await ($ as unknown as { classic: ClassicHooks }).classic
      .UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
    race.arm()
    const second = ateA($, 'run RUN')
    const held = await heldQ(race.hold)
    // The first, at a clock moved since, runs to its end: it arms, and writes the record, the approval row and its log.
    await w.clock.advance(1000)
    await ateA($, 'run RUN')
    await w.clock.settle()
    // The approval rows in DECISIONS.md, and the lines of the decisions log.
    const rows = () => [
      String(w.files[`${RUN_DIR}/DECISIONS.md`]).split('\n').filter(l => l.includes('by typing /ate run RUN.')).length,
      String(w.files[DLOG_F] ?? '').split('\n').filter(l => l !== '').length,
    ]
    const one = rows()
    const stored = w.store.get(`loop:${ROOT}`)
    race.release()
    const reply = (await second).text
    const kept = w.store.get(`loop:${ROOT}`) === stored
    await w.clock.settle()
    // Fix slice F8: the second is met in its step by the first's armed loop and refused there as check 5 refuses it.
    expect([held, one, reply, linesA(w, 'command-refused').map(l => [l.verb, l.why]), rows(), kept, linesA(w, 'arm').length, linesA(w, 'decision-made').length]).toEqual([
      true, [1, 1], RUN_ARMED_F,
      [['run', 'armed']], [1, 1], true, 1, 1,
    ])
  })

  test("PUB P15: F8 run over another run armed in the window: where this session arms ALT while its /ate run RUN waits between its survey and its step, past check 5, RUN's arm is refused in its step as a run is armed here, in /ate run's own words, and ALT's loop, ledger and record stay as they were, with no record, approval row or loop of RUN's", async ($, on) => {
    const race = raceF(on, 2)
    // ALT beside RUN in one folder; RUN's backlog file is left from before, so its run's survey and seed read it.
    const w = world(race.on, {
      ...filesA(), [`${ROOT}/TODO_ALT.md`]: PLAN.replace(/RUN/g, 'ALT'), [`${ROOT}/todo-ops/ALT/LEDGER.md`]: LEDGER_A.replace(/RUN/g, 'ALT'),
      [BACKLOG]: backlogE('RUN', []),
    })
    await $.session.start(START)
    await ($ as unknown as { classic: ClassicHooks }).classic
      .UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
    race.arm()
    const running = ateA($, 'run RUN')
    // Held at its seed's read of RUN's backlog file: its check 5 found no loop stored here.
    const held = await heldQ(race.hold)
    await w.clock.advance(1000)
    await ateA($, 'arm todo-ops/ALT/LEDGER.md')
    await w.clock.settle()
    const alt = () => [w.store.get(`loop:${ROOT}`), w.files[`${ROOT}/todo-ops/ALT/LEDGER.md`], w.files[`${ROOT}/.ate/run/ALT.json`]]
    const before = alt()
    const armedAlt = [loopB(w).run, loopB(w).armed]
    race.release()
    const reply = (await running).text
    const after = alt()
    await w.clock.settle()
    expect([
      held, armedAlt, reply, linesA(w, 'command-refused').map(l => [l.verb, l.why]), after, typeof before[2], w.files[RECORD_B] ?? null,
      String(w.files[`${RUN_DIR}/DECISIONS.md`]).includes('by typing /ate run RUN.'), linesA(w, 'arm').length, loopB(w).run,
    ]).toEqual([
      true, ['ALT', true], RUN_ARMED_F, [['run', 'armed']], before, 'string', null,
      false, 1, 'ALT',
    ])
  })

  test("PUB P10 S10ab race rearm bare hand: where the stored loop holds no prints and another hand writes the operator's messages file while the holder's /ate arm, at a moved clock, waits between its survey and its step, the re-arm is refused as the run is armed and the stored loop stays bare, and the next turn's end, with no prints to compare, goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    // The stored loop with its prints taken out, as a loop stored with no prints (L-70).
    const { prints: _, ...bare } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify(bare))
    const { e1, arming, held } = await heldArmF($, w, race)
    w.files[MESSAGES_F] = 'another hand\n'
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, reply, linesA(w, 'command-refused').map(l => l.why), [loopB(w).epoch === e1, loopB(w).prints ?? null], linesA(w, 'arm').length, await goesOnF($, w)]).toEqual([
      true, ARMED_F('phase 0 of 3'), ['armed'], [true, null], 1, [null, []],
    ])
  })

  test("PUB P10 S10ab race rearm bare message: where the stored loop holds no prints, an operator's message saved while the holder's /ate arm, at a moved clock, waits between its survey and its step is saved, the re-arm is refused as the run is armed and the stored loop stays bare, and the next turn's end, with no prints to compare, goes on", async ($, on) => {
    const race = raceF(on, 2)
    const w = world(race.on, filesA())
    await armA($, w)
    // The stored loop with its prints taken out, as a loop stored with no prints (L-70).
    const { prints: _, ...bare } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify(bare))
    const { e1, arming, held } = await heldArmF($, w, race)
    const text = 'Use the fixture in tests/, not the live service.'
    const sent = (await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })).text
    race.release()
    const reply = (await arming).text
    await w.clock.settle()
    expect([held, sent, reply, linesA(w, 'command-refused').map(l => l.why), (w.files[MESSAGES_F] ?? '').includes(text), [loopB(w).epoch === e1, loopB(w).prints ?? null],
      linesA(w, 'arm').length, await goesOnF($, w)]).toEqual([
      true, `${text}\n\n${OPEN_C04('P0.1 (credential), P0.2 (goal)')}`, ARMED_F('phase 0 of 3'), ['armed'], true, [true, null], 1, [null, []],
    ])
  })

  // ---- Phase 13, slice S13a-2: note 1, the box refilled from the run's files (C01's fix (1) and (2)) ----

  // A run stored waiting on BL-2, a look that parks phase 1, while phase 2, needing nothing, runs ahead (`two`): its record
  // and backlog on disk, and the stored loop held by this session's own id (`ctl.session`), as after a restart under it.
  const BL2_P13 = { id: 'BL-2', kind: 'qa', phase: 1, text: 'read out/two.txt', source: 'tool', by: null, proposedAt: '2026-10-01T11:00:00.000Z', status: 'open', parks: [1] }
  const BL3_P13 = { ...BL2_P13, id: 'BL-3', kind: 'goal', phase: 2, text: 'which region', parks: [] }
  const filesP13 = (two: string, items: Record<string, unknown>[]) => ({
    ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]),
    [RECORD_B]: `${JSON.stringify(recordA([phaseA(0, 'done', []), { ...phaseA(1, 'parked', []), parkedOn: ['BL-2'] }, phaseA(2, two, [])]), null, 2)}\n`,
    [BACKLOG]: backlogE('RUN', items),
  })
  const STORED_P13 = { [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1, false), owner: 'sess-1', beat: 0, epoch: 1, run: 'RUN', waiting: 'waiting on you: BL-2 (phase 1 waits on them)' } }
  // What the box draws from the two cells: In Focus's answer buttons, Timeline's count and the Backlog tab's label. The
  // open tab is kept with the band, so In Focus is pressed first.
  const boxP13 = async ($: Engine) => {
    const ui = await bandC($)
    await ui.press({ key: 'tab:focus' })
    const answers = (await ui.findAll({ type: 'Button' })).map(button => button.key ?? '').filter(key => key.startsWith('answer:'))
    const backlog = /Backlog\S*/.exec(bandRows(await ui.drawn())[0] ?? '')?.[0]
    await ui.press({ key: 'tab:timeline' })
    const count = (await tabC(ui))[0]?.split(' · ')[0]
    await ui.unmount()
    return [answers, count, backlog]
  }

  test('PUB P13: note 1, a session start with fresh state refills the box', async ($, on) => {
    const w = world(on, filesP13('pending', [BL2_P13]), undefined, STORED_P13)
    // A restart: a new process, its `$.state` empty, under the same session id.
    await $.session.start(START)
    await w.clock.settle()
    const restart = await boxP13($)
    // A hot reload: `$.state` kept, its cells holding what the restart read, while the files moved on: phase 2 ran ahead
    // and is done, and BL-3 was raised.
    Object.assign(w.files, filesP13('done', [BL2_P13, BL3_P13]))
    await $.session.start(START)
    await w.clock.settle()
    expect([restart, await boxP13($)]).toEqual([
      [['answer:BL-2:done', 'answer:BL-2:skip'], '1 of 3 done', 'Backlog¹'], [['answer:BL-2:done', 'answer:BL-2:skip'], '2 of 3 done', 'Backlog²'],
    ])
  })

  // ---- Phase 13, slice S13a-3: note 1, a draw refills a cell that is empty or another run's, once (C01's fix (2)) ----

  // A second run, TWO, armed in this root by another session (`sess-2`): its record on disk, and no backlog yet.
  const TWO_RECORD_P13 = `${ROOT}/.ate/run/TWO.json`
  const TWO_BACKLOG_P13 = `${ROOT}/.ate/backlog/TWO.json`
  const TWO_P13 = { ...freshState(`${ROOT}/todo-ops/TWO/LEDGER.md`, 1, false), owner: 'sess-2', beat: Date.parse('2026-10-01T12:00:00Z'), epoch: 1, run: 'TWO' }
  const TWO_FILES_P13 = {
    [TWO_RECORD_P13]: `${JSON.stringify({ ...recordA([phaseA(0, 'done', []), phaseA(1, 'pending', [])]), name: 'TWO', plan: 'TODO_TWO.md', ledger: 'todo-ops/TWO/LEDGER.md' }, null, 2)}\n`,
  }
  // Each `fs.read` and `fs.exists` of TWO's two files, seen by wrapping `on`, as `changeAfterRead` does.
  const readsP13 = (on: On) => {
    const raw = on as unknown as (...args: unknown[]) => unknown
    const seen: string[] = []
    const wrapped = ((event: string, ...rest: unknown[]) => {
      if (event !== 'fs.read' && event !== 'fs.exists') return raw(event, ...rest)
      const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
      return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
        const path = slash((args[1] as { path: string }).path)
        if (path === TWO_RECORD_P13 || path === TWO_BACKLOG_P13) seen.push(`${event} ${path.slice(ROOT.length + 1)}`)
        return handler(...args)
      })
    }) as unknown as On
    return { on: wrapped, seen }
  }
  // A count's change, which redraws the box from what is kept.
  const spawnP13 = ($: Engine) => $.agent.spawn({ subagentType: 'general-purpose', prompt: 'Look at the CSV.', description: 'a helper', tool_use_id: '', provider: { plugin: 'engine', tier: 'core' }, parentModel: '', background: false, fork: false })

  test('PUB P13: note 1, a draw refills the cells of another run, and a later draw reads no file', async ($, on) => {
    const reads = readsP13(on)
    const w = world(reads.on, { ...filesP13('pending', [BL2_P13]), ...TWO_FILES_P13 }, undefined, STORED_P13)
    await $.session.start(START)
    await w.clock.settle()
    // Another session arms TWO here: the stored loop is TWO's, while the box's cells still hold RUN's figures.
    w.store.set(`loop:${ROOT}`, JSON.stringify(TWO_P13))
    await spawnP13($)
    const first = [...reads.seen]
    const shown = await boxP13($)
    // TWO has no backlog, so its read leaves the items' cell RUN's: a later draw reads it no more.
    await spawnP13($)
    expect([shown, first, reads.seen.slice(first.length)]).toEqual([
      [[], '1 of 2 done', 'Backlog'], ['fs.exists .ate/run/TWO.json', 'fs.read .ate/run/TWO.json', 'fs.exists .ate/backlog/TWO.json'], [],
    ])
  })

  // ---- Phase 13, slice S13b-7: a click opens the answer field, and a letter in the chat ends the box's hint (C11) ----

  // The band's autoFocus as the draw hands it to the host: the keys of the Buttons that carry it, then of the Inputs. The
  // kit cannot take the keyboard as the host does, so these read what the take would start the ring on.
  const focusS7 = async (ui: BandT) => [
    (await ui.findAll({ type: 'Button' })).filter(each => each.props.autoFocus === true).map(each => each.key),
    (await ui.findAll({ type: 'Input' })).filter(each => each.props.autoFocus === true).map(each => each.key),
  ]
  // Phase 0 waiting on one goal with options, BL-1, so the band draws no field until Type to explain opens one.
  const choiceS7 = async ($: Engine, w: ReturnType<typeof world>) => {
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which size', options: ['big', 'small'] })
    await endsA($, w, 'This needs BL-1.\n🔵 HANDOFF STOP')
  }
  // A letter typed in the main prompt box as the editor takes it: the draft before, and the splice.
  const LETTER_S7 = { text: 'Jo', cursor: 2, start: 2, end: 2, inputText: 't' }
  const BOX_S7 = { text: 'Jot', cursor: 3 }
  // The editor beneath the add-on, which resolves the box (the kit answers no `prompt.edit` of its own).
  const editorS7 = (on: On) => on('prompt.edit', () => BOX_S7)
  // The letter raised as the editor raises it: the engine has `$.prompt.edit`, which its types do not name.
  const typeS7 = ($: Engine) => ($.prompt as unknown as { edit: (e: typeof LETTER_S7) => Promise<unknown> }).edit(LETTER_S7)

  test("PUB P13: a click opens the answer field: In Focus hands its goal's field the band's one autoFocus, and no tab carries it", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    const seen = [await focusS7(ui), await inputsT(ui)]
    await ui.unmount()
    expect(seen).toEqual([[[], ['ans-BL-1']], ['ans-BL-1']])
  })

  test("PUB P13: a click opens the answer field: Backlog hands its goal's field the band's one autoFocus, and its open tab does not carry it", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    await ui.press({ key: 'tab:backlog' })
    const seen = [await focusS7(ui), await inputsT(ui)]
    await ui.unmount()
    expect(seen).toEqual([[[], ['ans-BL-1']], ['ans-BL-1']])
  })

  test("PUB P13: a click opens the answer field: of two fields drawn, an open goal's and an explain field, the first drawn alone carries the band's autoFocus", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which name' })
    await raiseA($, { kind: 'goal', text: 'which size', options: ['big', 'small'] })
    await endsA($, w, 'This needs BL-1 and BL-2.\n🔵 HANDOFF STOP')
    const ui = await bandC($)
    await ui.press({ key: 'tab:backlog' })
    await ui.press({ key: 'explain:BL-2' })
    const seen = [await focusS7(ui), await inputsT(ui)]
    await ui.unmount()
    expect(seen).toEqual([[[], ['ans-BL-1']], ['ans-BL-1', 'ex-BL-2']])
  })

  test("PUB P13: a click opens the answer field: with no field drawn the open tab carries the band's one autoFocus, as before, in In Focus and in Backlog", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await choiceS7($, w)
    const ui = await bandC($)
    const focus = [await focusS7(ui), await inputsT(ui)]
    await ui.press({ key: 'tab:backlog' })
    const backlog = [await focusS7(ui), await inputsT(ui)]
    await ui.unmount()
    expect([focus, backlog]).toEqual([[[['tab:focus'], []], []], [[['tab:backlog'], []], []]])
  })

  test("PUB P13: a click opens the answer field: Type to explain's field takes the band's autoFocus while it is open, and closed gives it back to the open tab", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await choiceS7($, w)
    const ui = await bandC($)
    await ui.press({ key: 'explain:BL-1' })
    const opened = await focusS7(ui)
    await ui.press({ key: 'explain:BL-1' })
    const closed = await focusS7(ui)
    await ui.unmount()
    expect([opened, closed]).toEqual([[[], ['ex-BL-1']], [['tab:focus'], []]])
  })

  test("PUB P13: a click opens the answer field: a goal answered by its field's Enter gives the band's autoFocus back to the open tab", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    const before = await focusS7(ui)
    await enterT(w, ui, 'ans-BL-1', 'Jot')
    const after = [await focusS7(ui), await inputsT(ui), itemB(w, 'BL-1').answer]
    await ui.unmount()
    expect([before, after]).toEqual([[[], ['ans-BL-1']], [[['tab:focus'], []], [], 'Jot']])
  })

  test("PUB P13: a letter in the chat ends the box's hint: a letter typed in the prompt box drops the ring's mark, so the hint says typed words go to the chat", async ($, on) => {
    ringR(on)
    editorS7(on)
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    await moveR($, 'ans-BL-1')
    const moved = await hintR($)
    await typeS7($)
    const typed = await hintR($)
    await ui.unmount()
    expect([moved, typed]).toEqual([`hint: ${ESC_R} · ${WAIT_R} · ? for shortcuts`, `hint: ${WAIT_R} · ${CHAT_R} · ? for shortcuts`])
  })

  test("PUB P13: a letter in the chat ends the box's hint: the edit goes on as it came, and the box is the one the editor beneath resolves", async ($, on) => {
    ringR(on)
    const edits: unknown[] = []
    on('prompt.edit', (_$, e) => {
      edits.push(e)
      return BOX_S7
    })
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    await moveR($, 'ans-BL-1')
    const box = await typeS7($)
    await ui.unmount()
    expect([box, edits]).toEqual([BOX_S7, [LETTER_S7]])
  })

  test("PUB P13: a letter in the chat ends the box's hint: with no mark a letter leaves the hint saying typed words go to the chat, and a later move still marks the ring", async ($, on) => {
    ringR(on)
    editorS7(on)
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await goalT($, w)
    const ui = await bandC($)
    const before = await hintR($)
    const box = await typeS7($)
    const typed = await hintR($)
    await moveR($, 'ans-BL-1')
    const moved = await hintR($)
    await ui.unmount()
    const unmarked = `hint: ${WAIT_R} · ${CHAT_R} · ? for shortcuts`
    expect([before, box, typed, moved]).toEqual([unmarked, BOX_S7, unmarked, `hint: ${ESC_R} · ${WAIT_R} · ? for shortcuts`])
  })

  // ---- Phase 13, slice S13c: note 4, a chat answer with two items open (C04's fix (1) and (3)) ----

  // A run stored waiting with every phase done on its open items, as the look's on P0.1, a goal, and BL-3, the QA sign-off:
  // its record and backlog on disk, and the stored loop held by this session's own id, as S13a-2's `STORED_P13`.
  const P01_C04 = { ...BL2_P13, id: 'P0.1', kind: 'goal', phase: 0, text: 'the greeting word, hello or hi', source: 'plan', parks: [] }
  const BL2_C04 = { ...BL2_P13, kind: 'credential', text: 'the API key for the store', parks: [] }
  const BL3_C04 = { ...BL2_P13, id: 'BL-3', text: 'QA sign-off: read out/two.txt', parks: [] }
  const waitsC04 = (items: Record<string, unknown>[]) =>
    `every phase done; ${items.length} item${items.length === 1 ? '' : 's'} ${items.length === 1 ? 'waits' : 'wait'} on you (${items.map(item => String(item.id)).join(', ')})`
  const worldC04 = (on: On, items: Record<string, unknown>[], loop: Record<string, unknown> = {}) => world(on, {
    ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]),
    [RECORD_B]: `${JSON.stringify(recordA([phaseA(0, 'done', []), phaseA(1, 'done', [])]), null, 2)}\n`,
    [BACKLOG]: backlogE('RUN', items),
  }, undefined, { [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1, false), owner: 'sess-1', beat: 0, epoch: 1, run: 'RUN', waiting: waitsC04(items), ...loop } })
  // The operator's message typed in the chat after a session start: what reaches the model, and every log line it wrote.
  const typedC04 = async ($: Engine, w: ReturnType<typeof world>, logged: string[], text: string) => {
    await $.session.start(START)
    await w.clock.settle()
    const before = logged.length
    const typed = await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
    await w.clock.settle()
    return [typed.text ?? null, typed.drop ?? null, logged.slice(before)]
  }

  test("PUB P13: note 4, a chat answer with two items open: the message goes on with ATE's line naming P0.1 and BL-3 and the tool's answer, no line names /ate answer, and the tool then records P0.1 in the operator's words with the footer's Undo", async ($, on) => {
    const logged = debugAA(on)
    const w = worldC04(on, [P01_C04, BL3_C04])
    const [text, drop, lines] = await typedC04($, w, logged, 'hello')
    const ui = await bandC($)
    const said = await answerAD($, 'P0.1', 'hello')
    await w.clock.settle()
    const foot = await footAD2b(ui)
    await ui.unmount()
    expect([text, drop, (lines as string[]).filter(line => line.includes('/ate answer')), said.split('\n')[0], itemB(w, 'P0.1').answer, itemB(w, 'BL-3').status, foot]).toEqual([
      `hello\n\n${OPEN_C04('P0.1 (goal), BL-3 (qa)')}`, null, [], '**ATE · P0.1 answered "hello"**', 'hello', 'open',
      ['✓ P0.1 answered in your words: "hello" · you asked  [ Undo ]', ['unanswer:P0.1']],
    ])
  })

  test('PUB P13: note 4, a chat answer with two items open: with three open, the line names each of them by its id and kind', async ($, on) => {
    const logged = debugAA(on)
    const w = worldC04(on, [P01_C04, BL2_C04, BL3_C04])
    const [text, drop, lines] = await typedC04($, w, logged, 'the key is set')
    expect([text, drop, (lines as string[]).filter(line => line.includes('/ate answer')), itemB(w, 'BL-2').status]).toEqual([
      `the key is set\n\n${OPEN_C04('P0.1 (goal), BL-2 (credential), BL-3 (qa)')}`, null, [], 'open',
    ])
  })

  test('PUB P13: note 4, a chat answer with two items open: with one open, the message answers it and goes on in the one-item form, as before', async ($, on) => {
    const logged = debugAA(on)
    const w = worldC04(on, [P01_C04])
    const [text, drop, lines] = await typedC04($, w, logged, 'hello')
    expect([String(text).startsWith('hello\n\nATE: P0.1 answered by this message. '), drop, (lines as string[]).filter(line => line.includes('/ate answer')), itemB(w, 'P0.1').answer]).toEqual([
      true, null, [], 'hello',
    ])
  })

  test("PUB P13: note 4, a chat answer with two items open: a resume while the run waits is dropped with the wait's words, which say type your answer and name no command", async ($, on) => {
    const logged = debugAA(on)
    const w = worldC04(on, [P01_C04, BL3_C04])
    const [text, drop] = await typedC04($, w, logged, 'resume')
    expect([text, drop, kicksB(w)]).toEqual([null, 'ATE: 🔵 every phase done; 2 items wait on you (P0.1, BL-3); type your answer', 0])
  })

  test('PUB P13: note 4, a chat answer with two items open: the status reply of a run that waits says type your answer and names no command', async ($, on) => {
    const w = worldC04(on, [P01_C04, BL3_C04])
    await $.session.start(START)
    await w.clock.settle()
    const said = String((await ateA($, 'status')).text)
    expect([said.endsWith('; type your answer'), said.includes('every phase done; 2 items wait on you (P0.1, BL-3), on '), said.includes('/ate answer')]).toEqual([true, true, false])
  })

  // ---- Phase 13, slice S13c-3: C04's rest, with any count of items open (the 2026-11-13 09:56 UTC rulings 1 and 3, and the 11:05 UTC ruling 3) ----

  test("PUB P13: note 4, any count open: with one item open, a message that answers none goes on with ATE's line naming it, and no line is logged", async ($, on) => {
    const logged = debugAA(on)
    const w = worldC04(on, [BL3_C04])
    const [text, drop, lines] = await typedC04($, w, logged, 'looks fine')
    expect([text, drop, lines, itemB(w, 'BL-3').status, linesA(w, 'item-answered')]).toEqual([`looks fine\n\n${OPEN_C04('BL-3 (qa)')}`, null, [], 'open', []])
  })

  // S13f (V13-177): a message typed at a 🛑 halt goes on as the clear kick's note (L-130), and that kick names its own
  // phase's open items alone, so it carries ATE's line over each open item it does not name (L-178).
  test('PUB P13: note 4, a message at a halt goes on in its kick with the line of ATE naming each open item the kick does not name', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await raiseA($, { ...LAYOUT_D, text: 'how to lay out the tests' })
    await endsA($, w, 'The test database will not start.\n🛑 BLOCKED STOP')
    const halted = [loopB(w).baseline, loopB(w).halted !== null, itemB(w, 'BL-1').phase, itemB(w, 'BL-2').phase]
    const before = w.seen.skills.length
    await $.prompt.submit({ text: 'the database is up now', origin: { kind: 'composer' }, wait: false })
    await w.clock.settle()
    const kicks = w.seen.skills.slice(before)
    const kick = kicks[0] ?? ''
    const count = (part: string) => kick.split(part).length - 1
    expect([halted, loopB(w).halted ?? null, kicks.length, count('Note from the operator: the database is up now'), kick.endsWith(`Note from the operator: the database is up now ${OPEN_C04('BL-1 (goal)')}`), count('BL-1 (goal)'), count('BL-2 (goal)'), itemB(w, 'BL-1').status, itemB(w, 'BL-2').status, rowB(w, 0).status])
      .toEqual([[1, true, 0, 1], null, 1, 1, true, 1, 1, 'open', 'open', 'parked'])
  })

  test('PUB P13: note 4, a message at a halt on a run with no plan goes on in its prompt kick with the line of ATE naming each open item the kick does not name', async ($, on) => {
    // No plan beside the ledger, so the kick is the prompt (skillArgs is null) and each row needs the rows before it: the
    // run is stored at phase 1, whose 🔵 parks it on BL-1, and the scheduler starts row 0, where the 🛑 halts.
    const files: Record<string, string> = filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
    delete files[`${ROOT}/TODO_RUN.md`]
    const w = world(on, files, undefined, { [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1, false), owner: 'sess-1', beat: 0, epoch: 1, run: 'RUN' } })
    await $.session.start(START)
    await w.clock.settle()
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
    await raiseA($, { ...LAYOUT_D, text: 'how to lay out the tests' })
    await endsA($, w, 'The test database will not start.\n🛑 BLOCKED STOP')
    const halted = [loopB(w).baseline, loopB(w).halted !== null, itemB(w, 'BL-1').phase, itemB(w, 'BL-2').phase]
    const before = linesA(w, 'clear-kick').length
    const sent = await $.prompt.submit({ text: 'the database is up now', origin: { kind: 'composer' }, wait: false })
    await w.clock.settle()
    const kick = sent.text ?? ''
    const count = (part: string) => kick.split(part).length - 1
    expect([halted, loopB(w).halted ?? null, w.seen.skills, linesA(w, 'clear-kick').length - before, kick.includes('do exactly ONE phase - phase 0 of todo-ops/RUN/LEDGER.md'), count('Note from the operator: the database is up now'), kick.includes(`Note from the operator: the database is up now\n${OPEN_C04('BL-1 (goal)')}`), count('BL-1 (goal)'), count('BL-2 (goal)'), kick.includes('\nATE holds BL-2 (goal) for this phase: '), itemB(w, 'BL-1').status, itemB(w, 'BL-2').status, rowB(w, 1).status])
      .toEqual([[0, true, 1, 0], null, [], 1, true, 1, true, 1, 1, true, 'open', 'open', 'parked'])
  })

  // Rewritten for Phase 17 slice G's turn 4 (DECISIONS 623 (2)): the tool's refusal of a qa item's words alone, with no
  // value, says its answer through the tool is done or skip.
  test("PUB P13: note 4, any count open: through the tool, a qa item given words that are neither done nor skip is refused, the refusal names no /ate answer, and nothing is written", async ($, on) => {
    const w = worldC04(on, [BL3_C04])
    await $.session.start(START)
    await w.clock.settle()
    const before = w.files[BACKLOG]
    const said = await answerAD($, 'BL-3', 'looks fine')
    await w.clock.settle()
    const why = "BL-3 is a qa item: its answer through ATE's tool is done or skip"
    expect([said, said.includes('/ate answer'), w.files[BACKLOG] === before, itemB(w, 'BL-3').status, linesA(w, 'item-answered'), linesA(w, 'change-refused').map(l => l.why)]).toEqual([
      `**ATE · change refused**\n\n${why}. Nothing changed.`, false, true, 'open', [], [why],
    ])
  })

  // ---- Phase 13, slice S13c-4: C44, a typed resume with nothing to resume (the stop inventory's C44 row, and the 2026-11-13 12:25 UTC ruling 2) ----

  test("PUB P13: resume with nothing halted is answered, not passed on: with no run stored and two records held, a typed resume is dropped with ATE's line that no run is armed here, naming each record's /ate run sorted and no other file, with no toast, no prompt and nothing stored", async ($, on) => {
    const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [RECORD_B]: '{}', [`${ROOT}/.ate/run/notes.txt`]: 'notes', [`${ROOT}/.ate/run/ALPHA.json`]: '{}' })
    await $.session.start(START)
    await w.clock.settle()
    const [toasts, skills] = [w.seen.toasts.length, w.seen.skills.length]
    const said = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    expect([said, w.seen.toasts.slice(toasts), w.seen.skills.slice(skills), w.store.get(`loop:${ROOT}`) ?? null, w.files[RECORD_B], w.files[`${ROOT}/.ate/run/ALPHA.json`]]).toEqual([
      JSON.stringify({ drop: 'ATE: no run is armed here; there is nothing to resume. To start one: /ate run ALPHA or /ate run RUN.' }), [], [], null, '{}', '{}',
    ])
  })

  test("PUB P13: resume with nothing halted is answered, not passed on: at a run working on phase 0, a typed resume is dropped with ATE's line naming the phase, with no toast, no prompt and no kick, the run as it was", async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    const before = loopB(w)
    const [toasts, skills] = [w.seen.toasts.length, w.seen.skills.length]
    const said = await typedAH2a($, 'resume').then(reply => JSON.stringify(reply ?? null), () => 'threw')
    await w.clock.settle()
    // The run as it was: its prints aside, which the save of the operator's message stores for any typed message (L-107).
    expect([said, w.seen.toasts.slice(toasts), w.seen.skills.slice(skills), JSON.stringify({ ...loopB(w), prints: null }) === JSON.stringify({ ...before, prints: null }), loopB(w).armed, loopB(w).halted ?? null, loopB(w).waiting ?? null, loopB(w).baseline]).toEqual([
      JSON.stringify({ drop: 'ATE: the run is working on phase 0; there is nothing to resume.' }), [], [], true, true, null, null, 0,
    ])
  })

  test("PUB P13: resume with nothing halted is answered, not passed on: at a ⏸️ that another session holds on a live lease, a typed resume is dropped with ATE's line that another session holds this run, not the approval stop's, the halt and its gate kept, with no operator line and no kick", async ($, on) => {
    const { w } = worldAH2a(on)
    await waitsAD2($, w)
    await w.clock.advance(10_000)
    await w.clock.settle()
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'approve the dependency', gate: 'approval', lastBanner: '⏸️ APPROVAL STOP', waiting: null, gateId: 'g1', owner: 'other-sess', beat: Number(await w.clock.now()) }))
    expect([await sawAK22(w, () => typedAH2a($, 'resume')), loopB(w).gate ?? null]).toEqual([
      [JSON.stringify({ drop: 'ATE: another session holds this run; act there.' }), [], 'open', 'approve the dependency', false, [], [], AT_AI2A], 'approval',
    ])
  })

  // ---- Phase 13, slice S13c-5: C45, a hand edit of the ledger or the plan that does not take is named, and the planning skill typed by its name is refused while a run is armed (the stop inventory's C45 row) ----

  const EDITED_C45 = "ATE: todo-ops/RUN/LEDGER.md is rendered from the run's record, so the edit was undone. An answer in the box, or a message, steers the run."
  const UNREAD_C45 = "ATE: todo-ops/RUN/LEDGER.md could not be read, so ATE wrote it again from the run's record. An answer in the box, or a message, steers the run."
  const PLAN_C45 = `${ROOT}/TODO_RUN.md`
  const worldC45 = (on: On, count: number) => world(on, filesB(Array.from({ length: count }, (_, n) => block(n, 'none', 'none'))))
  // The run armed and its phase 0 kicked; then the edit; then a 🟡 at the turn end, which the record decides: the toasts
  // from the edit on, and the decision (the index, the halt, phase 0's row, the compactions).
  const endC45 = async ($: Engine, w: ReturnType<typeof world>, edit: () => void) => {
    await armA($, w)
    const [toasts, compacts] = [w.seen.toasts.length, w.seen.compacts.length]
    edit()
    await $.turn.complete(turn('Done.\n🟡 COMPACTION STOP'))
    await w.clock.advance(5000)
    await w.clock.settle()
    return { toasts: w.seen.toasts.slice(toasts), decided: [loopB(w).baseline, loopB(w).halted ?? null, rowB(w, 0).status, w.seen.compacts.length - compacts] }
  }
  const planSkillC45 = ($: Engine) => $.command.run({ command: 'ate:ate-plan', args: 'x', origin: { kind: 'composer' }, presentation: PRESENT })

  test("PUB P13: a ledger edit and an added heading are named: a row marked done by hand is undone at the next turn end, with one ledger-edited line and a toast that names the ledger as the record's render, and the turn is decided from the record as before", async ($, on) => {
    const w = worldC45(on, 4)
    const { toasts, decided } = await endC45($, w, () => {
      const edited = String(w.files[RUN_LEDGER]).replace(/\| 1 \| pending/, '| 1 | done')
      expect(edited === w.files[RUN_LEDGER]).toBe(false)
      w.files[RUN_LEDGER] = edited
    })
    expect([linesA(w, 'ledger-edited').map(l => [l.ledger, l.why]), toasts.filter(t => t.includes('LEDGER.md')), /\| 1 \| done/.test(String(w.files[RUN_LEDGER])), decided]).toEqual([
      [['todo-ops/RUN/LEDGER.md', 'changed']], [EDITED_C45], false, [1, null, 'done', 1],
    ])
  })

  test("PUB P13: a ledger edit and an added heading are named: a ledger deleted mid-run is written again at the next turn end, with one ledger-edited line and the toast that says it could not be read", async ($, on) => {
    const w = worldC45(on, 4)
    const { toasts, decided } = await endC45($, w, () => {
      delete w.files[RUN_LEDGER]
    })
    expect([linesA(w, 'ledger-edited').map(l => [l.ledger, l.why]), toasts.filter(t => t.includes('LEDGER.md')), String(w.files[RUN_LEDGER] ?? '').startsWith('# LEDGER'), decided]).toEqual([
      [['todo-ops/RUN/LEDGER.md', 'unreadable']], [UNREAD_C45], true, [1, null, 'done', 1],
    ])
  })

  test("PUB P13: a ledger edit and an added heading are named: a heading added to the plan mid-run is named at the next turn end, by one toast and one plan-not-taken line, and the turn is decided from the record as before", async ($, on) => {
    const w = worldC45(on, 4)
    const { toasts, decided } = await endC45($, w, () => {
      w.files[PLAN_C45] = `${w.files[PLAN_C45]}\n${block(4, 'none', 'none').replace('Step 4', 'Deploy')}`
    })
    // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1)): a heading past the run's last row is taken at a pause's resume.
    expect([toasts.filter(t => t.includes("plan's")), linesA(w, 'plan-not-taken').map(l => [l.plan, l.phases]), linesA(w, 'ledger-edited').length, decided]).toEqual([
      ["ATE: the plan's Phase 4 (Deploy) is not in this run's record yet. A phase is added in a pause: the run takes it when it resumes."], [['TODO_RUN.md', [4]]], 0, [1, null, 'done', 1],
    ])
  })

  test('PUB P13: a heading added to the plan mid-run is named at the 🟢 turn end by one toast and one plan-not-taken line, and the run disarms as before', async ($, on) => {
    const w = worldC45(on, 1)
    await armA($, w)
    const toasts = w.seen.toasts.length
    w.files[PLAN_C45] = `${w.files[PLAN_C45]}\n${block(1, 'none', 'none').replace('Step 1', 'Deploy')}`
    await $.turn.complete(turn('All done.\n🟢 COMPLETION STOP'))
    await w.clock.advance(5000)
    await w.clock.settle()
    expect([w.seen.toasts.slice(toasts).filter(t => t.includes("plan's")), linesA(w, 'plan-not-taken').map(l => [l.plan, l.phases]), loopB(w).armed, loopB(w).baseline, linesA(w, 'complete').length])
      // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1)): a heading past the run's last row is taken at a pause's resume.
      .toEqual([["ATE: the plan's Phase 1 (Deploy) is not in this run's record yet. A phase is added in a pause: the run takes it when it resumes."], [['TODO_RUN.md', [1]]], false, 'COMPLETE', 1])
  })

  test('PUB P13: a ledger edit is toasted once at a verdict and at a kick, and an edit already toasted none', async ($, on) => {
    // A run stored by a session that died, the ledger not its last render (an edit made while no session ran): the
    // takeover's kick finds the edit; the 🟡 turn end after it and the PASS path's kick find none. Then phase 1's checker
    // (its claim stored by hand: the kit mints no agent id here), with an edit made while it runs: its verdict finds the
    // edit once, and the PASS it decides moves the run on.
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]), undefined, {
      [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 0, false), owner: 'dead-sess', beat: 0, epoch: 1, run: 'RUN', ledgerPrint: 'an older render' },
    })
    const seen = () => [linesA(w, 'ledger-edited').length, w.seen.toasts.filter(t => t === EDITED_C45).length, w.seen.skills.length]
    await $.session.start(START)
    await w.clock.advance(5000)
    await w.clock.settle()
    const atKick = seen()
    await $.turn.complete(turn('Phase 0 done.\n🟡 COMPACTION STOP'))
    await w.clock.advance(5000)
    await w.clock.settle()
    const atEnd = [...seen(), loopB(w).baseline]
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pending: { agentId: 'v1', index: 1, attempt: 1, model: 'haiku', at: Number(await w.clock.now()) }, validators: ['v1'] }))
    w.files[RUN_LEDGER] = String(w.files[RUN_LEDGER]).replace(/\| 2 \| pending/, '| 2 | done')
    await $.turn.complete(turn('Check 1 PASS\nVERDICT: PASS', { agentId: 'v1' }))
    await w.clock.advance(5000)
    await w.clock.settle()
    expect([atKick, atEnd, seen(), loopB(w).baseline, /\| 2 \| done/.test(String(w.files[RUN_LEDGER]))]).toEqual([[1, 1, 1], [1, 1, 2, 1], [2, 2, 2], 2, false])
  })

  test("PUB P13: a ledger edit and an added heading are named: two headings added, one with no title, are named in one toast, joined by and, and in one plan-not-taken line", async ($, on) => {
    const w = worldC45(on, 4)
    const { toasts } = await endC45($, w, () => {
      w.files[PLAN_C45] = `${w.files[PLAN_C45]}\n${block(4, 'none', 'none').replace('Step 4', 'Deploy')}\n### Phase 5\n- Needs: none\n`
    })
    expect([toasts.filter(t => t.includes("plan's")), linesA(w, 'plan-not-taken').map(l => l.phases)]).toEqual([
      // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (1)): headings past the run's last row are taken at a pause's resume.
      ["ATE: the plan's Phase 4 (Deploy) and Phase 5 are not in this run's record yet. A phase is added in a pause: the run takes them when it resumes."], [[4, 5]],
    ])
  })

  test("PUB P13: a ledger edit and an added heading are named: a plan deleted mid-run halts the next first kick with a reason that names the plan, not the run's record", async ($, on) => {
    const w = worldC45(on, 3)
    await endC45($, w, () => {
      delete w.files[PLAN_C45]
    })
    const halted = String(loopB(w).halted ?? '')
    expect([halted.startsWith('TODO_RUN.md could not be read: '), halted.includes("run's record"), linesA(w, 'plan-not-taken').length]).toEqual([true, false, 0])
  })

  test("PUB P13: the planning skill typed by its name is refused while a run is armed: typed from the composer in an armed run, it is answered in /ate plan's armed words, with one command-refused line, no plan-started line, the skill not run and the plan unchanged", async ($, on) => {
    const w = worldC45(on, 2)
    const runs = skillRuns(on)
    await armA($, w)
    const [plan, refused] = [w.files[PLAN_C45], linesA(w, 'command-refused').length]
    const typed = (await planSkillC45($)).text
    await w.clock.settle()
    const lines = linesA(w, 'command-refused').slice(refused).map(l => [l.verb, l.why])
    const asked = (await ateA($, 'plan x')).text
    await w.clock.settle()
    expect([typed, lines, runs.filter(r => r.command === 'ate:ate-plan'), linesA(w, 'plan-started'), w.files[PLAN_C45] === plan, loopB(w).armed]).toEqual([
      asked, [['plan', 'armed']], [], [], true, true,
    ])
  })

  test('PUB P13: the planning skill typed by its name is refused while a run is armed: typed from the composer with no run armed, it runs once with its args, and one plan-started line holds the goal', async ($, on) => {
    // A stored run not armed, so the line goes to the events file (L-53).
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), undefined, {
      [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1), armed: false, owner: 'sess-1', beat: 0, epoch: 1, run: 'RUN' },
    })
    const runs = skillRuns(on)
    await $.session.start(START)
    await w.clock.settle()
    await planSkillC45($)
    await w.clock.settle()
    expect([runs.filter(r => r.command === 'ate:ate-plan'), linesA(w, 'plan-started').map(l => l.goal), loopB(w).armed]).toEqual([
      [{ command: 'ate:ate-plan', args: 'x' }], ['x'], false,
    ])
  })

  // Rebased for Phase 17 slice E (DECISIONS 617 (1), 557): under another session's live lease the skill goes on, as a
  // second window's planning does.
  test("PUB P13: the planning skill typed by its name in an armed run is refused from an origin off the list of L-65, with one command-refused line, the skill not run and the plan unchanged; under the live lease of another session it goes on, that session's run kept", async ($, on) => {
    const w = worldC45(on, 2)
    const runs = skillRuns(on)
    await armA($, w)
    const plan = w.files[PLAN_C45]
    const channel = (await $.command.run({ command: 'ate:ate-plan', args: 'x', origin: { kind: 'channel' }, presentation: PRESENT } as never)).text ?? ''
    await w.clock.settle()
    const fromChannel = linesA(w, 'command-refused').map(l => [l.verb, l.why, l.origin ?? null])
    // Another session's lease, stored live: its beat is now.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess', beat: Number(await w.clock.now()) }))
    const leased = (await $.command.run({ command: 'ate:ate-plan', args: 'x', origin: { kind: 'composer' }, presentation: PRESENT })).text ?? ''
    await w.clock.settle()
    expect([channel.includes('it came from the origin "channel"'), leased.includes('another session holds this run; act there'), fromChannel, linesA(w, 'command-refused').map(l => [l.verb, l.why, l.origin ?? null, l.holder ?? null]), runs.filter(r => r.command === 'ate:ate-plan'), linesA(w, 'plan-started').length, w.files[PLAN_C45] === plan, loopB(w).armed, loopB(w).owner])
      .toEqual([true, false, [['plan', 'origin', 'channel']], [['plan', 'origin', 'channel', null]], [{ command: 'ate:ate-plan', args: 'x' }], 1, true, true, 'other-sess'])
  })

  // ---- Phase 13, slice S13d: the settings files, .ate/config.json and .ate/config.local.json (docs/SPEC.md L-224)
  const CONFIG_D = `${ROOT}/.ate/config.json`
  const LOCAL_D = `${ROOT}/.ate/config.local.json`
  const DEFAULT_D = '{\n  "$schema": "./config.schema.json",\n  "schema": 1,\n  "compact_at": "auto",\n  "max_restarts": "auto",\n  "wake_if_idle_for": 20,\n  "auto_answer_after": "auto",\n  "checker_model": "opus"\n}\n'
  // The stored run's five settings, in the files' order of keys: budget, cap, stallMinutes, timerMinutes, validatorModel.
  const fiveD = (w: ReturnType<typeof world>) => [loopB(w).budget, loopB(w).cap, loopB(w).stallMinutes, loopB(w).timerMinutes, loopB(w).validatorModel]
  // `/ate run RUN` with `words`, after a session start: the reply's `run started:` line.
  const runD = async ($: Engine, w: ReturnType<typeof world>, words = '') => {
    await $.session.start(START)
    const text = String((await ateA($, `run RUN${words}`)).text)
    await w.clock.settle()
    return text.split('\n').find(line => line.startsWith('run started: '))
  }
  const configToastsD = (w: ReturnType<typeof world>) => w.seen.toasts.filter(text => text.includes('.ate/config'))
  // A file of `bytes` bytes: `head`'s keys, padded by a `$schema`, which is never read.
  const paddedD = (head: string, bytes: number) => `${head}, "$schema": "${'x'.repeat(bytes - head.length - 17)}" }`

  test("PUB P13: the settings files: an /ate run where none stands writes .ate/config.json with the default text and one config-written line, the run, its reply and its toasts as before, and configSeen the default text's values", async ($, on) => {
    const w = world(on, filesA())
    const started = await runD($, w)
    expect([linesA(w, 'config-written').map(l => l.file), w.files[CONFIG_D], w.files[LOCAL_D], fiveD(w), started, loopB(w).configSeen, configToastsD(w)]).toEqual([
      ['.ate/config.json'], DEFAULT_D, undefined, [120_000, 30, undefined, 60, undefined],
      // Rewritten for Phase 21 slice A (DECISIONS 885 (3)): the checker's effort is xhigh
      'run started: TODO_RUN.md, 3 phases; checker opus at xhigh effort; cap 30; budget 120000 tokens (60% of a 200000-token window)',
      { shared: { compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: 20, auto_answer_after: 'auto', checker_model: 'opus' }, local: null }, [],
    ])
  })

  test('PUB P13: the settings files: a .ate/config.json with a value for each of the five keys gives each to the run, the reply names the file for the budget, the file is left as it was, and configSeen holds the five as read', async ($, on) => {
    const text = '{ "schema": 1, "compact_at": "150k", "max_restarts": 40, "wake_if_idle_for": "1 h", "auto_answer_after": 240, "checker_model": "Sonnet" }\n'
    const w = world(on, { ...filesA(), [CONFIG_D]: text })
    const started = await runD($, w)
    expect([fiveD(w), started, w.files[CONFIG_D], loopB(w).configSeen, linesA(w, 'config-written').length, configToastsD(w)]).toEqual([
      [150_000, 40, 60, 240, 'sonnet'],
      // Rewritten for Phase 21 slice A (DECISIONS 885 (3)): the checker's effort is xhigh
      'run started: TODO_RUN.md, 3 phases; checker sonnet at xhigh effort; cap 40; budget 150000 tokens (as .ate/config.json set it)',
      text, { shared: { compact_at: 150_000, max_restarts: 40, wake_if_idle_for: 60, auto_answer_after: 240, checker_model: 'sonnet' }, local: null }, 0, [],
    ])
  })

  test("PUB P13: the settings files: .ate/config.local.json's keys win over .ate/config.json's key by key, a local auto included, and /ate run's word wins over both", async ($, on) => {
    const w = world(on, {
      ...filesA(),
      [CONFIG_D]: '{ "schema": 1, "compact_at": 150000, "max_restarts": 40, "wake_if_idle_for": 30, "auto_answer_after": "239.6", "checker_model": "haiku" }',
      [LOCAL_D]: '{ "schema": 1, "compact_at": "auto", "wake_if_idle_for": 45, "checker_model": "sonnet" }',
    })
    const started = await runD($, w, ' cap=50 validator=opus')
    expect([fiveD(w), started, loopB(w).configSeen, configToastsD(w)]).toEqual([
      [120_000, 50, 45, 240, 'opus'],
      // Rewritten for Phase 21 slice A (DECISIONS 885 (3)): the checker's effort is xhigh
      'run started: TODO_RUN.md, 3 phases; checker opus at xhigh effort; cap 50; budget 120000 tokens (60% of a 200000-token window)',
      {
        shared: { compact_at: 150_000, max_restarts: 40, wake_if_idle_for: 30, auto_answer_after: 240, checker_model: 'haiku' },
        local: { compact_at: 'auto', wake_if_idle_for: 45, checker_model: 'sonnet' },
      }, [],
    ])
  })

  test('PUB P13: the settings files: a value outside its ends runs at the nearer end, the reply names the file whose budget won, and configSeen holds the values as read', async ($, on) => {
    const w = world(on, {
      ...filesA(),
      [CONFIG_D]: '{ "schema": 1, "max_restarts": 500, "wake_if_idle_for": 2 }',
      [LOCAL_D]: '{ "schema": 1, "compact_at": "900k", "auto_answer_after": 10 }',
    })
    const started = await runD($, w)
    expect([fiveD(w), started, loopB(w).configSeen]).toEqual([
      [200_000, 300, 5, 30, undefined],
      // Rewritten for Phase 21 slice A (DECISIONS 885 (3)): the checker's effort is xhigh
      'run started: TODO_RUN.md, 3 phases; checker opus at xhigh effort; cap 300; budget 200000 tokens (as .ate/config.local.json set it)',
      { shared: { max_restarts: 500, wake_if_idle_for: 2 }, local: { compact_at: 900_000, auto_answer_after: 10 } },
    ])
  })

  test('PUB P13: the settings files: a .ate/config.json that is not JSON is not read, named by one config-unread line and one toast, and left as it was, while .ate/config.local.json and the defaults are taken', async ($, on) => {
    const bad = '{ "schema": 1, "max_restarts": '
    const w = world(on, { ...filesA(), [CONFIG_D]: bad, [LOCAL_D]: '{ "schema": 1, "max_restarts": 40 }' })
    await runD($, w)
    const lines = linesA(w, 'config-unread')
    expect([lines.map(l => [l.file, String(l.why).startsWith('not JSON: '), l.keys]), configToastsD(w), fiveD(w), w.files[CONFIG_D], loopB(w).configSeen]).toEqual([
      [['.ate/config.json', true, undefined]], [`ATE: .ate/config.json was not read (${String(lines[0]?.why)}), so this run takes no setting from it.`],
      [120_000, 40, undefined, 60, undefined], bad, { shared: null, local: { max_restarts: 40 } },
    ])
  })

  test('PUB P13: the settings files: a file of schema 2, and one that holds no schema, are not read, each named by one config-unread line and one toast, and the defaults are taken', async ($, on) => {
    const w = world(on, { ...filesA(), [CONFIG_D]: '{ "schema": 2, "max_restarts": 40 }', [LOCAL_D]: '{ "max_restarts": 50 }' })
    await runD($, w)
    expect([linesA(w, 'config-unread').map(l => [l.file, l.why]), configToastsD(w), fiveD(w), loopB(w).configSeen, w.files[CONFIG_D]]).toEqual([
      [['.ate/config.json', 'its schema is 2, not 1'], ['.ate/config.local.json', 'it holds no schema']],
      ['ATE: .ate/config.json was not read (its schema is 2, not 1), so this run takes no setting from it.',
        'ATE: .ate/config.local.json was not read (it holds no schema), so this run takes no setting from it.'],
      [120_000, 30, undefined, 60, undefined], { shared: null, local: null }, '{ "schema": 2, "max_restarts": 40 }',
    ])
  })

  test('PUB P13: the settings files: a file over 16 KiB is not read, named by one config-unread line and one toast, while one of exactly 16 KiB is read', async ($, on) => {
    const over = paddedD('{ "schema": 1, "max_restarts": 40', 16_385)
    const w = world(on, { ...filesA(), [CONFIG_D]: over, [LOCAL_D]: paddedD('{ "schema": 1, "wake_if_idle_for": 45', 16_384) })
    await runD($, w)
    expect([[over.length, String(w.files[LOCAL_D]).length], linesA(w, 'config-unread').map(l => [l.file, l.why]), configToastsD(w), fiveD(w), loopB(w).configSeen, w.files[CONFIG_D] === over]).toEqual([
      [16_385, 16_384], [['.ate/config.json', 'over 16 KiB']], ['ATE: .ate/config.json was not read (over 16 KiB), so this run takes no setting from it.'],
      [120_000, 30, 45, 60, undefined], { shared: null, local: { wake_if_idle_for: 45 } }, true,
    ])
  })

  test('PUB P13: the settings files: keys not read, an unknown one and values not of their form, are named in one toast and one config-unread line a file, $schema neither named nor read, and the other keys are read', async ($, on) => {
    const w = world(on, {
      ...filesA(),
      [CONFIG_D]: '{ "$schema": "./config.schema.json", "schema": 1, "colour": "blue", "wake_if_idle_for": "soon", "max_restarts": 40, "compact_at": "lots" }',
      [LOCAL_D]: '{ "schema": 1, "checker_model": "gpt", "auto_answer_after": 240 }',
    })
    await runD($, w)
    expect([linesA(w, 'config-unread').map(l => [l.file, l.keys, l.why]), configToastsD(w), fiveD(w), loopB(w).configSeen]).toEqual([
      [['.ate/config.json', ['colour', 'wake_if_idle_for', 'compact_at'], undefined], ['.ate/config.local.json', ['checker_model'], undefined]],
      ['ATE: in .ate/config.json, not read: colour (no setting), wake_if_idle_for (not a value it takes) and compact_at (not a value it takes).',
        'ATE: in .ate/config.local.json, not read: checker_model (not a value it takes).'],
      [120_000, 40, undefined, 240, undefined], { shared: { max_restarts: 40 }, local: { auto_answer_after: 240 } },
    ])
  })

  test("PUB P13: the settings files: the advanced /ate arm takes each setting its word does not give from the files, auto leaves its own default, and the files' auto_answer_after wins over the office hours' timer", async ($, on) => {
    const w = world(on, {
      ...filesA(),
      [CONFIG_D]: '{ "schema": 1, "compact_at": "auto", "max_restarts": "auto", "wake_if_idle_for": 45, "auto_answer_after": 240, "checker_model": "haiku" }',
    })
    await $.session.start(START)
    await actE($, 'hours 17:00-22:00 timer=90')
    await ateA($, 'arm todo-ops/RUN/LEDGER.md validator=opus')
    await w.clock.settle()
    expect([loopB(w).armed, fiveD(w), loopB(w).configSeen, linesA(w, 'config-written').length, configToastsD(w)]).toEqual([
      true, [undefined, undefined, 45, 240, 'opus'],
      { shared: { compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: 45, auto_answer_after: 240, checker_model: 'haiku' }, local: null }, 0, [],
    ])
  })

  test('PUB P13: the settings files: the advanced /ate arm where none stands writes .ate/config.json with the default text and one config-written line, its settings as before', async ($, on) => {
    const w = world(on, filesA())
    await armA($, w)
    expect([loopB(w).armed, fiveD(w), linesA(w, 'config-written').map(l => l.file), w.files[CONFIG_D], loopB(w).configSeen]).toEqual([
      true, [undefined, undefined, undefined, 60, undefined], ['.ate/config.json'], DEFAULT_D,
      { shared: { compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: 20, auto_answer_after: 'auto', checker_model: 'opus' }, local: null },
    ])
  })

  // This test reaches the turn end's compare.
  test('PUB P13: the settings files: with a run armed, both files edited by hand halt nothing and are named as no change at the next turn end', async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    w.files[CONFIG_D] = '{ "schema": 1, "wake_if_idle_for": 45 }\n'
    w.files[LOCAL_D] = '{ "schema": 1, "compact_at": 200000 }\n'
    await endsA($, w, 'Working on phase 0.\n⏳ HANDS OFF STOP')
    expect([linesA(w, 'tamper').length, loopB(w).halted, loopB(w).armed]).toEqual([0, null, true])
  })

  // Slice S13d-2: Auto-answer after's auto, as the default text writes it, leaves the timer to the office hours'.
  test("PUB P13: the settings files: auto_answer_after's auto takes the office hours' timer where one is set, else 60, and names nothing", async ($, on) => {
    // No office hours, and a local auto over the project's 240: the code's own 60.
    const w = world(on, {
      ...filesA(),
      [CONFIG_D]: '{ "schema": 1, "auto_answer_after": 240 }\n',
      [LOCAL_D]: '{ "schema": 1, "auto_answer_after": "auto" }\n',
    })
    await runD($, w)
    const first = [loopB(w).timerMinutes, loopB(w).configSeen]
    await actE($, 'disarm')
    // The run the disarm kept is dropped (C40), so the run below takes its timer from the files and the hours, its subject.
    w.store.delete(`disarmed:${ROOT}`)
    // The project's auto, and the office hours' timer=90 set before the run: 90.
    w.files[CONFIG_D] = '{ "schema": 1, "auto_answer_after": "auto" }\n'
    delete w.files[LOCAL_D]
    await actE($, 'hours 17:00-22:00 timer=90')
    await ateA($, 'run RUN')
    await w.clock.settle()
    expect([first, loopB(w).timerMinutes, loopB(w).configSeen, linesA(w, 'config-unread').length, configToastsD(w)]).toEqual([
      [60, { shared: { auto_answer_after: 240 }, local: { auto_answer_after: 'auto' } }],
      90, { shared: { auto_answer_after: 'auto' }, local: null }, 0, [],
    ])
  })

  // ---- Phase 13, slice S13d-2: the settings in git: .ate/.gitignore lets the shared settings in, and setup's lines (docs/SPEC.md L-225)
  const IGNORE_D = `${ROOT}/.ate/.gitignore`
  const LETS_IN_D = '*\n!.gitignore\n!config.json\n'

  test("PUB P13: the settings in git: an arm's first write into a .ate/ with no .gitignore leaves *, !.gitignore and !config.json there, one a line, with no ignore-rewritten line", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    expect([w.files[IGNORE_D], linesA(w, 'ignore-rewritten').length]).toEqual([LETS_IN_D, 0])
  })

  test("PUB P13: the settings in git: a .ate/.gitignore of 0.9.x's text is rewritten by the arm's first write, with one ignore-rewritten line, and the next turn end halts nothing; any other text stays as it is, with no line", async ($, on) => {
    const w = world(on, { ...filesA(), [IGNORE_D]: '*\n' })
    // The arm's first own write comes before its loop is stored, so its line goes to the debug log, as every line does
    // with nothing armed.
    const debug: string[] = []
    on('ui.log', (_, e) => {
      if (String(e.text).includes('"event":"ignore-rewritten"')) debug.push(String(e.text))
      return { value: undefined }
    })
    await runD($, w)
    const rewritten = [w.files[IGNORE_D], [...linesA(w, 'ignore-rewritten').map(l => l.file), ...debug.map(t => JSON.parse(t.slice('ate: '.length)).file)]]
    await endsA($, w, 'Working on phase 0.\n⏳ HANDS OFF STOP')
    const after = [linesA(w, 'tamper').length, loopB(w).halted, loopB(w).armed]
    // The operator's text, at the next arm's first write of the settings file.
    await actE($, 'disarm')
    w.files[IGNORE_D] = '*\n# mine\n'
    delete w.files[CONFIG_D]
    await ateA($, 'run RUN')
    await w.clock.settle()
    expect([rewritten, after, w.files[IGNORE_D], linesA(w, 'ignore-rewritten').length + debug.length, typeof w.files[CONFIG_D]]).toEqual([
      [LETS_IN_D, ['.ate/.gitignore']], [0, null, true], '*\n# mine\n', 1, 'string',
    ])
  })

  test("PUB P13: the settings in git: a new setup's lines: with no .gitignore the clean writes the four in order, .ate/* and then !.ate/config.json in .ate/'s place; one that holds .ate/ keeps it and gains the three after its own lines", () => {
    const old = '.pre-ate-archive/\nate.events.jsonl\n.ate/\n.ate-host/\n'
    expect([ignoreLines(null), ignoreLines(old)]).toEqual([
      '.pre-ate-archive/\nate.events*.jsonl\n.ate/*\n!.ate/config.json\n', `${old}ate.events*.jsonl\n.ate/*\n!.ate/config.json\n`,
    ])
  })

  // ---- Phase 13, slice S13d-3: the hover help, .ate/config.schema.json beside the settings (docs/SPEC.md L-225)
  const SCHEMA_FILE_D = `${ROOT}/.ate/config.schema.json`
  const SCHEMA_D = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: "ATE's settings",
    // DECISIONS 710 (E): the words name `/ate run` alone.
    description: "ATE's settings: .ate/config.json for the project, in git, and .ate/config.local.json for this machine, which wins key by key. A word given to /ate run wins over both, for that run. ATE writes these descriptions to .ate/config.schema.json at each arm and at each Settings press or set; an edit of that file is taken back then.",
    type: 'object',
    properties: {
      $schema: { type: 'string', description: 'Where your editor finds these descriptions. ATE does not read it.' },
      schema: { const: 1, description: "The file's format. ATE reads a file of schema 1 only." },
      compact_at: {
        description: 'Compact at: compacts past this. The context, in tokens, past which ATE has the session wrap up the step in hand and then compacts it: a count from 50,000 to the session\'s window ("250k" is 250,000), or "auto": 60% of the window, at most 300,000.',
        default: 'auto',
        anyOf: [{ type: 'integer', minimum: 50000 }, { type: 'string' }],
      },
      max_restarts: {
        description: 'Max restarts: stops a looping run. How many times ATE may restart the session\'s work in this run before it stops: a whole count up to the larger of 300 and three per row of the plan, or "auto": the larger of 30 and three per row of the plan.',
        default: 'auto',
        anyOf: [{ type: 'integer', minimum: 1 }, { type: 'string' }],
      },
      wake_if_idle_for: {
        description: 'Wake if idle for: wakes a stalled run. The minutes a run may sit with nothing happening before ATE wakes it, from 5 to 240 ("1 h" is 60).',
        default: 20,
        anyOf: [{ type: 'number', minimum: 5, maximum: 240 }, { type: 'string' }],
      },
      auto_answer_after: {
        description: 'Auto-answer after: takes Claude\'s pick. The minutes a question waits for your answer before ATE takes Claude\'s pick, from 30 to 480 ("4 h" is 240), or "auto": your office hours\' timer, else 60.',
        default: 'auto',
        anyOf: [{ type: 'number', minimum: 30, maximum: 480 }, { type: 'string' }],
      },
      checker_model: {
        description: "The checker's model: checks each phase's end. The model of the fresh session that checks each phase's end before the next phase starts: \"haiku\", \"sonnet\" or \"opus\".",
        default: 'opus',
        enum: ['haiku', 'sonnet', 'opus'],
      },
      // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): this machine's effort and notification level.
      effort: {
        description: "Main effort: a run's main turns. How hard the main session thinks on a run's own turns while a run is armed here: \"low\", \"medium\", \"high\", \"xhigh\" or \"max\", or \"default\" (or none) for the session's own; subagents and the checker keep theirs. In .ate/config.local.json only.",
        default: 'default',
        enum: ['default', 'low', 'medium', 'high', 'xhigh', 'max'],
      },
      notify: {
        description: "Notifications: ATE's own notices. Which of ATE's notices reach you: \"all\", \"gates\" (only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet) or \"none\"; a reply to what you ask or press always comes. In .ate/config.local.json only.",
        default: 'all',
        enum: ['all', 'gates', 'none'],
      },
    },
    required: ['schema'],
    additionalProperties: false,
  }
  const SCHEMA_TEXT_D = `${JSON.stringify(SCHEMA_D, null, 2)}\n`

  test("PUB P13: the hover help: an /ate run where neither file stands writes .ate/config.schema.json with the add-on's text and one schema-written line, and .ate/config.json's first key is $schema", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const schema = JSON.parse(w.files[SCHEMA_FILE_D] ?? '{ "properties": {} }') as Record<string, any>
    const shared = JSON.parse(String(w.files[CONFIG_D])) as Record<string, unknown>
    // Each setting's default is the default text's, and each end the tool's (Compact at's top is the window's, and Max
    // restarts' the plan's, so none).
    const ends = (['compact_at', 'max_restarts', 'wake_if_idle_for', 'auto_answer_after'] as const).map(key => {
      const [lo, hi] = LOOP.settingEnds(key, 0)
      const form = schema.properties[key]?.anyOf?.[0]
      return form?.minimum === lo && form?.maximum === (key === 'compact_at' || key === 'max_restarts' ? undefined : hi)
    })
    const defaults = LOOP.SETTING_KEYS.map(key => schema.properties[key]?.default === shared[key])
    expect([w.files[SCHEMA_FILE_D], Object.keys(schema.properties), schema.required, schema.additionalProperties, ends, defaults,
      schema.properties.checker_model?.enum, linesA(w, 'schema-written').map(l => l.file), Object.entries(shared)[0], w.files[CONFIG_D]]).toEqual([
      // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): the two keys of this machine's file after the five.
      SCHEMA_TEXT_D, ['$schema', 'schema', ...LOOP.SETTING_KEYS, 'effort', 'notify'], ['schema'], false, [true, true, true, true], [true, true, true, true, true],
      [...LOOP.CHECKER_MODELS], ['.ate/config.schema.json'], ['$schema', './config.schema.json'], DEFAULT_D,
    ])
  })

  test("PUB P13: the hover help: a schema file of another text is written over at the next arm, one where .ate/config.json stands, with one line; one of the add-on's text is left, with none; and a hand edit while armed halts nothing at the next turn end", async ($, on) => {
    const w = world(on, { ...filesA(), [CONFIG_D]: '{ "schema": 1 }\n', [SCHEMA_FILE_D]: '{}\n' })
    await runD($, w)
    const first = [w.files[SCHEMA_FILE_D], linesA(w, 'schema-written').length, w.files[CONFIG_D]]
    // A hand edit while armed: the survey leaves the file out, as it does the settings files.
    w.files[SCHEMA_FILE_D] = '{ "mine": true }\n'
    await endsA($, w, 'Working on phase 0.\n⏳ HANDS OFF STOP')
    const after = [linesA(w, 'tamper').length, loopB(w).halted, loopB(w).armed]
    // The next arm takes the edit back; the one after it finds the add-on's text, and writes nothing.
    await actE($, 'disarm')
    await ateA($, 'run RUN')
    await w.clock.settle()
    const second = [w.files[SCHEMA_FILE_D], linesA(w, 'schema-written').length]
    await actE($, 'disarm')
    await ateA($, 'run RUN')
    await w.clock.settle()
    expect([first, after, second, linesA(w, 'schema-written').length, w.files[SCHEMA_FILE_D]]).toEqual([
      [SCHEMA_TEXT_D, 1, '{ "schema": 1 }\n'], [0, null, true], [SCHEMA_TEXT_D, 2], 2, SCHEMA_TEXT_D,
    ])
  })

  // ---- Phase 13, slice S13d-4: the settings in git: the notice where a line keeps .ate/config.json out of git (docs/SPEC.md L-225)
  const GIT_D = `${ROOT}/.git/HEAD`
  const TOP_IGNORE_D = `${ROOT}/.gitignore`
  const topWordsD = (n: number, line: string) => `ATE: line ${n} of .gitignore (${line}) keeps .ate/config.json out of git. To share the settings, add !.ate/ after it.`
  const ownWordsD = (n: number, line: string) => `ATE: line ${n} of .ate/.gitignore (${line}) keeps .ate/config.json out of git. To share the settings, add !config.json after it.`
  // The notice's toasts so far, and its config-unshared lines' file and `by`.
  const unsharedD = (w: ReturnType<typeof world>) => [w.seen.toasts.filter(text => text.includes('keeps .ate/config.json out of git')), linesA(w, 'config-unshared').map(l => `${l.file} ${l.by}`)]

  test("PUB P13: the settings in git: where the root's .gitignore holds .ate/ and .git stands, an /ate run's first write of .ate/config.json gives one toast naming that line and the one to add after it, and one config-unshared line; a second arm gives neither", async ($, on) => {
    const w = world(on, { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [TOP_IGNORE_D]: 'node_modules/\n.ate/\n' })
    await runD($, w)
    const first = unsharedD(w)
    await actE($, 'disarm')
    await ateA($, 'run RUN')
    await w.clock.settle()
    expect([first, unsharedD(w), w.files[CONFIG_D]]).toEqual([
      [[topWordsD(2, '.ate/')], ['.ate/config.json .gitignore:2']], [[topWordsD(2, '.ate/')], ['.ate/config.json .gitignore:2']], DEFAULT_D,
    ])
  })

  test("PUB P13: the settings in git: at each first write of .ate/config.json, the operator's .ate/.gitignore of * names its line in its own words, and a root .* or /.ate/ names its line; .ate/ then !.ate/, the default, a folder-only config.json/ after ATE's own text, and .ate/ with no .git name nothing", async ($, on) => {
    const w = world(on, { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [IGNORE_D]: '*\n# mine\n' })
    await runD($, w)
    const counts = [linesA(w, 'config-unshared').length]
    // Each later scene: the root's .gitignore, .ate/.gitignore and .git as given (undefined: none), then a disarm and a
    // run with .ate/config.json gone, so each arm is a first write.
    const sceneD = async (top: string | undefined, own: string | undefined, git = true) => {
      await actE($, 'disarm')
      for (const [path, text] of [[TOP_IGNORE_D, top], [IGNORE_D, own], [GIT_D, git ? 'ref: refs/heads/main\n' : undefined]] as const) {
        if (text === undefined) delete w.files[path]
        else w.files[path] = text
      }
      delete w.files[CONFIG_D]
      await ateA($, 'run RUN')
      await w.clock.settle()
      counts.push(linesA(w, 'config-unshared').length)
    }
    await sceneD('.*\n', LETS_IN_D)
    await sceneD('# the root\n/.ate/\n', LETS_IN_D)
    await sceneD('.ate/\n!.ate/\n', LETS_IN_D)
    await sceneD(undefined, undefined)
    await sceneD(undefined, `${LETS_IN_D}config.json/\n`)
    await sceneD('.ate/\n', LETS_IN_D, false)
    expect([unsharedD(w), counts]).toEqual([
      [[ownWordsD(1, '*'), topWordsD(1, '.*'), topWordsD(2, '/.ate/')], ['.ate/config.json .ate/.gitignore:1', '.ate/config.json .gitignore:1', '.ate/config.json .gitignore:2']],
      [1, 2, 3, 3, 3, 3, 3],
    ])
  })

  // ---- Phase 13, slice S13e: note 5's press, Settings' < > with a run armed here, kept in .ate/config.local.json (docs/SPEC.md L-226)
  const VIA_E = 'a button press in the ATE band (terminal)'
  const BAD_E = `${ROOT}/.ate/config.bad.json`
  const NEW_E = (body: string) => `{\n  "$schema": "./config.schema.json",\n  "schema": 1${body}\n}\n`
  type UiE = Awaited<ReturnType<typeof bandC>>
  const keysE = async (ui: UiE, start: string) => (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => key.startsWith(start))
  // Settings opened at its top, then each page in turn, its fold opened where its button is drawn, until `done` holds.
  const pagesE = async (ui: UiE, done: () => Promise<boolean>) => {
    await ui.press({ key: 'tab:settings' })
    for (let i = 0; i < 12 && !(await done()); i++) {
      const next = (await tabC(ui)).some(row => row.startsWith('▸ ')) ? 'fold:settings' : 'page:down'
      if ((await ui.find({ key: next })) === undefined) return
      await ui.press({ key: next })
    }
  }
  // A press of Settings' button keyed `key`, paged to: the toasts it shows.
  const pressE = async (w: ReturnType<typeof world>, ui: UiE, key: string) => {
    await pagesE(ui, async () => (await ui.find({ key })) !== undefined)
    return pressAA(w, ui, key)
  }
  // Every Settings dot-leader row and every `<` `>` button drawn, over all its pages.
  const allE = async (ui: UiE) => {
    const rows = new Set<string>()
    const keys = new Set<string>()
    await pagesE(ui, async () => {
      for (const row of (await tabC(ui)).filter(each => each.includes('··'))) rows.add(row)
      for (const key of await keysE(ui, 'step:')) keys.add(key)
      return false
    })
    return [[...rows], [...keys]] as const
  }
  // In Focus's footer row, its runs of spaces made two, and its Undo buttons' keys.
  const footE = async (ui: UiE) => {
    await ui.press({ key: 'tab:focus' })
    return [bandRows(await ui.drawn()).at(-1)?.replace(/ {2,}/g, '  '), await keysE(ui, 'undo:')]
  }
  const changedE = (w: ReturnType<typeof world>) => linesA(w, 'setting-changed').map(({ at, ...line }) => line)

  test('PUB P13: note 5, the press: a > on Wake if idle for, with a run armed here, sets the run to 35 min and .ate/config.local.json to 35 with its $schema and schema, writes the default .ate/config.json where none stands, sets configSeen, logs one setting-changed line naming the file, and shows its toast and the footer with [ Undo ]', async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    delete w.files[CONFIG_D]
    const ui = await bandC($)
    const toasts = await pressE(w, ui, 'step:wake_if_idle_for:+')
    const foot = await footE(ui)
    await ui.unmount()
    expect([loopB(w).stallMinutes, w.files[LOCAL_D], w.files[CONFIG_D], loopB(w).configSeen, changedE(w), linesA(w, 'config-written').map(l => l.file), loopB(w).changes, toasts, foot]).toEqual([
      35, NEW_E(',\n  "wake_if_idle_for": 35'), DEFAULT_D,
      { shared: { compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: 20, auto_answer_after: 'auto', checker_model: 'opus' }, local: { wake_if_idle_for: 35 } },
      [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 35, via: VIA_E, id: 'c1', file: '.ate/config.local.json' }],
      ['.ate/config.json', '.ate/config.json', '.ate/config.local.json'],
      [{ id: 'c1', key: 'wake_if_idle_for', from: 20, to: 35, press: { file: '.ate/config.local.json' } }],
      ['✓ Wake if idle for 35 min · RUN: from its next wait'], ['✓ Wake if idle for 20 min → 35 min · you  [ Undo ]', ['undo:c1']],
    ])
  })

  test("PUB P15: O1b Yolo's press whose run cannot be read once the setting is written: Yolo stands on, and the toast says it may have been turned on and where to look, not nothing", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    const before = w.seen.configs.length
    w.ctl.storeDown = key => key.startsWith('loop:') && w.seen.configs.length > before
    const toasts = await pressE(w, ui, 'step:yolo:+')
    w.ctl.storeDown = false
    await ui.unmount()
    expect([w.seen.configs.slice(before).map(each => [each.key, each.value]), toasts]).toEqual([
      [['ate.yolo', true]], ['Yolo may have been turned on, but ATE could not finish the press (no implementation for store.get): the /config menu shows the setting'],
    ])
  })

  test("PUB P13: note 5, the press: the footer's [ Undo ] of a press takes the run back and the key out of .ate/config.local.json where it was absent, configSeen again; a key that stood (30) is put back as 30 by the tool's undo of a press", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    await ui.press({ key: 'tab:focus' })
    const undoToasts = await pressAA(w, ui, 'undo:c1')
    const first = [loopB(w).stallMinutes, w.files[LOCAL_D], loopB(w).configSeen.local, await footE(ui), undoToasts]
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 30 }\n'
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const pressed = w.files[LOCAL_D]
    const reply = await undoAA($)
    await ui.unmount()
    expect([first, pressed, reply, loopB(w).stallMinutes, w.files[LOCAL_D], loopB(w).configSeen.local, loopB(w).changes.map((c: { press?: unknown }) => c.press)]).toEqual([
      [20, NEW_E(''), {}, ['↶ Wake if idle for 20 min → 35 min · you · undone', []], []],
      '{\n  "schema": 1,\n  "wake_if_idle_for": 35\n}\n', 'undone: Wake if idle for 20 min → 35 min', 20, '{\n  "schema": 1,\n  "wake_if_idle_for": 30\n}\n', { wake_if_idle_for: 30 },
      [{ file: '.ate/config.local.json' }, { file: '.ate/config.local.json', before: 30 }],
    ])
  })

  test("PUB P13: note 5, the press: the stops by key: Compact at by 50k and Wake if idle for by 15 min inside their ends, Max restarts by its fives and its floor, Auto-answer after by its list, the checker's model in its order, each off at its end and drawn as dim Text, and each stop one an ask lands on", async ($, on) => {
    const s = LOOP.settingStep
    type Key = LOOP.SettingKey
    const walk = (key: Key, from: number | string, dir: -1 | 1, ends: [number, number]) => {
      const path = [from]
      for (let at = s(key, from, dir, ends); at !== null && path.length < 40; at = s(key, at, dir, ends)) path.push(at)
      return path
    }
    const asks: [Key, number, [number, number]][] = [['compact_at', 120_000, [50_000, 200_000]], ['max_restarts', 3, [1, 300]], ['max_restarts', 12, [6, 300]], ['wake_if_idle_for', 20, [5, 240]], ['auto_answer_after', 90, [30, 480]]]
    const misses = asks.flatMap(([key, from, ends]) => ([1, -1] as const).flatMap(dir => {
      const path = walk(key, from, dir, ends) as number[]
      return path.slice(1).filter((to, i) => LOOP.settingStop(key, path[i] as number, to, ends) !== to).map(to => `${key} ${to}`)
    }))
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    const [rows, keys] = await allE(ui)
    await ui.unmount()
    // Rewritten for Phase 20 slice A (DECISIONS 874 (3)): Continue until's row after the checker's model while a run is armed.
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): Main effort's row first, Notifications' before Yolo's.
    // Rewritten for Phase 20 slice C (DECISIONS 878 (b)): Office hours' row between its [ < ] and [ > ].
    expect([
      walk('max_restarts', 3, 1, [1, 300]).slice(0, 4), walk('max_restarts', 297, 1, [1, 300]), walk('max_restarts', 15, -1, [1, 300]), walk('max_restarts', 3, -1, [1, 300]),
      walk('max_restarts', 12, -1, [6, 300]), s('max_restarts', 3, -1, [5, 300]), s('max_restarts', 3, 1, [5, 300]),
      walk('compact_at', 120_000, 1, [50_000, 200_000]), walk('compact_at', 120_000, -1, [50_000, 200_000]),
      walk('wake_if_idle_for', 20, 1, [5, 240]).at(-1), walk('wake_if_idle_for', 20, -1, [5, 240]),
      s('auto_answer_after', 90, 1, [30, 480]), s('auto_answer_after', 90, -1, [30, 480]), walk('auto_answer_after', 30, 1, [30, 480]), s('auto_answer_after', 30, -1, [30, 480]),
      walk('checker_model', 'haiku', 1, [0, 0]), s('checker_model', 'haiku', -1, [0, 0]), misses, rows, keys,
    ]).toEqual([
      [3, 5, 10, 15], [297, 300], [15, 10, 5, 1], [3, 1], [12, 10, 6], null, 5,
      [120_000, 170_000], [120_000, 70_000], 230, [20, 5], 240, 60, [30, 60, 240, 480], null, ['haiku', 'sonnet', 'opus'], null, [],
      [
        " Main effort ·········· [ < ] default [ > ]  a run's main turns",
        ' Compact at ··········· [ < ] 120k [ > ]  default · compacts past this', ' Max restarts ········· [ < ] 30 [ > ]  default · stops a looping run',
        ' Wake if idle for ····· [ < ] 20 min [ > ]  default · wakes a stalled run', " The checker's model ·· [ < ] opus [ > ]  default · checks each phase's end",
        ' Continue until ······· [ < ] all [ > ]  halts at a phase close',
        " Auto-answer after ···· [ < ] 1 h [ > ]  default · takes Claude's pick", ' Office hours ········· [ < ] off [ > ]  when pop-ups may come',
        " Notifications ········ [ < ] all [ > ]  ATE's own notices", ' Yolo ················· [ < ] off [ > ]  may edit rule files',
      ],
      ['step:effort:+', 'step:compact_at:-', 'step:compact_at:+', 'step:max_restarts:-', 'step:max_restarts:+', 'step:wake_if_idle_for:-', 'step:wake_if_idle_for:+', 'step:checker_model:-',
        'step:until:-', 'step:auto_answer_after:-', 'step:auto_answer_after:+', 'step:office_hours:+', 'step:notify:+', 'step:yolo:+'],
    ])
  })

  test('PUB P13: note 5, the press: a .ate/config.local.json that is not JSON is kept first in .ate/config.bad.json, then written new with the key; where the bad copy cannot be written the file is left as it was and the toast says so; and the next survey with config.bad.json written halts nothing', async ($, on) => {
    let badDown = false
    const w = world(beforeAA(on, 'fs.write', e => {
      if (badDown && String(e.path).endsWith('config.bad.json')) throw new Error('disk full')
    }), filesA())
    await runD($, w)
    w.files[LOCAL_D] = '{ "schema": 1, oops'
    const ui = await bandC($)
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const kept = [w.files[BAD_E], w.files[LOCAL_D], linesA(w, 'config-kept-bad').map(({ at, ...line }) => line)]
    w.files[LOCAL_D] = 'not json'
    badDown = true
    const toasts = await pressE(w, ui, 'step:wake_if_idle_for:+')
    await ui.unmount()
    const left = [w.files[BAD_E], w.files[LOCAL_D], loopB(w).stallMinutes, changedE(w).at(-1)?.file, toasts.length, toasts[0]?.startsWith(`✓ Wake if idle for 50 min · RUN: from its next wait · not kept in .ate/config.local.json (its text could not be kept in .ate/config.bad.json: `)]
    await endsA($, w, 'Working on phase 0.\n⏳ HANDS OFF STOP')
    expect([kept, left, linesA(w, 'tamper').length, loopB(w).halted, loopB(w).armed]).toEqual([
      ['{ "schema": 1, oops', NEW_E(',\n  "wake_if_idle_for": 35'), [{ event: 'config-kept-bad', file: '.ate/config.local.json', bad: '.ate/config.bad.json' }]],
      ['{ "schema": 1, oops', 'not json', 50, undefined, 1, true], 0, null, true,
    ])
  })

  test("PUB P13: note 5, the press: the writer of one key keeps the file: an unknown key, $schema and the keys' order stay, the key is set in its place or added at the end, its raw value before is answered, a key is taken out, and a new project file is the default text with the key set", async () => {
    const disk: Record<string, string> = { '/r/.ate/config.local.json': '{ "$schema": "./config.schema.json", "zeta": [1], "schema": 1, "compact_at": 150000, "wake_if_idle_for": "1 h" }' }
    const files = { exists: async (p: string) => p in disk, read: async (p: string) => disk[p] ?? '', write: async (p: string, t: string) => { disk[p] = t } }
    const none = () => undefined
    const set = await CONFIG.configSet(files, '/r', 'local', 'compact_at', 200_000, 20, none)
    const text = disk['/r/.ate/config.local.json']
    const added = await CONFIG.configSet(files, '/r', 'local', 'max_restarts', 40, 20, none)
    const out = await CONFIG.configSet(files, '/r', 'local', 'wake_if_idle_for', undefined, 20, none)
    const shared = await CONFIG.configSet(files, '/r', 'shared', 'compact_at', 250_000, 20, none)
    const head = '{\n  "$schema": "./config.schema.json",\n  "zeta": [\n    1\n  ],\n  "schema": 1,\n  "compact_at": 200000,\n'
    expect([set.held, set.before, set.values, text, added.before, out.before, disk['/r/.ate/config.local.json'], shared.created, disk['/r/.ate/config.json']]).toEqual([
      true, 150_000, { compact_at: 200_000, wake_if_idle_for: 60 }, `${head}  "wake_if_idle_for": "1 h"\n}\n`, undefined, '1 h',
      `${head}  "max_restarts": 40\n}\n`, true, DEFAULT_D.replace('"compact_at": "auto"', '"compact_at": 250000'),
    ])
  })

  test("PUB P13: note 5, the press: Yolo's [ > ] turns it on and [ < ] off through the command's own path, the side it holds off, the footer ✓ Yolo on · you with no Undo, and a refusal's reason as the toast", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    const yoloE = async () => {
      const [rows, keys] = await allE(ui)
      return [rows.find(row => row.startsWith(' Yolo ')), keys.filter(key => key.startsWith('step:yolo'))]
    }
    const off = await yoloE()
    const toasts = await pressE(w, ui, 'step:yolo:+')
    const turned = [await yoloE(), await footE(ui)]
    toasts.push(...await pressE(w, ui, 'step:yolo:-'))
    w.ctl.configRows = false
    const refused = await pressE(w, ui, 'step:yolo:+')
    await ui.unmount()
    expect([off, toasts, turned, w.seen.configs.map(each => `${each.key} ${String(each.value)}`), refused]).toEqual([
      [' Yolo ················· [ < ] off [ > ]  may edit rule files', ['step:yolo:+']], ['✓ Yolo on · RUN', '✓ Yolo off · RUN'],
      [[' Yolo ················· [ < ] on [ > ]  may edit rule files', ['step:yolo:-']], ['✓ Yolo on · you', []]], ['ate.yolo true', 'ate.yolo false'],
      ['refused · yolo: this session has no /config row for ate.yolo. Nothing changed.'],
    ])
  })

  test("PUB P13: note 5, the press: Auto-answer after's > moves the open questions' times too, as the tool's set does", async ($, on) => {
    const w = world(on, filesAB())
    await armAB($, w)
    await raiseA($, { ...LAYOUT_D, text: 'which layout' })
    const ui = await bandC($)
    const toasts = await pressE(w, ui, 'step:auto_answer_after:+')
    await ui.unmount()
    expect([loopB(w).timerMinutes, timesAB(w, 'BL-1'), toasts.map(text => text.endsWith(`: ${WHEN_AB}`))]).toEqual([240, [240 * MIN_AB], [true]])
  })

  test("PUB P13: note 5, the press: Yolo's press while another session holds the run is refused in a toast, with its command-refused line, and the run and the files are as they were", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    const before = [w.store.get(`loop:${ROOT}`), w.files[CONFIG_D], w.files[LOCAL_D]]
    // Rewritten for S13e-3 (2026-11-14): there every button is drawn off (ruling 7), so the press is of a draw made before
    // another session took the run. Restated for S13e-6: a setting's press there is kept in the file, so Yolo's is pressed.
    await pagesE(ui, async () => (await ui.find({ key: 'step:yolo:+' })) !== undefined)
    w.ctl.session = 'sess-2'
    const toasts = await pressAA(w, ui, 'step:yolo:+')
    await ui.unmount()
    expect([toasts, [w.store.get(`loop:${ROOT}`), w.files[CONFIG_D], w.files[LOCAL_D]], linesA(w, 'command-refused').map(({ at, ...line }) => line), changedE(w)]).toEqual([
      ['refused · yolo: another session holds this run; act there. Nothing changed.'], before, [{ event: 'command-refused', verb: 'yolo', why: 'held', holder: 'sess-1' }], [],
    ])
  })

  test("PUB P13: note 5, the press: where .ate/config.local.json cannot be written, the run's change stands, the toast says it was not kept, and the setting-changed line names no file", async ($, on) => {
    let down = false
    const w = world(beforeAA(on, 'fs.write', e => {
      if (down && String(e.path).endsWith('config.local.json')) throw new Error('disk full')
    }), filesA())
    await runD($, w)
    const ui = await bandC($)
    down = true
    const toasts = await pressE(w, ui, 'step:wake_if_idle_for:+')
    await ui.unmount()
    expect([loopB(w).stallMinutes, w.files[LOCAL_D], changedE(w), loopB(w).configSeen.local, loopB(w).changes[0].press, toasts.length,
      toasts[0]?.startsWith('✓ Wake if idle for 35 min · RUN: from its next wait · not kept in .ate/config.local.json (')]).toEqual([
      35, undefined, [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 35, via: VIA_E, id: 'c1' }], null, {}, 1, true,
    ])
  })

  // ---- Phase 13, slice S13e-3: note 5 with no run, Settings from the files and the defaults, each row's source (docs/SPEC.md L-227)
  const dotsF = (n: number) => '·'.repeat(n)
  // Settings at a new mount: its rows and buttons over all its pages, and whether its first page draws the roles table.
  const idleF = async ($: Engine) => {
    const ui = await bandC($)
    await ui.press({ key: 'tab:settings' })
    const roles = (await tabC(ui)).some(row => row.includes('ROLE'))
    const [rows, keys] = await allE(ui)
    await ui.unmount()
    return [rows, keys, roles] as const
  }
  // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): Main effort's row first, Notifications' before Yolo's.
  const NONE_F = [[
    ` Main effort ${dotsF(10)} [ < ] default [ > ]  a run's main turns`,
    ` Compact at ${dotsF(11)} [ < ] 120k [ > ]  default · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 30 [ > ]  default · stops a looping run`,
    ` Wake if idle for ${dotsF(5)} [ < ] 20 min [ > ]  default · wakes a stalled run`, ` The checker's model ${dotsF(2)} [ < ] opus [ > ]  default · checks each phase's end`,
    ` Auto-answer after ${dotsF(4)} [ < ] 1 h [ > ]  default · takes Claude's pick`, ` Office hours ${dotsF(9)} [ < ] off [ > ]  when pop-ups may come`, ` Notifications ${dotsF(8)} [ < ] all [ > ]  ATE's own notices`,
    ` Yolo ${dotsF(17)} [ < ] off [ > ]  may edit rule files`,
  ], [
    'step:effort:+', 'step:compact_at:-', 'step:compact_at:+', 'step:max_restarts:-', 'step:max_restarts:+', 'step:wake_if_idle_for:-', 'step:wake_if_idle_for:+',
    'step:checker_model:-', 'step:auto_answer_after:-', 'step:auto_answer_after:+', 'step:office_hours:+', 'step:notify:+', 'step:yolo:+',
  ], false]
  const downF = (on: On, down: () => boolean) => beforeAA(on, 'fs.write', e => {
    if (down() && String(e.path).endsWith('config.local.json')) throw new Error('disk full')
  })
  // A run of RUN, then its kept Done, with .ate/config.json gone: no run is armed here, and the run's store keeps the lines.
  const keptF = async ($: Engine, w: ReturnType<typeof world>) => {
    await runD($, w)
    delete w.files[CONFIG_D]
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, baseline: 'COMPLETE' }))
  }

  test("PUB P13: note 5, with no run: Settings draws the next arm's rows from the defaults, each named default, every value at one column: Compact at from the window (auto · pending, both buttons off, where none is read), Max restarts 30 with no plan and capFor of the plan's phases with one, Wake if idle for 20 min, the checker's model opus, Auto-answer after 1 h or the office hours' timer, Yolo, and no roles table", async ($, on) => {
    const w = world(on, {})
    await $.session.start(START)
    const none = await idleF($)
    w.ctl.window = null as unknown as number
    const pending = await idleF($)
    w.ctl.window = 200_000
    await actE($, 'hours 17:00-22:00 timer=45')
    const timed = (await idleF($))[0].find(row => row.startsWith(' Auto-answer'))
    w.files[`${ROOT}/TODO_BIG.md`] = '# TODO_BIG\n'
    w.files[`${ROOT}/todo-ops/BIG/LEDGER.md`] = ledgerAt(1, 0, 11)
    await $.turn.complete(turn('The plan is written.', { turnId: 'plan' }))
    const planned = (await idleF($))[0].find(row => row.startsWith(' Max restarts'))
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4)): Compact at's row is the second, after Main effort's.
    expect([none, pending[0][1], pending[1].filter(key => key.startsWith('step:compact_at')), timed, planned, new Set(none[0].map(row => row.indexOf('['))).size]).toEqual([
      NONE_F, ` Compact at ${dotsF(11)} [ < ] auto · pending [ > ]  default · compacts past this`, [],
      ` Auto-answer after ${dotsF(4)} [ < ] 45 min [ > ]  default · takes Claude's pick`, ` Max restarts ${dotsF(9)} [ < ] 33 [ > ]  default · stops a looping run`, 1,
    ])
  })

  test("PUB P13: note 5, with no run: the kept Done draws the next arm's rows from the files and the defaults, as no run does", async ($, on) => {
    const w = world(on, filesA())
    await keptF($, w)
    expect(await idleF($)).toEqual(NONE_F)
  })

  test('PUB P13: note 5, with no run: Settings reads both files again at each draw: a local key over a shared one (this machine), a shared key alone (project), an auto (default), a local auto over a shared number (default), a number past its end at its nearer end', async ($, on) => {
    const w = world(on, {})
    await $.session.start(START)
    w.files[CONFIG_D] = '{ "schema": 1, "compact_at": 150000, "max_restarts": 400, "wake_if_idle_for": 50, "auto_answer_after": "auto", "checker_model": "sonnet" }\n'
    w.files[LOCAL_D] = '{ "schema": 1, "compact_at": "auto", "wake_if_idle_for": 35 }\n'
    const both = (await idleF($)).slice(0, 2)
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 65 }\n'
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): the three rows after Main effort's, which leads; Notifications' before Yolo's.
    const local = (await idleF($))[0].slice(1, 4)
    delete w.files[LOCAL_D]
    const shared = (await idleF($))[0].slice(1, 4)
    expect([both, local, shared]).toEqual([[[
      ` Main effort ${dotsF(10)} [ < ] default [ > ]  a run's main turns`,
      ` Compact at ${dotsF(11)} [ < ] 120k [ > ]  default · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 300 [ > ]  project, 400 past its end · stops a looping run`,
      ` Wake if idle for ${dotsF(5)} [ < ] 35 min [ > ]  this machine · wakes a stalled run`, ` The checker's model ${dotsF(2)} [ < ] sonnet [ > ]  project · checks each phase's end`,
      ` Auto-answer after ${dotsF(4)} [ < ] 1 h [ > ]  default · takes Claude's pick`, ` Office hours ${dotsF(9)} [ < ] off [ > ]  when pop-ups may come`, ` Notifications ${dotsF(8)} [ < ] all [ > ]  ATE's own notices`,
      ` Yolo ${dotsF(17)} [ < ] off [ > ]  may edit rule files`,
    ], [
      'step:effort:+', 'step:compact_at:-', 'step:compact_at:+', 'step:max_restarts:-', 'step:wake_if_idle_for:-', 'step:wake_if_idle_for:+', 'step:checker_model:-',
      'step:checker_model:+', 'step:auto_answer_after:-', 'step:auto_answer_after:+', 'step:office_hours:+', 'step:notify:+', 'step:yolo:+',
    ]], [
      ` Compact at ${dotsF(11)} [ < ] 150k [ > ]  project · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 300 [ > ]  project, 400 past its end · stops a looping run`,
      ` Wake if idle for ${dotsF(5)} [ < ] 65 min [ > ]  this machine · wakes a stalled run`,
    ], [
      ` Compact at ${dotsF(11)} [ < ] 150k [ > ]  project · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 300 [ > ]  project, 400 past its end · stops a looping run`,
      ` Wake if idle for ${dotsF(5)} [ < ] 50 min [ > ]  project · wakes a stalled run`,
    ]])
  })

  test('PUB P13: note 5, with no run: a > on Wake if idle for keeps 35 in .ate/config.local.json with its $schema and schema, writes the default .ate/config.json first, logs one setting-changed line naming the file, toasts from the next run and shows the footer with [ Undo ]; a button off by then, and a write that does not hold, change nothing', async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await keptF($, w)
    const ui = await bandC($)
    const toasts = await pressE(w, ui, 'step:wake_if_idle_for:+')
    const foot = await footE(ui)
    const pressed = [w.files[LOCAL_D], w.files[CONFIG_D], changedE(w), linesA(w, 'config-written').map(l => l.file), toasts, foot, loopB(w).changes ?? null]
    await pagesE(ui, async () => (await ui.find({ key: 'step:wake_if_idle_for:+' })) !== undefined)
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 240 }\n'
    const off = await pressAA(w, ui, 'step:wake_if_idle_for:+')
    const offFile = w.files[LOCAL_D]
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 20 }\n'
    down = true
    const failed = await pressE(w, ui, 'step:wake_if_idle_for:+')
    await ui.unmount()
    expect([pressed, off, offFile, failed.length, failed[0]?.startsWith('Wake if idle for not changed: .ate/config.local.json was not written ('), w.files[LOCAL_D], changedE(w).length]).toEqual([
      [NEW_E(',\n  "wake_if_idle_for": 35'), DEFAULT_D, [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 35, via: VIA_E, id: 'n1', file: '.ate/config.local.json' }],
        ['.ate/config.json', '.ate/config.json', '.ate/config.local.json'], ['✓ Wake if idle for 35 min · from the next run'], ['✓ Wake if idle for 20 min → 35 min · you  [ Undo ]', ['undo:n1']], null],
      ['refused · change: Wake if idle for is 4 h, the end of its range. Nothing changed.'], '{ "schema": 1, "wake_if_idle_for": 240 }\n',
      1, true, '{ "schema": 1, "wake_if_idle_for": 20 }\n', 1,
    ])
  })

  test("PUB P13: note 5, with no run: the footer's [ Undo ] writes the file back (an absent key taken out, a 30 that stood put back as 30), and is refused where the file changed since and where a run was armed since; with a run, a press's Undo after a hand's edit leaves the file, and its toast and the tool's reply say so", async ($, on) => {
    const w = world(on, filesA())
    await keptF($, w)
    const ui = await bandC($)
    const undoF = async (id: string) => {
      await ui.press({ key: 'tab:focus' })
      return pressAA(w, ui, `undo:${id}`)
    }
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const first = [await undoF('n1'), w.files[LOCAL_D], await footE(ui), changedE(w).at(-1)]
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 30 }\n'
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const second = [await undoF('n2'), w.files[LOCAL_D]]
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 50 }\n'
    const edited = [await undoF('n3'), w.files[LOCAL_D]]
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 30 }\n'
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    await ateA($, 'run RUN')
    await w.clock.settle()
    const armedSince = [await undoF('n4'), w.files[LOCAL_D]]
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 50 }\n'
    const runUndo = [await undoF('c1'), w.files[LOCAL_D], loopB(w).stallMinutes]
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 55 }\n'
    const reply = [await undoAA($), w.files[LOCAL_D], loopB(w).stallMinutes]
    await ui.unmount()
    const unkept = 'undone: Wake if idle for 45 min → 1 h; not written back in .ate/config.local.json (it changed since)'
    expect([first, second, edited, armedSince, runUndo, reply]).toEqual([
      [[], NEW_E(''), ['↶ Wake if idle for 20 min → 35 min · you · undone', []], { event: 'setting-changed', key: 'wake_if_idle_for', from: 35, to: 20, via: VIA_E, undid: 'n1', file: '.ate/config.local.json' }],
      [[], '{\n  "schema": 1,\n  "wake_if_idle_for": 30\n}\n'],
      [[toastAA('.ate/config.local.json changed since: it no longer holds Wake if idle for 45 min')], '{ "schema": 1, "wake_if_idle_for": 50 }\n'],
      [[toastAA('a run was armed since')], '{\n  "schema": 1,\n  "wake_if_idle_for": 45\n}\n'],
      [[unkept], '{ "schema": 1, "wake_if_idle_for": 50 }\n', 45], [unkept, '{ "schema": 1, "wake_if_idle_for": 55 }\n', 45],
    ])
  })

  test("PUB P13: note 5, each row's source with a run: the arm's word this run, each file its own (this machine, project), the default default; a press kept in its file this machine, one whose write did not hold this run, and an Undo the source before", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), { ...filesA(), [LOCAL_D]: '{ "schema": 1, "max_restarts": 40 }\n', [CONFIG_D]: '{ "schema": 1, "auto_answer_after": 240 }\n' })
    await runD($, w, ' stall=35')
    const ui = await bandC($)
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): this machine's two rows, which no run sets, left out too.
    const rowsF = async () => (await allE(ui))[0].filter(row => !row.startsWith(' Office') && !row.startsWith(' Yolo') && !row.startsWith(' Main effort') && !row.startsWith(' Notifications'))
    const armed = await rowsF()
    await pressE(w, ui, 'step:compact_at:+')
    down = true
    await pressE(w, ui, 'step:max_restarts:+')
    down = false
    const pressed = (await rowsF()).slice(0, 2)
    await ui.press({ key: 'tab:focus' })
    await pressAA(w, ui, 'undo:c2')
    await undoAA($)
    const undone = (await rowsF()).slice(0, 2)
    await ui.unmount()
    // Rewritten for Phase 20 slice A (DECISIONS 874 (3)): Continue until's row after the checker's model while a run is armed.
    expect([armed, pressed, undone]).toEqual([[
      ` Compact at ${dotsF(11)} [ < ] 120k [ > ]  default · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 40 [ > ]  this machine · stops a looping run`,
      ` Wake if idle for ${dotsF(5)} [ < ] 35 min [ > ]  this run · wakes a stalled run`, ` The checker's model ${dotsF(2)} [ < ] opus [ > ]  default · checks each phase's end`,
      ` Continue until ${dotsF(7)} [ < ] all [ > ]  halts at a phase close`,
      ` Auto-answer after ${dotsF(4)} [ < ] 4 h [ > ]  project · takes Claude's pick`,
    ], [
      ` Compact at ${dotsF(11)} [ < ] 170k [ > ]  this machine · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 45 [ > ]  this run · stops a looping run`,
    ], [
      ` Compact at ${dotsF(11)} [ < ] 120k [ > ]  default · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 40 [ > ]  this machine · stops a looping run`,
    ]])
  })

  test("PUB P13: note 5, a run another session holds: every setting row's buttons are drawn as the run's own session draws them, and Yolo's off", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    const mine = (await allE(ui))[1]
    w.ctl.session = 'sess-2'
    const [rows, keys] = await allE(ui)
    await ui.unmount()
    // Rewritten for Phase 20 slice A (DECISIONS 874 (3)): Continue until's row, the run's own, is drawn off there as Yolo's is.
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): Main effort's and Notifications' rows, drawn off there as Yolo's is.
    // Rewritten for Phase 20 slice C (DECISIONS 878 (b)): Office hours' row, drawn off there as Yolo's is.
    expect([rows.filter(row => row.includes('[ < ]')).length, keys]).toEqual([10, mine.filter(key => !key.startsWith('step:yolo') && !key.startsWith('step:until') &&
      !key.startsWith('step:effort') && !key.startsWith('step:notify') && !key.startsWith('step:office_hours'))])
  })

  test("PUB P13: note 5, the notice at a press's first write of .ate/config.json: where .git stands and the root's .gitignore holds .ate/, a press with no run that first writes it gives one config-unshared line and one toast, and a second press neither; a press with a run that first writes it, the same", async ($, on) => {
    const w = world(on, { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [TOP_IGNORE_D]: 'node_modules/\n.ate/\n' })
    await keptF($, w)
    const counts = [linesA(w, 'config-unshared').length]
    const ui = await bandC($)
    const pressF = async () => {
      await pressE(w, ui, 'step:wake_if_idle_for:+')
      counts.push(linesA(w, 'config-unshared').length)
    }
    await pressF()
    await pressF()
    await ateA($, 'run RUN')
    await w.clock.settle()
    delete w.files[CONFIG_D]
    await pressF()
    await pressF()
    await ui.unmount()
    const by = '.ate/config.json .gitignore:2'
    expect([counts, unsharedD(w), loopB(w).armed]).toEqual([[1, 2, 2, 3, 3], [[topWordsD(2, '.ate/'), topWordsD(2, '.ate/'), topWordsD(2, '.ate/')], [by, by, by]], true])
  })

  // ---- Phase 13, slice S13e-4: note 5 by ask, Claude's tool's scope, a set and an undo with no run (docs/SPEC.md L-227)
  const askG = ($: Engine, setting: string, value: string, scope?: string) => callAA($, { action: 'set', setting, value, words: `set ${setting} to ${value}`, ...(scope === undefined ? {} : { scope }) })
  const sharedG = (body: Record<string, string>) => Object.entries(body).reduce((text, [key, to]) => text.replace(new RegExp(`"${key}": [^,\\n]+`), `"${key}": ${to}`), DEFAULT_D)

  test("PUB P13: note 5, a set with no run: Wake if idle for 50 min is kept in .ate/config.local.json, the default .ate/config.json first, with its reply, one setting-changed line naming the file and the footer with [ Undo ], and Settings draws it from this machine; a project set is kept in .ate/config.json, naming the local file where it holds the key; a set on its value changes nothing; a write that does not hold, an answer, a subagent's call, a bad scope and Compact at pending are refused", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await keptF($, w)
    const ui = await bandC($)
    const first = await askG($, 'wake_if_idle_for', '50 min')
    const kept = [first, w.files[LOCAL_D], w.files[CONFIG_D], changedE(w), await footE(ui), (await allE(ui))[0].filter(row => row.startsWith(' Wake'))]
    const project = [await askG($, 'max_restarts', '40', 'project'), await askG($, 'wake_if_idle_for', '35 min', 'project'), w.files[CONFIG_D], w.files[LOCAL_D]]
    const same = await askG($, 'wake_if_idle_for', '50')
    down = true
    const failed = await askG($, 'auto_answer_after', '4 h')
    down = false
    // Yolo and office hours are set here at once (DECISIONS 560; `PUB P17: E set yolo and office hours …`).
    const refused = [await callAA($, { action: 'answer', id: 'BL-1', words: 'yes' }), await callAA($, { action: 'set', setting: 'max_restarts', value: '20', agentId: 'agent-1' }),
      await askG($, 'wake_if_idle_for', '1 h', 'shared')]
    w.ctl.window = null as unknown as number
    refused.push(await askG($, 'compact_at', '170k'))
    await ui.unmount()
    expect([kept, project, same, failed, refused, changedE(w).length, loopB(w).armed]).toEqual([
      ['Wake if idle for 50 min; kept in .ate/config.local.json, from the next run', NEW_E(',\n  "wake_if_idle_for": 50'), DEFAULT_D,
        [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 50, via: 'ate_change', id: 'n1', file: '.ate/config.local.json' }],
        ['✓ Wake if idle for 20 min → 50 min · you asked  [ Undo ]', ['undo:n1']], [` Wake if idle for ${dotsF(5)} [ < ] 50 min [ > ]  this machine · wakes a stalled run`]],
      ['Max restarts 40; kept in .ate/config.json, from the next run',
        "Wake if idle for 35 min; kept in .ate/config.json, from the next run; this machine's .ate/config.local.json holds 50 min, which wins here",
        sharedG({ max_restarts: '40', wake_if_idle_for: '35' }), NEW_E(',\n  "wake_if_idle_for": 50')],
      'Wake if idle for is 50 min already; nothing changed', '**ATE · change refused**\n\n.ate/config.local.json was not written (no implementation for fs.write). Nothing changed.',
      ['**ATE · change refused**\n\nno run is armed here. Nothing changed.',
        '**ATE · change refused**\n\nthe call came from a subagent; only the main session hears the operator. Nothing changed.', '**ATE · change refused**\n\nscope takes local or project. Nothing changed.',
        "**ATE · change refused**\n\nCompact at is pending: a run's first turn's end sets it. Nothing changed."],
      3, false,
    ])
  })

  test('PUB P13: note 5, an undo with no run: the tool takes back the newest no-run change that stands, a set and then a press, into its own file, with its reply, its line and the footer; refused where the file changed since and where a run was armed since; nothing to undo where none stands', async ($, on) => {
    const w = world(on, filesA())
    await keptF($, w)
    const ui = await bandC($)
    const none = await undoAA($)
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    await askG($, 'max_restarts', '40', 'project')
    const set = [await undoAA($), w.files[CONFIG_D], changedE(w).at(-1), await footE(ui)]
    const press = [await undoAA($), w.files[LOCAL_D], changedE(w).at(-1), await footE(ui)]
    const after = await undoAA($)
    await askG($, 'wake_if_idle_for', '50 min')
    w.files[LOCAL_D] = '{ "schema": 1, "wake_if_idle_for": 55 }\n'
    const edited = [await undoAA($), w.files[LOCAL_D]]
    await ateA($, 'run RUN')
    await w.clock.settle()
    await actE($, 'disarm')
    await w.clock.settle()
    const armedSince = await undoAA($)
    await ui.unmount()
    expect([none, set, press, after, edited, armedSince]).toEqual([
      'nothing to undo',
      ['undone: Max restarts 30 → 40', DEFAULT_D, { event: 'setting-changed', key: 'max_restarts', from: 40, to: 30, via: 'ate_change', undid: 'n2', file: '.ate/config.json' },
        ['↶ Max restarts 30 → 40 · you asked · undone', []]],
      ['undone: Wake if idle for 20 min → 35 min', NEW_E(''), { event: 'setting-changed', key: 'wake_if_idle_for', from: 35, to: 20, via: 'ate_change', undid: 'n1', file: '.ate/config.local.json' },
        ['↶ Wake if idle for 20 min → 35 min · you · undone', []]],
      'nothing to undo',
      ['**ATE · change refused**\n\n.ate/config.local.json changed since: it no longer holds Wake if idle for 50 min. Nothing changed.', '{ "schema": 1, "wake_if_idle_for": 55 }\n'],
      '**ATE · change refused**\n\na run was armed since. Nothing changed.',
    ])
  })

  test('PUB P13: note 5, the hint line: Settings draws it with no run, with a run this session holds, and with a run another session holds', async ($, on) => {
    const w = world(on, filesA())
    await $.session.start(START)
    const hintG = async () => {
      const ui = await bandC($)
      await ui.press({ key: 'tab:settings' })
      const drawn = (await tabC(ui)).some(row => row.includes('[ASK CLAUDE TO UPDATE THESE VALUES]'))
      await ui.unmount()
      return drawn
    }
    const none = await hintG()
    await runD($, w)
    const mine = await hintG()
    w.ctl.session = 'sess-2'
    expect([none, mine, await hintG()]).toEqual([true, true, true])
  })

  test("PUB P13: note 5, the notice at a set's first write of .ate/config.json: where .git stands and the root's .gitignore holds .ate/, a set with no run that first writes it gives one config-unshared line and one toast, and a second set neither; a project set's first write, the same", async ($, on) => {
    const w = world(on, { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [TOP_IGNORE_D]: 'node_modules/\n.ate/\n' })
    await keptF($, w)
    const counts = [linesA(w, 'config-unshared').length]
    const setG = async (setting: string, value: string, scope?: string) => {
      await askG($, setting, value, scope)
      counts.push(linesA(w, 'config-unshared').length)
    }
    await setG('wake_if_idle_for', '35 min')
    await setG('wake_if_idle_for', '50 min')
    delete w.files[CONFIG_D]
    await setG('max_restarts', '40', 'project')
    await setG('max_restarts', '45', 'project')
    const by = '.ate/config.json .gitignore:2'
    const toast = topWordsD(2, '.ate/')
    expect([counts, unsharedD(w), loopB(w).armed]).toEqual([[1, 2, 2, 3, 3], [[toast, toast, toast], [by, by, by]], false])
  })

  test('PUB P13: note 5, a setting by press and by ask', async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const pressed = [loopB(w).stallMinutes, w.files[LOCAL_D], (await footE(ui))[0]]
    await pressAA(w, ui, 'undo:c1')
    const undone = [loopB(w).stallMinutes, w.files[LOCAL_D]]
    await pressE(w, ui, 'step:wake_if_idle_for:+')
    const again = [loopB(w).stallMinutes, w.files[LOCAL_D]]
    await ui.unmount()
    // The run closed, its store kept (its kept Done), so the set's line lands in its events.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, baseline: 'COMPLETE' }))
    const asked = [await askG($, 'wake_if_idle_for', '50 min'), w.files[LOCAL_D], changedE(w).at(-1)]
    w.ctl.session = 'sess-2'
    await $.session.start(START)
    const rows = (await idleF($))[0].filter(row => row.startsWith(' Wake'))
    await runD($, w)
    expect([pressed, undone, again, asked, rows, loopB(w).stallMinutes]).toEqual([
      [35, NEW_E(',\n  "wake_if_idle_for": 35'), '✓ Wake if idle for 20 min → 35 min · you  [ Undo ]'], [20, NEW_E('')], [35, NEW_E(',\n  "wake_if_idle_for": 35')],
      ['Wake if idle for 50 min; kept in .ate/config.local.json, from the next run', NEW_E(',\n  "wake_if_idle_for": 50'),
        { event: 'setting-changed', key: 'wake_if_idle_for', from: 35, to: 50, via: 'ate_change', id: 'n1', file: '.ate/config.local.json' }],
      [` Wake if idle for ${dotsF(5)} [ < ] 50 min [ > ]  this machine · wakes a stalled run`], 50,
    ])
  })

  // ---- Phase 13, slice S13e-4c: note 5 by ask with a run, Claude's tool's set kept in its file, and its Undo (docs/SPEC.md L-226)
  // Settings' rows whose words start with `start`, over all its pages, at a new mount.
  const rowsH = async ($: Engine, start: string) => {
    const ui = await bandC($)
    const rows = (await allE(ui))[0].filter(row => row.startsWith(start))
    await ui.unmount()
    return rows
  }

  test("PUB P13: note 5, the tool's scope with a run: a set is kept in .ate/config.local.json by default and in .ate/config.json with scope project, each with the line's file and the reply's words; a project set where the local file holds the key names it; a bad scope is refused; a write that does not hold says not kept, the run's value set; each row's source after", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await runD($, w)
    const replies = [await askG($, 'wake_if_idle_for', '35 min')]
    const first = await rowsH($, ' Wake')
    replies.push(await askG($, 'max_restarts', '40', 'project'), await askG($, 'wake_if_idle_for', '50 min', 'project'), await askG($, 'wake_if_idle_for', '1 h', 'shared'))
    down = true
    replies.push(await askG($, 'compact_at', '170k'))
    down = false
    // Rewritten for Phase 20 slice B (DECISIONS 874 (4), (5)): this machine's two rows, which no run sets, left out too.
    const rows = (await rowsH($, ' ')).filter(row => !row.startsWith(' Yolo') && !row.startsWith(' Office') && !row.startsWith(' Main effort') && !row.startsWith(' Notifications'))
    expect([replies, w.files[LOCAL_D], w.files[CONFIG_D], changedE(w).map(l => [l.id, l.file]), [loopB(w).budget, loopB(w).cap, loopB(w).stallMinutes], first, rows]).toEqual([[
      'Wake if idle for 35 min; from its next wait; kept in .ate/config.local.json', 'Max restarts 40; from its next restart; kept in .ate/config.json',
      "Wake if idle for 50 min; from its next wait; kept in .ate/config.json; this machine's .ate/config.local.json holds 35 min, which wins here",
      '**ATE · change refused**\n\nscope takes local or project. Nothing changed.', 'Compact at 170k; from its next check; not kept in .ate/config.local.json (no implementation for fs.write)',
    ], NEW_E(',\n  "wake_if_idle_for": 35'), sharedG({ max_restarts: '40', wake_if_idle_for: '50' }),
    [['c1', '.ate/config.local.json'], ['c2', '.ate/config.json'], ['c3', '.ate/config.json'], ['c4', undefined]], [170_000, 40, 50],
    [` Wake if idle for ${dotsF(5)} [ < ] 35 min [ > ]  this machine · wakes a stalled run`], [
      ` Compact at ${dotsF(11)} [ < ] 170k [ > ]  this run · compacts past this`, ` Max restarts ${dotsF(9)} [ < ] 40 [ > ]  project · stops a looping run`,
      ` Wake if idle for ${dotsF(5)} [ < ] 50 min [ > ]  project · wakes a stalled run`, ` The checker's model ${dotsF(2)} [ < ] opus [ > ]  default · checks each phase's end`,
      ` Continue until ${dotsF(7)} [ < ] all [ > ]  halts at a phase close`, ` Auto-answer after ${dotsF(4)} [ < ] 1 h [ > ]  default · takes Claude's pick`,
    ]])
  })

  test("PUB P13: note 5, a set's Undo with a run: the tool's undo and the footer's [ Undo ] write the set's file back, the key taken out where it was absent, the undone line · you asked · undone; after a hand's edit of a project set's file, the file is left and the reply says not written back in .ate/config.json (it changed since), the run's value back", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const ui = await bandC($)
    await askG($, 'wake_if_idle_for', '35 min')
    const set = [w.files[LOCAL_D], await footE(ui)]
    const undone = [await undoAA($), w.files[LOCAL_D], await footE(ui), loopB(w).stallMinutes]
    await askG($, 'max_restarts', '40', 'project')
    await ui.press({ key: 'tab:focus' })
    const pressed = [await pressAA(w, ui, 'undo:c2'), w.files[CONFIG_D], await footE(ui), loopB(w).cap]
    await askG($, 'max_restarts', '45', 'project')
    w.files[CONFIG_D] = sharedG({ max_restarts: '50' })
    const edited = [await undoAA($), w.files[CONFIG_D], loopB(w).cap]
    await ui.unmount()
    expect([set, undone, pressed, edited]).toEqual([
      [NEW_E(',\n  "wake_if_idle_for": 35'), ['✓ Wake if idle for 20 min → 35 min · you asked  [ Undo ]', ['undo:c1']]],
      ['undone: Wake if idle for 20 min → 35 min', NEW_E(''), ['↶ Wake if idle for 20 min → 35 min · you asked · undone', []], 20],
      [[], DEFAULT_D, ['↶ Max restarts 30 → 40 · you asked · undone', []], 30],
      ['undone: Max restarts 30 → 45; not written back in .ate/config.json (it changed since)', sharedG({ max_restarts: '50' }), 30],
    ])
  })

  test("PUB P13: note 5, the notice with a run and at the project edge: where .git stands and the root's .gitignore holds .ate/, a set with a run that first writes .ate/config.json gives one config-unshared line and one toast, and a second set neither; a project set whose default write fails while its own write makes the file gives one, with a run and with none", async ($, on) => {
    let fails = 0
    const w = world(beforeAA(on, 'fs.write', e => {
      if (fails > 0 && /\.ate.config\.json$/.test(String(e.path))) {
        fails -= 1
        throw new Error('disk full')
      }
    }), { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [TOP_IGNORE_D]: 'node_modules/\n.ate/\n' })
    await runD($, w)
    const counts = [linesA(w, 'config-unshared').length]
    const setH = async (setting: string, value: string, scope?: string) => {
      await askG($, setting, value, scope)
      counts.push(linesA(w, 'config-unshared').length)
    }
    delete w.files[CONFIG_D]
    await setH('wake_if_idle_for', '35 min')
    await setH('wake_if_idle_for', '50 min')
    delete w.files[CONFIG_D]
    fails = 1
    await setH('max_restarts', '40', 'project')
    await setH('max_restarts', '45', 'project')
    // The run closed, its store kept (its kept Done): no run is armed here, and the run's store keeps the lines.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, baseline: 'COMPLETE' }))
    delete w.files[CONFIG_D]
    fails = 1
    await setH('max_restarts', '50', 'project')
    const by = '.ate/config.json .gitignore:2'
    const toast = topWordsD(2, '.ate/')
    expect([counts, unsharedD(w), w.files[CONFIG_D], fails]).toEqual([[1, 2, 2, 3, 3, 4], [[toast, toast, toast, toast], [by, by, by, by]], sharedG({ max_restarts: '50' }), 0])
  })

  test('PUB P13: note 5, the hint line on a halted run not armed: Settings draws none there, where the tool refuses', async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, halted: 'blocked' }))
    const ui = await bandC($)
    await ui.press({ key: 'tab:settings' })
    const drawn = (await tabC(ui)).some(row => row.includes('[ASK CLAUDE TO UPDATE THESE VALUES]'))
    await ui.unmount()
    expect([drawn, await askG($, 'wake_if_idle_for', '35 min')]).toEqual([false, '**ATE · change refused**\n\nno run is armed here. Nothing changed.'])
  })

  // ---- Phase 13, slice S13e-5: note 5's files, a set of a value in effect, the minute's reader and a file first seen (docs/SPEC.md L-226, L-227)
  test("PUB P13: note 5, a set of a value in effect, kept in its file: with a run, a set of the run's own value where .ate/config.local.json holds no key keeps it there, with no setting-changed line and no change; the same set again changes nothing; a project set where the local file holds the key names it; a write that does not hold says not kept; with no run, the same against the next arm's value, and a write that does not hold refused", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await runD($, w)
    const replies = [await askG($, 'wake_if_idle_for', '20 min'), await askG($, 'wake_if_idle_for', '20'), await askG($, 'max_restarts', '30'), await askG($, 'max_restarts', '30', 'project')]
    down = true
    replies.push(await askG($, 'compact_at', '120k'))
    down = false
    const run = [replies, w.files[LOCAL_D], w.files[CONFIG_D], changedE(w), loopB(w).changes ?? [], [loopB(w).budget, loopB(w).cap, loopB(w).stallMinutes]]
    // The run closed, its store kept (its kept Done): no run is armed here; both files gone.
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, baseline: 'COMPLETE' }))
    delete w.files[LOCAL_D]
    delete w.files[CONFIG_D]
    const idle = [await askG($, 'wake_if_idle_for', '20 min'), await askG($, 'wake_if_idle_for', '20'), await askG($, 'auto_answer_after', '1 h', 'project')]
    down = true
    idle.push(await askG($, 'compact_at', '120k'))
    expect([run, [idle, w.files[LOCAL_D], w.files[CONFIG_D], changedE(w)]]).toEqual([[[
      'Wake if idle for is 20 min already; kept in .ate/config.local.json', 'Wake if idle for is 20 min already; nothing changed',
      'Max restarts is 30 already; kept in .ate/config.local.json', "Max restarts is 30 already; kept in .ate/config.json; this machine's .ate/config.local.json holds 30, which wins here",
      'Compact at is 120k already; not kept in .ate/config.local.json (no implementation for fs.write)',
    ], NEW_E(',\n  "wake_if_idle_for": 20,\n  "max_restarts": 30'), sharedG({ max_restarts: '30' }), [], [], [120_000, 30, undefined]], [[
      'Wake if idle for is 20 min already; kept in .ate/config.local.json', 'Wake if idle for is 20 min already; nothing changed',
      'Auto-answer after is 1 h already; kept in .ate/config.json', '**ATE · change refused**\n\n.ate/config.local.json was not written (no implementation for fs.write). Nothing changed.',
    ], NEW_E(',\n  "wake_if_idle_for": 20'), sharedG({ auto_answer_after: '60' }), []]])
  })

  // ---- Phase 13, slice S13e-5b: note 5's files, the minute's reader and a file first seen (docs/SPEC.md L-226, L-227)
  // The next minute's tick: a minute on the clock, then what it starts settled.
  const minuteI = async (w: ReturnType<typeof world>) => {
    await w.clock.advance(60_000)
    await w.clock.settle()
  }
  // Wake if idle for's row in Settings: its source alone.
  const sourceI = async ($: Engine) => (await rowsH($, ' Wake'))[0]?.split('  ').at(-1)?.split(' · ')[0]
  const unreadI = (w: ReturnType<typeof world>) => w.seen.toasts.filter(text => text.includes(' not read'))

  test("PUB P13: note 5, the minute's reader: a hand's edit of .ate/config.local.json's wake_if_idle_for from 20 to 35, with a run armed and held here, is taken at the next minute's tick, with one setting-changed line by file, its toast and the footer with [ Undo ]; a shared key under a local one changes nothing; the local key taken out falls to the shared file's value (project), then to the default (default)", async ($, on) => {
    const w = world(on, { ...filesA(), [LOCAL_D]: NEW_E(',\n  "wake_if_idle_for": 20') })
    await runD($, w)
    const toasts = w.seen.toasts.length
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 35')
    await minuteI(w)
    const ui = await bandC($)
    const foot = await footE(ui)
    await ui.unmount()
    const edited = [loopB(w).stallMinutes, changedE(w), w.seen.toasts.slice(toasts), foot, loopB(w).changes, loopB(w).configSeen.local, await sourceI($)]
    w.files[CONFIG_D] = sharedG({ wake_if_idle_for: '50' })
    await minuteI(w)
    const shadowed = [loopB(w).stallMinutes, changedE(w).length]
    w.files[LOCAL_D] = NEW_E('')
    await minuteI(w)
    const out = [loopB(w).stallMinutes, changedE(w).at(-1), loopB(w).changes.at(-1), await sourceI($)]
    w.files[CONFIG_D] = NEW_E('')
    await minuteI(w)
    expect([edited, shadowed, out, [loopB(w).stallMinutes, changedE(w).at(-1), await sourceI($)]]).toEqual([[
      35, [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 35, via: 'file', id: 'c1', file: '.ate/config.local.json' }],
      ['✓ Wake if idle for 35 min · RUN: from its next wait · from .ate/config.local.json'],
      ['✓ Wake if idle for 20 min → 35 min · from .ate/config.local.json  [ Undo ]', ['undo:c1']],
      [{ id: 'c1', key: 'wake_if_idle_for', from: 20, to: 35, press: { file: '.ate/config.local.json', before: 20, left: 35 }, edited: true }],
      { wake_if_idle_for: 35 }, 'this machine',
    ], [35, 1], [
      50, { event: 'setting-changed', key: 'wake_if_idle_for', from: 35, to: 50, via: 'file', id: 'c2', file: '.ate/config.local.json' },
      { id: 'c2', key: 'wake_if_idle_for', from: 35, to: 50, press: { file: '.ate/config.local.json', before: 35 }, edited: true }, 'project',
    ], [20, { event: 'setting-changed', key: 'wake_if_idle_for', from: 50, to: 20, via: 'file', id: 'c3', file: '.ate/config.json' }, 'default']])
  })

  test("PUB P13: note 5, the minute's reader at a main turn's end: two keys edited at one read give two lines in order; auto gives the default; a key settingFence fences is not taken, with no line; a run another session holds is not read in this session", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    const cap = loopB(w).cap
    w.files[LOCAL_D] = NEW_E(',\n  "max_restarts": 40,\n  "wake_if_idle_for": 35')
    await endsA($, w, 'ok')
    const two = [changedE(w).map(l => [l.id, l.key, l.from, l.to, l.via, l.file]), [loopB(w).cap, loopB(w).stallMinutes]]
    w.files[LOCAL_D] = NEW_E(',\n  "max_restarts": "auto",\n  "wake_if_idle_for": 35')
    await endsA($, w, 'ok')
    const auto = [loopB(w).cap === cap, changedE(w).length]
    const { timerMinutes, ...rest } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify(rest))
    w.files[LOCAL_D] = NEW_E(',\n  "max_restarts": "auto",\n  "wake_if_idle_for": 35,\n  "auto_answer_after": 240')
    await endsA($, w, 'ok')
    const fenced = [timerMinutes, loopB(w).timerMinutes, changedE(w).length]
    w.ctl.session = 'sess-2'
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 50')
    await minuteI(w)
    await endsA($, w, 'ok')
    expect([two, auto, fenced, [loopB(w).stallMinutes, loopB(w).cap === cap, changedE(w).length]]).toEqual([
      [[['c1', 'max_restarts', cap, 40, 'file', '.ate/config.local.json'], ['c2', 'wake_if_idle_for', 20, 35, 'file', '.ate/config.local.json']], [40, 35]],
      [true, 3], [60, undefined, 3], [35, true, 3],
    ])
  })

  test("PUB P13: note 5, the Undo of a file change: the footer's [ Undo ] takes the run back and the key out of .ate/config.local.json where it was absent, the undone line from the file; the tool's undo puts 30 back as 30, and undoes an edit to auto while the file holds auto; after a hand's edit since, the file is left and the words say not written back; the next tick takes nothing from a write-back", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 35')
    await minuteI(w)
    const ui = await bandC($)
    await ui.press({ key: 'tab:focus' })
    const undoToasts = await pressAA(w, ui, 'undo:c1')
    const foot = await footE(ui)
    await ui.unmount()
    await minuteI(w)
    const first = [loopB(w).stallMinutes, w.files[LOCAL_D], undoToasts, foot, changedE(w).length]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 30')
    await minuteI(w)
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 45')
    await minuteI(w)
    const replies = [await undoAA($)]
    await minuteI(w)
    const thirty = [loopB(w).stallMinutes, w.files[LOCAL_D], changedE(w).length]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 30,\n  "max_restarts": 40')
    await minuteI(w)
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 30,\n  "max_restarts": "auto"')
    await minuteI(w)
    replies.push(await undoAA($))
    await minuteI(w)
    const auto = [loopB(w).cap, w.files[LOCAL_D], changedE(w).length]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 50,\n  "max_restarts": 40')
    await minuteI(w)
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 55,\n  "max_restarts": 40')
    replies.push(await undoAA($))
    expect([first, replies, thirty, auto, [loopB(w).stallMinutes, w.files[LOCAL_D]]]).toEqual([
      [20, NEW_E(''), [], ['↶ Wake if idle for 20 min → 35 min · from .ate/config.local.json · undone', []], 2],
      ['undone: Wake if idle for 30 min → 45 min', 'undone: Max restarts 40 → 30', 'undone: Wake if idle for 30 min → 50 min; not written back in .ate/config.local.json (it changed since)'],
      [30, NEW_E(',\n  "wake_if_idle_for": 30'), 5], [40, NEW_E(',\n  "wake_if_idle_for": 30,\n  "max_restarts": 40'), 8],
      [30, NEW_E(',\n  "wake_if_idle_for": 55,\n  "max_restarts": 40')],
    ])
  })

  test("PUB P13: note 5, a file first seen: a first arm with stall=30 and budget=150k writes .ate/config.json, and the next tick leaves both; a file a hand writes after the arm is taken; a stored run with no configSeen takes nothing at its first read, and fills it; a hand's edit of one key, then a press of another and a project set, and the next tick takes the hand's edit", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w, ' stall=30 budget=150k')
    await minuteI(w)
    const DEFAULTS = { compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: 20, auto_answer_after: 'auto', checker_model: 'opus' }
    const armed = [w.files[CONFIG_D] === DEFAULT_D, loopB(w).stallMinutes, loopB(w).budget, changedE(w), loopB(w).configSeen]
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": "100k"')
    await minuteI(w)
    const made = [loopB(w).budget, changedE(w).map(l => [l.key, l.from, l.to, l.file])]
    const { configSeen, ...rest } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify(rest))
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": "100k",\n  "wake_if_idle_for": 45')
    await minuteI(w)
    const old = [configSeen.local, loopB(w).stallMinutes, changedE(w).length, loopB(w).configSeen]
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": "100k",\n  "wake_if_idle_for": 50')
    const ui = await bandC($)
    await pressE(w, ui, 'step:max_restarts:+')
    await ui.unmount()
    const asked = await askG($, 'auto_answer_after', '4 h', 'project')
    await minuteI(w)
    expect([armed, made, old, [asked, loopB(w).stallMinutes, changedE(w).map(l => [l.key, l.to, l.via === 'file'])]]).toEqual([
      [true, 30, 150_000, [], { shared: DEFAULTS, local: null }],
      [100_000, [['compact_at', 150_000, 100_000, '.ate/config.local.json']]],
      [{ compact_at: 100_000 }, 30, 1, { shared: DEFAULTS, local: { compact_at: 100_000, wake_if_idle_for: 45 } }],
      ["Auto-answer after 4 h; the open questions' times move too; kept in .ate/config.json", 50, [['compact_at', 100_000, true], ['max_restarts', loopB(w).cap, false], ['auto_answer_after', 240, false], ['wake_if_idle_for', 50, true]]],
    ])
  })

  test("PUB P13: note 5, a file not read after the arm: .ate/config.local.json made not JSON keeps the run's values, with one config-unread line and one toast at the first read and none at the next, the notice kept on the run; made good again, its values are taken as a change and the notice cleared; made bad again, it is named again", async ($, on) => {
    const w = world(on, { ...filesA(), [LOCAL_D]: NEW_E(',\n  "wake_if_idle_for": 35') })
    await runD($, w)
    w.files[LOCAL_D] = '{ not json'
    await minuteI(w)
    await endsA($, w, 'ok')
    await minuteI(w)
    const unread = () => linesA(w, 'config-unread').map(l => [l.file, String(l.why).startsWith('not JSON: ')])
    const bad = [loopB(w).stallMinutes, unread(), unreadI(w).map(text => text.startsWith('ATE: .ate/config.local.json was not read (not JSON: ')), loopB(w).configNotices?.map((each: { file: string }) => each.file)]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 50')
    await minuteI(w)
    const good = [loopB(w).stallMinutes, changedE(w).map(l => [l.from, l.to, l.file]), loopB(w).configNotices]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": "soon"')
    await minuteI(w)
    await minuteI(w)
    expect([bad, good, [loopB(w).stallMinutes, linesA(w, 'config-unread').at(-1)?.keys, unreadI(w).at(-1), unreadI(w).length]]).toEqual([
      [35, [['.ate/config.local.json', true]], [true], ['.ate/config.local.json']],
      [50, [[35, 50, '.ate/config.local.json']], undefined],
      [50, ['wake_if_idle_for'], 'ATE: in .ate/config.local.json, not read: wake_if_idle_for (not a value it takes).', 2],
    ])
  })

  // ---- Phase 13, slice S13e-6: note 5's second window and Settings' naming (docs/SPEC.md L-226, L-227)
  // Settings' lines under its rows, over all its pages, at a new mount: each file or key not read, and the git line.
  const notesJ = async ($: Engine) => {
    const ui = await bandC($)
    const notes = new Set<string>()
    await pagesE(ui, async () => {
      for (const row of await tabC(ui)) if (/^ (\.ate\/|In \.ate\/|Line \d)/.test(row)) notes.add(row.trimEnd())
      return false
    })
    await ui.unmount()
    return [...notes]
  }
  const statusJ = async ($: Engine) => String((await ateA($, 'status')).text)
  const HELD_J = "**ATE · change refused**\n\nanother session holds this run; ask there. Nothing changed."

  test("PUB P13: note 5, the second window's press: with a run armed here and held by another session, the setting buttons are on and Yolo's off; a > on Wake if idle for keeps 35 in .ate/config.local.json, the run as stored, with no setting-changed line and no footer's line, and its toast; the file holding it already, a write that fails and a fenced key change nothing, with their toasts; the session that holds the run takes it at its tick; Yolo's press and the footer's Undo there stay refused", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await runD($, w)
    const ui = await bandC($)
    await pagesE(ui, async () => (await ui.find({ key: 'step:yolo:+' })) !== undefined)
    w.ctl.session = 'sess-2'
    const keys = (await allE(ui))[1]
    const before = w.store.get(`loop:${ROOT}`)
    const kept = [await pressE(w, ui, 'step:wake_if_idle_for:+'), w.files[LOCAL_D], w.store.get(`loop:${ROOT}`) === before, changedE(w), (await footE(ui))[1]]
    const already = await pressE(w, ui, 'step:wake_if_idle_for:+')
    w.files[LOCAL_D] = NEW_E('')
    down = true
    const failed = [await pressE(w, ui, 'step:wake_if_idle_for:+'), w.files[LOCAL_D]]
    down = false
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 35')
    w.ctl.session = 'sess-1'
    await minuteI(w)
    const taken = [loopB(w).stallMinutes, changedE(w)]
    w.ctl.session = 'sess-2'
    await footE(ui)
    const undo = await pressAA(w, ui, 'undo:c1')
    await pagesE(ui, async () => (await ui.find({ key: 'step:auto_answer_after:+' })) !== undefined)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), timerMinutes: undefined }))
    const fenced = [await pressAA(w, ui, 'step:auto_answer_after:+'), w.files[LOCAL_D]]
    await ui.unmount()
    expect([[keys.includes('step:wake_if_idle_for:+'), keys.some(key => key.startsWith('step:yolo'))], kept, already, failed, taken, undo, fenced,
      linesA(w, 'command-refused').map(l => [l.verb, l.why])]).toEqual([
      [true, false],
      [['✓ Wake if idle for 35 min · kept in .ate/config.local.json: the session that holds RUN takes it within a minute'], NEW_E(',\n  "wake_if_idle_for": 35'), true, [], []],
      ['Wake if idle for not changed: .ate/config.local.json holds 35 min already'],
      [['Wake if idle for not changed: .ate/config.local.json was not written (no implementation for fs.write)'], NEW_E('')],
      [35, [{ event: 'setting-changed', key: 'wake_if_idle_for', from: 20, to: 35, via: 'file', id: 'c1', file: '.ate/config.local.json' }]],
      ['refused · undo: another session holds this run; act there. Nothing changed.'],
      [['refused · change: this run has no Auto-answer after: it was armed before ATE kept one. Nothing changed.'], NEW_E(',\n  "wake_if_idle_for": 35')],
      [['undo', 'held']],
    ])
  })

  test("PUB P13: note 5, the second window's ask: with a run armed here and held by another session, Claude's tool's set is kept in the scope's file, local and project, with the run as stored; the file holding the value already; a project set where this machine's file holds the key names it, with no takes-it words; a write that fails is refused; undo, answer, a set of Yolo or office hours and a subagent's call stay refused as held; the hint line is drawn; the session that holds the run takes both at its tick", async ($, on) => {
    let down = false
    const w = world(downF(on, () => down), filesA())
    await runD($, w)
    w.ctl.session = 'sess-2'
    const before = w.store.get(`loop:${ROOT}`)
    const local = [await askG($, 'wake_if_idle_for', '50 min'), w.files[LOCAL_D]]
    const already = await askG($, 'wake_if_idle_for', '50 min')
    const project = [await askG($, 'max_restarts', '40', 'project'), await askG($, 'wake_if_idle_for', '35 min', 'project'), w.files[CONFIG_D]]
    down = true
    const failed = await askG($, 'auto_answer_after', '2 h')
    down = false
    // Rewritten for S13ap (2026-11-20): the main session's answer there now counts (V13-630; L-238); a subagent's stays held.
    const held = [await callAA($, { action: 'undo' }), await callAA($, { action: 'answer', id: 'B1', words: 'yes', agentId: 'a1' }),
      await askG($, 'yolo', 'on'), await askG($, 'office_hours', '9-17'), await callAA($, { action: 'set', setting: 'max_restarts', value: '45', agentId: 'a1' })]
    const ui = await bandC($)
    await ui.press({ key: 'tab:settings' })
    const hint = (await tabC(ui)).some(row => row.includes('[ASK CLAUDE TO UPDATE THESE VALUES]'))
    await ui.unmount()
    const stored = [w.store.get(`loop:${ROOT}`) === before, changedE(w)]
    w.ctl.session = 'sess-1'
    await minuteI(w)
    expect([local, already, project, failed, held, hint, stored, [loopB(w).cap, loopB(w).stallMinutes, changedE(w).map(l => [l.key, l.to, l.via, l.file])]]).toEqual([
      ['Wake if idle for 50 min; kept in .ate/config.local.json: the session that holds the run takes it within a minute', NEW_E(',\n  "wake_if_idle_for": 50')],
      'Wake if idle for is 50 min in .ate/config.local.json already; nothing changed',
      ['Max restarts 40; kept in .ate/config.json: the session that holds the run takes it within a minute',
        "Wake if idle for 35 min; kept in .ate/config.json; this machine's .ate/config.local.json holds 50 min, which wins here", sharedG({ max_restarts: '40', wake_if_idle_for: '35' })],
      '**ATE · change refused**\n\n.ate/config.local.json was not written (no implementation for fs.write). Nothing changed.',
      [HELD_J, HELD_J, HELD_J, HELD_J, HELD_J], true, [true, []],
      [40, 50, [['max_restarts', 40, 'file', '.ate/config.json'], ['wake_if_idle_for', 50, 'file', '.ate/config.local.json']]],
    ])
  })

  test('PUB P13: note 5, a file not read, named: .ate/config.local.json made not JSON after the arm is named in Settings with its why and in the status line, in the session that holds the run and in the second window; a key not read is named in Settings alone; made good again, both are gone; with no run, Settings names the file and the key', async ($, on) => {
    const w = world(on, { ...filesA(), [LOCAL_D]: NEW_E(',\n  "wake_if_idle_for": 35') })
    await runD($, w)
    w.files[LOCAL_D] = '{"yolo": true,}'
    await minuteI(w)
    // The parser's words run past the band's room, so Settings' line is cut at a word, ending `…` (S13e-6b).
    const named = async () => [(await notesJ($)).map(row => row.startsWith(' .ate/config.local.json was not read (not JSON: ') && row.endsWith('…')), (await statusJ($)).includes(' · .ate/config.local.json not read')]
    const mine = await named()
    w.ctl.session = 'sess-2'
    const other = await named()
    w.ctl.session = 'sess-1'
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": "soon"')
    await minuteI(w)
    const key = [await notesJ($), (await statusJ($)).includes(' not read')]
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": 35')
    await minuteI(w)
    const good = [await notesJ($), (await statusJ($)).includes(' not read')]
    await actE($, 'disarm')
    w.files[CONFIG_D] = '{ "schema": 2 }\n'
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": "soon"')
    expect([mine, other, key, good, await notesJ($)]).toEqual([
      [[true], true], [[true], true], [[' In .ate/config.local.json, not read: wake_if_idle_for (not a value it takes)'], false], [[], false],
      [' .ate/config.json was not read (its schema is 2, not 1)', ' In .ate/config.local.json, not read: wake_if_idle_for (not a value it takes)'],
    ])
  })

  // S13f (V13-276, V13-277): the halted line gives its reason before the files not read, so no file reads as the
  // reason; the waiting line names them before its ask. A key not read adds nothing to either.
  test('PUB P13: note 5, a file not read on a halted and on a waiting run is named in the status line', () => {
    const notices = [{ file: '.ate/config.local.json', why: 'not JSON' }, { file: '.ate/config.json', unread: [{ key: 'compact_at', why: 'not a number' }] }]
    const state = { ...freshState('TODO_RUN.md', 2), armed: true, configNotices: notices }
    const halted = LOOP.statusLine({ ...state, halted: 'no banner at turn end' }, 4, 'TODO_RUN.md', null, '', 'ATE · halted')
    const waiting = LOOP.statusLine({ ...state, waiting: 'Phase 2 waits on BL-1' }, 4, 'TODO_RUN.md', null, '', 'ATE · waiting')
    expect([halted, waiting]).toEqual([
      '**ATE · halted**\n\nphase 2 of 4, halted, on TODO_RUN.md: no banner at turn end · .ate/config.local.json not read',
      '**ATE · waiting**\n\nPhase 2 waits on BL-1, on TODO_RUN.md · .ate/config.local.json not read; type your answer',
    ])
  })

  // S13f (V13-278): a key's notice puts `not read` first, so Settings' line cut at a word (`cutWord`) still says it, at
  // the 59 columns of validator 2c's probe C.
  test('PUB P13: note 5, a key not read keeps its not read words where Settings cuts its line at a word', async ($, on) => {
    const w = world(on, { ...filesA(), [LOCAL_D]: NEW_E(',\n  "wake_if_idle_for": 35') })
    await runD($, w)
    w.files[LOCAL_D] = NEW_E(',\n  "wake_if_idle_for": "soon"')
    await minuteI(w)
    const ui = await $.ui.mount({
      plugin: 'ate', surface: 'terminal', component: 'AbovePrompt',
      props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 17, bodyColumns: 59, scroll: { offset: 0, bodyRows: 17 }, view: {} },
    })
    const notes = new Set<string>()
    await pagesE(ui, async () => {
      for (const row of await tabC(ui)) if (/^ In \.ate\//.test(row)) notes.add(row.trimEnd())
      return false
    })
    await ui.unmount()
    expect([...notes]).toEqual([' In .ate/config.local.json, not read: wake_if_idle_for…'])
  })

  test("PUB P13: note 5, a value at its nearest end: .ate/config.local.json's max_restarts of 400 runs at 300 and its compact_at of 10000 at 50k, each row saying this machine, with the number as written past its end, with no run and with a run; a value inside its ends says nothing", async ($, on) => {
    const w = world(on, { ...filesA(), [LOCAL_D]: NEW_E(',\n  "max_restarts": 400,\n  "compact_at": 10000,\n  "wake_if_idle_for": 35') })
    await $.session.start(START)
    const rows = async () => (await rowsH($, ' ')).filter(row => /^ (Compact|Max|Wake)/.test(row))
    const idle = await rows()
    await runD($, w)
    // At the band's 95 columns each of the two rows leaves its hint out, kept whole or left out, before its new part.
    const expected = [
      ` Compact at ${dotsF(11)} [ < ] 50k [ > ]  this machine, 10000 past its end`,
      ` Max restarts ${dotsF(9)} [ < ] 300 [ > ]  this machine, 400 past its end`,
      ` Wake if idle for ${dotsF(5)} [ < ] 35 min [ > ]  this machine · wakes a stalled run`,
    ]
    expect([idle, [loopB(w).budget, loopB(w).cap], await rows()]).toEqual([expected, [50_000, 300], expected])
  })

  test("PUB P13: note 5, Settings' git line: with .git and the root's .gitignore holding .ate/, Settings names that line with add !.ate/ after it; with .ate/.gitignore's *, with add !config.json after it; none where nothing keeps .ate/config.json out of git, or with no .git; with no run and with a run", async ($, on) => {
    const w = world(on, { ...filesA(), [GIT_D]: 'ref: refs/heads/main\n', [TOP_IGNORE_D]: 'node_modules/\n.ate/\n' })
    await $.session.start(START)
    const idle = await notesJ($)
    await runD($, w)
    const run = await notesJ($)
    w.files[TOP_IGNORE_D] = 'node_modules/\n'
    w.files[`${ROOT}/.ate/.gitignore`] = '*\n'
    const own = await notesJ($)
    w.files[`${ROOT}/.ate/.gitignore`] = '*\n!config.json\n'
    const none = await notesJ($)
    w.files[`${ROOT}/.ate/.gitignore`] = '*\n'
    delete w.files[GIT_D]
    const top = ' Line 2 of .gitignore (.ate/) keeps .ate/config.json out of git: add !.ate/ after it'
    expect([idle, run, own, none, await notesJ($)]).toEqual([[top], [top], [' Line 1 of .ate/.gitignore (*) keeps .ate/config.json out of git: add !config.json after it'], [], []])
  })

  // ---- Phase 13, slice S13e-6b: the second window's fence on a key that holds a value (docs/SPEC.md L-226)
  test("PUB P13: note 5, the second window's fence: with a run armed here and held by another session, a fenced key that holds a value (Checker model, on a run whose validate is off) is stopped by its fence alone: a press of its < and Claude's tool's set of sonnet are each refused with the fence's words, the settings files unchanged", async ($, on) => {
    const w = world(on, filesA())
    await runD($, w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), validate: true }))
    const ui = await bandC($)
    w.ctl.session = 'sess-2'
    await pagesE(ui, async () => (await ui.find({ key: 'step:checker_model:-' })) !== undefined)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), validate: false }))
    const files = () => [w.files[LOCAL_D], w.files[CONFIG_D]]
    const before = files()
    const pressed = [await pressAA(w, ui, 'step:checker_model:-'), files()]
    await ui.unmount()
    const asked = [await askG($, 'checker_model', 'sonnet'), files()]
    expect([pressed, asked]).toEqual([
      [['refused · change: this run has no checker: it was armed with no validate. Nothing changed.'], before],
      ['**ATE · change refused**\n\nthis run has no checker: it was armed with no validate. Nothing changed.', before],
    ])
  })

  test('PUB P13: note 5, a pending Compact at takes a hand edit read at a minute tick: with no window read at arm, compact_at 200000 written in this machine file is recorded at the tick with no line and no toast, then the first turn end with a 400k window sets 200000 (never the window default 240000), with the file on its budget-set line and this machine on Settings row, and the next tick takes nothing', async ($, on) => {
    const w = world(on, filesA())
    w.ctl.window = undefined
    await runD($, w)
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": 200000')
    const toasts = w.seen.toasts.length
    await minuteI(w)
    const ticked = [loopB(w).budgetPending, loopB(w).budget, changedE(w), w.seen.toasts.slice(toasts)]
    w.ctl.window = 400_000
    await endsA($, w, 'ok')
    const set = [loopB(w).budgetPending, loopB(w).budget, linesA(w, 'budget-set').map(l => [l.budget, l.window, l.file]), await rowsH($, ' Compact')]
    await minuteI(w)
    expect([ticked, set, [changedE(w), loopB(w).budget]]).toEqual([
      [true, undefined, [], []],
      [false, 200_000, [[200_000, 400_000, '.ate/config.local.json']], [` Compact at ${dotsF(11)} [ < ] 200k [ > ]  this machine · compacts past this`]],
      [[], 200_000],
    ])
  })

  // S13f (V13-401): a run stored before S13e-3 keeps no configFrom, and its rows name no source; the first turn's end
  // that takes its pending Compact at from a file names that file for Compact at's row alone.
  test('PUB P13: note 5, a pending Compact at set from a file on a run stored with no configFrom names that file for Compact at alone', async ($, on) => {
    const w = world(on, filesA())
    w.ctl.window = undefined
    await runD($, w, ' stall=30')
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), configFrom: undefined }))
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": 200000')
    await minuteI(w)
    w.ctl.window = 400_000
    await endsA($, w, 'ok')
    expect([loopB(w).budget, await rowsH($, ' Compact'), await rowsH($, ' Wake')]).toEqual([
      200_000, [` Compact at ${dotsF(11)} [ < ] 200k [ > ]  this machine · compacts past this`], [` Wake if idle for ${dotsF(5)} [ < ] 30 min [ > ]  wakes a stalled run`],
    ])
  })

  test('PUB P13: note 5, a pending Compact at takes a hand edit read first at the first turn end: with no tick between the edit and that end, compact_at 200000 in this machine file sets 200000 with the file on its budget-set line, and the next tick takes nothing', async ($, on) => {
    const w = world(on, filesA())
    w.ctl.window = undefined
    await runD($, w)
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": 200000')
    w.ctl.window = 400_000
    await endsA($, w, 'ok')
    const set = [loopB(w).budgetPending, loopB(w).budget, linesA(w, 'budget-set').map(l => [l.budget, l.window, l.file])]
    await minuteI(w)
    expect([set, [changedE(w), loopB(w).budget]]).toEqual([
      [false, 200_000, [[200_000, 400_000, '.ate/config.local.json']]],
      [[], 200_000],
    ])
  })

  test('PUB P13: note 5, a pending Compact at takes the last good number of a file not read by the first turn end: compact_at 200000 read at a minute tick, then this machine file made not JSON, and the first turn end with a 400k window sets 200000, never the window default 240000', async ($, on) => {
    const w = world(on, filesA())
    w.ctl.window = undefined
    await runD($, w)
    w.files[LOCAL_D] = NEW_E(',\n  "compact_at": 200000')
    await minuteI(w)
    w.files[LOCAL_D] = '{ not json'
    w.ctl.window = 400_000
    await endsA($, w, 'ok')
    expect([loopB(w).budgetPending, loopB(w).budget, linesA(w, 'budget-set').map(l => [l.budget, l.file])]).toEqual([false, 200_000, [[200_000, '.ate/config.local.json']]])
  })
})

// ---- Phase 10, slice S10b: the look's marks and header, the toasts and the pop-ups (design note 5) ----

describe('PUB P10 S10b: the look', () => {
  const VIEW: LoopView = {
    armed: true, ledger: 'C:/toy-app/todo-ops/TOY/LEDGER.md', index: '1', rekicks: 2, compactions: 1, halted: null, waiting: null, gate: null,
    lastBanner: null, run: 'TOY', title: 'Parse the CSV', attempt: 2, done: 1, total: 3, checking: false, asks: [], limitWait: false, escape: false,
    phases: [], openItems: 0, haltedAt: null, backAt: null,
  }

  // Rewritten for S10j: the marks' test is S10j's (`PUB P10 S10j marks: ...`), and the status line and the wait line
  // are S10j's (`PUB P10 S10j status: each state's line, word for word`); the header keeps its form, an approval's read
  // as needs you and a usage-limit wait's as limit wait.
  test('PUB P10 S10b look: the header', () => {
    expect([
      LOOK.header({ ...VIEW, halted: 'blocked' }), LOOK.header({ ...VIEW, halted: 'approval requested', gate: 'approval' }),
      LOOK.header({ ...VIEW, waiting: 'waiting on you: BL-1 (phase 2 waits on them)', index: '2', title: 'Summary report' }),
      LOOK.header({ ...VIEW, index: 'COMPLETE', done: 3 }), LOOK.header({ ...VIEW, title: '' }), LOOK.header({ ...VIEW, checking: true }),
      LOOK.header({ ...VIEW, limitWait: true }),
    ]).toEqual([
      'ATE · 🛑 halted · TOY · phase 1: Parse the CSV', 'ATE · 🔵 needs you · TOY · phase 1: Parse the CSV',
      'ATE · 🔵 needs you · TOY · phase 2: Summary report', 'ATE · \u{1F6E0}\u{FE0F} running · TOY · 3/3 done', 'ATE · \u{1F6E0}\u{FE0F} running · TOY · phase 1',
      'ATE · ⏳ checking · TOY · phase 1: Parse the CSV', 'ATE · ⏳ limit wait · TOY · phase 1: Parse the CSV',
    ])
  })

  test('PUB P10 S10b toast: a refusal and an answer not delivered lead with their word, their reasons kept', () => {
    expect([
      LOOK.refusalToast('**ATE · resume refused**\n\nanother session holds this run; act there. Nothing changed.'),
      LOOK.refusalToast('ate: that answer came after the request it answered was closed; it was not delivered.'),
      LOOK.refusalToast('ate: an answer without its gate tag was not delivered.'),
      LOOK.refusalToast('ate: that answer was not delivered: it could not be saved. The request is still open; answer it again.'),
      LOOK.refusalToast('a text of no known shape'),
    ]).toEqual([
      'refused · resume: another session holds this run; act there. Nothing changed.',
      'not delivered · that answer came after the request it answered was closed', 'not delivered · an answer without its gate tag',
      'not delivered · it could not be saved. The request is still open; answer it again.', 'a text of no known shape',
    ])
  })

  test('PUB P10 S10d replies: a reply\'s first line is the bold header, then its words; a refusal keeps its reason and ends "Nothing changed."', () => {
    expect([
      LOOK.reply('ATE · plan started', 'the ate-plan skill has the goal.'),
      LOOK.reply('ATE · disarmed'),
      LOOK.refusedReply('plan', 'a run is armed here'),
    ]).toEqual([
      '**ATE · plan started**\n\nthe ate-plan skill has the goal.',
      '**ATE · disarmed**',
      '**ATE · plan refused**\n\na run is armed here. Nothing changed.',
    ])
  })

  test('PUB P10 S10e toast: a press refusal\'s toast reads the bold refusal frame, its reason and "Nothing changed." kept', () => {
    expect([
      LOOK.refusalToast(LOOK.refusedReply('answer', 'no item BL-9 in the backlog of TOY')),
      LOOK.refusalToast('**ATE · resume refused**\n\nanother session holds this run; act there. Nothing changed.'),
    ]).toEqual([
      'refused · answer: no item BL-9 in the backlog of TOY. Nothing changed.',
      'refused · resume: another session holds this run; act there. Nothing changed.',
    ])
  })

  test('PUB P10 S10b popup: the pop-ups are in words: which run and what happened, the phase, the reason and the one thing to type', () => {
    const shown = [
      HOURS.haltText('blocked', 'TOY', 'toy-app', 1),
      HOURS.haltText('approval requested (reserved deps: left-pad)', 'TOY', 'toy-app', 1, true),
      HOURS.itemText('TOY', [{ kind: 'choice', id: 'BL-1', phase: 2, text: 'Which CSV dialect?', options: ['semicolon', 'comma'], recommended: 'comma' }]),
      HOURS.startText([{ project: 'toy-app', name: 'TOY', halted: 'blocked', items: [{ kind: 'choice', id: 'BL-1', text: 'Which CSV dialect?' }] }]),
    ].map(each => [each?.title, each?.text])
    expect(shown).toEqual([
      ['ATE: TOY halted', 'phase 1: blocked. In toy-app: /ate status'],
      ['ATE: TOY needs your approval', 'phase 1: approval requested (reserved deps: left-pad). In toy-app: approve or deny'],
      ['ATE: BL-1 needs you (TOY)', 'Which CSV dialect? A comma, B semicolon: press one in the box'],
      ['ATE: 2 waiting', 'toy-app: BL-1 "Which CSV dialect?"; TOY halted: blocked'],
    ])
    expect(/\p{Extended_Pictographic}/u.test(shown.flat().join('\n'))).toBe(false)
  })
})

// ---- Phase 10, slice S10j: the marks, this session's counts, the presence rule, the status line, change 7 ----

describe('PUB P10 S10j: the status line, the counts and change 7', () => {
  const PAUSED = '\u{23F8}\u{FE0F}'
  // Rewritten for S10p: 🛠️ for running (D:199), and the two moments, 🟡 compacting and ⏳ refreshing (findings 3a, 3b).
  const TOOLS = '\u{1F6E0}\u{FE0F}'
  const ALL: LOOK.LookState[] = ['running', 'checking', 'compacting', 'refreshing', 'limit wait', 'needs you', 'approval', 'paused', 'halted', 'done', 'ready', 'no plan']
  const V: LoopView = {
    armed: true, ledger: 'C:/toy-app/todo-ops/TOY/LEDGER.md', index: '4', rekicks: 2, compactions: 1, halted: null, waiting: null, gate: null,
    lastBanner: null, run: 'TOY', title: 'Search', attempt: 2, done: 3, total: 6, checking: false, asks: [], limitWait: false, escape: false,
    phases: [], openItems: 0, haltedAt: null, backAt: null,
  }
  const C: LOOK.SessionCounts = { since: 0, compactions: 3, commits: 12, agents: 7 }
  const AT = (4 * 60 + 12) * 60_000
  const TAIL = '3 compactions · 12 commits · 7 agents · 4h 12m'
  const statusS10j = (w: ReturnType<typeof world>) => w.seen.status.at(-1)
  const eventsS10j = (w: ReturnType<typeof world>, name: string) => (w.files[`${ROOT}/ate.events.sess-1.jsonl`] ?? '').trim().split('\n').filter(Boolean)
    .map(line => JSON.parse(line) as Record<string, unknown>).filter(line => line.event === name)
  const loopS10j = (w: ReturnType<typeof world>) => JSON.parse(String(w.store.get(`loop:${ROOT}`))) as Record<string, unknown>
  const countsS10j = (w: ReturnType<typeof world>, id = 'sess-1') => JSON.parse(String(w.store.get(`counts:${id}`) ?? 'null')) as LOOK.SessionCounts | null
  const helper = ($: Engine) => $.agent.spawn({ subagentType: 'general-purpose', prompt: 'Look at the CSV.', description: 'a helper', tool_use_id: '', provider: { plugin: 'engine', tier: 'core' }, parentModel: '', background: false, fork: false })
  // Rewritten for S10p (D:213): the status line has no word of ATE's own.
  const line = (where: string, counts = '0 compactions · 0 commits · 0 agents · 0m') => `${TOOLS} Running · ${where} · ${counts}`

  test('PUB P10 S10j marks: every mark is its glyph and its word, lowercase and capitalized, and none is a banner', () => {
    expect(ALL.map(state => [LOOK.mark(state), LOOK.markWord(state)])).toEqual([
      [`${TOOLS} running`, `${TOOLS} Running`], ['⏳ checking', '⏳ Checking'], ['🟡 compacting', '🟡 Compacting'], ['⏳ refreshing', '⏳ Refreshing'],
      ['⏳ limit wait', '⏳ Limit wait'], ['🔵 needs you', '🔵 Needs you'],
      ['🔵 needs you', '🔵 Needs you'], [`${PAUSED} paused`, `${PAUSED} Paused`], ['🛑 halted', '🛑 Halted'], ['🟢 done', '🟢 Done'],
      ['○ ready', '○ Ready'], ['○ no plan yet', '○ No plan yet'],
    ])
    const shown = ALL.flatMap(state => [LOOK.mark(state), LOOK.markWord(state), `${LOOK.markWord(state)} · Phase 4 · ${TAIL}`, `ATE · ${LOOK.mark(state)} · TOY · phase 4`])
    expect(shown.map(text => detectBanner(text)).filter(found => found !== null)).toEqual([])
  })

  test("PUB P10 S10j status: each state's line, word for word", () => {
    expect([
      LOOK.statusBar('run', V, null, C, AT), LOOK.statusBar('run', { ...V, escape: true }, null, C, AT), LOOK.statusBar('run', { ...V, checking: true }, null, C, AT),
      LOOK.statusBar('run', { ...V, waiting: 'waiting on you: BL-1 (phase 4 waits on them)' }, null, C, AT),
      LOOK.statusBar('run', { ...V, halted: 'approval requested', gate: 'approval' }, null, C, AT),
      LOOK.statusBar('run', { ...V, index: '5', limitWait: true }, null, C, AT), LOOK.statusBar('run', { ...V, index: '5', halted: 'blocked' }, null, C, AT),
      LOOK.statusBar('done', { ...V, armed: false, index: 'COMPLETE', done: 6 }, null, C, AT), LOOK.statusBar('ready', null, 6, C, AT),
      LOOK.statusBar('none', null, null, C, AT),
    ]).toEqual([
      `${TOOLS} Running · Phase 4 · ${TAIL}`, `${TOOLS} Running · Phase 4 · reading your message · ${TAIL}`, `⏳ Checking · Phase 4 · ${TAIL}`,
      `🔵 Needs you · Phase 4 · ${TAIL}`, `🔵 Needs you · Phase 4 · ${TAIL}`, `⏳ Limit wait · Phase 5 · ${TAIL}`, `🛑 Halted · Phase 5 · ${TAIL}`,
      `🟢 Done · all 6 phases · ${TAIL}`, `○ Ready · 6 phases planned · ${TAIL}`, '○ No plan yet · /ate plan makes one',
    ])
    // The words: 1 compaction, 2 compactions, likewise commits and agents, 0 included; the time in v6's short form.
    expect([
      LOOK.statusBar('ready', null, 1, { since: 0, compactions: 1, commits: 1, agents: 1 }, 42 * 60_000),
      LOOK.statusBar('ready', null, 2, { since: 0, compactions: 0, commits: 0, agents: 0 }, 59_999),
    ]).toEqual(['○ Ready · 1 phase planned · 1 compaction · 1 commit · 1 agent · 42m', '○ Ready · 2 phases planned · 0 compactions · 0 commits · 0 agents · 0m'])
  })

  // Phase 14, fix slice F5 (slice S14f's item 3): at a wait on a phase parked behind the one in hand, the line names the
  // phase the wait is on, as the band's stage does (S14f: the band said phase 2, the line Phase 3).
  test('PUB P14: C40 at a park wait the status line names the phase the wait is on, as the band does', () => {
    const parked = { n: 2, status: 'parked', attempts: 1, startedAt: null, doneAt: null, parkedOn: ['BL-2'] }
    const view = { ...V, index: '3', waiting: 'waiting on you: BL-2 (phase 2 waits on them)', asks: [{ id: 'BL-2' }], phases: [parked] } as unknown as LoopView
    expect([LOOK.statusBar('run', view, null, C, AT), LOOK.statusBar('run', { ...view, waiting: null, asks: [] }, null, C, AT)])
      .toEqual([`🔵 Needs you · Phase 2 · ${TAIL}`, `${TOOLS} Running · Phase 3 · ${TAIL}`])
  })

  test('PUB P10 S10j status: the presence rule, and the line in each presence', async ($, on) => {
    const RUN = { armed: true, halted: null, baseline: 1 }
    expect([
      LOOK.presenceOf(null, null), LOOK.presenceOf(null, 6), LOOK.presenceOf(RUN, 6), LOOK.presenceOf({ ...RUN, armed: false, halted: 'blocked' }, null),
      LOOK.presenceOf({ armed: false, halted: null, baseline: 'COMPLETE' }, 6), LOOK.presenceOf({ armed: false, halted: null, baseline: 2 }, null),
    ]).toEqual(['none', 'ready', 'run', 'run', 'done', 'none'])
    const w = world(on, { [LEDGER]: ledgerAt(3, 2) })
    await $.session.start(START)
    const noPlan = statusS10j(w)
    // A plan `/ate run` would take, at the root, after a turn (the plan skill's) ends.
    w.files[`${ROOT}/TODO_TOY.md`] = '# TODO_TOY\n'
    w.files[`${ROOT}/todo-ops/TOY/LEDGER.md`] = ledgerAt(1, 0, 6)
    await $.turn.complete(turn('The plan is written.', { turnId: 'plan' }))
    const ready = statusS10j(w)
    // A run, then its finish: the kept Done, through a minute's redraw, until the next arm.
    await $.command.run({ command: 'ate', args: 'arm LEDGER.md', origin: { kind: 'composer' }, presentation: PRESENT })
    const running = statusS10j(w)
    await $.turn.complete(turn('All phases done.\n🟢 COMPLETION STOP'))
    const done = statusS10j(w)
    await w.clock.advance(60_000)
    const kept = statusS10j(w)
    w.files[LEDGER] = ledgerAt(1, 0)
    await $.command.run({ command: 'ate', args: 'arm LEDGER.md', origin: { kind: 'composer' }, presentation: PRESENT })
    expect([noPlan, ready, running, done, kept, statusS10j(w)]).toEqual([
      '○ No plan yet · /ate plan makes one', '○ Ready · 6 phases planned · 0 compactions · 0 commits · 0 agents · 0m', line('Phase 3'),
      '🟢 Done · all 3 phases · 0 compactions · 0 commits · 0 agents · 0m', '🟢 Done · all 3 phases · 0 compactions · 0 commits · 0 agents · 1m',
      line('Phase 1', '0 compactions · 0 commits · 0 agents · 1m'),
    ])
  })

  test("PUB P10 S10j status: the line is redrawn once a minute and on a count's change, and the wait line takes the same form", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    const first = statusS10j(w)
    await w.clock.advance(60_000)
    const minute = statusS10j(w)
    await helper($)
    expect([first, minute, statusS10j(w)]).toEqual([line('Phase 1'), line('Phase 1', '0 compactions · 0 commits · 0 agents · 1m'), line('Phase 1', '0 compactions · 0 commits · 1 agent · 1m')])
    // The wait line: `CORE T5: two API-error turns in one usage wait ...` reads it in the limit wait state.
  })

  test("PUB P10 S10j counts: Claude Code's automatic compaction is counted, a skipped one is not, and ATE's own counts once", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    const messages = [{ role: 'user' as const, text: 'Parse the CSV.', toolUses: [] }]
    await $.session.compact({ trigger: 'auto', messages })
    w.ctl.compactSkip = 'not now'
    await $.session.compact({ trigger: 'auto', messages })
    w.ctl.compactSkip = ''
    // A precompute installs nothing, and a subagent's compaction is its own.
    await $.session.compact({ trigger: 'precompute', messages })
    await $.session.compact({ trigger: 'auto', agentId: 'sub-1', messages })
    const after = [statusS10j(w), countsS10j(w)?.compactions]
    // The add-on's own (a 🟡's), once.
    w.files[LEDGER] = ledgerAt(2, 1)
    await $.turn.complete(turn('Phase 1 done.\n🟡 COMPACTION STOP'))
    await w.clock.advance(1000)
    expect([...after, statusS10j(w)]).toEqual([line('Phase 1', '1 compaction · 0 commits · 0 agents · 0m'), 1, line('Phase 2', '2 compactions · 0 commits · 0 agents · 0m')])
  })

  test("PUB P10 S10j counts: commits are git's count since the session started, read at a turn's end and never on a redraw", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    w.ctl.git['rev-list --all --count'] = { stdout: '40\n' }
    w.ctl.git['rev-list --all --count --since=2026-10-01T12:00:00.000Z'] = { stdout: '2\n' }
    const reads = () => w.seen.runs.filter(argv => argv[0] === 'git' && argv.includes('rev-list')).length
    await armed($, 1)
    const before = [reads(), statusS10j(w)]
    await $.turn.complete(turn('Working on it.\n⏳ HANDS OFF STOP'))
    const ended = [reads(), statusS10j(w)]
    // A count's redraw and a state write's redraw run no git.
    await helper($)
    await $.command.run({ command: 'ate', args: 'status', origin: { kind: 'composer' }, presentation: PRESENT })
    expect([...before, ...ended, reads()]).toEqual([0, line('Phase 1'), 1, line('Phase 1', '0 compactions · 2 commits · 0 agents · 0m'), 1])
  })

  test("PUB P10 S10j counts: a helper's spawn is counted as an agent, and a checker's spawn that got no agent is not", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1, ' validate')
    // In the kit a spawn gets no agent id (the two-key tests), so the checker is refused and no agent ran; a checker
    // that runs is counted where it is spawned, proven live.
    w.files[LEDGER] = ledgerAt(2, 1)
    await $.turn.complete(turn('Phase 1 done.\n🟡 COMPACTION STOP'))
    await w.clock.advance(1000)
    const checked = [statusS10j(w), loopS10j(w).halted]
    await helper($)
    expect([...checked, w.seen.spawns, statusS10j(w)]).toEqual([
      '🛑 Halted · Phase 1 · 0 compactions · 0 commits · 0 agents · 0m', 'validator spawn refused: no agent id', ['ate:validator', 'general-purpose'],
      '🛑 Halted · Phase 1 · 0 compactions · 0 commits · 1 agent · 0m',
    ])
  })

  test('PUB P10 S10j counts: the counts are kept across a reload on the same store, and a new session starts at 0', async ($, on) => {
    const kept = { since: Date.parse('2026-10-01T08:48:00Z'), compactions: 3, commits: 12, agents: 7 }
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) }, undefined, { 'counts:sess-1': kept })
    await armed($, 1)
    const first = statusS10j(w)
    await $.session.start(START)
    await w.clock.advance(60_000)
    const reloaded = statusS10j(w)
    // S13k: the new session is a /clear's, which this process's lease follows (an id turned with no /clear is a /resume
    // away, whose status line names the run's own conversation, C23).
    await $.session.end({ reason: 'clear', sessionId: 'sess-1', resume: { id: 'sess-1' } })
    w.ctl.session = 'sess-2'
    await helper($)
    expect([first, reloaded, statusS10j(w), countsS10j(w), countsS10j(w, 'sess-2')?.agents]).toEqual([
      line('Phase 1', '3 compactions · 12 commits · 7 agents · 3h 12m'), line('Phase 1', '3 compactions · 12 commits · 7 agents · 3h 13m'),
      line('Phase 1', '0 compactions · 0 commits · 1 agent · 0m'), kept, 1,
    ])
  })

  test('PUB P10 S10j change 7: an aborted turn does not halt; it logs turn-interrupted and the line shows the Escape beat', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(100)
    await $.turn.complete(turn('Half way through the parser.', { reason: 'aborted', isAborted: true }))
    expect([loopS10j(w).halted, loopS10j(w).armed, eventsS10j(w, 'turn-interrupted').map(l => l.phase), w.seen.toasts.filter(haltToast), statusS10j(w)])
      .toEqual([null, true, [1], [], line('Phase 1 · waits on your message')])
  })

  test('PUB P10 S10j change 7: the operator\'s next turn without a banner re-kicks the same phase after your message; with a banner it decides as usual', async ($, on) => {
    // A ledger beside its plan, so the kick carries its cause (L-106).
    const w = world(on, { [`${ROOT}/todo-ops/TOY/LEDGER.md`]: ledgerAt(1, 0), [`${ROOT}/TODO_TOY.md`]: PLAN_TEXT })
    await $.session.start(START)
    await $.command.run({ command: 'ate', args: 'arm todo-ops/TOY/LEDGER.md', origin: { kind: 'composer' }, presentation: PRESENT })
    await w.clock.advance(100)
    await $.turn.complete(turn('Half way.', { reason: 'aborted', isAborted: true, turnId: 't1' }))
    const [prompts, skills] = [w.seen.submits.length, w.seen.skills.length]
    await $.turn.complete(turn('I changed the colour as you asked.', { turnId: 't2' }))
    await w.clock.advance(1000)
    const sent = [...w.seen.submits.slice(prompts), ...w.seen.skills.slice(skills)]
    const again = [loopS10j(w).halted, sent.length, sent.some(text => text.includes("Sent by ate's loop (after your message), under the operator's arm of this run.")),
      eventsS10j(w, 'message-rekick').map(l => l.index), statusS10j(w)]
    // With a banner the banner decides; and with no Escape before it, a turn with no banner is the watchdog's again.
    await $.turn.complete(turn('Half way.', { reason: 'aborted', isAborted: true, turnId: 't3' }))
    await $.turn.complete(turn('Waiting on the build.\n⏳ HANDS OFF STOP', { turnId: 't4' }))
    const banner = [loopS10j(w).halted, loopS10j(w).lastBanner]
    await $.turn.complete(turn('I stopped.', { turnId: 't5' }))
    // The plan's ledger starts at phase 0.
    expect([...again, ...banner, loopS10j(w).halted]).toEqual([null, 1, true, [0], line('Phase 0'), null, '⏳ HANDS OFF STOP', 'no banner at turn end'])
  })

  test('PUB P10 S10j change 7: a refusal still halts', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(100)
    await $.turn.complete(turn('Half way.', { reason: 'aborted', isAborted: true, turnId: 't1' }))
    await $.turn.complete(turn('I cannot do that.', { reason: 'refusal', turnId: 't2' }))
    expect([loopS10j(w).halted, statusS10j(w)]).toEqual(['model refusal', '🛑 Halted · Phase 1 · 0 compactions · 0 commits · 0 agents · 0m'])
  })
})

// ---- Phase 10, slice S10p: the marks, the colours, the status line, the banners and the hint (D:199, D:213, D:218) ----
describe('PUB P10 S10p: the marks and the hint', () => {
  const TOOLS = '\u{1F6E0}\u{FE0F}'
  const NOW = new Date('2026-10-24T14:20:00').getTime()
  const phasesP = (live: number) => Array.from({ length: 6 }, (_, k) => ({
    n: k + 1, status: k + 1 < live ? 'done' : k + 1 === live ? 'in-progress' : 'pending', attempts: k + 1 <= live ? 1 : 0, startedAt: null, doneAt: null,
  }))
  const V: LoopView = {
    armed: true, ledger: 'C:/toy-app/todo-ops/TOY/LEDGER.md', index: '4', rekicks: 2, compactions: 1, halted: null, waiting: null, gate: null,
    lastBanner: null, run: 'TOY', title: 'Search', attempt: 2, done: 3, total: 6, checking: false, asks: [], limitWait: false, escape: false,
    phases: phasesP(4), openItems: 0, haltedAt: null, backAt: null,
  }
  const C: LOOK.SessionCounts = { since: 0, compactions: 3, commits: 12, agents: 7 }
  const AT = (4 * 60 + 12) * 60_000
  const TAIL = '3 compactions · 12 commits · 7 agents · 4h 12m'
  const COMPACTING = { kind: 'compacting', cause: 'pass', from: 4, next: 5 } as const
  const REFRESHING = { kind: 'refreshing', cause: 'refresh', from: 4, next: 4 } as const
  const rowsP = (view: LoopView) => DASH.dash({ presence: 'run', view, planned: null, now: NOW, bodyColumns: 75, maxRows: 13, ui: DASH.BAND_REST })
    .rows.map(row => row.map(span => span.text).join(''))

  test("PUB P10 S10p running mark: 🛠️ on the status line, the header and the replies; cells 2; the box's one-cell shapes unchanged", () => {
    expect([[...LOOK.MARKS.running].map(char => char.codePointAt(0)?.toString(16)), LOOK.mark('running'), LOOK.markWord('running'), DASH.cells(LOOK.MARKS.running)])
      .toEqual([['1f6e0', 'fe0f'], `${TOOLS} running`, `${TOOLS} Running`, 2])
    const kick = LOOP.prompt({ ledger: 'todo-ops/TOY/LEDGER.md', n: 1, of: 'TODO_TOY.md', checked: true })
    expect([LOOK.header(V), LOOK.reply(LOOK.header(V), 'phase 4 of 6'), LOOK.statusBar('run', V, null, C, AT), LOOK.compactRow(kick), LOOK.compactRow(LOOP.stallPrompt(25))]).toEqual([
      `ATE · ${TOOLS} running · TOY · phase 4: Search`, `**ATE · ${TOOLS} running · TOY · phase 4: Search**\n\nphase 4 of 6`, `${TOOLS} Running · Phase 4 · ${TAIL}`,
      `▸ ATE ${TOOLS} kicked phase 1`, `▸ ATE ${TOOLS} woke the session: a stall wake`,
    ])
    // The box keeps its one-cell shapes: the live phase's ▶4, in running and in the two moments. Rewritten for S10q
    // (page:942): In Focus's state row takes the state's emoji, its one row with one, so 🛠️ shows there in running alone.
    expect([V, { ...V, moment: COMPACTING }, { ...V, moment: REFRESHING }].map(view => {
      const rows = rowsP(view)
      return [rows[1]?.includes(' ▶4 '), rows[2]?.split(':')[0], rows.filter(row => row.includes('\u{1F6E0}')).length]
    })).toEqual([[true, `${TOOLS} Running`, 1], [true, '🟡 Compacting', 0], [true, '⏳ Refreshing', 0]])
  })

  test('PUB P10 S10p colour: checking, compacting and refreshing take claude, as running does; only approval and needs you are warning', () => {
    const states: LOOK.LookState[] = ['running', 'checking', 'compacting', 'refreshing', 'limit wait', 'approval', 'needs you', 'halted', 'done']
    expect(states.map(state => LOOK.colorOf(state))).toEqual(['claude', 'claude', 'claude', 'claude', 'claude', 'warning', 'warning', 'error', 'success'])
  })

  test("PUB P10 S10p spinner: compacting and refreshing leave the host's own word; running and checking keep the run's", () => {
    expect([V, { ...V, checking: true }, { ...V, moment: COMPACTING }, { ...V, moment: REFRESHING }].map(view => LOOK.spinnerWord(view)))
      .toEqual(['Phase 4 · try 2 · working', 'Phase 4 · try 2 · checking', null, null])
  })

  test('PUB P10 S10p status line: every state and presence, with its counts, the Escape beat and the limit wait, has no leading ATE and nothing else changed', () => {
    const lines = [
      LOOK.statusBar('run', V, null, C, AT), LOOK.statusBar('run', { ...V, escape: true }, null, C, AT), LOOK.statusBar('run', { ...V, checking: true }, null, C, AT),
      LOOK.statusBar('run', { ...V, moment: COMPACTING }, null, C, AT), LOOK.statusBar('run', { ...V, moment: REFRESHING, escape: true }, null, C, AT),
      LOOK.statusBar('run', { ...V, waiting: 'waiting on you: BL-1 (phase 4 waits on them)' }, null, C, AT),
      LOOK.statusBar('run', { ...V, halted: 'approval requested', gate: 'approval' }, null, C, AT),
      LOOK.statusBar('run', { ...V, index: '5', limitWait: true }, null, C, AT), LOOK.statusBar('run', { ...V, index: '5', halted: 'blocked' }, null, C, AT),
      LOOK.statusBar('run', { ...V, index: 'COMPLETE' }, null, C, AT),
      LOOK.statusBar('done', { ...V, armed: false, index: 'COMPLETE', done: 6 }, null, C, AT), LOOK.statusBar('done', null, null, C, AT),
      LOOK.statusBar('ready', null, 6, C, AT), LOOK.statusBar('none', null, null, C, AT),
    ]
    expect(lines).toEqual([
      `${TOOLS} Running · Phase 4 · ${TAIL}`, `${TOOLS} Running · Phase 4 · reading your message · ${TAIL}`, `⏳ Checking · Phase 4 · ${TAIL}`,
      `🟡 Compacting · Phase 4 · ${TAIL}`, `⏳ Refreshing · Phase 4 · ${TAIL}`, `🔵 Needs you · Phase 4 · ${TAIL}`, `🔵 Needs you · Phase 4 · ${TAIL}`,
      `⏳ Limit wait · Phase 5 · ${TAIL}`, `🛑 Halted · Phase 5 · ${TAIL}`, `${TOOLS} Running · 3/6 done · ${TAIL}`,
      `🟢 Done · all 6 phases · ${TAIL}`, `🟢 Done · all phases · ${TAIL}`, `○ Ready · 6 phases planned · ${TAIL}`, '○ No plan yet · /ate plan makes one',
    ])
    expect(lines.filter(line => line.startsWith('ATE'))).toEqual([])
  })

  test('PUB P10 S10p banners: no mark with its word is a banner: 🛠️ running, ⏳ checking, 🟡 compacting and ⏳ refreshing, nor the two toasts', () => {
    const states: LOOK.LookState[] = ['running', 'checking', 'compacting', 'refreshing']
    const shown = states.flatMap(state => [LOOK.mark(state), LOOK.markWord(state), `${LOOK.markWord(state)} · Phase 4 · ${TAIL}`, `ATE · ${LOOK.mark(state)} · TOY · phase 4`])
    const toasts = [`${LOOK.mark('compacting')} · TOY: phase 4 passed; phase 5 starts in a fresh context`, `${LOOK.mark('running')} · TOY phase 4: the check sent it back; try 3 starts`]
    expect([states.map(state => LOOK.mark(state)), [...shown, ...toasts].map(text => detectBanner(text)).filter(found => found !== null)])
      .toEqual([[`${TOOLS} running`, '⏳ checking', '🟡 compacting', '⏳ refreshing'], []])
  })

  test('PUB P10 S10p parked hint: the lowest-numbered parked phase with an open item, its open ids in order; else the run; a closed or unknown id is never named', () => {
    const ask = (id: string, kind: string): LookAsk => ({ id, kind, text: `item ${id}`, settles: null, settlesAt: null, options: kind === 'choice' ? ['One', 'Two'] : [] })
    const parked = (n: number, parkedOn?: string[]) => ({ n, status: 'parked', attempts: 1, startedAt: null, doneAt: null, ...(parkedOn === undefined ? {} : { parkedOn }) })
    const pending = (n: number) => ({ n, status: 'pending', attempts: 0, startedAt: null, doneAt: null })
    const done = (n: number) => ({ n, status: 'done', attempts: 1, startedAt: null, doneAt: null })
    const needs = (asks: LookAsk[], phases: LoopView['phases']): LoopView => ({ ...V, waiting: `waiting on you: ${asks.map(each => each.id).join(', ')}`, asks, phases })
    const cases: LoopView[] = [
      // E17: phases 4 (on BL-4) and 6 (on BL-3) parked, nothing runnable: phase 4 and BL-4 only, whatever the rows' order.
      needs([ask('BL-3', 'choice'), ask('BL-4', 'choice')], [done(3), parked(4, ['BL-4']), pending(5), parked(6, ['BL-3'])]),
      needs([ask('BL-3', 'choice'), ask('BL-4', 'choice')], [parked(6, ['BL-3']), parked(4, ['BL-4'])]),
      // E18: phase 4 parked on BL-4 and P0.1, BL-4 since answered: the open one only.
      needs([ask('P0.1', 'credential')], [parked(4, ['BL-4', 'P0.1'])]),
      // Two open ids, in parkedOn's order, the first deciding the words (E20: a goal first).
      needs([ask('P0.1', 'goal'), ask('BL-4', 'choice')], [parked(4, ['BL-4', 'P0.1'])]),
      needs([ask('BL-4', 'choice'), ask('P0.1', 'goal')], [parked(4, ['P0.1', 'BL-4'])]),
      // E19: every phase done with an item holding COMPLETE, and prerequisite items before phase 1: the run waits.
      needs([ask('BL-7', 'qa')], [done(1), done(2)]),
      needs([ask('P0.1', 'credential'), ask('P0.2', 'goal')], [pending(1), pending(2)]),
      // E21: a parkedOn id the backlog no longer has is skipped; an older kept record with no parkedOn reads as empty.
      needs([ask('BL-3', 'choice')], [parked(4, ['BL-9']), parked(6, ['BL-3'])]),
      needs([ask('BL-3', 'choice')], [parked(4), parked(6)]),
      // E22: a parked row whose items are all closed, not yet unparked, and no open id: the old form, never "waits on" nothing.
      needs([], [parked(4, ['BL-4'])]),
    ]
    expect(cases.map(view => [LOOK.waitsOn(view), LOOK.hintOf(view)])).toEqual([
      [{ phase: 4, ids: ['BL-4'] }, 'Phase 4 waits on BL-4 · answer in the box'],
      [{ phase: 4, ids: ['BL-4'] }, 'Phase 4 waits on BL-4 · answer in the box'],
      [{ phase: 4, ids: ['P0.1'] }, 'Phase 4 waits on P0.1 · answer in the box'],
      [{ phase: 4, ids: ['BL-4', 'P0.1'] }, 'Phase 4 waits on BL-4 and P0.1 · answer in the box'],
      [{ phase: 4, ids: ['P0.1', 'BL-4'] }, 'Phase 4 waits on P0.1 and BL-4 · type your answer'],
      [{ phase: null, ids: ['BL-7'] }, 'The run waits on BL-7 · answer in the box'],
      [{ phase: null, ids: ['P0.1', 'P0.2'] }, 'The run waits on P0.1 and P0.2 · answer in the box'],
      [{ phase: 6, ids: ['BL-3'] }, 'Phase 6 waits on BL-3 · answer in the box'],
      [{ phase: null, ids: ['BL-3'] }, 'The run waits on BL-3 · answer in the box'],
      [{ phase: null, ids: [] }, 'type your answer'],
    ])
    // The old forms are gone: no `/ate answer <id> A`, no `<your answer>` and no `… done or skip`.
    expect(cases.map(view => LOOK.hintOf(view)).filter(hint => / A$|<your answer>|done or skip/.test(hint ?? ''))).toEqual([])
  })
})

describe('PUB P10 S10k: the box and In Focus', () => {
  // The page's sample run, TOY5 (v6-plan §5), as ATE's own view holds it: six phases, the clock at 14:20 local time.
  const NOW = new Date('2026-10-24T14:20:00').getTime()
  const at = (hhmm: string) => new Date(`2026-10-24T${hhmm}:00`).toISOString()
  const phasesK = (live: number, n = 6) => Array.from({ length: n }, (_, k) => ({
    n: k + 1, status: k + 1 < live ? 'done' : k + 1 === live ? 'in-progress' : 'pending', attempts: k + 1 <= live ? 1 : 0,
    startedAt: k + 1 <= live ? at(`${String(9 + k).padStart(2, '0')}:12`) : null, doneAt: k + 1 < live ? at(`${String(10 + k).padStart(2, '0')}:02`) : null,
  }))
  const V: LoopView = {
    armed: true, ledger: 'C:/toy/todo-ops/TOY5/LEDGER.md', index: '4', rekicks: 2, compactions: 3, halted: null, waiting: null, gate: null, lastBanner: null,
    run: 'TOY5', title: 'Search', attempt: 1, done: 3, total: 6, checking: false, asks: [], limitWait: false, escape: false, phases: phasesK(4), openItems: 0,
    haltedAt: null, backAt: null,
  }
  const ASK: LookAsk = {
    id: 'BL-4', kind: 'choice', text: 'The search box: search as you type, or after Enter?', settles: null, settlesAt: new Date(NOW + 42 * 60_000).toISOString(),
    options: ['As you type', 'After Enter'],
  }
  const FIVE = { index: '5', title: 'Settings screen', phases: phasesK(5) }
  const DONE = phasesK(7).slice(0, 6).map(phase => ({ ...phase, status: 'done', attempts: phase.n === 5 ? 2 : 1, doneAt: phase.n === 6 ? at('17:02') : phase.doneAt }))
  type In = Pick<DASH.DashInput, 'presence' | 'view'> & Partial<DASH.DashInput>
  const STATES: Record<string, In> = {
    running: { presence: 'run', view: V },
    checking: { presence: 'run', view: { ...V, checking: true } },
    // S10p: the two moments (findings 3a, 3b); their In Focus rows are S10q's, here they only draw.
    compacting: { presence: 'run', view: { ...V, moment: { kind: 'compacting', cause: 'pass', from: 4, next: 5 } } },
    refreshing: { presence: 'run', view: { ...V, moment: { kind: 'refreshing', cause: 'refresh', from: 4, next: 4 } } },
    'needs you': { presence: 'run', view: { ...V, waiting: 'waiting on you: BL-4', asks: [ASK], openItems: 1 } },
    approval: { presence: 'run', view: { ...V, halted: 'approval requested', gate: 'approval', haltedAt: NOW - 60_000 } },
    'limit wait': { presence: 'run', view: { ...V, ...FIVE, limitWait: true, backAt: NOW + 50 * 60_000 } },
    paused: { presence: 'run', paused: true, view: { ...V, ...FIVE } },
    halted: { presence: 'run', view: { ...V, ...FIVE, halted: 'Max restarts reached (3, set for this run)', haltedAt: NOW - 5 * 60_000 } },
    escape: { presence: 'run', view: { ...V, escape: true } },
    done: { presence: 'done', view: { ...V, armed: false, index: 'COMPLETE', rekicks: 4, compactions: 7, done: 6, phases: DONE } },
    ready: { presence: 'ready', view: null, planned: 6 },
    'no plan': { presence: 'none', view: null },
  }
  // The three windows (v6-plan §2): 64, 80 and 100 columns; bodyColumns W − 5; maxRows, v5's estimate, floor(H/2) − 5.
  const WINDOWS = [[59, 9], [75, 13], [95, 17]] as const
  const drawK = (input: In, bodyColumns = 75, maxRows = 13, ui: DASH.BandUi = DASH.BAND_REST) =>
    DASH.dash({ planned: null, now: NOW, bodyColumns, maxRows, ui, ...input })
  const textOf = (row: DASH.Span[]) => row.map(span => span.text).join('')
  const rowCells = (row: DASH.Span[]) => row.reduce((n, span) => n + DASH.cells(span.text), 0)
  // In Focus's rows: the box's rows after its tab rows and the progress line.
  const focusK = (input: In, bodyColumns = 75, maxRows = 13) => {
    const rows = drawK(input, bodyColumns, maxRows).rows.map(textOf)
    return rows.slice(rows.findIndex(row => row.startsWith('── ATE ──')) + 1)
  }
  // A row with a part at the right, as the box draws it at w 71.
  const pad = (left: string, right: string, w = 71) => `${left}${' '.repeat(w - DASH.cells(left) - DASH.cells(right))}${right}`
  const bandK = ($: Engine, props: Record<string, unknown> = {}) => $.ui.mount({
    plugin: 'ate', surface: 'terminal', component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 17, bodyColumns: 95, scroll: { offset: 0, bodyRows: 17 }, view: {}, ...props },
  })
  const eventsK = (w: ReturnType<typeof world>, name: string) => (w.files[`${ROOT}/ate.events.sess-1.jsonl`] ?? '').trim().split('\n').filter(Boolean)
    .map(line => JSON.parse(line) as Record<string, unknown>).filter(line => line.event === name)

  // ---- Phase 10, slice S10q (version 8, page:969-1005): In Focus at the page's sample run, v7-plan §C.0 ----
  const TOOLS_Q = '\u{1F6E0}\u{FE0F}'
  const PAUSE_Q = '\u{23F8}\u{FE0F}'
  const clockQ = (hhmm: string) => new Date(`2026-10-24T${hhmm}:00`).getTime()
  type PhaseQ = LoopView['phases'][number]
  const pendingQ = (n: number): PhaseQ => ({ n, status: 'pending', attempts: 0, startedAt: null, doneAt: null })
  const doneQ = (n: number, from: string, to: string, attempts = 1): PhaseQ => ({ n, status: 'done', attempts, startedAt: at(from), doneAt: at(to) })
  // Phases 1 to 3 done from 09:12 to 11:42, phase 3 on two tries; phase 4 from 11:44 on try 1, passed at 13:57; phase 5
  // from 14:52.
  const PAST_Q = [doneQ(1, '09:12', '10:02'), doneQ(2, '10:04', '10:50'), doneQ(3, '10:52', '11:42', 2)]
  const FOUR_Q: PhaseQ[] = [...PAST_Q, { n: 4, status: 'in-progress', attempts: 1, startedAt: at('11:44'), doneAt: null }, pendingQ(5), pendingQ(6)]
  const PASSED_Q: PhaseQ[] = [...PAST_Q, doneQ(4, '11:44', '13:57'), pendingQ(5), pendingQ(6)]
  const FIVE_Q = (attempts: number): PhaseQ[] => [...PAST_Q, doneQ(4, '11:44', '13:57'), { n: 5, status: 'in-progress', attempts, startedAt: at('14:52'), doneAt: null }, pendingQ(6)]
  const PARKED_Q = FOUR_Q.map(phase => (phase.n === 4 ? { ...phase, status: 'parked', parkedOn: ['BL-4'] } : phase))
  const TITLES_Q = ['Scaffold the app', 'Notes and folders', 'Sync with the server', 'Search', 'Settings screen', 'Release notes']
  const recordQ = (phases: PhaseQ[]): DASH.DashPhase[] =>
    phases.map(({ n, status, attempts, startedAt, doneAt }) => ({ n, title: TITLES_Q[n - 1] ?? '', attempts, status, startedAt, doneAt }))
  const BL4_Q: LookAsk = { ...ASK, settlesAt: new Date(clockQ('15:02')).toISOString() }
  // The band's sources at a clock: the main session's context 183k, Compact at 300k, the checker opus.
  const USAGE_Q: DASH.DashUsage = { context: { tokens: 183_000, window: 1_000_000 }, rateLimits: [] }
  const SETTINGS_Q: DASH.DashSettings = { checker: 'opus', budget: 300_000, cap: 30, stall: 20, yolo: true }
  const ofQ = (view: Partial<LoopView>, clock: string, extra: Partial<DASH.DashInput> = {}): In => {
    const shown: LoopView = { ...V, phases: FOUR_Q, ...view }
    return { presence: 'run', view: shown, now: clockQ(clock), usage: USAGE_Q, settings: SETTINGS_Q, record: recordQ(shown.phases), ...extra }
  }
  const FIVE_VQ: Partial<LoopView> = { index: '5', title: 'Settings screen', done: 4 }
  const STATES_Q: Record<string, In> = {
    running: ofQ({}, '13:20'),
    refreshing: ofQ({ moment: { kind: 'refreshing', cause: 'refresh', from: 4, next: 4 } }, '13:20'),
    due: ofQ({ checking: true, checkerDue: true }, '13:52'),
    checking: ofQ({ checking: true }, '13:52'),
    compacting: ofQ({ phases: PASSED_Q, done: 4, moment: { kind: 'compacting', cause: 'pass', from: 4, next: 5 } }, '13:58'),
    'needs you': ofQ({ waiting: 'waiting on you: BL-4', asks: [BL4_Q], openItems: 1, phases: PARKED_Q }, '14:20'),
    approval: ofQ({ gate: 'approval', halted: 'approval requested', haltedAt: clockQ('14:20') }, '14:20'),
    paused: ofQ({ ...FIVE_VQ, phases: PASSED_Q }, '14:30', { paused: true }),
    'limit wait': ofQ({ ...FIVE_VQ, phases: FIVE_Q(1), limitWait: true, backAt: clockQ('15:10') }, '14:58'),
    halted: ofQ({ ...FIVE_VQ, attempt: 3, phases: FIVE_Q(3), halted: 're-kick cap 3 reached', capSet: true, haltedAt: clockQ('15:40') }, '15:40'),
    escape: ofQ({ escape: true }, '13:20'),
    done: ofQ({ armed: false, index: 'COMPLETE', rekicks: 4, compactions: 7, done: 6,
      phases: [...PAST_Q, doneQ(4, '11:44', '13:57'), doneQ(5, '14:52', '16:10'), doneQ(6, '16:12', '17:02')] }, '17:05', { presence: 'done' }),
    ready: { presence: 'ready', view: null, planned: 6, now: clockQ('08:55') },
    'no plan': { presence: 'none', view: null, now: clockQ('08:55') },
  }

  test('PUB P10 S10k cells: a wide or emoji code point is 2 cells, VS16 and combining marks 0', () => {
    expect([
      DASH.cells('abc'), DASH.cells('▶ ✓ ○ ◆ ■ ‖ ▰▱ ▎ ↩ ━'), DASH.cells('🔵'), DASH.cells('漢字'), DASH.cells('\u{FE0F}'), DASH.cells('e\u{301}'),
      DASH.cells('\u{23F8}\u{FE0F}'), DASH.cells('⏳'), DASH.cells('⁰¹²'),
    ]).toEqual([3, 20, 2, 4, 0, 1, 2, 2, 3])
  })

  test('PUB P10 S10k fit: a row is cut at a word with …, its whole-or-nothing tail first, and a button is never cut', () => {
    const shown = (w: number) => textOf(DASH.fit([
      { k: 't', text: '○ Ready', look: {} }, { k: 'x', text: ' · find notes by word, as you type', look: {}, cut: 'word' },
      { k: 'x', text: ' · /ate plan makes one', look: {}, cut: 'whole' },
    ], w))
    expect([shown(80), shown(45), shown(40), shown(30), shown(12), shown(5)]).toEqual([
      '○ Ready · find notes by word, as you type · /ate plan makes one', '○ Ready · find notes by word, as you type', '○ Ready · find notes by word, as you…',
      '○ Ready · find notes by word…', '○ Ready', '○ Re…',
    ])
    const button: DASH.Btn = { key: 'close', role: 'open', label: 'Close', press: { kind: 'close' } }
    expect([DASH.fit([{ k: 't', text: 'Next ', look: {} }, { k: 'b', text: 'Close', look: {}, button }], 8).map(span => span.text)]).toEqual([['Next ']])
  })

  test('PUB P10 S10k box: every state at 64, 80 and 100 columns keeps every row within bodyColumns − 4 cells and the band within maxRows', () => {
    const widths = Object.entries(STATES).flatMap(([name, input]) => WINDOWS.flatMap(([columns, rows]) => {
      const box = drawK(input, columns, rows)
      const wide = box.rows.filter(row => rowCells(row) > columns - 4).map(textOf)
      return [...wide.map(row => `${name} ${columns}: ${row}`), ...(box.rows.length + 2 > rows ? [`${name} ${columns}: ${box.rows.length + 2} rows`] : [])]
    }))
    expect(widths).toEqual([])
    // A taller body pages, and the rows still keep to the room, opened as well.
    const tall: In = { presence: 'run', view: { ...V, waiting: 'waiting on you', asks: [ASK, { ...ASK, id: 'BL-5' }, { ...ASK, id: 'BL-6' }, { ...ASK, id: 'BL-7' }] } }
    expect(WINDOWS.map(([columns, rows]) => [drawK(tall, columns, rows).rows.length + 2 <= rows, drawK(tall, columns, rows, { tab: 'focus', offset: 0, opened: true }).rows.length + 2 <= rows]))
      .toEqual([[true, true], [true, true], [true, true]])
  })

  // Rewritten for S10q (F18): the one exception is In Focus's state row, its state's emoji first (page:942).
  test("PUB P10 S10k box: no emoji, no VS16 and only ▰▱ bars inside the band, but the state row's emoji", () => {
    const emoji = (char: string) => (char.codePointAt(0) ?? 0) >= 0x1f000 || char === '\u{FE0F}' || char === '⏳'
    const texts = [...Object.values(STATES), ...Object.values(STATES_Q)].flatMap(input => WINDOWS.flatMap(([columns, rows]) => {
      const box = drawK(input, columns, rows).rows.map(textOf)
      const top = box.findIndex(row => row.startsWith('── ATE ──')) + 1
      return box.filter((_, k) => k !== top)
    }))
    expect(texts.filter(text => [...text].some(char => emoji(char) || /[▓░▮▯]/.test(char)))).toEqual([])
  })

  test("PUB P10 S10k frame: heavy, in the state's colour, dim for limit wait, paused, ready and no plan", () => {
    expect(Object.entries(STATES).map(([name, input]) => [name, drawK(input).frame])).toEqual([
      ['running', { borderStyle: 'bold', borderColor: 'suggestion', borderDimColor: false }], ['checking', { borderStyle: 'bold', borderColor: 'suggestion', borderDimColor: false }],
      ['compacting', { borderStyle: 'bold', borderColor: 'suggestion', borderDimColor: false }], ['refreshing', { borderStyle: 'bold', borderColor: 'suggestion', borderDimColor: false }],
      ['needs you',{ borderStyle: 'bold', borderColor: 'warning', borderDimColor: false }], ['approval', { borderStyle: 'bold', borderColor: 'warning', borderDimColor: false }],
      ['limit wait', { borderStyle: 'bold', borderDimColor: true }], ['paused', { borderStyle: 'bold', borderDimColor: true }],
      ['halted', { borderStyle: 'bold', borderColor: 'error', borderDimColor: false }], ['escape', { borderStyle: 'bold', borderColor: 'suggestion', borderDimColor: false }],
      ['done', { borderStyle: 'bold', borderColor: 'success', borderDimColor: false }], ['ready', { borderStyle: 'bold', borderDimColor: true }],
      ['no plan', { borderStyle: 'bold', borderDimColor: true }],
    ])
  })

  test('PUB P10 S10k tabs: the seven names two spaces apart, wrapped greedily, In Focus open, counts as superscripts', () => {
    const tabs = (input: In, columns: number, rows: number) => drawK(input, columns, rows).rows.slice(0, columns === 59 ? 2 : 1)
    const [small, medium] = [tabs(STATES['needs you'] as In, 59, 9), tabs({ ...STATES.checking as In }, 75, 13)]
    expect([...small.map(textOf), ...medium.map(textOf)]).toEqual([
      'In Focus  Backlog¹  Timeline  Usage  Agents  Priorities', 'Settings', 'In Focus  Backlog  Timeline  Usage  Agents¹  Priorities  Settings',
    ])
    // Rewritten for S10l: every tab but the open one is a Button now, drawn dim. Rewritten for S10o (D:194): the open tab
    // too, bold, with no ▸ and no inverse; one cell shorter, the small window's first row now takes Priorities.
    expect([small[0]?.[0], small[0]?.[2], small[0]?.[3]].map(span => ({ text: span?.text, look: span?.look }))).toEqual([
      { text: 'In Focus', look: { bold: true } }, { text: 'Backlog', look: { dim: true } }, { text: '¹', look: { color: 'warning' } },
    ])
  })

  test('PUB P10 S10k progress: the shapes, ◆ ■ ‖ for the live phase, Ready\'s ○ and No plan\'s line, from border to border', () => {
    const line = (name: string) => textOf(drawK(STATES[name] as In).rows[1] ?? [])
    expect(['running', 'needs you', 'halted', 'paused', 'done', 'ready', 'no plan'].map(line)).toEqual([
      `── ATE ── ✓1 ✓2 ✓3 ▶4 ○5 ○6 ${'─'.repeat(31)} 3/6 done ──`, `── ATE ── ✓1 ✓2 ✓3 ◆4 ○5 ○6 ${'─'.repeat(31)} 3/6 done ──`,
      `── ATE ── ✓1 ✓2 ✓3 ✓4 ■5 ○6 ${'─'.repeat(31)} 4/6 done ──`, `── ATE ── ✓1 ✓2 ✓3 ✓4 ‖5 ○6 ${'─'.repeat(31)} 4/6 done ──`,
      `── ATE ── ✓1 ✓2 ✓3 ✓4 ✓5 ✓6 ${'─'.repeat(31)} 6/6 done ──`, `── ATE ── ○1 ○2 ○3 ○4 ○5 ○6 ${'─'.repeat(31)} 0/6 done ──`,
      `── ATE ── no plan here yet ${'─'.repeat(44)}`,
    ])
    const live = drawK(STATES['needs you'] as In).rows[1]?.find(span => span.text === '◆4')
    expect([live?.look, drawK(STATES.halted as In).rows[1]?.find(span => span.text === '■5')?.look]).toEqual([{ color: 'warning', bold: true }, { color: 'error', bold: true }])
  })

  test('PUB P10 S10k progress: the numbers form when the phases do not fit, needs you in words', () => {
    const long = (extra: Partial<LoopView>) => ({ presence: 'run' as const, view: { ...V, index: '10', title: 'Search', total: 14, phases: phasesK(10, 14), ...extra } })
    expect([textOf(drawK(long({}), 59, 9).rows[2] ?? []), textOf(drawK(long({ waiting: 'waiting on you', asks: [ASK] }), 59, 9).rows[2] ?? []),
      textOf(drawK(long({}), 95, 17).rows[1] ?? [])]).toEqual([
      `── ATE ── phase 10 of 14 ${'─'.repeat(17)} 9/14 done ──`, `── ATE ── phase 10 of 14 · needs you ${'─'.repeat(5)} 9/14 done ──`,
      `── ATE ── ✓1 ✓2 ✓3 ✓4 ✓5 ✓6 ✓7 ✓8 ✓9 ▶10 ○11 ○12 ○13 ○14 ${'─'.repeat(21)} 9/14 done ──`,
    ])
  })

  // Rewritten for S10q (version 8, page:969-1005): the state row first, then the phase row with no mark; no checker and
  // no usage in this fixture, so no `the check` and no context line; no phase waits on BL-4 here, so the run does.
  test("PUB P10 S10k focus: each state's rows, word for word", () => {
    const one = pad('Phase 4 · Search', '2h 8m · try 1')
    const five = pad('Phase 5 · Settings screen', '1h 8m · try 1')
    const top = (text: string) => pad(text, '')
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): a run armed and not halted ends In Focus with the pause after this phase.
    const pa = '[ Pause after this phase ]'
    expect(Object.fromEntries(Object.entries(STATES).map(([name, input]) => [name, focusK(input)]))).toEqual({
      running: [top(`${TOOLS_Q} Running: the session builds phase 4`), one, 'Next  phase 5', pa],
      checking: [top('⏳ Checking: the checker reviews phase 4'), one, 'Next  the verdict, then phase 5', pa],
      compacting: [top('🟡 Compacting: phase 4 passed · phase 5 starts in a fresh context'), one, 'Next  phase 5', pa],
      refreshing: [top('⏳ Refreshing: phase 4 goes on in a fresh context'), one, 'Next  phase 5', pa],
      // Rewritten for S10t (D:227 point 1): a choice's buttons end with Type to explain.
      'needs you': [top('🔵 Needs you: the run waits on BL-4'), '▎ Pick one · BL-4 · auto-answers in 42m',
        '▎ The search box: search as you type, or after Enter?', '▎ [ As you type ★ ]  [ After Enter ]  [ Type to explain ]', 'Next  the run goes on once you answer', pa],
      approval: [top('🔵 Needs you: the session asks to go on'), one, '▎ The session asks: approval requested', '▎ [ Approve ]  [ Deny ]', 'Next  phase 4 goes on once you approve'],
      'limit wait': [top('⏳ Limit wait: back in 50m'), five, 'Next  phase 5 goes on by itself', pa],
      paused: [top(`${PAUSE_Q} Paused: after phase 4`), pad('Phase 5 · Settings screen', ''), 'Next  phase 5, once you go on'],
      halted: [top(`🛑 Halted at ${LOOK.clockOf(new Date(NOW - 5 * 60_000).toISOString())}`), five, '▎ Max restarts reached (3, set for this run)', '▎ [ Resume ]  [ Open the log ]',
        'Next  phase 5 goes on, once you resume'],
      escape: [top(`${TOOLS_Q} Running: reading your message`), one, 'Next  phase 4 goes on after it', pa],
      done: [pad('🟢 Done: all 6 phases passed · 09:12 to 17:02', '7h 50m'), '4 restarts · 7 compactions · 1 phase took more than one try', 'Next  plan another run with /ate plan',
        '[ Open the timeline ]  [ Close ]'],
      // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (7)): Ready's Next names the yes to start beside /ate run.
      ready: [top('○ Ready: 6 phases planned · nothing runs yet'), 'Next  your yes to start, or /ate run, starts phase 1'],
      'no plan': [top('○ No plan yet: /ate plan makes one')],
    })
    // Each button keeps its press (DECISIONS 2026-10-24, "S10k's tab rows and buttons.").
    // Rewritten for S10l: In Focus's own buttons, the tab names (S10l's) left out; Done's Open the timeline beside Close.
    // Rewritten for S10o: no hotkeys (D:195); each button's role in their place (v7-plan §B.3).
    // Rewritten for S10t (D:227 point 1): the choice's Type to explain, a press that stays on In Focus.
    const buttons = (name: string) => drawK(STATES[name] as In).rows.flat().flatMap(span => (span.button === undefined ? [] : [span.button]))
      .filter(button => !button.key.startsWith('tab:')).map(button => [button.key, button.role, button.press.kind === 'page' ? button.press.ui.tab : button.press])
    expect(['needs you', 'approval', 'halted', 'done'].map(buttons)).toEqual([
      [['answer:BL-4:A', 'answer', { kind: 'answer', id: 'BL-4', letter: 'A' }], ['answer:BL-4:B', 'answer', { kind: 'answer', id: 'BL-4', letter: 'B' }],
        // Rewritten for Phase 20 slice C (DECISIONS 878 (d)): the pause button in the change role, a planned change.
        ['explain:BL-4', 'answer', 'focus'], ['pause-after', 'change', { kind: 'pause-after', set: true }]],
      [['approve', 'go', { kind: 'approve' }], ['deny', 'stop', { kind: 'deny' }]], [['resume', 'go', { kind: 'clear' }], ['open:log', 'open', 'timeline']],
      [['open:timeline', 'open', 'timeline'], ['close', 'open', { kind: 'close' }]],
    ])
  })

  // Rewritten for S10q (page:601, F7): the Escape beat is the state row's stage, with its Next, in its four states; a halt
  // never reads it. Its Next names the wait's items, or the wait alone where none is open (F26).
  test("PUB P10 S10k focus: the Escape beat reads `reading your message` on the state row, with its Next, and never on a halt", () => {
    const beat = (extra: Partial<LoopView>) => {
      const rows = focusK({ presence: 'run', view: { ...V, escape: true, ...extra } })
      return [rows[0]?.trimEnd(), rows.find(row => row.startsWith('Next  '))]
    }
    expect([beat({}), beat({ checking: true }), beat({ waiting: 'waiting on you: BL-4', asks: [ASK] }), beat({ waiting: 'waiting on you', asks: [] }),
      beat({ limitWait: true }), beat({ halted: 'blocked' })]).toEqual([
      [`${TOOLS_Q} Running: reading your message`, 'Next  phase 4 goes on after it'], ['⏳ Checking: reading your message', 'Next  the check goes on after it'],
      ['🔵 Needs you: reading your message', 'Next  the wait on BL-4 goes on after it'], ['🔵 Needs you: reading your message', 'Next  the wait goes on after it'],
      ['⏳ Limit wait: reading your message', 'Next  the wait goes on after it'], ['🛑 Halted', 'Next  phase 4 goes on, once you resume'],
    ])
  })

  // F15 (S14o's D7.4): an answer unparked phase 2 while phase 3, the phase in hand, was done, and the branch halt's Clear
  // halt kicks the scheduler's choice: Next names the phase in progress where the view holds one, else the run, never the
  // done phase. The phase in hand in progress keeps its line.
  test('PUB P14: C50 a halt whose phase in hand is done names in Next the phase in progress, else the run, never the done phase', () => {
    const next = (two: string, three: string) => focusK({ presence: 'run', view: { ...V, index: '3', halted: 'the branch changed', haltedAt: NOW,
      phases: phasesK(3).map(phase => (phase.n === 2 ? { ...phase, status: two } : phase.n === 3 ? { ...phase, status: three } : phase)) } })
      .find(row => row.startsWith('Next  '))
    expect([next('pending', 'done'), next('in-progress', 'done'), next('done', 'in-progress')]).toEqual([
      'Next  the run goes on, once you resume', 'Next  phase 2 goes on, once you resume', 'Next  phase 3 goes on, once you resume'])
  })

  test('PUB P10 S10k focus: a time is a countdown under an hour, the clock time beyond it', () => {
    expect([DASH.when(NOW + 42 * 60_000, NOW), DASH.when(NOW + 59 * 60_000, NOW), DASH.when(NOW + 3 * 3_600_000, NOW)])
      .toEqual(['in 42m', 'in 59m', `at ${LOOK.clockOf(new Date(NOW + 3 * 3_600_000).toISOString())}`])
    // Rewritten for S10q: the wait's end on the state row.
    expect(focusK({ presence: 'run', view: { ...V, ...FIVE, limitWait: true, backAt: NOW + 2 * 3_600_000 } })[0]?.trimEnd())
      .toBe(`⏳ Limit wait: back at ${LOOK.clockOf(new Date(NOW + 2 * 3_600_000).toISOString())}`)
  })

  // A body of 20 rows. Rewritten for S10q: In Focus draws one block now (D:201), so the tall body is Timeline's, its
  // summary line and 19 phases.
  const TALL: In = { presence: 'run', view: { ...V, index: '10', total: 19, done: 9, phases: phasesK(10, 19) } }
  const TALL_UI: DASH.BandUi = { tab: 'timeline', offset: 0, opened: false }

  test('PUB P10 S10k room: at most 10 body rows at rest and 15 opened, never past the room', () => {
    // The wide window (room 17): its tab row and progress line leave 13; at rest the body takes 10 with the paging row
    // under it, opened it takes 12 (the room less the paging row), never 15 past the room. A taller window opens to 15.
    const body = (columns: number, rows: number, opened: boolean) => {
      const box = drawK(TALL, columns, rows, { ...TALL_UI, opened })
      return box.rows.length - (columns === 59 ? 2 : 1) - 1 - 1
    }
    expect([body(95, 17, false), body(95, 17, true), body(95, 40, false), body(95, 40, true), body(75, 13, false), body(59, 9, false)]).toEqual([10, 12, 10, 15, 8, 3])
  })

  test('PUB P10 S10k room: paging keeps a tab\'s top two lines; the row is ↑ up ▫▪▫ ↓ more ▴ less, the first ↓ moving 5 in the small and medium windows', () => {
    const rowsAt = (columns: number, rows: number, ui: DASH.BandUi) => drawK(TALL, columns, rows, ui).rows.map(textOf)
    const pager = (columns: number, rows: number, ui: DASH.BandUi) => rowsAt(columns, rows, ui).at(-1)
    const press = (columns: number, rows: number, ui: DASH.BandUi, key: string) => {
      const found = drawK(TALL, columns, rows, ui).rows.flat().find(span => span.button?.key === key)?.button?.press
      return found?.kind === 'page' ? found.ui : null
    }
    const rest = TALL_UI
    // Medium: the first ↓ opens and moves 5; ↑ moves back; ▴ less returns to rest.
    const down = press(75, 13, rest, 'page:down')
    expect([pager(75, 13, rest), down, pager(75, 13, down ?? rest), press(75, 13, down ?? rest, 'page:up'), press(75, 13, down ?? rest, 'page:less')]).toEqual([
      '▪▫▫  ↓ 12 more', { tab: 'timeline', offset: 5, opened: true }, '↑ 5 up  ▫▪▫  ↓ 7 more  ▴ less', { tab: 'timeline', offset: 0, opened: true }, rest,
    ])
    // Wide: the first ↓ only opens.
    expect(press(95, 17, rest, 'page:down')).toEqual({ tab: 'timeline', offset: 0, opened: true })
    // Paged, the tab's top two lines stay where they are.
    const tops = [rest, down ?? rest].map(ui => rowsAt(75, 13, ui).slice(2, 4))
    expect(tops[0]).toEqual(tops[1])
    expect(tops[0]?.[1]?.startsWith('✓ 1  ')).toBe(true)
  })

  test('PUB P10 S10k band: Ready, No plan and the kept Done draw the box; a survey still comes first', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(3, 2) })
    await $.session.start(START)
    // The box's progress line and In Focus's first line (the wide window: one tab row).
    const drawn = async (props: Record<string, unknown> = {}) => {
      const ui = await bandK($, props)
      const rows = bandRows(await ui.drawn().catch(() => null))
      await ui.unmount()
      // Rewritten for S10q: In Focus's first line is the state row, padded to the box's width.
      return rows.slice(1, 3).map(row => row.trimEnd())
    }
    const noPlan = await drawn()
    const survey = await drawn({ hasSurvey: true })
    w.files[`${ROOT}/TODO_TOY.md`] = '# TODO_TOY\n'
    w.files[`${ROOT}/todo-ops/TOY/LEDGER.md`] = ledgerAt(1, 0, 6)
    await $.turn.complete(turn('The plan is written.', { turnId: 'plan' }))
    const ready = await drawn()
    await $.command.run({ command: 'ate', args: 'arm LEDGER.md', origin: { kind: 'composer' }, presentation: PRESENT })
    await $.turn.complete(turn('All phases done.\n🟢 COMPLETION STOP'))
    const done = await drawn()
    // S10n: the kept Done's phases are pinned by number (the ledger's 1 to 3); the dashes fill the width.
    expect([noPlan, survey, ready, /^── ATE ── ✓1 ✓2 ✓3 ─+ 3\/3 done ──$/.test(done[0] ?? ''), done[1]?.startsWith('🟢 Done: all 3 phases passed')]).toEqual([
      [`── ATE ── no plan here yet ${'─'.repeat(64)}`, '○ No plan yet: /ate plan makes one'], [],
      [`── ATE ── ○1 ○2 ○3 ○4 ○5 ○6 ${'─'.repeat(51)} 0/6 done ──`, '○ Ready: 6 phases planned · nothing runs yet'],
      true, true,
    ])
  })

  test('PUB P10 S10k band: Close clears the kept Done, logs it and leads to Ready', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(3, 2), [`${ROOT}/TODO_TOY.md`]: '# TODO_TOY\n', [`${ROOT}/todo-ops/TOY/LEDGER.md`]: ledgerAt(1, 0, 6) })
    await $.session.start(START)
    await $.command.run({ command: 'ate', args: 'arm LEDGER.md', origin: { kind: 'composer' }, presentation: PRESENT })
    await $.turn.complete(turn('All phases done.\n🟢 COMPLETION STOP'))
    const ui = await bandK($)
    const close = await ui.find({ key: 'close' })
    await ui.press({ key: 'close' })
    await w.clock.settle()
    const after = await ui.find({ type: 'Text', text: /^○ $/ })
    await ui.unmount()
    const again = await bandK($)
    const ready = (await again.find({ type: 'Text', text: /phases planned · nothing runs yet$/ }))?.text
    await again.unmount()
    expect([close?.props.label, close?.props.hotkey, w.store.get(`loop:${ROOT}`), eventsK(w, 'close').map(l => l.via), after !== undefined, ready, w.seen.status.at(-1)]).toEqual([
      'Close', undefined, undefined, ['a button press in the ATE band (terminal)'], true, ': 6 phases planned · nothing runs yet',
      '○ Ready · 6 phases planned · 0 compactions · 0 commits · 0 agents · 0m',
    ])
  })

  // Rewritten for S10o: no hotkeys (D:195).
  test("PUB P10 S10k band: Resume presses today's Clear halt, and Approve and Deny keep theirs, with no hotkey", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(1000)
    await $.turn.complete(turn('The build is broken.\n🛑 BLOCKED STOP'))
    await w.clock.advance(1000)
    const halted = await bandK($)
    const resume = await halted.find({ key: 'resume' })
    const sent = w.seen.submits.length + w.seen.skills.length
    await halted.press({ key: 'resume' })
    await w.clock.advance(1000)
    await halted.unmount()
    const cleared = [JSON.parse(String(w.store.get(`loop:${ROOT}`))).halted, eventsK(w, 'clear-kick').length, w.seen.submits.length + w.seen.skills.length - sent]
    await $.turn.complete(turn('May I deploy?\n⏸️ APPROVAL STOP'))
    await w.clock.advance(1000)
    const gate = await bandK($)
    const keys = [(await gate.find({ key: 'approve' }))?.props.hotkey, (await gate.find({ key: 'deny' }))?.props.hotkey, await gate.find({ key: 'resume' })]
    await gate.press({ key: 'deny' })
    await w.clock.settle()
    await gate.unmount()
    expect([resume?.props.label, resume?.props.hotkey, ...cleared, ...keys, String(w.seen.submits.at(-1)).startsWith('DENIED by the operator')]).toEqual([
      'Resume', undefined, null, 1, 1, undefined, undefined, undefined, true,
    ])
  })

  test('PUB P10 S10k band: the clocks tick once a minute', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(1000)
    const ui = await bandK($)
    const first = (await ui.find({ type: 'Text', text: /· try 1$/ }))?.text
    await w.clock.advance(60_000)
    const later = (await ui.find({ type: 'Text', text: /· try 1$/ }))?.text
    await ui.unmount()
    expect([first, later]).toEqual(['  0m · try 1', '  1m · try 1'])
  })

  // ---- Phase 10, slice S10o (DECISIONS 2026-10-26, v7 round 1; v7-plan §B.3): keys and buttons ----
  const ITEMS_O: DASH.DashItem[] = [
    { id: 'BL-4', kind: 'choice', phase: 4, text: 'The search box?', status: 'open', settlesAt: ASK.settlesAt, options: ['As you type', 'After Enter'], answer: null },
    { id: 'BL-1', kind: 'choice', phase: 3, text: 'Merge?', status: 'answered', settlesAt: null, options: ['Yes', 'No'], answer: 'Yes' },
  ]
  // Every state the box test draws, a paged body and a Backlog with its fold, each with every tab open in turn.
  const INPUTS_O: In[] = [...Object.values(STATES), TALL, { ...(STATES['needs you'] as In), items: ITEMS_O }]
  const boxesO = (columns = 75, rows = 13) => INPUTS_O.flatMap(input => DASH.TABS.map(([tab]) => drawK(input, columns, rows, { tab, offset: 0, opened: false })))
  const spansO = () => WINDOWS.flatMap(([columns, rows]) => boxesO(columns, rows).flatMap(box => box.rows.flat()))
  const buttonSpansO = () => spansO().filter(span => span.button !== undefined)
  // A span's cells as the host draws it: a plain Button its label alone, any other `[ label ]` (d.ts:1089).
  const hostCellsO = (span: DASH.Span) => (span.button === undefined ? DASH.cells(span.text) : DASH.cells(span.button.label) + (span.button.plain === true ? 0 : 4))
  // A mounted Button as the host gets it: the props that draw it, and each child's type, text, colour and weight.
  type ElO = { type?: string; key?: string; props: Record<string, any>; children?: unknown }
  const asDrawnO = (button: ElO | undefined) => {
    const kids = button?.children ?? button?.props.children
    const list = (Array.isArray(kids) ? kids : kids === undefined ? [] : [kids]) as ElO[]
    return {
      plain: button?.props.plain, variant: button?.props.variant, autoFocus: button?.props.autoFocus, dimColor: button?.props.dimColor, hotkey: button?.props.hotkey,
      kids: list.map(kid => [kid.type, shownOf(kid), kid.props?.color, kid.props?.bold]),
    }
  }
  const paneO = ($: Engine) => $.ui.mount({
    plugin: 'ate', surface: 'terminal', component: 'Pane', requestId: 'ate-gate',
    props: { title: 'ATE approval', isFocused: false, bodyColumns: 60, placement: 'inline', scroll: { offset: 0, bodyRows: 6 }, view: {} },
  })
  // A run halted on 🛑, its band; then, Resume pressed, the same run at an approval, its band and the approval pane.
  const drawnO = async ($: Engine, w: ReturnType<typeof world>) => {
    await armed($, 1)
    await w.clock.advance(1000)
    await $.turn.complete(turn('The build is broken.\n🛑 BLOCKED STOP'))
    await w.clock.advance(1000)
    const halted = await bandK($)
    const haltedButtons = (await halted.findAll({ type: 'Button' })) as ElO[]
    await halted.press({ key: 'resume' })
    await w.clock.advance(1000)
    await halted.unmount()
    await $.turn.complete(turn('May I deploy?\n⏸️ APPROVAL STOP'))
    await w.clock.advance(1000)
    const gate = await bandK($)
    const gateButtons = (await gate.findAll({ type: 'Button' })) as ElO[]
    await gate.unmount()
    const pane = await paneO($)
    const paneButtons = (await pane.findAll({ type: 'Button' })) as ElO[]
    await pane.unmount()
    return { halted: haltedButtons, gate: gateButtons, pane: paneButtons }
  }

  test("PUB P10 S10o brackets: every band button is drawn `[ label ]` with one Text child, but the tabs, the paging row and the folds; the approval pane's two too", async ($, on) => {
    const spans = buttonSpansO()
    const plainKind = (key: string) => /^(tab|page|fold):/.test(key)
    expect([
      spans.filter(span => (span.button?.plain === true) !== plainKind(span.button?.key ?? '')).map(span => span.button?.key),
      spans.filter(span => span.text !== (span.button?.plain === true ? span.button.label : `[ ${span.button?.label ?? ''} ]`)).map(span => span.text),
      [...new Set(spans.map(span => (span.button?.key ?? '').replace(/:.*/, '')))].sort(),
      // Rewritten for S10t (D:227 point 1): a choice's Type to explain is a bracketed button too.
      // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): In Focus's [ Pause after this phase ] on a run armed and not halted.
    ]).toEqual([[], [], ['answer', 'approve', 'close', 'deny', 'explain', 'fold', 'open', 'page', 'pause-after', 'resume', 'tab']])
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    const drawn = await drawnO($, w)
    const shape = (buttons: ElO[]) => buttons.map(button => [button.key, asDrawnO(button).plain === true, asDrawnO(button).kids.map(kid => kid[0])])
    const tabs = DASH.TABS.map(([id]) => [`tab:${id}`, true, ['Text']])
    // Rewritten for S10q (D:204): the halted block's Open the log beside Resume.
    expect([shape(drawn.halted), shape(drawn.gate), shape(drawn.pane)]).toEqual([
      [...tabs, ['resume', false, ['Text']], ['open:log', false, ['Text']]], [...tabs, ['approve', false, ['Text']], ['deny', false, ['Text']]],
      [['approve', false, ['Text']], ['deny', false, ['Text']]],
    ])
  })

  test('PUB P10 S10o roles: Approve and Resume green, bold and primary; Deny red; an answer amber; Open the timeline and Close no colour; an off control dim Text', async ($, on) => {
    const looks = [...new Set(buttonSpansO().filter(span => span.button?.plain !== true)
      .map(span => JSON.stringify([(span.button?.key ?? '').replace(/^answer:.*/, 'answer'), span.button?.role, span.look])))].sort()
    // Rewritten for S10t (D:227 point 1): a choice's Type to explain is amber in the answer role, as its options are.
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): In Focus's [ Pause after this phase ] on a run armed and not halted.
    // Rewritten for Phase 20 slice C (DECISIONS 878 (d)): that button in the change role's blue, never the stop role's red.
    expect(looks).toEqual([
      ['answer', 'answer', { color: 'warning' }], ['approve', 'go', { color: 'success', bold: true }], ['close', 'open', {}], ['deny', 'stop', { color: 'error' }],
      ['explain:BL-4', 'answer', { color: 'warning' }], ['open:log', 'open', {}], ['open:timeline', 'open', {}], ['pause-after', 'change', { color: 'suggestion' }],
      ['resume', 'go', { color: 'success', bold: true }],
    ].map(each => JSON.stringify(each)))
    // An off control (an end of a range): dim Text of the same cells as its button, no Button, so no stop for the ring.
    expect(DASH.fit([DASH.B({ key: 'set:cap:down', label: '<', role: 'off', press: { kind: 'close' } })], 20)).toEqual([{ text: '[ < ]', look: { dim: true } }])
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    const drawn = await drawnO($, w)
    const find = (buttons: ElO[], key: string) => asDrawnO(buttons.find(button => button.key === key))
    const go = (label: string) => ({ plain: undefined, variant: 'primary', autoFocus: undefined, dimColor: undefined, hotkey: undefined, kids: [['Text', label, 'success', true]] })
    const deny = { plain: undefined, variant: undefined, autoFocus: undefined, dimColor: undefined, hotkey: undefined, kids: [['Text', 'Deny', 'error', undefined]] }
    expect([find(drawn.halted, 'resume'), find(drawn.gate, 'approve'), find(drawn.gate, 'deny'), find(drawn.pane, 'approve'), find(drawn.pane, 'deny')])
      .toEqual([go('Resume'), go('Approve'), deny, go('Approve'), deny])
  })

  test('PUB P10 S10o no hotkeys: no button in the band or the approval pane has a hotkey, no label starts with a digit and a colon, and the hint names no digit', async ($, on) => {
    const spans = buttonSpansO()
    expect([
      spans.filter(span => span.button !== undefined && 'hotkey' in span.button).map(span => span.button?.key),
      spans.filter(span => /^(\[ )?\d: /.test(span.text) || /^\d: /.test(span.button?.label ?? '')).map(span => span.text),
      [LOOK.hintOf(STATES.approval?.view as LoopView), LOOK.hintOf(STATES.halted?.view as LoopView)],
    ]).toEqual([[], [], ['type approve or deny', 'type resume']])
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    const drawn = await drawnO($, w)
    const keyed = [...drawn.halted, ...drawn.gate, ...drawn.pane].filter(button => button.props.hotkey !== undefined).map(button => [button.key, button.props.hotkey])
    // Rewritten for S10q: 20 with the halted block's Open the log.
    expect([keyed, drawn.halted.length + drawn.gate.length + drawn.pane.length]).toEqual([[], 20])
  })

  // Its own limit, raised: 4.05 s alone, 3.75 s in a whole-kit run of four shards and 5.60 s in a one-shard run, past
  // the 5 s default, on Claude Code 2.1.340 (the controller, 2026-12-09); the drawing is the check, kept whole.
  test('PUB P10 S10o open tab: the open tab is its label in bold, plain and autoFocus, with no ▸ and no inverse; the others dim; no other button autoFocus', { timeoutMs: 15_000 }, async ($, on) => {
    const seen = DASH.TABS.map(([open]) => {
      const tabs = (drawK(STATES.running as In, 95, 17, { tab: open, offset: 0, opened: false }).rows[0] ?? []).filter(span => span.button !== undefined)
      return [open, tabs.filter(span => span.button?.autoFocus === true).map(span => [span.text, span.look, span.button?.key, span.button?.plain]),
        tabs.filter(span => span.button?.autoFocus !== true).every(span => span.button?.dim === true && span.look.dim === true && span.look.bold !== true)]
    })
    expect(seen).toEqual(DASH.TABS.map(([id, name]) => [id, [[name, { bold: true }, `tab:${id}`, true]], true]))
    const spans = spansO()
    expect([
      spans.filter(span => span.look.inverse === true).map(span => span.text), spans.filter(span => span.button?.key.startsWith('tab:') && span.text.includes('▸')).map(span => span.text),
      WINDOWS.every(([columns, rows]) => boxesO(columns, rows).every(box => box.rows.flat().filter(span => span.button?.autoFocus === true).length === 1)),
    ]).toEqual([[], [], true])
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(1000)
    const band = await bandK($)
    const buttons = (await band.findAll({ type: 'Button' })) as ElO[]
    await band.unmount()
    expect([buttons.filter(button => button.props.autoFocus !== undefined).map(button => button.key), asDrawnO(buttons.find(button => button.key === 'tab:focus')),
      asDrawnO(buttons.find(button => button.key === 'tab:backlog'))]).toEqual([
      ['tab:focus'], { plain: true, variant: undefined, autoFocus: true, dimColor: undefined, hotkey: undefined, kids: [['Text', 'In Focus', undefined, true]] },
      { plain: true, variant: undefined, autoFocus: undefined, dimColor: true, hotkey: undefined, kids: [['Text', 'Backlog', undefined, undefined]] },
    ])
  })

  test('PUB P10 S10o box: with the brackets, every row of every state, window and tab within the box as the host draws it, and no button left out', () => {
    expect(WINDOWS.flatMap(([columns, rows]) => boxesO(columns, rows).flatMap(box => box.rows
      .filter(row => row.reduce((n, span) => n + hostCellsO(span), 0) > columns - 4).map(row => `${columns}: ${textOf(row)}`)))).toEqual([])
    const keysOf = (input: In, columns: number, rows: number, ui: DASH.BandUi = DASH.BAND_REST) =>
      drawK(input, columns, rows, ui).rows.flat().flatMap(span => (span.button === undefined || span.button.key.startsWith('tab:') ? [] : [span.button.key]))
    // Each width, in a window tall enough that nothing is paged. Rewritten for S10t (D:227 point 1): the choice's Type to explain.
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): then [ Pause after this phase ], the run armed and not halted.
    expect(WINDOWS.map(([columns]) => [keysOf(STATES['needs you'] as In, columns, 40), keysOf(STATES.approval as In, columns, 40), keysOf(STATES.halted as In, columns, 40)]))
      .toEqual(WINDOWS.map(() => [['answer:BL-4:A', 'answer:BL-4:B', 'explain:BL-4', 'pause-after'], ['approve', 'deny'], ['resume', 'open:log']]))
    // Six answers of 15 cells wrap in the small window two to a row, each counted with its brackets (three would fit
    // counted without them): every one drawn, every row within the box. Rewritten for S10t (D:227 point 1): then Type to explain.
    const options = ['Search as typed', 'Search on Enter', 'Search on pause', 'Search by a key', 'Ask me later on', 'Something other']
    const many: In = { presence: 'run', view: { ...V, waiting: 'waiting on you: BL-4', asks: [{ ...ASK, options }] } }
    expect([keysOf(many, 59, 40), drawK(many, 59, 40).rows.filter(row => row.reduce((n, span) => n + hostCellsO(span), 0) > 55).map(textOf)])
      .toEqual([[...options.map((_, k) => `answer:BL-4:${'ABCDEF'[k]}`), 'explain:BL-4', 'pause-after'], []])
  })

  // ---- Phase 10, slice S10q (version 8, page:969-1005; D:200-204): In Focus ----
  const nextQ = (rows: string[]) => rows.find(row => row.startsWith('Next  ')) ?? null
  const bodyQ = (input: In, columns = 75, rows = 13) => {
    const box = drawK(input, columns, rows).rows
    return box.slice(box.findIndex(row => textOf(row).startsWith('── ATE ──')) + 1)
  }

  test("PUB P10 S10q rows: each state's In Focus rows at the page's sample, word for word: the state row, the phase row with no mark, the context line, the block, Next", () => {
    const ctx = 'Main  CTX ▰▰▰▰▰▰▱▱▱▱  183k of 300k'
    const top = (text: string, right = '') => pad(text, right)
    const four = (right: string) => pad('Phase 4 · Search', right)
    const five = (right: string) => pad('Phase 5 · Settings screen', right)
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): a run armed and not halted ends In Focus with the pause after this phase.
    const pa = '[ Pause after this phase ]'
    expect(Object.fromEntries(Object.entries(STATES_Q).map(([name, input]) => [name, focusK(input)]))).toEqual({
      running: [top(`${TOOLS_Q} Running: the session builds phase 4`), four('1h 36m · try 1'), ctx, 'Next  the check, then phase 5', pa],
      refreshing: [top('⏳ Refreshing: phase 4 goes on in a fresh context'), four('1h 36m · try 1'), ctx, 'Next  the check, then phase 5', pa],
      due: [top('⏳ Checking: the checker starts on phase 4'), four('2h 8m · try 1'), ctx, 'Next  the verdict, then phase 5', pa],
      checking: [top('⏳ Checking: the checker reviews phase 4'), four('2h 8m · try 1'), ctx, 'Next  the verdict, then phase 5', pa],
      compacting: [top('🟡 Compacting: phase 4 passed · phase 5 starts in a fresh context'), four('2h 14m · try 1'), ctx, 'Next  phase 5: Settings screen', pa],
      // Rewritten for S10t (D:227 point 1): a choice's buttons end with Type to explain.
      'needs you': [top('🔵 Needs you: phase 4 waits on BL-4'), four('2h 36m · try 1'), '▎ Pick one · BL-4 · auto-answers in 42m',
        '▎ The search box: search as you type, or after Enter?', '▎ [ As you type ★ ]  [ After Enter ]  [ Type to explain ]', 'Next  phase 4 goes on once you answer', pa],
      approval: [top('🔵 Needs you: the session asks to go on'), four('2h 36m · try 1'), '▎ The session asks: approval requested', '▎ [ Approve ]  [ Deny ]',
        'Next  phase 4 goes on once you approve'],
      paused: [top(`${PAUSE_Q} Paused: after phase 4`), five(''), 'Next  phase 5, once you go on'],
      'limit wait': [top('⏳ Limit wait: back in 12m'), five('6m · try 1'), ctx, 'Next  phase 5 goes on by itself', pa],
      halted: [top('🛑 Halted at 15:40'), five('48m · try 3'), '▎ Max restarts reached (3, set for this run)', '▎ [ Resume ]  [ Open the log ]', 'Next  try 4, once you resume'],
      escape: [top(`${TOOLS_Q} Running: reading your message`), four('1h 36m · try 1'), ctx, 'Next  phase 4 goes on after it', pa],
      done: [top('🟢 Done: all 6 phases passed · 09:12 to 17:02', '7h 50m'), '4 restarts · 7 compactions · 1 phase took more than one try',
        'Next  plan another run with /ate plan', '[ Open the timeline ]  [ Close ]'],
      // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (7)): Ready's Next names the yes to start beside /ate run.
      ready: [top('○ Ready: 6 phases planned · nothing runs yet'), 'Next  your yes to start, or /ate run, starts phase 1'],
      'no plan': [top('○ No plan yet: /ate plan makes one')],
    })
    // The state row's word bold in its frame's tone (page:420), no colour where the frame is dim; the emoji and the stage
    // plain; the time at the right dim.
    const word = (name: string) => (bodyQ(STATES_Q[name] as In)[0] ?? []).filter(span => span.text.trim() !== '').map(span => [span.text, span.look])
    const tone = (color?: string) => (color === undefined ? { bold: true } : { color, bold: true })
    expect(['running', 'compacting', 'needs you', 'approval', 'halted', 'done', 'limit wait', 'paused', 'ready', 'no plan'].map(word)).toEqual([
      [[`${TOOLS_Q} `, {}], ['Running', tone('suggestion')], [': the session builds phase 4', {}]],
      [['🟡 ', {}], ['Compacting', tone('suggestion')], [': phase 4 passed · phase 5 starts in a fresh context', {}]],
      [['🔵 ', {}], ['Needs you', tone('warning')], [': phase 4 waits on BL-4', {}]], [['🔵 ', {}], ['Needs you', tone('warning')], [': the session asks to go on', {}]],
      [['🛑 ', {}], ['Halted', tone('error')], [' at 15:40', {}]],
      [['🟢 ', {}], ['Done', tone('success')], [': all 6 phases passed · 09:12 to 17:02', {}], ['  7h 50m', { dim: true }]],
      [['⏳ ', {}], ['Limit wait', tone()], [': back in 12m', {}]], [[`${PAUSE_Q} `, {}], ['Paused', tone()], [': after phase 4', {}]],
      [['○ ', {}], ['Ready', tone()], [': 6 phases planned · nothing runs yet', {}]], [['○ ', {}], ['No plan yet', tone()], [': /ate plan makes one', {}]],
    ])
    // The phase row and the context line (page:943, :985); approval's and a halt's block heads (page:963, :966); Done's
    // second row (page:974).
    const spans = (name: string, at: number) => (bodyQ(STATES_Q[name] as In)[at] ?? []).filter(span => span.text.trim() !== '').map(span => [span.text, span.look])
    expect([spans('running', 1), spans('running', 2), spans('approval', 2), spans('halted', 2), spans('done', 1)]).toEqual([
      [['Phase 4', { bold: true }], [' · Search', { bold: true }], ['  1h 36m · try 1', { dim: true }]],
      [['Main', { bold: true }], ['  CTX ', { dim: true }], ['▰▰▰▰▰▰▱▱▱▱', {}], ['  183k of 300k', { dim: true }]],
      [['▎ ', { color: 'warning' }], ['The session asks: ', { color: 'warning', bold: true }], ['approval requested', {}]],
      [['▎ ', { color: 'error' }], ['Max restarts reached (3', { color: 'error', bold: true }], [', set for this run', { color: 'error', bold: true }], [')', { color: 'error', bold: true }]],
      [['4 restarts', {}], [' · 7 compactions', {}], [' · 1 phase took more than one try', { dim: true }]],
    ])
    // F15: Done's second row with no phase that took more than one try, one, and several.
    const done = STATES_Q.done as In
    const second = (attempts: number[]) =>
      focusK({ ...done, view: { ...(done.view as LoopView), phases: (done.view as LoopView).phases.map((phase, k) => ({ ...phase, attempts: attempts[k] ?? 1 })) } })[1]
    expect([second([1, 1, 1, 1, 1, 1]), second([1, 1, 2, 1, 1, 1]), second([3, 1, 2, 1, 2, 1])]).toEqual([
      '4 restarts · 7 compactions', '4 restarts · 7 compactions · 1 phase took more than one try', '4 restarts · 7 compactions · 3 phases took more than one try',
    ])
  })

  test('PUB P10 S10q stage and next: the last phase, a parked lower one, no checker, a phase not yet kicked, a move past n + 1, both refreshes, the halts and their gaps, a wait with no end', () => {
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): a run armed and not halted ends In Focus with the pause after this phase.
    const run = (view: Partial<LoopView>, extra: Partial<DASH.DashInput> = {}, clock = '13:20', columns = 75) => focusK(ofQ(view, clock, extra), columns)
    // F2: the last phase, every other done; then a lower phase still parked.
    const six = { index: '6', title: 'Release notes', done: 5, phases: [...PASSED_Q.slice(0, 4), doneQ(5, '13:58', '14:40'), { ...FOUR_Q[3] as PhaseQ, n: 6 }] }
    const low = { ...six, phases: six.phases.map(phase => (phase.n === 2 ? { ...phase, status: 'parked', parkedOn: ['BL-3'] } : phase)) }
    expect([nextQ(run(six)), nextQ(run({ ...six, checking: true })), nextQ(run(low)), nextQ(run({ ...low, checking: true }))]).toEqual([
      'Next  the check, then the run is done', 'Next  the verdict, then the run is done', 'Next  the check, then phase 2', 'Next  the verdict, then phase 2',
    ])
    // F3: no checker; F4: a phase not yet kicked has no time and no try 0.
    const bare = { settings: { budget: 300_000, yolo: true } }
    expect([nextQ(run({}, bare)), nextQ(run(six, bare)), run({ attempt: 0, phases: FOUR_Q.map(phase => (phase.n === 4 ? pendingQ(4) : phase)) })[1]])
      .toEqual(['Next  phase 5', 'Next  the run is done', pad('Phase 4 · Search', '')])
    // F5: a PASS whose next runnable phase is not n + 1: the passed phase in the phase row, the kick's phase and title next.
    const past = { phases: [...PAST_Q, doneQ(4, '11:44', '13:57'), doneQ(5, '09:00', '09:10'), pendingQ(6)], moment: { kind: 'compacting', cause: 'pass', from: 4, next: 6 } as const }
    expect(run(past, {}, '13:58')).toEqual([pad('🟡 Compacting: phase 4 passed · phase 6 starts in a fresh context', ''), pad('Phase 4 · Search', '2h 14m · try 1'),
      'Main  CTX ▰▰▰▰▰▰▱▱▱▱  183k of 300k', 'Next  phase 6: Release notes', '[ Pause after this phase ]'])
    // F6: a 🔵's skip-ahead (the kick's phase in hand, not yet kicked) and a FAIL (the same phase at its old try).
    const skip = { ...FIVE_VQ, attempt: 0, phases: [...PAST_Q, { ...FOUR_Q[3] as PhaseQ, status: 'parked', parkedOn: ['BL-4'] }, pendingQ(5), pendingQ(6)],
      moment: { kind: 'refreshing', cause: 'skip', from: 4, next: 5 } as const }
    const fail = { moment: { kind: 'refreshing', cause: 'fail', from: 4, next: 4 } as const }
    expect([run(skip).filter(row => !row.startsWith('Main')), run(fail).filter(row => !row.startsWith('Main'))]).toEqual([
      [pad('⏳ Refreshing: phase 5 starts in a fresh context', ''), pad('Phase 5 · Settings screen', ''), 'Next  the check, then phase 6', '[ Pause after this phase ]'],
      [pad('⏳ Refreshing: phase 4 goes on in a fresh context', ''), pad('Phase 4 · Search', '1h 36m · try 1'), 'Next  the check, then phase 5', '[ Pause after this phase ]'],
    ])
    // F11, F24: each halt's reason and Next: the re-kick cap's with and without the run's own cap; a Deny's (the 🛑 the
    // denied session ends with, as ATE writes it); a blocked row's; any other; the re-kick cap's at a park.
    const halt = (view: Partial<LoopView>) => run({ ...FIVE_VQ, attempt: 3, phases: FIVE_Q(3), haltedAt: clockQ('15:40'), ...view }, {}, '15:40', 95)
    const reason = (rows: string[]) => [rows.find(row => row.startsWith('▎ ') && !row.includes('[ ')), nextQ(rows)]
    const blockedRow = FIVE_Q(5).map(phase => (phase.n === 5 ? { ...phase, status: 'blocked' } : phase))
    expect([
      reason(halt({ halted: 're-kick cap 3 reached', capSet: true })), reason(halt({ halted: 're-kick cap 30 reached' })), reason(halt({ halted: 'blocked' })),
      reason(halt({ halted: 'blocked: phase 5 failed its checker five times; its reasons are in e5.md', attempt: 5, phases: blockedRow })),
      reason(halt({ halted: 'handoff: the operator must act' })),
      reason(halt({ halted: 're-kick cap 3 reached', capSet: true, index: '4', title: 'Search', attempt: 1, phases: PARKED_Q })),
    ]).toEqual([
      ['▎ Max restarts reached (3, set for this run): raise Max restarts in Settings, then resume', 'Next  try 4, once you resume'], ['▎ Max restarts reached (30): raise Max restarts in Settings, then resume', 'Next  try 4, once you resume'],
      ['▎ blocked', 'Next  phase 5 goes on, once you resume'],
      ['▎ blocked: phase 5 failed its checker five times; its reasons are in e5.md', 'Next  phase 5 reopens, once you resume'],
      ['▎ handoff: the operator must act', 'Next  phase 5 goes on, once you resume'], ['▎ Max restarts reached (3, set for this run): raise Max restarts in Settings, then resume', 'Next  the run goes on, once you resume'],
    ])
    // F13: a halt with no phase in hand, and one with no halt time; F14: a limit wait with no reset time; F25: an approval
    // with no phase in hand.
    expect([
      halt({ halted: 'blocked', index: 'COMPLETE', title: null, attempt: null }), halt({ halted: 'blocked', haltedAt: null }).slice(0, 2),
      run({ ...FIVE_VQ, phases: FIVE_Q(1), limitWait: true, backAt: null }, {}, '14:58')[0],
      run({ gate: 'approval', halted: 'approval requested', index: 'COMPLETE', title: null, attempt: null }),
    ]).toEqual([
      [pad('🛑 Halted at 15:40', '', 91), '▎ blocked', '▎ [ Resume ]  [ Open the log ]', 'Next  the run goes on, once you resume'],
      [pad('🛑 Halted', '', 91), pad('Phase 5 · Settings screen', '48m · try 3', 91)],
      pad('⏳ Limit wait', ''),
      [pad('🔵 Needs you: the session asks to go on', ''), '▎ The session asks: approval requested', '▎ [ Approve ]  [ Deny ]', 'Next  the run goes on once you approve'],
    ])
  })

  test("PUB P10 S10q needs you: one block, the first id the waiting phase waits on; the run where none waits; the wait's own words with no open id; a phase parked while another runs draws nothing", () => {
    const BL5: LookAsk = { id: 'BL-5', kind: 'choice', text: 'Which colour?', settles: null, settlesAt: null, options: ['Red', 'Blue'] }
    const GOAL: LookAsk = { id: 'BL-6', kind: 'goal', text: 'Which name does the app show?', settles: null, settlesAt: null, options: [] }
    const wait = (asks: LookAsk[], view: Partial<LoopView>, clock = '14:20') =>
      ofQ({ waiting: `waiting on you: ${asks.map(ask => ask.id).join(', ')}`, asks, openItems: asks.length, ...view }, clock)
    const on4 = (ids: string[]) => ({ phases: FOUR_Q.map(phase => (phase.n === 4 ? { ...phase, status: 'parked', parkedOn: ids } : phase)) })
    const keys = (input: In) => drawK(input).rows.flat().flatMap(span => (span.button === undefined || span.button.key.startsWith('tab:') ? [] : [span.button.key]))
    const four = pad('Phase 4 · Search', '2h 36m · try 1')
    // F8: one id is the rows test's; two ids, in the row's order; a goal first.
    const two = wait([BL4_Q, BL5], on4(['BL-5', 'BL-4']))
    const goal = wait([BL4_Q, GOAL], on4(['BL-6', 'BL-4']))
    // A closed id on the waiting phase's row is never named (BL-2 is answered: the wait's open items leave it out).
    const closed = wait([BL4_Q], on4(['BL-2', 'BL-4']))
    // Rewritten for S10t (D:227 point 1, v7-plan §C.1.3 item 3): a choice's buttons end with Type to explain, and a goal
    // with no options ends with its field, which a row counts as 20 cells.
    const typed = `▎ YOUR RESPONSE: ${' '.repeat(20)}`
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): a run armed and not halted ends In Focus with the pause after this phase.
    expect([focusK(two), keys(two), focusK(goal), keys(goal), focusK(closed)[0]]).toEqual([
      [pad('🔵 Needs you: phase 4 waits on BL-5 and BL-4', ''), four, '▎ Pick one · BL-5', '▎ Which colour?', '▎ [ Red ]  [ Blue ]  [ Type to explain ]', 'Next  phase 4 goes on once you answer',
        '[ Pause after this phase ]'],
      ['answer:BL-5:A', 'answer:BL-5:B', 'explain:BL-5', 'pause-after'],
      [pad('🔵 Needs you: phase 4 waits on BL-6 and BL-4', ''), four, '▎ Needs an answer · BL-6', '▎ Which name does the app show?', typed, 'Next  phase 4 goes on once you answer',
        '[ Pause after this phase ]'], ['pause-after'],
      pad('🔵 Needs you: phase 4 waits on BL-4', ''),
    ])
    // With no waiting phase: every phase done with an item holding COMPLETE; prerequisite items before phase 1; no open id.
    const finished = wait([{ ...BL5, id: 'BL-9' }], { index: 'COMPLETE', title: null, attempt: null, done: 6, phases: (STATES_Q.done?.view as LoopView).phases }, '17:05')
    const first = wait([{ ...GOAL, id: 'P0.1' }, { ...BL5, id: 'P0.2' }], { index: '1', title: 'Scaffold the app', attempt: 0, done: 0, phases: [1, 2, 3, 4, 5, 6].map(pendingQ) }, '08:55')
    const none = ofQ({ waiting: 'waiting on you', asks: [], phases: FOUR_Q }, '14:20')
    expect([focusK(finished), focusK(first), focusK(none)]).toEqual([
      // Rebased for Phase 22 (polish 38): every phase done, no phase follows, so no pause after this phase is drawn.
      [pad('🔵 Needs you: the run waits on BL-9', ''), '▎ Pick one · BL-9', '▎ Which colour?', '▎ [ Red ]  [ Blue ]  [ Type to explain ]', 'Next  the run goes on once you answer'],
      [pad('🔵 Needs you: the run waits on P0.1 and P0.2', ''), '▎ Needs an answer · P0.1', '▎ Which name does the app show?', typed, 'Next  the run goes on once you answer', '[ Pause after this phase ]'],
      [pad('🔵 Needs you', ''), '▎ waiting on you', 'Next  the run goes on once you answer', '[ Pause after this phase ]'],
    ])
    // F23: the waiting phase is not the phase in hand: its row has no title, its own time and try.
    const three = wait([BL4_Q], { ...FIVE_VQ, phases: [doneQ(1, '09:12', '10:02'), doneQ(2, '10:04', '10:50'),
      { n: 3, status: 'parked', attempts: 2, startedAt: at('10:52'), doneAt: null, parkedOn: ['BL-4'] }, doneQ(4, '11:44', '13:57'), FIVE_Q(1)[4] as PhaseQ, pendingQ(6)] }, '15:00')
    expect(focusK(three).slice(0, 2).concat(nextQ(focusK(three)) ?? '')).toEqual([pad('🔵 Needs you: phase 3 waits on BL-4', ''), pad('Phase 3', '4h 8m · try 2'),
      'Next  phase 3 goes on once you answer'])
    // F9: a phase parked while another runs: In Focus draws nothing for it.
    const parked = ofQ({ openItems: 1, phases: FOUR_Q.map(phase => (phase.n === 2 ? { ...phase, status: 'parked', parkedOn: ['BL-3'] } : phase)) }, '13:20')
    expect(focusK(parked)).toEqual(focusK(STATES_Q.running as In))
  })

  // S10v (V10-27): the block's first row is the kind's label, not its word, as SPEC:1103 quotes it, for each of the four kinds.
  test('PUB P10 S10v labels: the needs-you block names its item by the label of its kind, for each of the four kinds', () => {
    const first = (kind: LookAsk['kind']) => {
      const ask: LookAsk = { id: 'BL-7', kind, text: 'Look at it.', settles: null, settlesAt: null, options: kind === 'choice' ? ['Yes', 'No'] : [] }
      const phases = FOUR_Q.map(phase => (phase.n === 4 ? { ...phase, status: 'parked', parkedOn: ['BL-7'] } : phase))
      return focusK(ofQ({ waiting: 'waiting on you: BL-7', asks: [ask], openItems: 1, phases }, '14:20'))[2]
    }
    expect((['choice', 'credential', 'qa', 'goal'] as LookAsk['kind'][]).map(first))
      .toEqual(['▎ Pick one · BL-7', '▎ Needs a key · BL-7', '▎ Needs a look · BL-7', '▎ Needs an answer · BL-7'])
  })

  test('PUB P10 S10q context line: the main session against Compact at in the working states only; none with no figure; full past Compact at; the window with no Compact at; the buttons in view in the small window', () => {
    const ctxOf = (input: In) => focusK(input).find(row => row.startsWith('Main  CTX ')) ?? null
    expect(Object.fromEntries(Object.entries(STATES_Q).map(([name, input]) => [name, ctxOf(input) !== null]))).toEqual({
      running: true, refreshing: true, due: true, checking: true, compacting: true, 'needs you': false, approval: false, paused: false, 'limit wait': true, halted: false,
      escape: true, done: false, ready: false, 'no plan': false,
    })
    const running = STATES_Q.running as In
    const usage = (context: DASH.DashUsage['context']): DASH.DashUsage => ({ context, rateLimits: [] })
    expect([
      ctxOf({ ...running, usage: null }), ctxOf({ ...running, usage: undefined }), ctxOf({ ...running, usage: usage({ window: 1_000_000 }) }),
      ctxOf({ ...running, usage: usage({ tokens: 350_000, window: 1_000_000 }) }), ctxOf({ ...running, settings: { yolo: true } }),
      ctxOf({ ...running, settings: null, usage: usage({ tokens: 183_000, window: 1_000_000, percent: 40 }) }),
    ]).toEqual([null, null, null, 'Main  CTX ▰▰▰▰▰▰▰▰▰▰  350k of 300k', 'Main  CTX ▰▰▱▱▱▱▱▱▱▱  183k of 1M', 'Main  CTX ▰▰▰▰▱▱▱▱▱▱  183k of 1M'])
    // The small window (room 4): Next gives way, then needs you's phase row, which its state row names; every button stays.
    expect(['needs you', 'approval', 'halted', 'running'].map(name => focusK(STATES_Q[name] as In, 59, 9))).toEqual([
      [pad('🔵 Needs you: phase 4 waits on BL-4', '', 55), '▎ Pick one · BL-4 · auto-answers in 42m', '▎ The search box: search as you type, or after Enter?',
        '▎ [ As you type ★ ]  [ After Enter ]'],
      [pad('🔵 Needs you: the session asks to go on', '', 55), pad('Phase 4 · Search', '2h 36m · try 1', 55), '▎ The session asks: approval requested', '▎ [ Approve ]  [ Deny ]'],
      [pad('🛑 Halted at 15:40', '', 55), pad('Phase 5 · Settings screen', '48m · try 3', 55), '▎ Max restarts reached (3, set for this run)', '▎ [ Resume ]  [ Open the log ]'],
      [pad(`${TOOLS_Q} Running: the session builds phase 4`, '', 55), pad('Phase 4 · Search', '1h 36m · try 1', 55), 'Main  CTX ▰▰▰▰▰▰▱▱▱▱  183k of 300k',
        'Next  the check, then phase 5'],
    ])
  })

  test('PUB P10 S10q open the log: Resume, then Open the log, an open-role page press to Timeline with the halted phase in view, on its first page, a middle one and the last', () => {
    const fourteen = (n: number): In => ({ presence: 'run', view: { ...V, index: String(n), title: 'Step', total: 14, done: n - 1, halted: 'blocked', haltedAt: NOW - 60_000,
      phases: phasesK(n, 14) } })
    const seen = (n: number) => {
      const input = fourteen(n)
      const buttons = drawK(input).rows.flat().flatMap(span => (span.button === undefined || span.button.key.startsWith('tab:') ? [] : [span.button]))
      const log = buttons.find(button => button.key === 'open:log')
      const ui = log?.press.kind === 'page' ? log.press.ui : null
      const rows = ui === null ? [] : drawK(input, 75, 13, ui).rows.map(textOf)
      return [buttons.map(button => button.key), log?.role, log?.label, ui, rows.some(row => row.startsWith(`■ ${String(n).padEnd(2)} `))]
    }
    expect([1, 7, 14].map(seen)).toEqual([[1, 0], [7, 2], [14, 7]].map(([n, offset]) => [
      ['resume', 'open:log'], 'open', 'Open the log', { tab: 'timeline', offset, opened: false }, true,
    ]))
  })

  test("PUB P10 S10q box: the state row is the one row with an emoji, exactly the box's inner width in every state and window; a narrow window cuts the stage at a word, keeps the time at the right and every block's buttons", () => {
    const off = [...Object.entries(STATES), ...Object.entries(STATES_Q)].flatMap(([name, input]) => WINDOWS.flatMap(([columns, rows]) => {
      const row = bodyQ(input, columns, rows)[0] ?? []
      const state = DASH.bandState({ presence: input.presence, view: input.view, paused: input.paused })
      return textOf(row).startsWith(`${LOOK.MARKS[state]} `) && rowCells(row) === columns - 4 ? [] : [`${name} ${columns}: ${textOf(row)}`]
    }))
    expect(off).toEqual([])
    // F19: 45 columns (w 41) and 35 (w 31).
    const narrow = (name: string, columns: number) => bodyQ(STATES_Q[name] as In, columns, 40).map(textOf)
    const keysAt = (name: string, columns: number) =>
      drawK(STATES_Q[name] as In, columns, 40).rows.flat().flatMap(span => (span.button === undefined || span.button.key.startsWith('tab:') ? [] : [span.button.key]))
    // Rewritten for S10t (D:227 point 1): the choice's Type to explain, wrapped to its own row at 45 columns.
    expect([narrow('done', 45)[0], narrow('compacting', 45)[0], narrow('halted', 35)[1], ['needs you', 'approval', 'halted'].map(name => keysAt(name, 45))]).toEqual([
      pad('🟢 Done: all 6 phases passed…', '7h 50m', 41), pad('🟡 Compacting: phase 4 passed · phase 5…', '', 41), pad('Phase 5', '48m · try 3', 31),
      [['answer:BL-4:A', 'answer:BL-4:B', 'explain:BL-4', 'pause-after'], ['approve', 'deny'], ['resume', 'open:log']],
    ])
    expect([35, 45].flatMap(columns => Object.values(STATES_Q).flatMap(input => drawK(input, columns, 40).rows
      .filter(row => row.reduce((n, span) => n + hostCellsO(span), 0) > columns - 4).map(row => `${columns}: ${textOf(row)}`)))).toEqual([])
  })

  test("PUB P10 S10q pane gap: the approval pane's Approve and Deny sit in one Box two cells apart, as the band's buttons; the band's approval block unchanged", async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(1000)
    await $.turn.complete(turn('May I deploy?\n⏸️ APPROVAL STOP'))
    await w.clock.advance(1000)
    const pane = await paneO($)
    const boxes = (await pane.findAll({ type: 'Box' })) as ElO[]
    await pane.unmount()
    const kidsOf = (box: ElO) => {
      const kids = box.children ?? box.props.children
      return (Array.isArray(kids) ? kids : kids === undefined ? [] : [kids]) as (ElO | undefined)[]
    }
    const held = boxes.filter(box => kidsOf(box).some(kid => kid?.type === 'Button'))
    expect([held.map(box => [box.props.gap, kidsOf(box).map(kid => kid?.props.label)]), focusK(STATES.approval as In).filter(row => row.includes('[ Approve ]'))]).toEqual([
      [[2, ['Approve', 'Deny']]], ['▎ [ Approve ]  [ Deny ]'],
    ])
  })

  // ---- Phase 10, slice S10u-3: In Focus's ◆ row, the notice that the checks follow the operator's answer (D:198; page:1002) ----

  test("PUB P10 S10u row edge: the ◆ row is In Focus's row after Next while the answer that opened its follow-up is the newest change and FOOTER_MS has not passed since it, as the footer's; never for another change", () => {
    const running = STATES_Q.running as In
    const now = running.now as number
    const follow = { phases: [5, 6], chosen: 'build' }
    const rowsAt = (change: DASH.DashChange | null) => focusK({ ...running, change }, 95, 17)
    const diamonds = (change: DASH.DashChange | null) => rowsAt(change).filter(row => row.startsWith('◆ '))
    const inside = rowsAt({ event: 'item-answered', id: 'BL-4', at: now - DASH.FOOTER_MS + 1, follow })
    expect([
      inside[inside.findIndex(row => row.startsWith('Next  ')) + 1], diamonds({ event: 'item-answered', id: 'BL-4', at: now - DASH.FOOTER_MS, follow }),
      diamonds({ event: 'item-answered', id: 'BL-4', at: now }), diamonds({ event: 'close', at: now, follow }), diamonds(null),
    ]).toEqual(["◆ Phases 5 and 6's checks follow your answer: build", [], [], [], []])
    // Added for the planted bugs that survived the first run: the ◆ is amber, and the value is drawn on one line.
    const spans = drawK({ ...running, change: { event: 'item-answered', id: 'BL-4', at: now, follow } }, 95, 17).rows.flat()
    expect([spans.find(span => span.text === '◆ ')?.look, diamonds({ event: 'item-answered', id: 'BL-4', at: now, follow: { phases: [5], chosen: 'build\n  it   now' } })]).toEqual([
      { color: 'warning' }, ["◆ Phase 5's checks follow your answer: build it now"],
    ])
  })

  test("PUB P10 S10u row room: in needs you, approval and halted the ◆ row is drawn only where In Focus has room left, so the small window's block keeps its buttons on its page; with room it is the row after Next", () => {
    const withFollow = (input: In): In => ({ ...input, change: { event: 'item-answered', id: 'BL-9', at: (input.now as number) - 10_000, follow: { phases: [5], chosen: 'build' } } })
    const names = ['needs you', 'approval', 'halted']
    const small = names.map(name => {
      const shown = focusK(withFollow(STATES_Q[name] as In), 59, 9).filter(row => !row.startsWith('✓ '))
      return [JSON.stringify(shown) === JSON.stringify(focusK(STATES_Q[name] as In, 59, 9)), shown.some(row => row.includes(' ]'))]
    })
    const big = names.map(name => {
      const rows = focusK(withFollow(STATES_Q[name] as In), 95, 17)
      return rows[rows.findIndex(row => row.startsWith('Next  ')) + 1]
    })
    const ROW = "◆ Phase 5's checks follow your answer: build"
    expect([small, big]).toEqual([[[true, true], [true, true], [true, true]], [ROW, ROW, ROW]])
    // Added for a planted bug that survived the first run: in a working state the ◆ row is drawn though the room is
    // short, and pages as any row does.
    const running = STATES_Q.running as In
    const pages = (input: In) => focusK(input, 59, 9).some(row => /↓ \d+ more/.test(row))
    expect([pages(withFollow(running)), pages(running)]).toEqual([true, false])
  })

  // ---- Phase 13, slice S13a (C02, the look's note 2): the wait's words in the singular for one phase, "them" kept for
  // any count of items ----
  test('PUB P13: note 2, one phase waits in the singular', () => {
    const open = [{ id: 'BL-2', kind: 'goal', status: 'open' }]
    const row = (n: number, status: string, needs: number[]) => ({
      n, title: `Step ${n}`, status, attempts: 1, fails: 0, needs, snapshot: null, brief: null, verdicts: [], startedAt: null, doneAt: null,
    })
    const parked = (n: number) => ({ ...row(n, 'parked', []), parkedOn: ['BL-2'] })
    const next = (phases: Record<string, unknown>[]) =>
      LOOP.schedule({ schema: 1, name: 'RUN', plan: null, ledger: 'todo-ops/RUN/LEDGER.md', epoch: 1, phases } as never, open as never) as { waiting?: string }
    // The wait's words (L:194): one phase parked on BL-2, then two.
    const one = next([row(0, 'done', []), row(1, 'done', [0]), parked(2)])
    const two = next([row(0, 'done', []), parked(1), parked(2)])
    // The halt's words (L:185): a blocked row with nothing runnable, alone, then with a row behind it.
    const halts = [next([row(0, 'done', []), row(1, 'blocked', [0])]), next([row(0, 'blocked', []), row(1, 'pending', [0])])].map(each => each.waiting)
    // The band's In Focus line where no ask is drawn (D:371) shows the words as the scheduler gave them.
    const line = focusK(ofQ({ waiting: one.waiting ?? null, asks: [] }, '14:20'))[1]
    expect([one, two.waiting, halts, line]).toEqual([
      { kind: 'none', waiting: 'waiting on you: BL-2 (phase 2 waits on them)', wait: { items: ['BL-2'], phases: [2] } },
      'waiting on you: BL-2 (phases 1, 2 wait on them)',
      ['phase 1 waits on phase 1 (blocked)', 'phases 0, 1 wait on phase 0 (blocked)'],
      '▎ waiting on you: BL-2 (phase 2 waits on them)',
    ])
  })
})

describe('PUB P10 S10l: the six tabs, the footer and the panes', () => {
  // The page's sample run (v6-plan §6), as ATE's own view and records hold it, the clock at 14:20 local time.
  const NOW = new Date('2026-10-24T14:20:00').getTime()
  const at = (hhmm: string) => new Date(`2026-10-24T${hhmm}:00`).toISOString()
  const TITLES = ['Notes model', 'The editor', 'Sync with the server', 'Search', 'Settings screen', 'Release notes']
  const phasesL = (live: number, n = 6) => Array.from({ length: n }, (_, k) => ({
    n: k + 1, status: k + 1 < live ? 'done' : k + 1 === live ? 'in-progress' : 'pending', attempts: k + 1 > live ? 0 : k === 2 ? 2 : 1,
    startedAt: k + 1 <= live ? at(`${String(9 + k).padStart(2, '0')}:12`) : null, doneAt: k + 1 < live ? at(`${String(10 + k).padStart(2, '0')}:02`) : null,
  }))
  const V: LoopView = {
    armed: true, ledger: 'C:/toy/todo-ops/TOY5/LEDGER.md', index: '4', rekicks: 2, compactions: 3, halted: null, waiting: null, gate: null, lastBanner: null,
    run: 'TOY5', title: 'Search', attempt: 1, done: 3, total: 6, checking: false, asks: [], limitWait: false, escape: false, phases: phasesL(4), openItems: 3,
    haltedAt: null, backAt: null,
  }
  const RECORD = phasesL(4).map(phase => ({ ...phase, title: TITLES[phase.n - 1] ?? '' }))
  const item = (id: string, phase: number, extra: Partial<DASH.DashItem> = {}): DASH.DashItem => ({
    id, kind: 'choice', phase, text: `${id}'s question`, status: 'open', settlesAt: null, options: ['Yes', 'No'], answer: null, ...extra,
  })
  const ITEMS = [
    item('BL-1', 3, { status: 'answered', answer: 'Keep the newest edit' }),
    item('BL-5', 5, { settlesAt: new Date(NOW + 90 * 60_000).toISOString() }),
    item('BL-3', 6, { kind: 'credential', options: ['Done', 'Skip'] }),
    item('BL-6', 5, { settlesAt: new Date(NOW + 30 * 60_000).toISOString() }),
    item('BL-4', 4, { settlesAt: new Date(NOW + 42 * 60_000).toISOString(), options: ['As you type', 'After Enter'] }),
    item('BL-2', 4, { status: 'settled', answer: 'Parts of words too' }),
  ]
  const ASK: LookAsk = { id: 'BL-4', kind: 'choice', text: "BL-4's question", settles: null, settlesAt: new Date(NOW + 42 * 60_000).toISOString(), options: ['As you type', 'After Enter'] }
  const NEEDS: LoopView = { ...V, waiting: 'waiting on you: BL-4', asks: [ASK] }
  type In = Pick<DASH.DashInput, 'presence' | 'view'> & Partial<DASH.DashInput>
  const ui = (tab: DASH.TabId, more: Partial<DASH.BandUi> = {}): DASH.BandUi => ({ tab, offset: 0, opened: false, ...more })
  const drawL = (input: In, tab: DASH.TabId, bodyColumns = 75, maxRows = 13, extra: Partial<DASH.BandUi> = {}) =>
    DASH.dash({ planned: null, now: NOW, bodyColumns, maxRows, ui: ui(tab, extra), ...input })
  const textOf = (row: DASH.Span[]) => row.map(span => span.text).join('')
  // A tab's rows: the box's rows after its tab rows and the progress line.
  const tabL = (input: In, tab: DASH.TabId, bodyColumns = 75, maxRows = 13, extra: Partial<DASH.BandUi> = {}) => {
    const rows = drawL(input, tab, bodyColumns, maxRows, extra).rows
    return rows.slice(rows.findIndex(row => textOf(row).startsWith('── ATE ──')) + 1)
  }
  const buttonsOf = (rows: DASH.Span[][]) => rows.flat().flatMap(span => (span.button === undefined ? [] : [span.button]))
  const squeeze = (text: string) => text.replace(/ {2,}/g, '  ')
  const RUN: In = { presence: 'run', view: V, items: ITEMS, record: RECORD }
  const bandL = ($: Engine) => $.ui.mount({
    plugin: 'ate', surface: 'terminal', component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 17, bodyColumns: 95, scroll: { offset: 0, bodyRows: 17 }, view: {} },
  })

  // Rewritten for S10o (D:194): the open tab is a plain Button too.
  test('PUB P10 S10l tabs: every tab is a plain Button with no hotkey whose press opens it at its top, Timeline centred on its live phase', () => {
    const tabs = buttonsOf(drawL(RUN, 'focus').rows).filter(button => button.key.startsWith('tab:'))
    expect(tabs.map(button => [button.key, button.label, 'hotkey' in button ? 'hotkey' : button.plain, button.press])).toEqual([
      ['tab:focus', 'In Focus', true, { kind: 'page', ui: ui('focus') }],
      ['tab:backlog', 'Backlog', true, { kind: 'page', ui: ui('backlog') }], ['tab:timeline', 'Timeline', true, { kind: 'page', ui: ui('timeline') }],
      ['tab:usage', 'Usage', true, { kind: 'page', ui: ui('usage') }], ['tab:agents', 'Agents', true, { kind: 'page', ui: ui('agents') }],
      ['tab:priorities', 'Priorities', true, { kind: 'page', ui: ui('priorities') }], ['tab:settings', 'Settings', true, { kind: 'page', ui: ui('settings') }],
    ])
    // A long plan in the small window: Timeline's press pages its body so the live phase (10 of 14) is in view under the
    // summary and the first row, which never move.
    const long: In = { presence: 'run', view: { ...V, index: '10', total: 14, phases: phasesL(10, 14) } }
    const press = buttonsOf(drawL(long, 'focus', 59, 9).rows).find(button => button.key === 'tab:timeline')?.press
    const opened = press?.kind === 'page' ? press.ui : ui('focus')
    const rows = DASH.dash({ ...long, planned: null, now: NOW, bodyColumns: 59, maxRows: 9, ui: opened }).rows.map(textOf)
    expect([opened, rows.slice(3, 6).map(row => row.slice(0, 4))]).toEqual([ui('timeline', { offset: 8 }), ['9 of', '✓ 1 ', '▶ 10']])
  })

  test("PUB P10 S10l focus: Done's Open the timeline opens Timeline, beside Close", () => {
    const done: In = { presence: 'done', view: { ...V, armed: false, index: 'COMPLETE', phases: phasesL(7).slice(0, 6).map(phase => ({ ...phase, status: 'done' })) } }
    const rows = tabL(done, 'focus')
    const open = buttonsOf(rows).find(button => button.key === 'open:timeline')
    // Rewritten for S10o: in brackets, its role in the hotkey's place (D:193, D:195).
    expect([textOf(rows.at(-1) ?? []), open?.label, open?.role, open?.press]).toEqual(['[ Open the timeline ]  [ Close ]', 'Open the timeline', 'open', { kind: 'page', ui: ui('timeline') }])
  })

  test('PUB P10 S10l backlog: office hours first, then what the run waits on (◆), the soonest auto-answer, the rest', () => {
    const rows = tabL({ ...RUN, view: NEEDS, settings: { hours: '09:00-18:00 weekdays', yolo: false } }, 'backlog', 95, 40, { opened: true }).map(textOf)
    expect(rows.filter(row => /^(Office|◆|  BL-)/.test(row)).map(squeeze)).toEqual([
      'Office hours 09:00-18:00 weekdays', '◆ BL-4 · Pick one · P4  auto-answers in 42m', '  BL-6 · Pick one · P5  auto-answers in 30m',
      '  BL-5 · Pick one · P5  auto-answers at 15:50', '  BL-3 · Needs a key · P6  only you',
    ])
  })

  test("PUB P10 S10l backlog: each item's choices with ★ on the one it settles on, and no number or hotkey on any (S10o)", () => {
    const rows = tabL({ ...RUN, view: NEEDS }, 'backlog', 95, 40, { opened: true })
    const answers = buttonsOf(rows).filter(button => button.key.startsWith('answer:'))
    // Rewritten for S10o (D:195): no item's choices carry a hotkey or a number. Rewritten for S10t (D:227 point 2): a key's
    // Done and Skip answer done and skip, so their keys say so.
    expect(answers.map(button => [button.key, 'hotkey' in button, button.label])).toEqual([
      ['answer:BL-4:A', false, 'As you type ★'], ['answer:BL-4:B', false, 'After Enter'], ['answer:BL-6:A', false, 'Yes ★'], ['answer:BL-6:B', false, 'No'],
      ['answer:BL-5:A', false, 'Yes ★'], ['answer:BL-5:B', false, 'No'], ['answer:BL-3:done', false, 'Done'], ['answer:BL-3:skip', false, 'Skip'],
    ])
    const keys = buttonsOf(drawL({ ...RUN, view: NEEDS }, 'backlog', 95, 40, { opened: true }).rows).flatMap(button => ('hotkey' in button ? [button.key] : []))
    expect([keys, new Set(keys).size === keys.length, answers[2]?.press]).toEqual([[], true, { kind: 'answer', id: 'BL-6', letter: 'A' }])
  })

  test('PUB P10 S10l backlog: the answered items fold to `<n> answered ▸`, and the fold opens them', () => {
    // Rewritten for S10s (D:196, point 4): the dashed rows between the four open items push the fold past the opened
    // body's first 15 rows, so the draws read its last page (an offset past the end stops there).
    const shut = tabL(RUN, 'backlog', 95, 40, { opened: true, offset: 9 }).map(textOf)
    const fold = buttonsOf(tabL(RUN, 'backlog', 95, 40, { opened: true, offset: 9 })).find(button => button.key === 'fold:answered')
    const open = tabL(RUN, 'backlog', 95, 40, fold?.press.kind === 'page' ? fold.press.ui : {}).map(textOf)
    expect([shut.filter(row => /answered|✓ BL/.test(row)), open.filter(row => /answered|✓ BL/.test(row))]).toEqual([
      ['2 answered ▸'], ['2 answered ▴', '✓ BL-1 Keep the newest edit · you', '✓ BL-2 Parts of words too · auto-answered'],
    ])
  })

  test('PUB P10 S10l timeline: the summary, then one row per phase with its time, tries only past one; no ✗ and no bars', () => {
    const rows = tabL(RUN, 'timeline', 95, 17).map(textOf)
    expect(rows).toEqual([
      '3 of 6 done · 5h 8m · 2 restarts · 3 compactions', '✓ 1 Notes model           50m', '✓ 2 The editor            50m',
      '✓ 3 Sync with the server  50m · 2 tries', '▶ 4 Search                2h 8m', '○ 5 Settings screen', '○ 6 Release notes',
    ])
    expect(rows.some(row => /[✗▰▱▓░]/.test(row))).toBe(false)
  })

  test('PUB P10 S10l usage: the bars as ten pips with the number printed, △ in amber past 60%', () => {
    const usage = (percent: number) => ({ context: { tokens: 1000, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: percent }] })
    const bar = (percent: number) => tabL({ ...RUN, usage: usage(percent) }, 'usage')[0] ?? []
    expect([60, 61, 80].map(percent => [textOf(bar(percent)), bar(percent).find(span => span.text === ' △')?.look ?? null])).toEqual([
      ['5-hour       ▰▰▰▰▰▰▱▱▱▱  60%', null], ['5-hour       ▰▰▰▰▰▰▱▱▱▱  61% △', { color: 'warning' }], ['5-hour       ▰▰▰▰▰▰▰▰▱▱  80% △', { color: 'warning' }],
    ])
  })

  test('PUB P10 S10l usage: past 80% the bar carries ▲ in red', () => {
    const bar = tabL({ ...RUN, usage: { context: { tokens: 1000, window: 200_000 }, rateLimits: [{ kind: 'seven_day', percentUsed: 81 }] } }, 'usage')[0] ?? []
    expect([textOf(bar), bar.find(span => span.text === ' ▲')?.look, bar.find(span => /▰/.test(span.text))?.look]).toEqual([
      '7-day        ▰▰▰▰▰▰▰▰▱▱  81% ▲', { color: 'error' }, { color: 'error' },
    ])
  })

  test('PUB P10 S10l usage: the rate with its sparkline, an idle cell `·` and the newest bold; no `$` while the session has a cost', () => {
    const input: In = { ...RUN, usage: { context: { tokens: 12_000, window: 200_000, percent: 6 }, rateLimits: [], cost: { usd: 3.2 } }, samples: [1000, 2000, 2000, 3400] }
    const rows = tabL(input, 'usage')
    const rate = rows.find(row => textOf(row).startsWith('now ')) ?? []
    expect([rows.map(textOf), rate.at(-1)]).toEqual([
      ['Context      ▰▱▱▱▱▱▱▱▱▱   6% · 12k of 200k', 'now 8.4k tokens/min ▆·█'], { text: '█', look: { color: 'suggestion', bold: true } },
    ])
    expect(drawL(input, 'usage').rows.map(textOf).some(row => row.includes('$'))).toBe(false)
  })

  test('PUB P10 S10l agents: the checker while it is out, then Main from the session; the checker is the tab count', () => {
    const input: In = { ...RUN, view: { ...V, checking: true }, model: 'Opus 5.5', usage: { context: { tokens: 183_000, window: 300_000 }, rateLimits: [] }, settings: { checker: 'opus', yolo: false } }
    const rows = tabL(input, 'agents', 95, 40)
    expect(rows.map(row => squeeze(textOf(row)))).toEqual([
      "▶ Checker  runs phase 4's tests  opus", '● Main  Opus 5.5  CTX ▰▰▰▰▰▰▱▱▱▱ 183k of 300k',
    ])
    expect(textOf(drawL(input, 'focus').rows[0] ?? []).includes('Agents¹')).toBe(true)
  })

  // Its own limit: some 3,700 band draws, about 58 s alone on Claude Code 2.1.345 before `cells()` took printable ASCII at
  // once and about 11 s after (Phase 22, L3-1), so a draw back on the slow path fails it; `(L3-1)` picks it for that bug.
  test('PUB P10 S10n words: no tab of the band and no status line draws an internal word (L3-1)', { timeoutMs: 30_000 }, () => {
    // v6-plan §7 (item 10): the internal words stay banned, the page probe's list with `the claim` as `claim` alone. `CTX`
    // is the operator's own label, so `ctx` is matched by its case.
    const BANNED = [/\bctx\b/, /\batt\b/, /\bsl\b/, /\brk\b/, /\bcp\b/, /steer/i, /re-kick/i, /claim/i]
    // Every source a tab draws from, so each tab draws its rows.
    const more: Partial<DASH.DashInput> = {
      items: ITEMS, record: RECORD, model: 'Opus 5.5', samples: [2000, 3000, 5000],
      usage: { context: { tokens: 183_000, window: 300_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 41, resetsAt: at('15:00') }, { kind: 'seven_day', percentUsed: 22 }] },
      tools: [{ name: 'Read', mcp: false }, { name: 'mcp__firecrawl__firecrawl_search', mcp: true }],
      settings: { checker: 'opus', budget: 90_000, cap: 7, stall: 20, timer: 60, hours: '17:00-22:00', yolo: true },
    }
    // Each state the S10k box test draws (its STATES), on this describe's sample run.
    const FIVE = { index: '5', title: 'Settings screen', phases: phasesL(5) }
    const STATES: Record<string, In> = {
      running: { presence: 'run', view: V }, checking: { presence: 'run', view: { ...V, checking: true } }, 'needs you': { presence: 'run', view: NEEDS },
      compacting: { presence: 'run', view: { ...V, moment: { kind: 'compacting', cause: 'pass', from: 4, next: 5 } } },
      refreshing: { presence: 'run', view: { ...V, moment: { kind: 'refreshing', cause: 'refresh', from: 4, next: 4 } } },
      approval: { presence: 'run', view: { ...V, halted: 'approval requested', gate: 'approval', haltedAt: NOW - 60_000 } },
      'limit wait': { presence: 'run', view: { ...V, ...FIVE, limitWait: true, backAt: NOW + 50 * 60_000 } },
      paused: { presence: 'run', paused: true, view: { ...V, ...FIVE } },
      halted: { presence: 'run', view: { ...V, ...FIVE, halted: 'Max restarts reached (3, set for this run)', haltedAt: NOW - 5 * 60_000 } },
      escape: { presence: 'run', view: { ...V, escape: true } },
      done: { presence: 'done', view: { ...V, armed: false, index: 'COMPLETE', done: 6, phases: phasesL(7) } },
      ready: { presence: 'ready', view: null, planned: 6 }, 'no plan': { presence: 'none', view: null },
    }
    const WINDOWS = [[59, 9], [75, 13], [95, 17], [95, 40]] as const
    const FOLDS = [undefined, 'answered', 'settings'] as const
    const CHANGES = [null, { event: 'item-answered', id: 'BL-1', at: NOW - 1000 }, { event: 'halt-cleared', at: NOW - 1000 }, { event: 'close', at: NOW - 1000 }]
    const drawn = Object.values(STATES).flatMap(input => DASH.TABS.flatMap(([tab]) => WINDOWS.flatMap(([columns, rows]) => FOLDS.flatMap(fold =>
      CHANGES.flatMap(change => drawL({ ...more, ...input, change }, tab, columns, rows, fold === undefined ? {} : { fold }).rows.map(textOf))))))
    // The status line's forms: each state's line, as S10j's status test draws them.
    const C: LOOK.SessionCounts = { since: 0, compactions: 3, commits: 12, agents: 7 }
    const lines = Object.values(STATES).map(input => LOOK.statusBar(input.presence, input.view, input.planned ?? null, C, (4 * 60 + 12) * 60_000))
    const hits = [...new Set([...drawn, ...lines].filter(text => BANNED.some(word => word.test(text))))]
    expect([hits, drawn.some(text => text.includes("runs phase 4's tests")), lines.length]).toEqual([[], true, 13])
  })

  test('PUB P10 S10l agents: Main is ●, never ◆, while the run needs you', () => {
    const rows = tabL({ ...RUN, view: NEEDS, model: 'Opus 5.5' }, 'agents').map(textOf)
    expect([rows.filter(row => row.includes('Main')), rows.some(row => row.includes('◆'))]).toEqual([['● Main      Opus 5.5'], false])
  })

  test('PUB P10 S10l priorities: the capabilities the session can read, unranked, an MCP server once, each row ending at its kind', () => {
    const tools = [
      { name: 'Read', mcp: false }, { name: 'mcp__firecrawl__firecrawl_search', mcp: true }, { name: 'Bash', mcp: false },
      { name: 'mcp__firecrawl__firecrawl_scrape', mcp: true }, { name: 'mcp__claude_ai_Claude_Docs__batch', mcp: true },
    ]
    expect(tabL({ ...RUN, tools }, 'priorities').map(textOf)).toEqual([
      'Read                   tool', 'firecrawl              MCP', 'Bash                   tool', 'claude_ai_Claude_Docs  MCP',
    ])
  })

  test("PUB P10 S10l settings: the checker's model and effort, the dot-leader rows, and Yolo's live value under the fold", () => {
    const settings: DASH.DashSettings = { checker: 'opus', budget: 300_000, cap: 30, stall: 20, timer: 60, hours: 'not set', yolo: true }
    // Rewritten for S10ab-2a (DECISIONS 2026-10-28): the roles table lists every agent type at the page's widths, Main's
    // model and effort a dim — where the input has none; the body opened, since the table makes it longer than 10 rows,
    // and its paging row left out.
    const body = (extra: Partial<DASH.BandUi>, more: Partial<DASH.DashSettings> = {}) =>
      tabL({ ...RUN, settings: { ...settings, ...more } }, 'settings', 95, 40, { opened: true, ...extra }).map(textOf).filter(row => !row.endsWith('▴ less'))
    const shut = body({})
    const open = body({ fold: 'settings' })
    const off = body({ fold: 'settings' }, { yolo: false })
    const role = (name: string, model: string, effort: string) => `${`  ${name}`.padEnd(32)}${model.padEnd(10)}${effort}`
    // Rebased for Phase 22 (polish 44, 59): the dotted rows first, then the more settings' fold, then the roles table
    // behind its own fold, the final re-check's row under the Checker's; the roles fold opened is read paged 3 rows down.
    // Phase 25 slice F1: the table is one row taller (the Sonnet builder's), so its last row, the final re-check's, is read
    // one row further down.
    const roles = body({ fold: 'roles', offset: 3 })
    const rolesEnd = body({ fold: 'roles', offset: 4 }).at(-1)
    const rows = [' Compact at ··········· 300k  compacts past this', ' Max restarts ········· 30  stops a looping run',
      ' Wake if idle for ····· 20 min  wakes a stalled run', " The checker's model ·· opus  checks each phase's end"]
    expect([shut, open.slice(4), off.find(row => row.startsWith(' Yolo')), roles.slice(2), rolesEnd]).toEqual([
      [...rows, '▸ 3 more settings', '▸ roles and models'],
      [" Auto-answer after ···· 1 h  takes Claude's pick", ' Office hours ········· not set  when pop-ups may come', ' Yolo ················· on  may edit rule files',
        '▴ fewer settings', '▸ roles and models'],
      ' Yolo ················· off  may edit rule files',
      ['▴ roles and models', `${'  ROLE'.padEnd(32)}${'MODEL'.padEnd(10)}EFFORT`, role('Main', '—', '—'), role('Builder', 'opus', 'high'),
        role('Builder for design work', 'opus', 'xhigh'), role('Builder for the hardest work', 'opus', 'max'),
        // Phase 25 slice F1: the Sonnet builder's row after the three Opus builders.
        role('Sonnet builder, only if asked', 'sonnet', 'high'), role('Plan critic, small plan', 'opus', 'high'),
        role('Plan critic, large plan', 'opus', 'max'), role('Refine attacker, small plan', 'opus', 'high'), role('Refine attacker, large plan', 'opus', 'max'),
        role('Researcher', 'sonnet', 'high'), role('Checker', 'opus', 'xhigh')], role('Final re-check', 'opus', 'high'),
    ])
  })

  test('PUB P10 S10l footer: the newest change for about a minute under the body, then hidden; it gives way before a body row', () => {
    const footOf = (change: DASH.DashChange, maxRows = 13) => drawL({ ...RUN, change }, 'focus', 75, maxRows).rows.map(textOf).at(-1)
    // Rewritten for S10q: with no footer, the last row is In Focus's Next.
    expect([
      footOf({ event: 'item-answered', id: 'BL-4', at: NOW - 20_000 }), footOf({ event: 'halt-cleared', at: NOW - 59_000 }), footOf({ event: 'close', at: NOW }),
      footOf({ event: 'item-answered', id: 'BL-4', at: NOW - 60_000 }), footOf({ event: 'arm', at: NOW }),
    ]).toEqual(['✓ BL-4 answered · you', '✓ Resumed · you', '✓ Run closed · you', '[ Pause after this phase ]', '[ Pause after this phase ]'])
    // The small window's needs-you block pages: the footer gives way.
    const small = drawL({ ...RUN, view: NEEDS, change: { event: 'close', at: NOW } }, 'focus', 59, 9).rows.map(textOf)
    expect(small.some(row => row.includes('Run closed'))).toBe(false)
  })

  test('PUB P10 S10l band: the footer shows a halt cleared by Resume, and the minute tick hides it', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    await armed($, 1)
    await w.clock.advance(1000)
    await $.turn.complete(turn('The build is broken.\n🛑 BLOCKED STOP'))
    await w.clock.advance(1000)
    const band = await bandL($)
    await band.press({ key: 'resume' })
    await w.clock.advance(1000)
    const shown = bandRows(await band.drawn()).at(-1)
    await w.clock.advance(120_000)
    const later = bandRows(await band.drawn()).at(-1)
    await band.unmount()
    expect([shown, later?.includes('Resumed')]).toEqual(['✓ Resumed · you', false])
  })

  test('PUB P10 S10l panes: no approval pane on a surface that draws the band, the terminal and the desktop', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    w.ctl.surfaces = ['terminal', 'desktop']
    await armed($, 1)
    await $.turn.complete(turn('Need a YES to push.\n⏸️ APPROVAL STOP'))
    await w.clock.settle()
    expect([JSON.parse(String(w.store.get(`loop:${ROOT}`))).halted, w.seen.panes]).toEqual(['approval requested', []])
  })

  test('PUB P10 S10l panes: the approval pane opens while the session draws on a surface without the band, a phone', async ($, on) => {
    const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
    w.ctl.surfaces = ['terminal', 'mobile']
    await armed($, 1)
    await $.turn.complete(turn('Need a YES to push.\n⏸️ APPROVAL STOP'))
    await w.clock.settle()
    expect(w.seen.panes).toEqual(['open ate-gate'])
  })

  // ---- Phase 10, slice S10s: the press's toast words, and Backlog's dashed line (v7-plan §C.1.3; D:196, point 4) ----

  test('PUB P10 S10s press word: a key or a look item answered by its Done or Skip reads done or skip in the toast', () => {
    const key = BL.answerChecks({ id: 'BL-3', kind: 'credential', status: 'open' } as never, 'Done')
    const look = BL.answerChecks({ id: 'BL-7', kind: 'qa', status: 'open' } as never, 'Skip')
    const words = [key, look].map(checked => ('answer' in checked ? checked.answer : checked.why))
    expect([words, LOOK.pressToast(NEEDS, 'BL-3', words[0] ?? '', '')]).toEqual([['done', 'skip'], '🔵 needs you · TOY5: BL-3 answered "done"'])
  })

  test("PUB P10 S10s press tail: still held names the phase's other open ids; goes on only where none hold it and the step kicked it; else nothing", () => {
    const held = { phase: 4, ids: ['BL-4', 'P0.1'] }
    const parked: LoopView = { ...NEEDS, phases: NEEDS.phases.map(phase => (phase.n === 4 ? { ...phase, status: 'parked', parkedOn: ['BL-4', 'P0.1'] } : phase)) }
    const freed: LoopView = { ...NEEDS, phases: NEEDS.phases.map(phase => (phase.n === 4 ? { ...phase, status: 'pending', parkedOn: ['BL-4', 'P0.1'] } : phase)) }
    expect([
      LOOK.pressTail('BL-4', held, parked, ['P0.1'], null), LOOK.pressTail('BL-4', held, parked, ['P0.1'], 4), LOOK.pressTail('BL-4', held, freed, [], 4),
      LOOK.pressTail('BL-4', held, freed, [], null), LOOK.pressTail('BL-4', held, freed, [], 5), LOOK.pressTail('BL-6', held, freed, [], 4),
      LOOK.pressTail('BL-4', { phase: null, ids: ['BL-4'] }, freed, [], 4), LOOK.pressTail('BL-4', held, parked, [], null),
    ]).toEqual(['; phase 4 still waits on P0.1', '; phase 4 still waits on P0.1', '; phase 4 goes on', '', '', '', '', ''])
  })

  const DASHED = (w: number) => '╌'.repeat(w)
  const ANSWERED = ITEMS.filter(each => each.status !== 'open')
  const openOf = (...ids: string[]) => [...ANSWERED, ...ITEMS.filter(each => ids.includes(each.id))]
  const dashedAt = (rows: string[], w: number) => rows.flatMap((row, k) => (row === DASHED(w) ? [k] : []))

  test('PUB P10 S10s dashed: one dim dashed row across the inner width between every two open items, none after the last and none for one or none', () => {
    const rowsOf = (items: DASH.DashItem[], extra: Partial<DASH.BandUi> = {}) => tabL({ ...RUN, view: NEEDS, items }, 'backlog', 95, 40, { opened: true, ...extra })
    // The map keeps the three lists' count, which its type does not say.
    const [none, one, three] = [openOf(), openOf('BL-4'), openOf('BL-4', 'BL-6', 'BL-5')].map(items => rowsOf(items).map(textOf)) as [string[], string[], string[]]
    const spans = rowsOf(openOf('BL-4', 'BL-6', 'BL-5'))[3] ?? []
    expect([dashedAt(none, 91), dashedAt(one, 91), dashedAt(three, 91), three[4]?.startsWith('  BL-6 '), three[8]?.startsWith('  BL-5 '), three[11]]).toEqual([
      [], [], [3, 7], true, true, '2 answered ▸',
    ])
    expect([spans.length, spans[0]?.look, DASH.cells(textOf(spans))]).toEqual([1, { dim: true }, 91])
    // With the answered fold open, no dashed row comes before it.
    const folded = rowsOf(openOf('BL-4', 'BL-6', 'BL-5'), { fold: 'answered' }).map(textOf)
    const fold = folded.indexOf('2 answered ▴')
    expect([dashedAt(folded, 91), fold, folded[fold - 1] === DASHED(91)]).toEqual([[3, 7], 11, false])
  })

  test("PUB P10 S10s dashed narrow: at the band's narrowest window the dashed row fills the inner width exactly, so the box's right edge lines up", () => {
    const rows = tabL({ ...RUN, view: NEEDS, items: openOf('BL-4', 'BL-6', 'BL-5') }, 'backlog', 59, 40, { opened: true }).map(textOf)
    const dashed = rows.filter(row => row.includes('╌'))
    expect([dashed.length, dashed.every(row => row === DASHED(55)), dashed.map(row => DASH.cells(row))]).toEqual([2, true, [55, 55]])
  })

  test("PUB P10 S10s dashed paged: a dashed row is a row like any other for paging, at a page's top or at its bottom", () => {
    const input: In = { ...RUN, view: NEEDS, items: openOf('BL-4', 'BL-6', 'BL-5') }
    const all = tabL(input, 'backlog', 95, 40, { opened: true }).map(textOf).filter(row => row !== '▴ less')
    const pages = Array.from({ length: 9 }, (_, offset) => tabL(input, 'backlog', 95, 13, { offset }).map(textOf))
    const window = (pages[0]?.length ?? 0) - 3
    expect([
      pages.some(rows => rows[2] === DASHED(91)), pages.some(rows => rows.at(-2) === DASHED(91)),
      pages[0]?.at(-1)?.endsWith(`↓ ${all.length - 2 - window} more`), all.filter(row => row === DASHED(91)).length,
    ]).toEqual([true, true, true, 2])
  })

  // ---- Phase 10, slice S10t: an item's answer rows, the toast's words, and a choice in the operator's own words (v7-plan
  // §C.1.3 items 2 to 4; D:203, D:205, D:227) ----

  const ROWS_T = [
    item('BL-4', 4, { settlesAt: new Date(NOW + 42 * 60_000).toISOString(), options: ['As you type', 'After Enter'] }),
    item('BL-8', 4, { kind: 'goal', options: ['Red', 'Blue'] }),
    item('BL-9', 4, { kind: 'goal', options: [] }),
    item('BL-3', 6, { kind: 'credential', options: [] }),
    item('BL-7', 6, { kind: 'qa', options: [] }),
  ]
  const answersT = (rows: DASH.Span[][]) => buttonsOf(rows).filter(button => /^(answer|explain):/.test(button.key)).map(button => [button.key, button.label, button.role])
  const fieldsT = (rows: DASH.Span[][]) => rows.flat().flatMap(span => (span.field === undefined ? [] : [span.field]))
  const pressT = (rows: DASH.Span[][], key: string) => buttonsOf(rows).find(button => button.key === key)?.press

  test('PUB P10 S10t explain rows: a choice and a goal with options draw their options then Type to explain last; a key or a look item Done then Skip alone; a goal with no options its field', () => {
    // Two draws, each inside the opened body's 15 rows.
    const rows = tabL({ ...RUN, items: ROWS_T.slice(0, 3) }, 'backlog', 95, 40, { opened: true })
    const keys = tabL({ ...RUN, items: ROWS_T.slice(3) }, 'backlog', 95, 40, { opened: true })
    expect([answersT(rows), fieldsT(rows), answersT(keys), fieldsT(keys), pressT(keys, 'answer:BL-3:skip')]).toEqual([[
      ['answer:BL-4:A', 'As you type ★', 'answer'], ['answer:BL-4:B', 'After Enter', 'answer'], ['explain:BL-4', 'Type to explain', 'answer'],
      ['answer:BL-8:A', 'Red', 'answer'], ['answer:BL-8:B', 'Blue', 'answer'], ['explain:BL-8', 'Type to explain', 'answer'],
    // Rewritten for S13b-7: the first field drawn carries the band's autoFocus (C11).
    ], [{ key: 'ans-BL-9', id: 'BL-9', autoFocus: true }], [
      ['answer:BL-3:done', 'Done', 'answer'], ['answer:BL-3:skip', 'Skip', 'answer'], ['answer:BL-7:done', 'Done', 'answer'], ['answer:BL-7:skip', 'Skip', 'answer'],
    ], [], { kind: 'answer', id: 'BL-3', letter: 'skip' }])
    // In Focus: a choice the run waits on reads the same, inside its block.
    expect(tabL({ ...RUN, view: NEEDS }, 'focus').map(textOf).filter(row => row.startsWith('▎ [')).map(squeeze)).toEqual(['▎ [ As you type ★ ]  [ After Enter ]  [ Type to explain ]'])
  })

  test("PUB P10 S10t small window: where In Focus's room is short, Type to explain and its field give way after Next and the phase row, so the options stay on the first page; Backlog still draws it", () => {
    const needs: In = { ...RUN, view: NEEDS }
    const keysT = (rows: DASH.Span[][]) => buttonsOf(rows).map(button => button.key).filter(key => !key.startsWith('tab:'))
    const small = [tabL(needs, 'focus', 59, 9), tabL(needs, 'focus', 59, 9, { field: 'BL-4' })]
    const pages = Array.from({ length: 8 }, (_, offset) => tabL(needs, 'backlog', 59, 9, { offset }))
    expect([small.map(keysT), small.map(rows => [fieldsT(rows), rows.some(row => textOf(row).includes('↓'))]),
      pages.some(rows => keysT(rows).includes('explain:BL-4'))]).toEqual([[['answer:BL-4:A', 'answer:BL-4:B'], ['answer:BL-4:A', 'answer:BL-4:B']], [[[], false], [[], false]], true])
  })

  test("PUB P10 S10t explain field: the band's own state opens one item's field under its buttons, with no placeholder; Type to explain's press toggles it, another item's moves it, a tab's keeps none", () => {
    const open = tabL({ ...RUN, items: ROWS_T }, 'backlog', 95, 40, { opened: true, field: 'BL-4' })
    const texts = open.map(textOf)
    const at = texts.findIndex(row => row.startsWith('[ As you type ★ ]'))
    const tabs = drawL({ ...RUN, items: ROWS_T }, 'backlog', 95, 40, { opened: true, field: 'BL-4' }).rows
    // Rewritten for S13b-7: the first field drawn carries the band's autoFocus (C11), here and below.
    expect([texts[at + 1]?.trimEnd(), fieldsT(open)]).toEqual(['YOUR RESPONSE:', [{ key: 'ex-BL-4', id: 'BL-4', autoFocus: true }, { key: 'ans-BL-9', id: 'BL-9' }]])
    expect([pressT(open, 'explain:BL-4'), pressT(open, 'explain:BL-8'), pressT(tabs, 'tab:focus'), pressT(tabs, 'tab:backlog')]).toEqual([
      { kind: 'page', ui: ui('backlog', { opened: true }) }, { kind: 'page', ui: ui('backlog', { opened: true, field: 'BL-8' }) },
      { kind: 'page', ui: ui('focus') }, { kind: 'page', ui: ui('backlog') },
    ])
    const shut = tabL({ ...RUN, items: ROWS_T }, 'backlog', 95, 40, { opened: true })
    expect([pressT(shut, 'explain:BL-4'), fieldsT(shut)]).toEqual([{ kind: 'page', ui: ui('backlog', { opened: true, field: 'BL-4' }) }, [{ key: 'ans-BL-9', id: 'BL-9', autoFocus: true }]])
  })

  test("PUB P10 S10t no field and placeholder: with no Input the goal's row is the dim words that name the chat and no Type to explain is drawn; the placeholder goes only on the item the chat answers", () => {
    const none = tabL({ ...RUN, items: ROWS_T, fields: false }, 'backlog', 95, 40, { opened: true })
    // Rewritten for Phase 17 slice G's turn 4 (DECISIONS 623 (4)): the dim words name the chat, no typed verb.
    const dim = none.flat().find(span => span.text === 'type your answer to BL-9 in the chat')
    expect([answersT(none).filter(each => String(each[0]).startsWith('explain:')), fieldsT(none), dim?.look]).toEqual([[], [], { dim: true }])
    const chat = (id: string) => fieldsT(tabL({ ...RUN, items: ROWS_T, chat: id }, 'backlog', 95, 40, { opened: true }))
    // Rewritten for S13b-7: the first field drawn carries the band's autoFocus (C11).
    expect([chat('BL-9'), chat('BL-3')]).toEqual([[{ key: 'ans-BL-9', id: 'BL-9', placeholder: 'or type it in the chat', autoFocus: true }], [{ key: 'ans-BL-9', id: 'BL-9', autoFocus: true }]])
  })

  test('PUB P10 S10t toast words: a toast quotes at most 60 characters of the words, cut at a word with …; a first word past the room is cut at a character', () => {
    const long = 'the greeting word, shown on the first screen in a large bold type, then fading'
    expect([
      LOOK.toastWords('Jot'), LOOK.toastWords('a'.repeat(60)), LOOK.toastWords(long), LOOK.toastWords(`${'a'.repeat(59)} b`), LOOK.toastWords('b'.repeat(70)),
      LOOK.toastWords(`${'one, '.repeat(11)}twelve`), LOOK.pressToast(NEEDS, 'BL-4', long, ''),
    ]).toEqual([
      'Jot', 'a'.repeat(60), 'the greeting word, shown on the first screen in a large…', `${'a'.repeat(59)}…`, `${'b'.repeat(59)}…`, `${'one, '.repeat(10)}one…`,
      '🔵 needs you · TOY5: BL-4 answered "the greeting word, shown on the first screen in a large…"',
    ])
  })

  test("PUB P10 S10t answerChecks own: a choice takes the operator's own words only where the field says so; a named option stays the option; the line, the cap and the redaction hold", () => {
    const secret = ['gh', 'p_', 'b'.repeat(30)].join('')
    const choice = { id: 'BL-4', kind: 'choice', status: 'open', options: ['As you type', 'After Enter'], recommended: 'As you type' } as never
    const goal = { id: 'BL-6', kind: 'goal', status: 'open' } as never
    const key = { id: 'BL-3', kind: 'credential', status: 'open' } as never
    const of = (checked: ReturnType<typeof BL.answerChecks>) => ('answer' in checked ? checked.answer : checked.why)
    const words = 'search as you type, 300 ms after the last key'
    expect([
      of(BL.answerChecks(choice, words)), of(BL.answerChecks(choice, words, true)), of(BL.answerChecks(choice, 'after enter', true)), of(BL.answerChecks(choice, 'b', true)),
      of(BL.answerChecks(choice, ' two\n lines ', true)), of(BL.answerChecks(choice, '   ', true)), of(BL.answerChecks(choice, 'x'.repeat(BL.ANSWER_TEXT_CAP + 1), true)),
      of(BL.answerChecks(choice, `the key ${secret}`, true)).includes(secret), of(BL.answerChecks(goal, 'Jot', true)), of(BL.answerChecks(key, 'my words', true)),
    ]).toEqual(['option', words, 'After Enter', 'After Enter', 'two lines', 'words-text', 'words-text', false, 'Jot', 'credential-value'])
    const refused = BL.answerChecks(choice, '', true)
    expect('why' in refused ? refused.text : '').toBe(`an answer in your own words is 1 to ${BL.ANSWER_TEXT_CAP} characters`)
  })

  // ---- Phase 10, slice S10y: In Focus draws Type to explain only where its field fits, so its press always shows the
  // field (DECISIONS 2026-10-27; V10-48, V10-37), and a field's label cut at narrow widths (V10-38) ----

  // The run waiting on BL-4 with no phase parked (no phase row), phase 4 parked on it (its phase row, which may give
  // way), a goal with options in its place, and that parked phase while escaping (the phase row stays).
  const PARKED_Y: LoopView = { ...NEEDS, phases: NEEDS.phases.map(phase => (phase.n === 4 ? { ...phase, status: 'parked', parkedOn: ['BL-4'] } : phase)) }
  const CASES_Y: [string, In][] = [['waiting', { ...RUN, view: NEEDS }], ['parked', { ...RUN, view: PARKED_Y }],
    ['goal', { ...RUN, view: { ...PARKED_Y, asks: [{ ...ASK, kind: 'goal', settlesAt: null }] } }]]
  const ESCAPING_Y: In = { ...RUN, view: { ...PARKED_Y, escape: true } }
  const WIDTHS_Y = [95, 75, 59, 55, 40]
  const ROOMS_Y = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
  // The smallest maxRows per case and width where In Focus's room holds the state row and BL-4's block with its field
  // open: room 5 where Type to explain shares the options' row (95 and 75 columns, one tab row; and 59 columns, two tab
  // rows, for the goal, whose options carry no ★), room 6 where it stands on a row of its own (59 columns and below).
  // While escaping, the phase row stays, so one more.
  const firstY = (name: string, cols: number) => (cols >= 75 ? 9 : name === 'goal' && cols === 59 ? 10 : 11)
  const keysY = (rows: DASH.Span[][]) => buttonsOf(rows).map(button => button.key).filter(key => !key.startsWith('tab:'))
  const pagedY = (rows: DASH.Span[][]) => rows.some(row => textOf(row).includes('↓'))
  // In Focus's rows by what each is: the state row, the phase row, the block's rows, its buttons, its field, Next, ◆.
  const kindsY = (rows: DASH.Span[][]) => rows.map(textOf).map(row => (row.startsWith('🔵') ? 'state' : row.startsWith('Phase ') ? 'phase'
    : row.startsWith('▎ [') ? 'buttons' : row.startsWith('▎ YOUR') ? 'field' : row.startsWith('▎ ') ? 'block' : row.startsWith('Next  ') ? 'Next'
      : row.startsWith('◆ ') ? '◆' : row.includes('↓') ? 'pager' : row))
  // Every page of a tab's body at `cols` x `R` that a press reaches: the first, then, where it pages, each offset of the
  // opened body (the first ↓ opens it).
  const pagesY = (input: In, tab: DASH.TabId, cols: number, R: number, extra: Partial<DASH.BandUi> = {}, count = 6) => {
    const first = tabL(input, tab, cols, R, extra)
    return pagedY(first) ? [first, ...Array.from({ length: count }, (_, offset) => tabL(input, tab, cols, R, { ...extra, opened: true, offset }))] : [first]
  }

  test("PUB P10 S10y explain room: In Focus draws Type to explain exactly where its room holds the block with the field open once Next and the phase row have given way, and its press there draws the field under the buttons on the first page; one row less draws the options alone", () => {
    const pressed = CASES_Y.flatMap(([name, input]) => WIDTHS_Y.flatMap(cols => ROOMS_Y.flatMap(R => {
      const press = pressT(tabL(input, 'focus', cols, R), 'explain:BL-4')
      if (press === undefined) return []
      const open = press.kind === 'page' ? tabL(input, 'focus', cols, R, press.ui) : []
      const kinds = kindsY(open)
      return [`${name} ${cols}x${R}: ${keysY(open).includes('explain:BL-4') ? '' : 'no '}explain:BL-4, ${fieldsT(open).some(field => field.key === 'ex-BL-4') ? '' : 'no '}ex-BL-4, ${
        pagedY(open) ? 'paged' : 'first page'}, ${kinds[kinds.indexOf('field') - 1] === 'buttons' ? '' : 'no '}field under the buttons`]
    })))
    expect(pressed).toEqual(CASES_Y.flatMap(([name]) => WIDTHS_Y.flatMap(cols => ROOMS_Y.filter(R => R >= firstY(name, cols)).map(R =>
      `${name} ${cols}x${R}: explain:BL-4, ex-BL-4, first page, field under the buttons`))))
    // The boundary (V10-37), one row less at each width: the options alone, shut and with the field open in the band's state.
    const below = CASES_Y.flatMap(([name, input]) => WIDTHS_Y.map(cols => {
      const R = firstY(name, cols) - 1
      return `${name} ${cols}x${R}: ${[tabL(input, 'focus', cols, R), tabL(input, 'focus', cols, R, { field: 'BL-4' })].map(rows =>
        [...keysY(rows), ...fieldsT(rows).map(field => field.key), pagedY(rows) ? 'paged' : 'first page'].join(', ')).join(' | ')}`
    }))
    expect(below).toEqual(CASES_Y.flatMap(([name]) => WIDTHS_Y.map(cols =>
      `${name} ${cols}x${firstY(name, cols) - 1}: answer:BL-4:A, answer:BL-4:B, first page | answer:BL-4:A, answer:BL-4:B, first page`)))
  })

  test("PUB P10 S10y explain none: where the room cannot hold the block with its field open, In Focus draws no Type to explain and no field on any page, shut or with the field open in the band's state, as the run waits, as a phase is parked and while escaping; the rooms too short for the shut block among them", { timeoutMs: 30_000 }, () => {
    const shown = (input: In, cols: number, R: number) => [{}, { field: 'BL-4' }].flatMap(extra => pagesY(input, 'focus', cols, R, extra))
      .flatMap(rows => [...keysY(rows), ...fieldsT(rows).map(field => field.key)]).filter(key => key === 'explain:BL-4' || key === 'ex-BL-4')
    const cases: [string, In][] = [...CASES_Y, ['escaping', ESCAPING_Y]]
    const seen = cases.flatMap(([name, input]) => WIDTHS_Y.flatMap(cols => ROOMS_Y.filter(R => R < (name === 'escaping' ? firstY('parked', cols) + 1 : firstY(name, cols)))
      .flatMap(R => [...new Set(shown(input, cols, R))].map(key => `${name} ${cols}x${R}: ${key}`))))
    expect(seen).toEqual([])
  })

  test('PUB P10 S10y options stay: the options stay on the first page at every room that holds them, with or without Type to explain, shut and with the field open; a smaller room pages them, as before', { timeoutMs: 30_000 }, () => {
    const where = (input: In, cols: number, R: number, extra: Partial<DASH.BandUi>) => {
      const has = (rows: DASH.Span[][]) => ['answer:BL-4:A', 'answer:BL-4:B'].every(key => keysY(rows).includes(key))
      return has(tabL(input, 'focus', cols, R, extra)) ? 'first page' : pagesY(input, 'focus', cols, R, extra).some(has) ? 'paged' : 'none'
    }
    const cases: [string, In][] = [...CASES_Y, ['escaping', ESCAPING_Y]]
    const ROOMS = [7, 8, 9, 10, 11, 12, 13, 14]
    // The smallest maxRows whose room holds the state row and the block's head, text and options (room 4); while
    // escaping, the phase row too.
    const HOLDS: Record<number, number> = { 95: 8, 75: 8, 59: 9, 55: 9, 40: 9 }
    expect(cases.flatMap(([name, input]) => WIDTHS_Y.flatMap(cols => ROOMS.map(R =>
      `${name} ${cols}x${R}: ${where(input, cols, R, {})} | ${where(input, cols, R, { field: 'BL-4' })}`)))).toEqual(cases.flatMap(([name]) => WIDTHS_Y.flatMap(cols =>
      ROOMS.map(R => `${name} ${cols}x${R}: ${R >= (HOLDS[cols] ?? 0) + (name === 'escaping' ? 1 : 0) ? 'first page | first page' : 'paged | paged'}`))))
  })

  test("PUB P10 S10y field shrinks: a field opened in a taller room gives way with its button where the room shrinks below the open block, the options kept on the first page, and is drawn again where the room grows, the band's state keeping it open", () => {
    const seen = CASES_Y.flatMap(([name, input]) => [95, 59, 40].map(cols => {
      const R = firstY(name, cols)
      return `${name} ${cols}: ${[R + 2, R, R - 1, R].map(at => {
        const rows = tabL(input, 'focus', cols, at, { field: 'BL-4' })
        return [...keysY(rows), ...fieldsT(rows).map(field => field.key)].join(',')
      }).join(' / ')}`
    }))
    const OPEN = 'answer:BL-4:A,answer:BL-4:B,explain:BL-4,ex-BL-4'
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): In Focus's [ Pause after this phase ], last, where the room is left.
    const TALL = (name: string) => (name === 'waiting' ? 'answer:BL-4:A,answer:BL-4:B,explain:BL-4,pause-after,ex-BL-4' : OPEN)
    expect(seen).toEqual(CASES_Y.flatMap(([name]) => [95, 59, 40].map(cols => `${name} ${cols}: ${TALL(name)} / ${OPEN} / answer:BL-4:A,answer:BL-4:B / ${OPEN}`)))
  })

  test("PUB P10 S10y give way: Next, then the phase row, give way before Type to explain; the shut draw keeps them wherever they fit, and the press's draw lets them give way as its field needs, the ◆ row first", () => {
    const draws = (input: In, cols: number, R: number) => [tabL(input, 'focus', cols, R), tabL(input, 'focus', cols, R, { field: 'BL-4' })].map(rows => kindsY(rows).join(' '))
    const parked = { ...RUN, view: PARKED_Y }
    // Rewritten for Phase 20 slice A (DECISIONS 874 (2)): In Focus's [ Pause after this phase ], last, where the room is left.
    expect([9, 10, 11].map(R => draws(parked, 95, R))).toEqual([
      ['state phase block block buttons', 'state block block buttons field'],
      ['state phase block block buttons Next', 'state phase block block buttons field'],
      ['state phase block block buttons Next [ Pause after this phase ]', 'state phase block block buttons field Next'],
    ])
    // At 59 columns Type to explain stands on a row of its own.
    expect([11, 12, 13].map(R => draws(parked, 59, R))).toEqual([
      ['state phase block block buttons buttons', 'state block block buttons buttons field'],
      ['state phase block block buttons buttons Next', 'state phase block block buttons buttons field'],
      ['state phase block block buttons buttons Next [ Pause after this phase ]', 'state phase block block buttons buttons field Next'],
    ])
    // The ◆ row gives way first (S10u's row room): drawn under Next where the shut draw leaves a row, gone from the press's.
    const follow: In = { ...RUN, view: NEEDS, change: { event: 'item-answered', id: 'BL-9', at: NOW - 10_000, follow: { phases: [5], chosen: 'build' } } }
    expect([draws(follow, 95, 10), draws(follow, 95, 9)]).toEqual([
      ['state block block buttons Next ◆', 'state block block buttons field Next'], ['state block block buttons Next', 'state block block buttons field'],
    ])
  })

  test("PUB P10 S10y escaping: while escaping (reading your message) the phase row does not give way, and Type to explain is drawn only where the block with its field open fits beside it", () => {
    const draws = (cols: number, R: number) => [tabL(ESCAPING_Y, 'focus', cols, R), tabL(ESCAPING_Y, 'focus', cols, R, { field: 'BL-4' })].map(rows =>
      `${[...keysY(rows), ...fieldsT(rows).map(field => field.key)].map(key => key.replace('answer:BL-4:', '')).join(',')} | ${kindsY(rows).join(' ')}`)
    expect([9, 10, 11].map(R => draws(95, R))).toEqual([
      ['A,B | state phase block block buttons', 'A,B | state phase block block buttons'],
      ['A,B,explain:BL-4 | state phase block block buttons Next', 'A,B,explain:BL-4,ex-BL-4 | state phase block block buttons field'],
      ['A,B,explain:BL-4,pause-after | state phase block block buttons Next [ Pause after this phase ]', 'A,B,explain:BL-4,ex-BL-4 | state phase block block buttons field Next'],
    ])
    expect([11, 12].map(R => draws(59, R))).toEqual([
      ['A,B | state phase block block buttons Next', 'A,B | state phase block block buttons Next'],
      ['A,B,explain:BL-4 | state phase block block buttons buttons Next', 'A,B,explain:BL-4,ex-BL-4 | state phase block block buttons buttons field'],
    ])
  })

  test("PUB P10 S10y unchanged: a goal with no options keeps its own field and a key its Done and Skip at every room, with no Type to explain; approval's and halted's buttons hold the first page as before; Backlog draws Type to explain and its field at every room", { timeoutMs: 30_000 }, () => {
    const ask = (id: string, kind: string): In => ({ ...RUN, view: { ...NEEDS, waiting: `waiting on you: ${id}`, asks: [{ id, kind, text: `${id}'s question`, settles: null, settlesAt: null, options: [] }] } })
    const ROOMS = [7, 8, 9, 10, 11, 12, 13, 14]
    const HOLDS: Record<number, number> = { 95: 8, 59: 9, 40: 9 }
    const where = (input: In, cols: number, R: number, keys: string[]) => {
      const all = (rows: DASH.Span[][]) => [...keysY(rows), ...fieldsT(rows).map(field => field.key)]
      const has = (rows: DASH.Span[][]) => keys.every(key => all(rows).includes(key))
      const pages = pagesY(input, 'focus', cols, R)
      return `${has(tabL(input, 'focus', cols, R)) ? 'first page' : pages.some(has) ? 'paged' : 'none'}${pages.some(rows => all(rows).some(key => key.startsWith('explain:') || key.startsWith('ex-'))) ? ', explain' : ''}`
    }
    const goal = ask('BL-9', 'goal')
    const key = ask('BL-3', 'credential')
    expect([95, 59, 40].flatMap(cols => ROOMS.map(R => `${cols}x${R}: ${where(goal, cols, R, ['ans-BL-9'])} | ${where(key, cols, R, ['answer:BL-3:done', 'answer:BL-3:skip'])}`)))
      .toEqual([95, 59, 40].flatMap(cols => ROOMS.map(R => `${cols}x${R}: ${R >= (HOLDS[cols] ?? 0) ? 'first page | first page' : 'paged | paged'}`)))
    // Approval and halted: their two buttons on the first page from room 4 (the state row, the phase row, the ask or the
    // halt's reason, the buttons), the phase row kept and Next giving way.
    const approval: In = { ...RUN, view: { ...V, gate: 'approval', halted: 'approval requested' } }
    const halted: In = { ...RUN, view: { ...V, halted: 'Max restarts reached' } }
    expect([95, 59].flatMap(cols => ROOMS.map(R => `${cols}x${R}: ${where(approval, cols, R, ['approve', 'deny'])} | ${where(halted, cols, R, ['resume', 'open:log'])}`)))
      .toEqual([95, 59].flatMap(cols => ROOMS.map(R => `${cols}x${R}: ${R >= (HOLDS[cols] ?? 0) ? 'first page | first page' : 'paged | paged'}`)))
    // Backlog: Type to explain on some page at every room, and with the field open, the field.
    const backlog = (cols: number, R: number, extra: Partial<DASH.BandUi>, wanted: string) => pagesY({ ...RUN, view: NEEDS }, 'backlog', cols, R, extra, 30)
      .some(rows => [...keysY(rows), ...fieldsT(rows).map(field => field.key)].includes(wanted))
    expect([95, 59].flatMap(cols => ROOMS.map(R => [backlog(cols, R, {}, 'explain:BL-4'), backlog(cols, R, { field: 'BL-4' }, 'ex-BL-4')]))).toEqual([95, 59].flatMap(() => ROOMS.map(() => [true, true])))
  })

  test("PUB P10 S10y label cut: where a field's label and its 20-cell field do not fit whole on one row, the label is cut at a word and the field is drawn, in In Focus and in Backlog", () => {
    const rowOf = (rows: DASH.Span[][], key: string) => {
      const row = rows.find(each => each.some(span => span.field?.key === key))
      return row === undefined ? null : textOf(row).trimEnd()
    }
    const goal: In = { ...RUN, view: { ...NEEDS, waiting: 'waiting on you: BL-9', asks: [{ id: 'BL-9', kind: 'goal', text: "BL-9's question", settles: null, settlesAt: null, options: [] }] } }
    const items: In = { ...RUN, items: ROWS_T.slice(0, 3) }
    expect([41, 40, 31].map(cols => rowOf(tabL(goal, 'focus', cols, 13), 'ans-BL-9'))).toEqual(['▎ YOUR RESPONSE:', '▎ YOUR…', '▎ YOUR…'])
    expect([[39, 38, 29].map(cols => rowOf(tabL(items, 'backlog', cols, 40, { opened: true }), 'ans-BL-9')),
      // Type to explain's field, where In Focus draws it at a narrow width, and in Backlog.
      [rowOf(tabL({ ...RUN, view: NEEDS }, 'focus', 40, 11, { field: 'BL-4' }), 'ex-BL-4'), rowOf(tabL(items, 'backlog', 38, 40, { opened: true, field: 'BL-4' }), 'ex-BL-4'),
        rowOf(tabL({ ...RUN, view: NEEDS }, 'focus', 41, 11, { field: 'BL-4' }), 'ex-BL-4'), rowOf(tabL(items, 'backlog', 39, 40, { opened: true, field: 'BL-4' }), 'ex-BL-4')]]).toEqual([
      ['YOUR RESPONSE:', 'YOUR…', 'YOUR…'], ['▎ YOUR…', 'YOUR…', '▎ YOUR RESPONSE:', 'YOUR RESPONSE:'],
    ])
  })

  // ---- Phase 13, slice S13b (C03, the look's note 3): both answer fields read YOUR RESPONSE, their placeholders kept ----
  test("PUB P13: note 3, the answer field reads YOUR RESPONSE: the goal's field and Type to explain's, in In Focus and in Backlog, whole beside the field at 95 and 59 columns and at every width down to the narrowest where both fit", () => {
    const goal: In = { ...RUN, view: { ...NEEDS, waiting: 'waiting on you: BL-9', asks: [{ id: 'BL-9', kind: 'goal', text: "BL-9's question", settles: null, settlesAt: null, options: [] }] } }
    const items: In = { ...RUN, items: ROWS_T.slice(0, 3) }
    // Each draw, its field's key, and the narrowest width where the label and its 20-cell field fit whole on one row.
    const cases: [string, (cols: number) => DASH.Span[][], string, number][] = [
      ['In Focus, the goal', cols => tabL(goal, 'focus', cols, 13), 'ans-BL-9', 41],
      ['In Focus, Type to explain', cols => tabL({ ...RUN, view: NEEDS }, 'focus', cols, 11, { field: 'BL-4' }), 'ex-BL-4', 41],
      ['Backlog, the goal', cols => tabL(items, 'backlog', cols, 40, { opened: true }), 'ans-BL-9', 39],
      ['Backlog, Type to explain', cols => tabL(items, 'backlog', cols, 40, { opened: true, field: 'BL-4' }), 'ex-BL-4', 39],
    ]
    // The field's row: the span just before the field, and the field's cells.
    const labelOf = (rows: DASH.Span[][], key: string) => {
      const row = rows.find(each => each.some(span => span.field?.key === key)) ?? []
      const at = row.findIndex(span => span.field?.key === key)
      return at < 1 ? null : [row[at - 1]?.text ?? null, row[at]?.text.length ?? 0]
    }
    expect(cases.map(([name, draw, key, narrowest]) => [name, ...[95, 59, narrowest].map(cols => labelOf(draw(cols), key)),
      Array.from({ length: 96 - narrowest }, (_, k) => 95 - k).filter(cols => labelOf(draw(cols), key)?.[0] !== 'YOUR RESPONSE: ')]))
      .toEqual(cases.map(([name]) => [name, ['YOUR RESPONSE: ', 20], ['YOUR RESPONSE: ', 20], ['YOUR RESPONSE: ', 20], []]))
  })

  // ---- Phase 10, slice S10aa-3: the footer's line for a change Claude's tool made, with [ Undo ] (DECISIONS 2026-10-23) ----
  test("PUB P10 S10aa footer: a change Claude's tool made is the footer's line with [ Undo ], one taken back is dim with none, an answer's keeps none, and each is gone at FOOTER_MS", () => {
    const DIM_AA = { dim: true }
    const setting = (key: string, from: number, to: number) => ({ key, from, to, epoch: 5 })
    const changed = (key: string, from: number, to: number, at = NOW - 20_000): DASH.DashChange => ({ event: 'setting-changed', id: 'c2', at, setting: setting(key, from, to) })
    const undone = (at = NOW - 20_000): DASH.DashChange => ({ event: 'setting-undone', id: 'c2', at, setting: setting('max_restarts', 12, 20) })
    const footOf = (change: DASH.DashChange, cols = 75) => drawL({ ...RUN, change }, 'focus', cols, 13).rows.at(-1) ?? []
    const row = footOf(changed('compact_at', 120_000, 170_000))
    const back = footOf(undone())
    const answer = footOf({ event: 'item-answered', id: 'BL-4', at: NOW - 20_000 })
    const narrow = footOf(changed('wake_if_idle_for', 20, 35), 30)
    // Where the words fit and ` · you asked` does not, it is left out whole, on both lines.
    const whole = [footOf(changed('compact_at', 120_000, 170_000), 42), footOf(undone(), 46)].map(each => squeeze(textOf(each)))
    expect(whole).toEqual(['✓ Compact at 120k → 170k  [ Undo ]', '↶ Max restarts 12 → 20'])
    expect([
      [row, footOf(changed('max_restarts', 12, 20)), footOf(changed('wake_if_idle_for', 20, 60))].map(each => squeeze(textOf(each))), buttonsOf([row]), row.map(span => span.look),
      textOf(back), back.map(span => span.look), buttonsOf([back]), textOf(answer), buttonsOf([answer]),
      [footOf(changed('compact_at', 120_000, 170_000, NOW - DASH.FOOTER_MS)), footOf(undone(NOW - DASH.FOOTER_MS))].map(textOf), textOf(narrow), buttonsOf([narrow]).map(button => button.label),
    ]).toEqual([
      ['✓ Compact at 120k → 170k · you asked  [ Undo ]', '✓ Max restarts 12 → 20 · you asked  [ Undo ]', '✓ Wake if idle for 20 min → 1 h · you asked  [ Undo ]'],
      [{ key: 'undo:c2', role: 'change', label: 'Undo', press: { kind: 'undo', id: 'c2', epoch: 5 } }],
      [{ color: 'success' }, {}, DIM_AA, {}, {}, DASH.ROLE_LOOK.change],
      '↶ Max restarts 12 → 20 · you asked · undone', [DIM_AA, DIM_AA, DIM_AA], [], '✓ BL-4 answered · you', [], ['[ Pause after this phase ]', '[ Pause after this phase ]'], '✓ Wake if idle f… [ Undo ]', ['Undo'],
    ])
  })
})

// ---- Phase 15, fix slice F1 (the review's rows L3-1, L3-3, L3-4 and L1-2) ----
const AT_F1 = '2026-11-24T00:00:00.000Z'
const bypassF1 = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
// A row as a 0.9.x run left it: its snapshot, its brief, its spawns and its verdicts whole.
const fullF1 = (n: number, status: string, brief: number) => ({
  ...phaseA(n, status, []), startedAt: AT_F1, doneAt: status === 'done' ? AT_F1 : null,
  snapshot: { block: 'b'.repeat(16_000), print: 'p'.repeat(64), at: AT_F1 }, brief: 'c'.repeat(brief), spawns: [{ attempt: 1, type: 'ate:opus-high', model: null, at: AT_F1 }],
  verdicts: status === 'done' ? [{ attempt: 1, agentId: `a${n}`, model: 'opus', verdict: 'PASS', at: AT_F1, evidence: `todo-ops/RUN/evidence/phase-${n}.checker-1.md`, excerpt: 'e'.repeat(240) }] : [],
})
const textF1 = (record: unknown) => `${JSON.stringify(record, null, 2)}\n`

describe('PUB P15 F1: L3-1, the run\'s record past its cap', () => {
  test('PUB P15: L3-1 a long plan of 8,000-character blocks stays under the record cap to its last phase, each done row slimmed at its write', () => {
    // The record as the add-on writes and reads it, phase by phase: the kick, three Agent calls, the brief, the PASS.
    let record = recordA(Array.from({ length: 120 }, (_, n) => phaseA(n, 'pending', []))) as unknown as LOOP.RunRecord
    let refused: number | null = null
    let most = 0
    const written = (next: LOOP.RunRecord, n: number) => {
      if (refused !== null) return next
      try {
        const text = STORE.recordText(next)
        most = Math.max(most, text.length)
        return STORE.parseRecord(text)
      } catch {
        refused = n
        return next
      }
    }
    for (let n = 0; n < 120; n += 1) {
      const block = String(n).padEnd(8000, 'b')
      record = written(LOOP.startPhase(record, n, AT_F1, { block, print: 'p'.repeat(64), at: AT_F1 }), n)
      for (let k = 0; k < 3; k += 1) record = written(LOOP.noteSpawn(record, n, { attempt: 1, type: 'ate:opus-high', model: null, at: AT_F1 }), n)
      record = written(LOOP.briefKept(record, n, `${block}${'c'.repeat(2000)}`), n)
      const verdict = { attempt: 1, agentId: `a${n}`, model: 'opus', verdict: 'PASS' as const, at: AT_F1, evidence: `todo-ops/RUN/evidence/phase-${n}.checker-1.md`, excerpt: 'e'.repeat(240) }
      record = written(LOOP.passPhase(record, n, AT_F1, verdict), n)
    }
    const last = record.phases[119]
    expect([refused, most <= LOOP.RECORD_CAP, record.phases.every(phase => phase.status === 'done'), last?.snapshot, last?.brief, last?.spawns, last?.verdicts.length]).toEqual([
      null, true, true, { print: 'p'.repeat(64), at: AT_F1 }, null, undefined, 1])
  })

  test('PUB P15: L3-1 a record a 0.9.x run left 100 characters under its cap is let through by /ate run RUN: the write slims its done rows and the next phase is kicked', async ($, on) => {
    const rows = (brief: (n: number) => number) => [...Array.from({ length: 30 }, (_, n) => fullF1(n, 'done', brief(n))), phaseA(30, 'pending', [])]
    const pad = LOOP.RECORD_CAP - 100 - textF1(recordA(rows(() => 16_000))).length
    const held = textF1(recordA(rows(n => (n === 29 ? 16_000 + pad : 16_000))))
    const w = world(on, { ...filesB(Array.from({ length: 31 }, (_, n) => block(n, 'none', 'none'))), [RECORD_B]: held })
    await $.session.start(START)
    await bypassF1($)
    const said = String((await ateA($, 'run RUN')).text)
    await w.clock.advance(5000)
    await w.clock.settle()
    const done = rowB(w, 29)
    expect([pad > 0, held.length, said.includes('over its cap'), String(w.files[RECORD_B]).length <= LOOP.RECORD_CAP, done.status, done.snapshot, done.brief, done.spawns, done.verdicts.length,
      rowB(w, 30).status, kicksB(w)]).toEqual([true, LOOP.RECORD_CAP - 100, false, true, 'done', { print: 'p'.repeat(64), at: AT_F1 }, null, undefined, 1, 'in-progress', 1])
  })
})

describe('PUB P15 F1: L3-3, Max restarts on a long plan', () => {
  test('PUB P15: L3-3 on a plan of 120 phases an ask above Max restarts\' cap of 360 lowers nothing, and a raise to 350 from 200 lands', async ($, on) => {
    const w = world(on, filesB(Array.from({ length: 120 }, (_, n) => block(n, 'none', 'none'))))
    await $.session.start(START)
    await bypassF1($)
    await ateA($, 'run RUN')
    await w.clock.settle()
    const armed = loopB(w).cap
    await setAA($, 'max_restarts', '400')
    const above = loopB(w).cap
    await setAA($, 'max_restarts', '200')
    const lowered = loopB(w).cap
    await setAA($, 'max_restarts', '350')
    expect([armed, above, lowered, loopB(w).cap]).toEqual([360, 360, 200, 350])
  })
})

describe('PUB P15 F1: L3-4, copy-skipped once a run', () => {
  test('PUB P15: L3-4 a record past the copy\'s cap logs copy-skipped once in the run over eleven record writes', async ($, on) => {
    // Ten failed rows with their snapshots and briefs whole: about 330 KiB, past COPY_CAP, and no done row to slim.
    const held = textF1(recordA(Array.from({ length: 10 }, (_, n) => ({ ...fullF1(n, 'failed', 16_000), fails: 1 }))))
    const w = world(on, { ...filesB(Array.from({ length: 10 }, (_, n) => block(n, 'none', 'none'))), [RECORD_B]: held })
    await $.session.start(START)
    await bypassF1($)
    await ateA($, 'run RUN')
    await w.clock.settle()
    for (let k = 0; k < 10; k += 1) {
      await $.tool.call({ tool: 'Agent', tool_use_id: `f1-${k}`, prompt: 'build the phase', description: 'phase work', subagent_type: 'ate:opus-high' } as never)
    }
    const skipped = linesA(w, 'copy-skipped').filter(line => String(line.file).endsWith('run/RUN.json')).map(line => line.why)
    expect([held.length > 256 * 1024, linesA(w, 'builder-spawn').length, skipped]).toEqual([true, 10, ['size']])
  })
})

describe('PUB P15 F1: L1-2, a Needs line in either case', () => {
  test('PUB P15: L1-2 a Needs item names a phase in any case: Phase 1 is read as phase 1, and PHASE 2 beside P0.1 as phase 2', () => {
    expect([LOOP.needsOf('- Needs: Phase 1'), LOOP.needsOf('- Needs: PHASE 2, P0.1, phase 3'), LOOP.needsOf('- Needs: phase 1'), LOOP.needsOf('- Needs: None')]).toEqual([
      [1], [2, 'P0.1', 3], [1], []])
  })

  test('PUB P15: L1-2 /ate run refuses a bare 1 on a Needs line, naming its phase and the item in the planner\'s words, and arms nothing', async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, '1', 'none')]))
    await $.session.start(START)
    await bypassF1($)
    const said = String((await ateA($, 'run RUN')).text)
    await w.clock.settle()
    expect([said, w.store.get(`loop:${ROOT}`) ?? null, w.files[RECORD_B] ?? null]).toEqual([
      replied('ATE · run refused', 'TODO_RUN.md: phase 1\'s Needs item "1" is not phase <m> or P0.<k>. Nothing changed.'), null, null])
  })
})

// ---- Phase 15, fix slice F2 (the review's rows L3-3b, L1-1 and L1-4) ----
const CONFIG_F2 = `${ROOT}/.ate/config.json`
const LOCAL_F2 = `${ROOT}/.ate/config.local.json`
const planF2 = (rows: number, restarts: number) => ({
  ...filesB(Array.from({ length: rows }, (_, n) => block(n, 'none', 'none'))), [CONFIG_F2]: `{ "schema": 1, "max_restarts": ${restarts} }\n`,
})
const armedF2 = async ($: Engine, w: ReturnType<typeof world>) => {
  await ateA($, 'run RUN')
  await w.clock.settle()
  return loopB(w).cap
}

describe("PUB P15 F2: L3-3b, a settings file's Max restarts on a long plan", () => {
  test("PUB P15: L3-3b /ate run takes a settings file's max_restarts of 400 on a plan of 200 phases: it arms at 400", async ($, on) => {
    const w = world(on, planF2(200, 400))
    await $.session.start(START)
    await bypassF1($)
    expect(await armedF2($, w)).toBe(400)
  })

  test("PUB P15: L3-3b a settings file's max_restarts of 900 on a plan of 200 phases arms at 600, the plan's own cap", async ($, on) => {
    const w = world(on, planF2(200, 900))
    await $.session.start(START)
    await bypassF1($)
    expect(await armedF2($, w)).toBe(600)
  })

  test("PUB P15: L3-3b a settings file's max_restarts of 400 on a plan of 10 phases arms at 300", async ($, on) => {
    const w = world(on, planF2(10, 400))
    await $.session.start(START)
    await bypassF1($)
    expect(await armedF2($, w)).toBe(300)
  })

  test("PUB P15: L3-3b with no run, Settings shows a settings file's 400 on a plan of 200 phases, steps up from it, and Claude's set of 550 lands", async ($, on) => {
    const w = world(on, planF2(200, 400))
    await $.session.start(START)
    const ui = await bandC($)
    await ui.press({ key: 'tab:settings' })
    for (let i = 0; i < 12 && (await ui.find({ key: 'step:max_restarts:+' })) === undefined; i++) {
      const next = (await tabC(ui)).some(row => row.startsWith('▸ ')) ? 'fold:settings' : 'page:down'
      if ((await ui.find({ key: next })) === undefined) break
      await ui.press({ key: next })
    }
    const shown = (await tabC(ui)).find(row => row.startsWith(' Max restarts')) ?? ''
    await pressAA(w, ui, 'step:max_restarts:+')
    const stepped = (JSON.parse(String(w.files[LOCAL_F2] ?? '{}')) as Record<string, unknown>).max_restarts
    await setAA($, 'max_restarts', '550')
    await ui.unmount()
    expect([shown.includes('[ < ] 400 [ > ]'), stepped, (JSON.parse(String(w.files[LOCAL_F2] ?? '{}')) as Record<string, unknown>).max_restarts]).toEqual([true, 405, 550])
  })

  test("PUB P15: L3-3b the hover help and the schema name Max restarts' ceiling, the larger of 300 and three per row of the plan, with no maximum in the schema", () => {
    const restarts = (JSON.parse(CONFIG.configSchema(20)) as Record<string, any>).properties.max_restarts
    expect([restarts.anyOf[0], restarts.description]).toEqual([{ type: 'integer', minimum: 1 },
      'Max restarts: stops a looping run. How many times ATE may restart the session\'s work in this run before it stops: a whole count up to the larger of 300 and three per row of the plan, or "auto": the larger of 30 and three per row of the plan.'])
  })
})

// A zone's offset as getTimezoneOffset gives it (minutes west of UTC), changing at one instant as a real zone's does.
const zoneF2 = (change: string, before: number, after: number) => (ms: number) => (ms < Date.parse(change) ? before : after)
const LA_FALL_F2 = zoneF2('2026-11-01T09:00:00Z', 420, 480)
const BERLIN_FALL_F2 = zoneF2('2026-10-25T01:00:00Z', -120, -60)
const LA_SPRING_F2 = zoneF2('2027-03-14T10:00:00Z', 480, 420)
// A session's minute ticks for 48 hours from `from`, the hours set at `setAt` (by default then), each ballot marked sent
// as popupTick marks it: the local wall time of each start pop-up.
const ticksF2 = (start: string, end: string, from: string, offsetAt: (ms: number) => number, setAt = from) => {
  const hours: HOURS.HoursSetting = { schema: 1, start, end, days: 'daily', setAt, setBy: 'sess-1', via: 'a typed command in the terminal' }
  let held: HOURS.PopupRecord | null = null
  const sent: string[] = []
  for (let at = Date.parse(from); at < Date.parse(from) + 2 * 86_400_000; at += 60_000) {
    const ballot = HOURS.startBallot(held, hours, at, offsetAt, 'sess-1', new Date(at).toISOString())
    if (ballot === null || ballot.lastWindow === null) continue
    held = { ...ballot, lastWindow: { ...ballot.lastWindow, sent: true } }
    sent.push(new Date(at - offsetAt(at) * 60_000).toISOString().slice(0, 16))
  }
  return sent
}

describe('PUB P15 F2: L1-1 and L1-4, office hours across a clock change and only inside the window', () => {
  test('PUB P15: L1-1 across the autumn change one start pop-up per window per local date: Los Angeles 17:00-22:00 and 00:00-06:00, Berlin 17:00-22:00', () => {
    expect([
      ticksF2('17:00', '22:00', '2026-10-31T19:00:00.000Z', LA_FALL_F2), ticksF2('00:00', '06:00', '2026-10-31T19:00:00.000Z', LA_FALL_F2),
      ticksF2('17:00', '22:00', '2026-10-24T10:00:00.000Z', BERLIN_FALL_F2),
    ]).toEqual([['2026-10-31T17:00', '2026-11-01T17:00'], ['2026-11-01T00:00', '2026-11-02T00:00'], ['2026-10-24T17:00', '2026-10-25T17:00']])
  })

  test("PUB P15: L1-1 across the spring change no window's start is lost: the change day's and the next day's are each sent once, and a start in the skipped hour (02:30) is sent once at 03:00", () => {
    expect([
      ticksF2('17:00', '22:00', '2027-03-13T20:00:00.000Z', LA_SPRING_F2), ticksF2('00:00', '06:00', '2027-03-13T20:00:00.000Z', LA_SPRING_F2),
      ticksF2('02:30', '04:00', '2027-03-13T20:00:00.000Z', LA_SPRING_F2), HOURS.parseHours(['22:00-02:00']),
    ]).toEqual([['2027-03-13T17:00', '2027-03-14T17:00'], ['2027-03-14T00:00', '2027-03-15T00:00'], ['2027-03-14T03:00', '2027-03-15T02:30'],
      { why: 'midnight', text: 'a window across midnight is not taken in 1.0: the end must come after the start on the same day' }])
  })

  test("PUB P15: L1-4 the tick's ballot follows popupNow's rule: its last minute is inside, its end is not, and a window wholly in the spring's skipped hour sends nothing that day", () => {
    const hours: HOURS.HoursSetting = { schema: 1, start: '17:00', end: '22:00', days: 'daily', setAt: '2026-11-09T00:00:00.000Z', setBy: 'sess-1', via: 'a typed command in the terminal' }
    const utc = () => 0
    const [last, end] = [Date.parse('2026-11-10T21:59:00Z'), Date.parse('2026-11-10T22:00:00Z')]
    const ballot = (at: number) => HOURS.startBallot(null, hours, at, utc, 'sess-1', new Date(at).toISOString())?.lastWindow?.startAt ?? null
    expect([HOURS.windowOf(hours, last, 0).inWindow, ballot(last), HOURS.windowOf(hours, end, 0).inWindow, ballot(end), ticksF2('02:10', '02:50', '2027-03-13T20:00:00.000Z', LA_SPRING_F2)])
      .toEqual([true, Date.parse('2026-11-10T17:00:00Z'), false, null, ['2027-03-15T02:10']])
  })
})

describe("PUB P15 F2b: L1-1b, the hours' set time judged on a clock-change day", () => {
  test("PUB P15: L1-1b on the autumn change day a set within the hour before a window's true start sends its start pop-up once, and one within the hour after sends none: Los Angeles 00:00-06:00 across the change, 03:00-06:00 after it", () => {
    expect([
      ticksF2('00:00', '06:00', '2026-11-01T06:30:00.000Z', LA_FALL_F2), ticksF2('00:00', '06:00', '2026-11-01T07:30:00.000Z', LA_FALL_F2),
      ticksF2('03:00', '06:00', '2026-11-01T10:30:00.000Z', LA_FALL_F2), ticksF2('03:00', '06:00', '2026-11-01T11:30:00.000Z', LA_FALL_F2),
    ]).toEqual([['2026-11-01T00:00', '2026-11-02T00:00'], ['2026-11-02T00:00'], ['2026-11-01T03:00', '2026-11-02T03:00'], ['2026-11-02T03:00', '2026-11-03T03:00']])
  })

  test("PUB P15: L1-1b on the spring change day a set within the hour before a window's true start sends its start pop-up once, though the first tick comes after the change, and one within the hour after sends none: Los Angeles 00:00-06:00 across the change, 04:00-06:00 after it", () => {
    expect([
      ticksF2('00:00', '06:00', '2027-03-14T11:00:00.000Z', LA_SPRING_F2, '2027-03-14T07:30:00.000Z'), ticksF2('00:00', '06:00', '2027-03-14T08:30:00.000Z', LA_SPRING_F2),
      ticksF2('04:00', '06:00', '2027-03-14T10:30:00.000Z', LA_SPRING_F2), ticksF2('04:00', '06:00', '2027-03-14T11:30:00.000Z', LA_SPRING_F2),
    ]).toEqual([['2027-03-14T04:00', '2027-03-15T00:00', '2027-03-16T00:00'], ['2027-03-15T00:00', '2027-03-16T00:00'],
      ['2027-03-14T04:00', '2027-03-15T04:00'], ['2027-03-15T04:00', '2027-03-16T04:00']])
  })
})
