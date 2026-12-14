// Phase 17, slice N (DECISIONS 732 (B) (1), (2), (3), (6), (7)): validator 69's live probe's run fixes. A phase the plan
// gains in a pause is taken into the run at its resume and built; the complete line asks what next; the line below a
// message that answers nothing says the operator's words in any form answer the item through ATE's tool; the settings
// tab's fixed rows follow the plan's size; and Ready numbers its marks by the plan's own phases.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_LEDGER, RECORD_B, START, filesB, block, armA, endsA, raiseA, callAA, linesA, loopB, itemB, phaseA, bandC, bandRows } from './kit'
import * as DASH from '../hooks/dash'
import * as LOOP from '../hooks/loop'
import type { LoopView } from '../types'

const PLAN_N = `${ROOT}/TODO_RUN.md`
// A phase block with its own title, as the plan skill writes one.
const titled = (n: number, title: string, needs = 'none') => block(n, needs, 'none').replace(`Step ${n}`, title)
// A plan and its ledger whose phases are numbered as given (`filesB` numbers them from 0).
const filesN = (ns: number[]) => ({
  ...filesB(ns.map(n => block(n, 'none', 'none'))),
  [RUN_LEDGER]: ['# LEDGER — RUN', `▶ Current Phase Index: ${ns[0]}`, '', 'Plan: `TODO_RUN.md` at the project root.', '',
    '| Phase | Status | Attempts | Evidence | Validator verdict |', '|---|---|---|---|---|', ...ns.map(n => `| ${n} | pending | 0 | — | — |`), ''].join('\n'),
})
// The run's record by its rows, in its order: each row's number, title and status.
const rowsN = (w: ReturnType<typeof world>) =>
  (JSON.parse(String(w.files[RECORD_B])) as { phases: Record<string, unknown>[] }).phases.map(phase => [phase.n, phase.title, phase.status])
// The ledger file's rows: each row's number and status.
const ledgerN = (w: ReturnType<typeof world>) =>
  String(w.files[RUN_LEDGER]).split('\n').filter(row => /^\| \d+ \|/.test(row)).map(row => row.split('|').slice(1, 3).map(cell => cell.trim()))
// The `plan-taken` lines: the phases added, dropped and not taken.
const takenN = (w: ReturnType<typeof world>) => linesA(w, 'plan-taken').map(line => [line.added, line.dropped, line.notTaken])
// The kicks sent so far that name phase `n` of the plan.
const kicksOfN = (w: ReturnType<typeof world>, n: number) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(`Phase ${n} of TODO_RUN.md`)).length
const pauseN = ($: Engine) => callAA($, { action: 'pause', words: 'hold on, the plan changes' })
// The operator's yes typed after the plan's change, then the tool's resume with those words (a resume before a reply
// that came after the plan last changed is refused: Phase 17 fix turn T, DECISIONS 773 (3)).
const resumeN = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.prompt.submit({ text: 'Yes, go on.', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  const said = await callAA($, { action: 'resume', words: 'Yes, go on.' })
  await w.clock.advance(1000)
  await w.clock.settle()
  return said
}
// The toasts since `from` that say what the resume took from the plan.
const TAKEN_N = 'ATE: the run read the plan as it went on: '
const toastsN = (w: ReturnType<typeof world>, from: number) => w.seen.toasts.slice(from).filter(text => text.startsWith(TAKEN_N))
const claimN = ($: Engine, id: string) => $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)
// The end's kicks (`endKick`): each says the last phase passed.
const endKicksN = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The last phase passed.'))
// A run at its end, waiting on the operator's QA sign-off (BL-1), as `loop-7.test.ts`'s `signOffOpenF` brings it there.
const qaEndN = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimN($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await endsA($, w, 'Wrap-up written; please run the QA steps and sign off (BL-1).\n🔵 HANDOFF STOP')
}

// ---- 1. A phase added in a pause is built (DECISIONS 732 (B) (1); 547 over C45/L-223) ----

// Its own limit: this file's first test, it pays the process's cold start (~2 s alone, its first arm), past 5000 ms under load.
test("PUB P17: N a paused run's resume takes the phases the plan gained past its last into the run, in the plan's order, and builds them", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await pauseN($)
  w.files[PLAN_N] = `${w.files[PLAN_N]}\n${titled(2, 'The lines option')}\n${titled(3, 'Docs')}`
  const toasts = w.seen.toasts.length
  const said = await resumeN($, w)
  const taken = [said, rowsN(w), takenN(w), toastsN(w, toasts), ledgerN(w)]
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const second = kicksOfN(w, 2)
  await endsA($, w, 'Phase 2 done.\n🟡 COMPACTION STOP')
  const third = kicksOfN(w, 3)
  await endsA($, w, 'Phase 3 done.\n🟡 COMPACTION STOP')
  expect(taken).toEqual([
    'resumed: the halt is lifted, and the run goes on',
    [[0, 'Step 0', 'done'], [1, 'Step 1', 'in-progress'], [2, 'The lines option', 'pending'], [3, 'Docs', 'pending']],
    [[[2, 3], [], []]], [`${TAKEN_N}it takes the plan's Phase 2 (The lines option) and Phase 3 (Docs) into the run.`],
    [['0', 'done'], ['1', 'in-progress'], ['2', 'pending'], ['3', 'pending']],
  ])
  expect([second > 0, third > 0, rowsN(w).map(row => row[2]), loopB(w).armed, loopB(w).baseline]).toEqual([true, true, ['done', 'done', 'done', 'done'], false, 'COMPLETE'])
})

test("PUB P17: N a paused run's resume drops a phase not yet started that the plan no longer has, and keeps every started or done phase", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none'), block(3, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await pauseN($)
  // The plan keeps phase 2 alone: phase 0 is done, phase 1 started, phase 3 not yet started.
  w.files[PLAN_N] = ['# TODO_RUN', '', block(2, 'none', 'none')].join('\n')
  const toasts = w.seen.toasts.length
  await resumeN($, w)
  expect([rowsN(w), takenN(w), toastsN(w, toasts), ledgerN(w)]).toEqual([
    [[0, 'Step 0', 'done'], [1, 'Step 1', 'in-progress'], [2, 'Step 2', 'pending']], [[[], [3], []]],
    [`${TAKEN_N}it drops Phase 3 (Step 3), which the plan no longer has and which had not started.`], [['0', 'done'], ['1', 'in-progress'], ['2', 'pending']],
  ])
})

test('PUB P17: N a heading the plan gained at or below a phase already in the run is not taken at the resume, and is named', async ($, on) => {
  const w = world(on, filesN([0, 1, 3]))
  await armA($, w)
  w.files[PLAN_N] = `${w.files[PLAN_N]}\n${titled(2, 'Between')}\n${titled(4, 'After')}`
  // At the turn end, the heading past the run's last is one a resume takes; the one below it, one no resume takes.
  const ended = w.seen.toasts.length
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const named = w.seen.toasts.slice(ended).filter(text => text.includes("plan's"))
  await pauseN($)
  const toasts = w.seen.toasts.length
  await resumeN($, w)
  expect([named, rowsN(w).map(row => row[0]), takenN(w), toastsN(w, toasts)]).toEqual([
    ["ATE: the plan's Phase 4 (After) is not in this run's record yet. A phase is added in a pause: the run takes it when it resumes. The plan's Phase 2 (Between) is not in this run's record, so this run will not take it."],
    [0, 1, 3, 4], [[[4], [], [2]]],
    [`${TAKEN_N}it takes the plan's Phase 4 (After) into the run; the plan's Phase 2 (Between) is not taken, since the run takes only a phase numbered past its last (Phase 3).`],
  ])
})

test('PUB P17: N a fix phase added while the run waits at its end on the QA item is taken at the resume and run, and the QA item is asked again at the new end', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await qaEndN($, w)
  const waited = [loopB(w).waiting, endKicksN(w).length]
  await callAA($, { action: 'pause', words: 'the count is wrong: a fix phase' })
  w.files[PLAN_N] = `${w.files[PLAN_N]}\n${titled(2, 'Fix the count', 'phase 1')}`
  await resumeN($, w)
  const resumed = [rowsN(w).map(row => [row[0], row[2]]), loopB(w).baseline, loopB(w).waiting ?? null, itemB(w, 'BL-1').status, kicksOfN(w, 2) > 0]
  await claimN($, 'n2')
  await endsA($, w, "Phase 2 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 2")
  expect([waited, resumed]).toEqual([
    ['every phase done; 1 item waits on you (BL-1)', 1], [[[0, 'done'], [1, 'done'], [2, 'in-progress']], 2, null, 'open', true],
  ])
  expect([rowsN(w).find(row => row[0] === 2)?.[2], loopB(w).armed, loopB(w).waiting, itemB(w, 'BL-1').status, endKicksN(w).length,
    endKicksN(w).every(text => text.includes("The last phase passed. Commit the plan's files, by path. The run then waits on the operator for BL-1: once the plan's files are committed, end your turn with 🔵 HANDOFF STOP; past ATE's context budget before then, end it with ⏳ HANDS OFF STOP for a context refresh, and ATE then sends this again, or, once the operator has answered, what comes next.")), linesA(w, 'complete-held').length]).toEqual([
    'done', true, 'every phase done; 1 item waits on you (BL-1)', 'open', 2, true, 2,
  ])
})

test("PUB P17: N a plan that cannot be read, or reads with a fault, at the resume changes nothing of the run's phases", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await armA($, w)
  const plan = String(w.files[PLAN_N])
  const before = rowsN(w)
  // A gained phase beside a heading ATE cannot read as a phase's (`planFaults`): nothing is taken.
  await pauseN($)
  w.files[PLAN_N] = `${plan}\n${titled(3, 'Three')}\n### Phase four: Four\n- Needs: none\n`
  await resumeN($, w)
  const faulted = rowsN(w)
  // A plan with no phase heading at all: no row is dropped.
  await pauseN($)
  w.files[PLAN_N] = '# TODO_RUN\n\nNothing here yet.\n'
  await resumeN($, w)
  const headless = rowsN(w)
  // A plan that cannot be read.
  await pauseN($)
  delete w.files[PLAN_N]
  await resumeN($, w)
  expect([faulted, headless, rowsN(w), linesA(w, 'plan-taken').length]).toEqual([before, before, before, 0])
})

test('PUB P17: N the turn-end line on a phase the plan gained says a phase is added in a pause and the run takes it when it resumes', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const first = w.seen.toasts.length
  w.files[PLAN_N] = `${w.files[PLAN_N]}\n${titled(2, 'Deploy')}`
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const one = w.seen.toasts.slice(first).filter(text => text.includes("plan's"))
  const second = w.seen.toasts.length
  w.files[PLAN_N] = `${w.files[PLAN_N]}\n### Phase 3\n- Needs: none\n`
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  expect([one, w.seen.toasts.slice(second).filter(text => text.includes("plan's"))]).toEqual([
    ["ATE: the plan's Phase 2 (Deploy) is not in this run's record yet. A phase is added in a pause: the run takes it when it resumes."],
    ["ATE: the plan's Phase 2 (Deploy) and Phase 3 are not in this run's record yet. A phase is added in a pause: the run takes them when it resumes."],
  ])
})

// DECISIONS 734: the turn end reads the plan as a resume would (`planFaults` first, then `planTaken`), so a removal is
// seen before the resume, and a plan that reads with a fault promises nothing.
const planToastsN = (w: ReturnType<typeof world>, from: number) => w.seen.toasts.slice(from).filter(text => text.startsWith('ATE: the plan'))
test('PUB P17: N the turn-end line on a phase not yet started that the plan no longer has says a phase is removed in a pause and the run drops it when it resumes', async ($, on) => {
  const w = world(on, filesB([0, 1, 2, 3, 4].map(n => block(n, 'none', 'none'))))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  // The plan keeps phase 2 alone: phase 0 is done, phase 1 started, phases 3 and 4 not yet started.
  w.files[PLAN_N] = ['# TODO_RUN', '', block(2, 'none', 'none')].join('\n')
  const first = w.seen.toasts.length
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const both = planToastsN(w, first)
  // Phase 4 back and a phase 5 gained: the gained line, then the one phase gone; phases 0 and 1, done or started, are
  // never named.
  w.files[PLAN_N] = ['# TODO_RUN', '', block(2, 'none', 'none'), block(4, 'none', 'none'), titled(5, 'Five')].join('\n')
  const second = w.seen.toasts.length
  await endsA($, w, 'Phase 2 done.\n🟡 COMPACTION STOP')
  // The run's record is a governance surface (a hand edit halts the run), so a parked, blocked or failed row is shown on
  // `planTaken` itself, whose drops are the rows the turn end names: only a pending row with no snapshot and no start.
  const AT = '2026-10-01T12:00:00.000Z'
  const rows = [
    phaseA(0, 'done', null), { ...phaseA(1, 'in-progress', null), startedAt: AT }, phaseA(2, 'parked', null), phaseA(3, 'blocked', null),
    phaseA(4, 'failed', null), { ...phaseA(5, 'pending', null), startedAt: AT }, { ...phaseA(6, 'pending', null), snapshot: 'abc123' }, phaseA(7, 'pending', null),
  ] as LOOP.PhaseRecord[]
  const held = { ...(JSON.parse(String(w.files[RECORD_B])) as LOOP.RunRecord), phases: rows }
  expect([
    both, planToastsN(w, second), linesA(w, 'plan-gone').map(line => [line.plan, line.phases]), linesA(w, 'plan-not-taken').map(line => [line.plan, line.phases]), rowsN(w).map(row => row[0]),
    LOOP.planTaken(held, [{ n: 8, title: 'Eight', block: null }]).dropped,
  ]).toEqual([
    ['ATE: the plan no longer has Phase 3 (Step 3) and Phase 4 (Step 4), which have not started. A phase is removed in a pause: the run drops them when it resumes.'],
    ["ATE: the plan's Phase 5 (Five) is not in this run's record yet. A phase is added in a pause: the run takes it when it resumes. The plan no longer has Phase 3 (Step 3), which has not started. A phase is removed in a pause: the run drops it when it resumes."],
    [['TODO_RUN.md', [3, 4]], ['TODO_RUN.md', [3]]], [['TODO_RUN.md', [5]]], [0, 1, 2, 3, 4],
    [{ n: 7, title: 'Step 7' }],
  ])
})

test("PUB P17: N where the plan reads with a fault, the turn-end line names no phase gained or gone and says a resume changes none of the run's phases until it is fixed", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await armA($, w)
  const plan = String(w.files[PLAN_N])
  const lineOf = (start: string) => String(w.files[PLAN_N]).split('\n').findIndex(line => line.startsWith(start)) + 1
  const fault = (n: number) => `ATE: the plan reads with a fault at line ${n}, so a resume changes none of this run's phases until it is fixed.`
  // Two headings not read as a phase's, beside a phase gained past the run's last: the first's line is named.
  w.files[PLAN_N] = `${plan}\n${titled(3, 'Three')}\n### Phase four: Four\n- Needs: none\n\n### Phase five: Five\n- Needs: none\n`
  const first = w.seen.toasts.length
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const heading = [planToastsN(w, first), lineOf('### Phase four')]
  // A fence left open before phase 1's heading, which hides phases 1 and 2.
  w.files[PLAN_N] = plan.replace('### Phase 1:', '```\n### Phase 1:')
  const second = w.seen.toasts.length
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  expect([heading[0], planToastsN(w, second), linesA(w, 'plan-not-taken').length, linesA(w, 'plan-gone').length]).toEqual([
    [fault(Number(heading[1]))], [fault(lineOf('```'))], 0, 0,
  ])
})

// ---- 2. The complete line asks what next (DECISIONS 732 (B) (2); 542) ----

const COMPLETE_N = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
test("PUB P17: N the run's complete line says to ask the operator what next, a finishing pass offered first, before the 🟢 banner", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await qaEndN($, w)
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran both QA steps. Done.' })
  await w.clock.advance(70_000)
  await w.clock.settle()
  const sent = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The run is complete'))
  const line = sent[0] ?? ''
  const at = ['say what was built', 'ask the operator what next', 'offering first a finishing pass', '🟢 COMPLETION STOP'].map(words => line.indexOf(words))
  expect([sent, at.every((n, k) => n >= 0 && (k === 0 || n > (at[k - 1] ?? -1))), loopB(w).baseline]).toEqual([
    [`ATE: BL-1's answer went on at the footer's minute. ${COMPLETE_N}.`], true, 'COMPLETE',
  ])
})

// ---- 3. A plain sign-off is the operator's answer (DECISIONS 732 (B) (3); 531, 548) ----

const SIGN_OFF_N = 'I ran both QA steps: README.md counts 32, and node --test gives pass 8, fail 0. Done.'
test("PUB P17: N below a message that is not an answer alone, ATE's line says it recorded none and that the operator's words in any form answer the item through ATE's tool", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await qaEndN($, w)
  const typed = await $.prompt.submit({ text: SIGN_OFF_N, origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  expect([typed.text, itemB(w, 'BL-1').status, linesA(w, 'item-answered').length]).toEqual([
    `${SIGN_OFF_N}\n\nATE: ATE reads a message as an answer only where it is the answer alone (Done or Skip for a qa or a credential item), so it recorded none from this one; open: BL-1 (qa). ` +
      "Where the operator's words answer it in any form (for a qa or a credential item, that it is done or to skip it), record their answer with ate_change's answer, the item's id and their own words; " +
      'where they do not, or you cannot tell, record nothing and say so. ' +
      "A credential's or a qa item's Done or Skip goes through the tool only where the operator asks for it: its value done or skip, its words theirs that asked.",
    'open', 0,
  ])
})

// ---- 4. The settings tab's fixed rows (DECISIONS 732 (B) (6); 731 (B) (1) amended) ----

const NOW_N = Date.parse('2026-10-01T12:00:00Z')
const VIEW_N: LoopView = {
  armed: true, ledger: 'C:/toy/todo-ops/RUN/LEDGER.md', index: '0', rekicks: 0, compactions: 0, halted: null, waiting: null, gate: null, lastBanner: null,
  run: 'RUN', title: 'Step 0', attempt: 1, done: 0, total: 2, checking: false, asks: [], limitWait: false, escape: false, phases: [], openItems: 0,
  haltedAt: null, backAt: null,
}
const textN = (row: DASH.Span[]) => row.map(span => span.text).join('')
test("PUB P17: N the settings tab's fixed rows show a small plan's critic and refine attacker on opus high, and a large plan's on opus max", () => {
  const settings: DASH.DashSettings = { checker: 'opus', budget: 300_000, cap: 30, stall: 20, timer: 60, hours: 'not set', yolo: true }
  // Phase 25 slice F1: the Sonnet builder's row makes the table one row taller, so the last of these rows is on the page
  // read two rows down; the two pages are read, each row once.
  const rows = [...new Set([0, 2].flatMap(offset => DASH.dash({ presence: 'run', view: VIEW_N, planned: null, now: NOW_N, bodyColumns: 95, maxRows: 60, ui: { tab: 'settings', offset, opened: true, fold: 'roles' }, settings })
    .rows.map(textN)))].filter(row => /^ {2}(Plan critic|Refine attacker)/.test(row))
  const role = (name: string, model: string, effort: string) => `${`  ${name}`.padEnd(32)}${model.padEnd(10)}${effort}`
  expect(rows).toEqual([
    role('Plan critic, small plan', 'opus', 'high'), role('Plan critic, large plan', 'opus', 'max'),
    role('Refine attacker, small plan', 'opus', 'high'), role('Refine attacker, large plan', 'opus', 'max'),
  ])
})

// ---- 5. Ready numbers its marks by the plan's own phases (DECISIONS 732 (B) (7)) ----

test("PUB P17: N before a run, the band numbers its marks by the plan's phases and says your yes to start, or /ate run, starts the plan's first phase", async ($, on) => {
  world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await $.session.start(START)
  const ui = await bandC($)
  const rows = bandRows(await ui.drawn()).slice(1).map(row => row.trimEnd())
  await ui.unmount()
  // A draw given the plan's numbers starting past 1 (a plan from phase 1), and one given none: 1 to the count, as before.
  const drawn = (phasesAt: number[] | null) => {
    const all = DASH.dash({
      presence: 'ready', view: null, planned: 3, phasesAt, now: NOW_N, bodyColumns: 75, maxRows: 13, ui: { tab: 'focus', offset: 0, opened: false },
    }).rows.map(textN).map(row => row.trimEnd())
    return [head(all.find(row => row.startsWith('── ATE'))), all.find(row => row.startsWith('Next'))]
  }
  const head = (row: string | undefined) => row?.replace(/ ─{3,} /, ' … ')
  expect([head(rows[0]), rows.slice(1, 3), ...drawn([1, 2, 3]), ...drawn(null)]).toEqual([
    '── ATE ── ○0 ○1 ○2 … 0/3 done ──', ['○ Ready: 3 phases planned · nothing runs yet', 'Next  your yes to start, or /ate run, starts phase 0'],
    '── ATE ── ○1 ○2 ○3 … 0/3 done ──', 'Next  your yes to start, or /ate run, starts phase 1',
    '── ATE ── ○1 ○2 ○3 … 0/3 done ──', 'Next  your yes to start, or /ate run, starts phase 1',
  ])
})
