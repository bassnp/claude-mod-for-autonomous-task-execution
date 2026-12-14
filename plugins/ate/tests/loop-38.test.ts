// Phase 21, slice A (DECISIONS 885 (1), (3)): the inline tier and the checker's effort. A phase whose block says
// `Runner tier: inline` is built by the session itself, so the checker's builder line reads no Agent call there as the
// plan's choice, not a missed dispatch; any other phase with none reads as before. ATE's checker is registered at xhigh
// effort, and every place the code names that effort says so. The tags in the names, `(inline)` and `(effort)`, pick
// these tests for each planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, L, filesB, block, ateA, endsA, bandC, tabC } from './kit'

const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'
const TAIL = 'Report this line as it stands; it decides no check.'
const NONE_SEEN = `The builder: none seen this attempt (ATE saw no Agent call from the session between its kick and this claim). ${TAIL}`
const INLINE_BUILT = "The builder: the session built this phase itself, as the plan's `Runner tier: inline` asks " +
  `(no builder call is expected, and ATE saw none from the session between its kick and this claim). ${TAIL}`
const CALLS_TAIL = `this attempt (the Agent calls ATE saw from the session between its kick and this claim). ${TAIL}`
// Phase 0's block at the tier given, then two phases of the default tier.
const filesA38 = (tier: string) =>
  filesB([block(0, 'none', 'none').replace('- Runner tier: ate:opus-high', `- Runner tier: ${tier}`), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')])
const armA38 = async ($: Engine, w: ReturnType<typeof world>, words = '') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md validate${words}`)
  await w.clock.settle()
}
// The main loop's Agent call, as the model makes it.
const agentA38 = ($: Engine, id: string, input: Record<string, unknown>) =>
  $.tool.call({ tool: 'Agent', tool_use_id: id, prompt: 'build the phase', description: 'phase work', ...input } as never)
const builderOf = (brief: string | undefined) => (brief ?? '').split('\n').find(line => line.startsWith('The builder:')) ?? null
// Settings' row whose text starts with the name, its runs of spaces made one; null where no page has it.
const settingA38 = async ($: Engine, name: string) => {
  const ui = await bandC($, 20)
  await ui.press({ key: 'tab:settings' })
  const keys = async () => (await ui.findAll({ type: 'Button' })).map(each => String(each.key))
  // Rebased for Phase 22 (polish 44): the roles table is behind its own fold, opened first.
  if (!(await keys()).includes('fold:roles') && (await keys()).includes('page:down')) await ui.press({ key: 'page:down' })
  if ((await keys()).includes('fold:roles')) await ui.press({ key: 'fold:roles' })
  for (let i = 0; i < 16 && (await keys()).includes('page:up'); i++) await ui.press({ key: 'page:up' })
  for (let i = 0; i < 16; i++) {
    const found = (await tabC(ui)).find(each => each.trim().startsWith(name))
    if (found !== undefined) return found.replace(/\s+/g, ' ').trim()
    if (!(await keys()).includes('page:down')) return null
    await ui.press({ key: 'page:down' })
  }
  return null
}

test('PUB P21: A (inline) an inline phase with no builder call gets the session-built line, through the rule and in the checker\'s brief', async ($, on) => {
  expect(L.builderLine?.([], 1, 'inline')).toBe(INLINE_BUILT)
  // A spawn of another attempt is not this attempt's call.
  expect(L.builderLine?.([{ attempt: 1, type: 'ate:opus-high', model: null, at: 't' }], 2, 'inline')).toBe(INLINE_BUILT)
  const w = world(on, filesA38('inline'))
  await armA38($, w)
  await endsA($, w, PASS_0)
  expect(builderOf(w.seen.briefs[0])).toBe(INLINE_BUILT)
})

test('PUB P21: A (inline) a phase of any other tier with no builder call still reads none seen this attempt, byte for byte', async ($, on) => {
  for (const tier of [null, 'ate:opus-high', 'ate:sonnet-high', 'my:builder', 'Inline', 'inline-ish']) expect([tier, L.builderLine?.([], 1, tier)]).toEqual([tier, NONE_SEEN])
  const w = world(on, filesA38('ate:opus-high'))
  await armA38($, w)
  await endsA($, w, PASS_0)
  expect(builderOf(w.seen.briefs[0])).toBe(NONE_SEEN)
})

test('PUB P21: A (inline) an inline phase where the session made Agent calls lists them as any phase does', async ($, on) => {
  const spawn = (attempt: number, type: string | null) => ({ attempt, type, model: null, at: 't' })
  expect(L.builderLine?.([spawn(1, 'ate:opus-high'), spawn(1, 'Explore')], 1, 'inline')).toBe(`The builder: 1 spawn on ate:opus-high and 1 spawn on another type ${CALLS_TAIL}`)
  const w = world(on, filesA38('inline'))
  await armA38($, w)
  await agentA38($, 'a1', { subagent_type: 'ate:sonnet-high' })
  await endsA($, w, PASS_0)
  expect(builderOf(w.seen.briefs[0])).toBe(`The builder: 1 spawn on ate:sonnet-high ${CALLS_TAIL}`)
})

test('PUB P21: A (inline) the tier is read from the block: inline has an agent name\'s shape and is kept', () => {
  expect(L.INLINE_TIER).toBe('inline')
  // Phase 25 slice D: the fifth, the builder on Sonnet.
  expect(L.SHIPPED_TIERS).toEqual(['ate:opus-high', 'ate:opus-xhigh', 'ate:opus-max', 'ate:sonnet-high', 'ate:sonnet-builder'])
  expect(L.tierOf?.('### Phase 1: One\n- Runner tier: inline\n- HITL flags: none')).toBe('inline')
})

test('PUB P21: A (effort) the checker is registered at xhigh, and validator= changes the model only', async ($, on) => {
  const w = world(on, filesA38('ate:opus-high'))
  await armA38($, w, ' validator=haiku')
  const validator = w.seen.registered.find(r => r.name === 'validator')
  expect([validator?.model, validator?.effort, validator?.tools]).toEqual(['opus', 'xhigh', ['Read', 'Glob', 'Grep', 'Bash']])
  await endsA($, w, PASS_0)
  expect([w.seen.models, w.seen.registered.filter(r => r.name === 'validator').map(r => r.effort)]).toEqual([['haiku'], ['xhigh']])
})

test("PUB P21: A (effort) the checker's model setting changes the model only: the checker stays at xhigh", async ($, on) => {
  const w = world(on, { ...filesA38('ate:opus-high'), [`${ROOT}/.ate/config.json`]: '{ "schema": 1, "checker_model": "sonnet" }\n' })
  await armA38($, w)
  await endsA($, w, PASS_0)
  expect([w.seen.models, w.seen.registered.filter(r => r.name === 'validator').map(r => [r.model, r.effort])]).toEqual([['sonnet'], [['opus', 'xhigh']]])
})

test("PUB P21: A (effort) the Settings role table's Checker row says xhigh, with the run's checker model", async ($, on) => {
  const w = world(on, filesA38('ate:opus-high'))
  await armA38($, w, ' validator=sonnet')
  expect(await settingA38($, 'Checker ')).toBe('Checker sonnet xhigh')
})

test("PUB P21: A (effort) the run's start line says the checker is at xhigh effort", () => {
  expect(L.runStarted?.({ plan: 'TODO_RUN.md', phases: 3, model: 'opus', cap: 30, budget: 90_000, window: null, from: 'budget=' }))
    .toBe('run started: TODO_RUN.md, 3 phases; checker opus at xhigh effort; cap 30; budget 90000 tokens (as budget= set it)')
})
