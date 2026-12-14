// Phase 25, slice D (the slice list's Slice D; the phase's rules 1 to 3): the operator's switch for the builder on Sonnet.
// The plan's line under `## Constraints`, `- Sonnet builder: on (from: <the operator's answer, by its number, or the
// brief>)`, is carried as the run's other switches are: read by `/ate run` with its source, armed as `sonnet=on`, kept on
// the run and on its record, and shown as a change on a run again. With no line, nothing differs from before. `/ate run`
// refuses a plan with a phase on `ate:sonnet-builder` and no line (the switch is read at the arm anyway), and the checker's
// brief names a spawn on the new tier, which the add-on ships.
// Each test's name carries `D` after `PUB P25:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { builderLine, freshState, restoredCourse, SHIPPED_TIERS } from '../hooks/loop'
import { test, world, START, ROOT, RECORD_B, filesB, block, ateA, linesA, loopB, callAA, replied } from './kit'
import type { ClassicHooks } from './kit'

type World = ReturnType<typeof world>
const LINE_D = "- Sonnet builder: on (from: the operator's answer 5)"
const PLAN_D = `${ROOT}/TODO_RUN.md`
// A phase of the kit's plan on the Sonnet builder.
const sonnetD = (n: number) => block(n, 'none', 'none').replace('- Runner tier: ate:opus-high', '- Runner tier: ate:sonnet-builder')
// The kit's plan of two phases (or the blocks given) with a Constraints section holding the lines given.
const filesD = (lines: string[], blocks = [block(0, 'none', 'none'), block(1, 'none', 'none')]) => {
  const files = filesB(blocks)
  return {
    ...files,
    [PLAN_D]: String(files[PLAN_D]).replace('# TODO_RUN\n', ['# TODO_RUN', '', '## Constraints', '- Node 20 only (from: the goal as typed)', ...lines, '', '## Phases', ''].join('\n')),
  }
}
const runD = async ($: Engine, w: World) => {
  await $.session.start(START)
  await ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
  const said = String((await ateA($, 'run RUN')).text)
  await w.clock.settle()
  return said
}
// The run stopped, its plan rewritten by hand, and `/ate run` again: its reply.
const rerunD = async ($: Engine, w: World, lines: string[], blocks?: string[]) => {
  await callAA($, { action: 'stop', words: 'stop the run for now' })
  w.files[PLAN_D] = filesD(lines, blocks)[PLAN_D]
  const said = String((await ateA($, 'run RUN')).text)
  await w.clock.settle()
  return said
}
const switchesD = (w: World) => (JSON.parse(String(w.files[RECORD_B])) as { switches: Record<string, unknown> }).switches
const ARM_USAGE_D =
  'Usage: /ate arm <ledger path> [validate] [validator=<model>] [cap=<n>] [budget=<tokens|Nk>] ' +
  '[stall=<5-240 minutes>] [timer=<1-1440 minutes>] [reserve=deps] [grant=<names, comma-separated>] [rebuild=off] [sonnet=on]'
const REFUSED_D = (n: number) => `TODO_RUN.md: phase ${n} is on ate:sonnet-builder, and the plan's ## Constraints carry no line ` +
  "- Sonnet builder: on (from: <the operator's answer, by its number, or the brief>); only the operator's ask adds it. Nothing changed."
const CHANGED_D = (before: string, now: string) =>
  `The plan's switches changed since this run last armed: before, new packages need no yes, the context rebuild on, the Sonnet builder ${before}; ` +
  `now, new packages need no yes, the context rebuild on, the Sonnet builder ${now}.`

// ---- the line read, and the arm word ----

test("PUB P25: D the Sonnet builder line read: /ate run on a plan whose Constraints say the Sonnet builder is on, with its source, arms with sonnet=on stored on the run and the switch on the run's record", async ($, on) => {
  const w = world(on, filesD([LINE_D], [block(0, 'none', 'none'), sonnetD(1)]))
  await runD($, w)
  expect([loopB(w).armed, loopB(w).sonnet ?? null, switchesD(w)]).toEqual([true, true, { reserve: [], grants: [], rebuild: true, sonnet: true }])
})

test('PUB P25: D an older plan runs as before: no Sonnet builder line and every phase on Opus, /ate run arms with no sonnet on the run, its switches exactly reserve, grants and rebuild, and its reply names no Sonnet', async ($, on) => {
  const w = world(on, filesD([]))
  const said = await runD($, w)
  expect([loopB(w).armed, 'sonnet' in loopB(w), Object.keys(switchesD(w)), switchesD(w), said.includes('Sonnet')]).toEqual([
    true, false, ['reserve', 'grants', 'rebuild'], { reserve: [], grants: [], rebuild: true }, false,
  ])
})

test('PUB P25: D a Sonnet builder line that is not on, yes or off, or that stands outside Constraints, is no switch: the run arms with no sonnet', async ($, on) => {
  const w = world(on, filesD(["- Sonnet builder: yes (from: the operator's answer 5)", "- Sonnet builder: off (from: the operator's answer 5)"]))
  w.files[PLAN_D] = String(w.files[PLAN_D]).replace('# TODO_RUN\n', `# TODO_RUN\n${LINE_D}\n`)
  await runD($, w)
  expect([loopB(w).armed, 'sonnet' in loopB(w), Object.keys(switchesD(w))]).toEqual([true, false, ['reserve', 'grants', 'rebuild']])
})

test('PUB P25: D a Sonnet builder line with no source, nothing after from: or no from: at all, is no switch: the source is required, and the run arms with no sonnet', async ($, on) => {
  const w = world(on, filesD(['- Sonnet builder: on', '- Sonnet builder: on (from: )', '- Sonnet builder: on (from:)']))
  await runD($, w)
  expect([loopB(w).armed, 'sonnet' in loopB(w), Object.keys(switchesD(w))]).toEqual([true, false, ['reserve', 'grants', 'rebuild']])
})

test('PUB P25: D the arm word sonnet=on: /ate arm stores the Sonnet builder on, and sonnet=off or the word given twice refuses the arm with the usage, which names [sonnet=on]', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await $.session.start(START)
  const off = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md sonnet=off')).text)
  const twice = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md sonnet=on sonnet=on')).text)
  const stored = w.store.get(`loop:${ROOT}`) ?? null
  const once = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md sonnet=on')).text)
  await w.clock.settle()
  const armed = w.store.get(`loop:${ROOT}`) === undefined ? null : loopB(w)
  expect([off, twice, stored, once === ARM_USAGE_D, armed?.armed ?? null, armed?.sonnet ?? null]).toEqual([ARM_USAGE_D, ARM_USAGE_D, null, false, true, true])
})

// ---- the change shown on a run again (edge case 5) ----

test('PUB P25: D the Sonnet builder line added by hand: a run again writes one run-switches-changed line, before without it and after with it, and its reply says the Sonnet builder went from off to on', async ($, on) => {
  const w = world(on, filesD([]))
  await runD($, w)
  const said = await rerunD($, w, [LINE_D])
  expect([loopB(w).armed, loopB(w).sonnet ?? null, linesA(w, 'run-switches-changed').map(line => [line.before, line.after]), said.includes(CHANGED_D('off', 'on'))]).toEqual([
    true, true, [[{ reserve: [], grants: [], rebuild: true }, { reserve: [], grants: [], rebuild: true, sonnet: true }]], true,
  ])
})

test('PUB P25: D the Sonnet builder line removed by hand: a run again writes one run-switches-changed line, before with it and after without it, its reply says the Sonnet builder went from on to off, and the run is armed with no sonnet', async ($, on) => {
  const w = world(on, filesD([LINE_D]))
  await runD($, w)
  const said = await rerunD($, w, [])
  expect([loopB(w).armed, 'sonnet' in loopB(w), linesA(w, 'run-switches-changed').map(line => [line.before, line.after]), said.includes(CHANGED_D('on', 'off'))]).toEqual([
    true, false, [[{ reserve: [], grants: [], rebuild: true, sonnet: true }, { reserve: [], grants: [], rebuild: true }]], true,
  ])
})

test('PUB P25: D a run again on unchanged switches, the Sonnet builder line kept, writes no run-switches-changed line and says nothing of them', async ($, on) => {
  const w = world(on, filesD([LINE_D]))
  await runD($, w)
  const said = await rerunD($, w, [LINE_D])
  expect([loopB(w).armed, loopB(w).sonnet ?? null, linesA(w, 'run-switches-changed').length, said.includes('switches changed')]).toEqual([true, true, 0, false])
})

// ---- edge case 11: a plan nobody checked ----

test('PUB P25: D /ate run refuses a plan with a phase on the Sonnet builder and no Sonnet builder line, or one with no source, naming the phase and the line, and arms nothing; with the line it arms', async ($, on) => {
  const w = world(on, filesD([], [block(0, 'none', 'none'), block(1, 'none', 'none'), sonnetD(2)]))
  const bare = await runD($, w)
  const none = [w.store.get(`loop:${ROOT}`) ?? null, w.files[RECORD_B] ?? null]
  w.files[PLAN_D] = filesD(['- Sonnet builder: on'], [block(0, 'none', 'none'), block(1, 'none', 'none'), sonnetD(2)])[PLAN_D]
  const unsourced = String((await ateA($, 'run RUN')).text)
  await w.clock.settle()
  w.files[PLAN_D] = filesD([LINE_D], [block(0, 'none', 'none'), block(1, 'none', 'none'), sonnetD(2)])[PLAN_D]
  await ateA($, 'run RUN')
  await w.clock.settle()
  expect([bare, unsourced, none, linesA(w, 'command-refused').map(line => line.why), loopB(w).armed, loopB(w).sonnet ?? null]).toEqual([
    replied('ATE · run refused', REFUSED_D(2)), replied('ATE · run refused', REFUSED_D(2)), [null, null], ['sonnet', 'sonnet'], true, true,
  ])
})

test('PUB P25: D the Sonnet builder line removed by hand while a phase is still on the Sonnet builder: the run again is refused, naming the phase and the line, with no run-switches-changed line', async ($, on) => {
  const blocks = [block(0, 'none', 'none'), sonnetD(1)]
  const w = world(on, filesD([LINE_D], blocks))
  await runD($, w)
  const said = await rerunD($, w, [], blocks)
  expect([said, linesA(w, 'run-switches-changed').length, linesA(w, 'command-refused').map(line => line.why)]).toEqual([replied('ATE · run refused', REFUSED_D(1)), 0, ['sonnet']])
})

// ---- the switch is the plan's, read at each run ----

test('PUB P25: D a disarmed run keeps no Sonnet builder switch: restoredCourse drops sonnet, as it drops the rebuild, so a restore reads it from the plan again', () => {
  const kept = { ...freshState(`${ROOT}/todo-ops/RUN/LEDGER.md`, 1), sonnet: true, rebuild: false, disarmedAt: 1 }
  const course = restoredCourse(kept as never) as Record<string, unknown>
  expect(['sonnet' in course, 'rebuild' in course, course.ledgerPath ?? null]).toEqual([false, false, null])
})

// ---- the tier the add-on ships ----

test("PUB P25: D the checker's brief names a spawn on ate:sonnet-builder, a shipped tier, under a block on another tier, and the shipped tiers are five", () => {
  const spawn = { attempt: 1, type: 'ate:sonnet-builder', model: null, at: '2026-12-14T00:00:00Z' }
  expect([SHIPPED_TIERS.length, SHIPPED_TIERS.includes('ate:sonnet-builder'), builderLine([spawn], 1, 'ate:opus-high')]).toEqual([
    5, true, 'The builder: 1 spawn on ate:sonnet-builder this attempt (the Agent calls ATE saw from the session between its kick and this claim). Report this line as it stands; it decides no check.',
  ])
})
