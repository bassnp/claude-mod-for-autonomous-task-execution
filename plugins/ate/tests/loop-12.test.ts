// Phase 17, slice O (DECISIONS 736 (C) (1) to (4)): what the review of slice N found. Ready's phase numbers ride the
// band's stored state, so a hot reload keeps them; the timeline's Ready rows number by the plan; a plan reading that would
// leave the run with no phase changes nothing; and a phase the plan gains with a `Needs:` line ATE cannot read is not
// taken, the turn end saying the plan reads with a fault, as `/ate run` refuses it.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_LEDGER, RECORD_B, START, filesB, block, armA, endsA, callAA, linesA, loopB, bandC, bandRows } from './kit'
import * as DASH from '../hooks/dash'

const PLAN_O = `${ROOT}/TODO_RUN.md`
// A phase block with its own title, as the plan skill writes one.
const titledO = (n: number, title: string, needs = 'none') => block(n, needs, 'none').replace(`Step ${n}`, title)
// A plan and its ledger whose phases are numbered as given (`filesB` numbers them from 0).
const filesO = (ns: number[]) => ({
  ...filesB(ns.map(n => block(n, 'none', 'none'))),
  [RUN_LEDGER]: ['# LEDGER — RUN', `▶ Current Phase Index: ${ns[0]}`, '', 'Plan: `TODO_RUN.md` at the project root.', '',
    '| Phase | Status | Attempts | Evidence | Validator verdict |', '|---|---|---|---|---|', ...ns.map(n => `| ${n} | pending | 0 | — | — |`), ''].join('\n'),
})
// The run's record by its rows, in its order: each row's number and status.
const rowsO = (w: ReturnType<typeof world>) =>
  (JSON.parse(String(w.files[RECORD_B])) as { phases: Record<string, unknown>[] }).phases.map(phase => [phase.n, phase.status])
const pauseO = ($: Engine) => callAA($, { action: 'pause', words: 'hold on, the plan changes' })
// The operator's yes typed after the plan's change, then the tool's resume with those words (a resume before a reply
// that came after the plan last changed is refused: Phase 17 fix turn T, DECISIONS 773 (3)).
const resumeO = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.prompt.submit({ text: 'Yes, go on.', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  const said = await callAA($, { action: 'resume', words: 'Yes, go on.' })
  await w.clock.advance(1000)
  await w.clock.settle()
  return said
}
// The toasts since `from` that speak of the plan: the turn end's and the resume's.
const planToastsO = (w: ReturnType<typeof world>, from: number) => w.seen.toasts.slice(from).filter(text => text.startsWith('ATE: the plan') || text.startsWith('ATE: the run read the plan'))
const NOW_O = Date.parse('2026-10-01T12:00:00Z')
const textO = (row: DASH.Span[]) => row.map(span => span.text).join('')
const headO = (row: string | undefined) => row?.replace(/ ─{3,} /, ' … ')

// ---- 1. Ready's numbers survive a hot reload (DECISIONS 732 (B) (7), 736 (C) (1)) ----

// A hot reload loads the module again and keeps `$.state`: the numbers ride the band's stored state beside the count, not
// the module. The kit's hot reload is a second start in one world (`reloadsLoseTimers`), which keeps the module too, so the
// plan's numbers here are numbered from 2, as no other plan of this file is.
test("PUB P17: O after a hot reload before a run, the band still numbers its marks by the plan's phases", async ($, on) => {
  world(on, filesO([2, 3, 4, 5]))
  await $.session.start(START)
  await $.session.start(START)
  const ui = await bandC($)
  const rows = bandRows(await ui.drawn()).slice(1).map(row => row.trimEnd())
  await ui.unmount()
  expect([headO(rows[0]), rows.slice(1, 3)]).toEqual([
    '── ATE ── ○2 ○3 ○4 ○5 … 0/4 done ──', ['○ Ready: 4 phases planned · nothing runs yet', 'Next  your yes to start, or /ate run, starts phase 2'],
  ])
})

// ---- 2. The timeline's Ready rows number by the plan (DECISIONS 732 (B) (7), 736 (C) (2)) ----

test("PUB P17: O before a run, the timeline's rows number by the plan's phases", () => {
  // The timeline tab before a run, given the plan's numbers (a plan from phase 0), and given none: 1 to the count.
  const drawn = (phasesAt: number[] | null) => {
    const all = DASH.dash({
      presence: 'ready', view: null, planned: 3, phasesAt, now: NOW_O, bodyColumns: 75, maxRows: 13, ui: { tab: 'timeline', offset: 0, opened: false },
    }).rows.map(textO).map(row => row.trimEnd())
    return [headO(all.find(row => row.startsWith('── ATE'))), all.filter(row => /^○ \d+$/.test(row))]
  }
  expect([drawn([0, 1, 2]), drawn(null)]).toEqual([
    ['── ATE ── ○0 ○1 ○2 … 0/3 done ──', ['○ 0', '○ 1', '○ 2']],
    ['── ATE ── ○1 ○2 ○3 … 0/3 done ──', ['○ 1', '○ 2', '○ 3']],
  ])
})

// ---- 3. A resume never leaves the run with no phase (DECISIONS 736 (C) (3)) ----

// A run whose two phases each need the other halts at its arm with no phase started. The plan then holds only a phase 0,
// which the run does not hold and which is not past its last: a resume would drop every row and take none. The session
// resumes it through ATE's tool inside its own turn, so that turn's end reads the record as the resume left it.
test('PUB P17: O a plan reading that would leave the run with no phase changes nothing at the resume and names nothing at the turn end', async ($, on) => {
  const w = world(on, { ...filesO([1, 2]), [PLAN_O]: ['# TODO_RUN', '', block(1, 'phase 2', 'none'), block(2, 'phase 1', 'none')].join('\n') })
  await armA($, w)
  const armed = [rowsO(w), loopB(w).halted]
  w.files[PLAN_O] = ['# TODO_RUN', '', titledO(0, 'Zero')].join('\n')
  const first = w.seen.toasts.length
  await $.turn.start({ text: 'Yes, go on.', turnId: 'o3' })
  await callAA($, { action: 'resume', words: 'Yes, go on.' })
  const resumed = rowsO(w)
  await endsA($, w, 'Resumed the run.\n⏳ HANDS OFF STOP — awaiting the run')
  expect([...armed, resumed, rowsO(w), planToastsO(w, first), linesA(w, 'plan-taken').length, linesA(w, 'plan-not-taken').length,
    linesA(w, 'plan-gone').length]).toEqual([
    [[1, 'pending'], [2, 'pending']], 'nothing runnable: phases 1, 2 wait on phases that are not done',
    [[1, 'pending'], [2, 'pending']], [[1, 'pending'], [2, 'pending']], [], 0, 0, 0,
  ])
})

// ---- 4. A phase the plan gains with a Needs line ATE cannot read is not taken (DECISIONS 736 (C) (4)) ----

test('PUB P17: O a phase the plan gains with a Needs line ATE cannot read is not taken at the resume, and the turn end says the plan reads with a fault', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const plan = String(w.files[PLAN_O])
  // Phase 2 gained past the run's last, its Needs item of a shape the scheduler cannot read (`needsFault`).
  w.files[PLAN_O] = `${plan}\n${titledO(2, 'Two', 'phase one')}`
  const first = w.seen.toasts.length
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const ended = planToastsO(w, first)
  await pauseO($)
  const paused = w.seen.toasts.length
  await resumeO($, w)
  const faulted = [planToastsO(w, paused), rowsO(w).map(row => row[0]), linesA(w, 'plan-taken').length]
  // A row already in the record is not checked again here: phase 1's Needs now reads badly, phase 2's well, and the
  // resume takes phase 2.
  await pauseO($)
  w.files[PLAN_O] = ['# TODO_RUN', '', block(0, 'none', 'none'), block(1, 'phase zero', 'none'), titledO(2, 'Two')].join('\n')
  await resumeO($, w)
  expect([ended, ...faulted, linesA(w, 'plan-not-taken').length, linesA(w, 'plan-gone').length, rowsO(w).map(row => row[0]), linesA(w, 'plan-taken').map(line => line.added)]).toEqual([
    ['ATE: the plan reads with a fault (phase 2\'s Needs item "phase one" is not phase <m> or P0.<k>), so a resume changes none of this run\'s phases until it is fixed.'],
    [], [0, 1], 0, 0, 0, [0, 1, 2], [[2]],
  ])
})
