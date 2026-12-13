// Phase 18, fix turn E (DECISIONS 486, 378): the review's remaining fixes (`evidence/phase-18-review.md`), each by its
// lead or lens id: lead 8, a kit file's first test pays its process's cold start; the Skill gate's bare skill names.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, filesB, block, armA, ateA, callAA, loopB, turn, ROOT } from './kit'

// ---- lead 8: the first test a kit file registers in its process gets at least 15 s ----

// This file's tests in the order they ran: the second asserts the first ran before it, so the host runs a file's tests
// in the order they are registered, and the first registered is the one that pays the process's cold start. A sharded
// run may leave the first out of this process (P's par.mjs makes it a no-op), and then the second ran alone.
const ranE: string[] = []

test("PUB P18: e a kit file's first test in its process gets at least 15 s, past the 5000 ms default, for the process's cold start", async () => {
  ranE.push('first')
  // The host's real timer (the kit's types declare no `setTimeout`): 5.5 s of real time, past the 5000 ms default.
  const later = (globalThis as unknown as { setTimeout: (go: () => void, ms: number) => unknown }).setTimeout
  await new Promise<void>(done => { later(done, 5_500) })
  expect(ranE).toEqual(['first'])
})

// The cold start is the engine's first use (kit1 and kit2 at `5c7f3c1`: loop-17's first test that takes the engine, after
// three that take none, ran 5022 and 5070 ms), so every test up to the first that takes the engine gets the floor.
test("PUB P18: e a kit file's first test that takes the engine gets at least 15 s, though tests that take none ran before it", async ($) => {
  ranE.push('engine')
  expect($).toBeDefined()
  const later = (globalThis as unknown as { setTimeout: (go: () => void, ms: number) => unknown }).setTimeout
  await new Promise<void>(done => { later(done, 5_500) })
})

test("PUB P18: e the host runs a kit file's tests in the order they are registered, so the first registered pays the cold start", async () => {
  ranE.push('second')
  expect(ranE).toEqual(['first', 'engine', 'second'].filter(name => ranE.includes(name)))
})

// ---- the Skill gate's bare names: `ate-plan` and `ate-refine-plan` are the same skills as `ate:ate-plan` and `ate:ate-refine-plan` ----

const skillE = async ($: Engine, skill: string) =>
  (await $.tool.call({ tool: 'Skill', tool_use_id: 'sk1', skill } as never)) as { result?: unknown; deny?: unknown }

test("PUB P18: e a Skill-tool start of the planning or the refine skill by its bare name while a run is armed and going here is refused in the typed command's words, and the run goes on", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const typed = String((await ateA($, 'plan a --lines option')).text)
  const plan = await skillE($, 'ate-plan')
  const refine = await skillE($, 'ate-refine-plan')
  const named = await skillE($, 'ate:ate-plan')
  expect([plan.deny === typed, String(refine.deny ?? '').startsWith('**ATE · refine-plan refused**'), named.deny === typed, loopB(w).armed, loopB(w).halted]).toEqual(
    [true, true, true, true, null])
})

// ---- fix turn B's open point: a checker's PASS arriving during a planning talk at a paused (halted) run ----

test("PUB P18: e a checker's PASS that arrives during a planning talk at a paused run never moves the run: the halt stands, the talk is not compacted, no phase is kicked, and the resume is still the operator's", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await $.prompt.submit({ text: 'I also want a --lines option; plan it.', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
  expect((await callAA($, { action: 'pause', words: 'I also want a --lines option; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  const planned = String((await ateA($, 'plan a --lines option')).text).startsWith('**ATE · plan started**')
  await w.clock.settle()
  const kicks = w.seen.skills.length
  const compacts = w.seen.compacts.length
  const submits = w.seen.submits.length
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pending: { agentId: 'v1', index: 0, attempt: 1, model: 'haiku', at: Number(await w.clock.now()) }, validators: ['v1'] }))
  await $.turn.complete(turn('Check 0 PASS\nVERDICT: PASS', { agentId: 'v1' }))
  await w.clock.advance(65_000)
  await w.clock.settle()
  expect([planned, loopB(w).haltBy, loopB(w).halted === null, w.seen.skills.length - kicks, w.seen.compacts.length - compacts, w.seen.submits.slice(submits), loopB(w).pending, loopB(w).baseline]).toEqual([true, 'pause', false, 0, 0, [], null, 1])
  await $.prompt.submit({ text: 'The plan is right: go on.', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
  const resumed = await callAA($, { action: 'resume', words: 'The plan is right: go on.' })
  await w.clock.settle()
  expect([resumed, loopB(w).halted, loopB(w).moment ?? null, loopB(w).baseline, w.seen.compacts.length - compacts]).toEqual(
    ['resumed: the halt is lifted, and the run goes on', null, null, 1, 0])
})
