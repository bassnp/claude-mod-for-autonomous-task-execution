// Phase 25, slice F1 (the slice list's Slice F, its hook places; the phase's rule 5): the screens say who builds each phase.
// Settings' roles table has a row for the Sonnet builder; with the run's Sonnet builder switch on, `/ate status` says who
// builds the phase in hand and the plan page's status block says who builds each phase, each from `phaseBuilder` alone;
// with the switch off both read as before. Each test's name carries `F1` after `PUB P25:`, with words of its planted bug's
// label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { SONNET_BUILDER } from '../hooks/loop'
import { test, world, ROOT, START, filesB, block, ateA, endsA, loopB, rowB, turn, bandC, tabC, RUN_DIR } from './kit'

type World = ReturnType<typeof world>
const tierF = (n: number, tier: string) => block(n, 'none', 'none').replace('- Runner tier: ate:opus-high', `- Runner tier: ${tier}`)
const sonnetF = (n: number) => tierF(n, SONNET_BUILDER)
const CLAIM_F = 'Phase done.\n🟡 COMPACTION STOP'
const FAIL_F = 'Check 1 FAIL: the command exited 1\nVERDICT: FAIL'

const armF = async ($: Engine, w: World, words = '') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md validate cap=20${words}`)
  await w.clock.settle()
}
// The status reply's line after its header.
const statusF = async ($: Engine) => String((await ateA($, 'status')).text).split('\n').at(-1)
// The kit's spawn mints no agent id: every spawn is held, and the checker of the phase in hand is written out by hand as a
// spawn that took (loop-61's `tookE`), then its FAIL comes back.
const holdF = (w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
}
const failedF = async ($: Engine, w: World) => {
  await endsA($, w, CLAIM_F)
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no checker due: baseline ${String(run.baseline)}`)
  const id = `v${w.seen.spawns.length}`
  const pending = { agentId: id, index: run.baseline, model: 'opus', at: Number(w.clock.now()), attempt: rowB(w, run.baseline).attempts }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  await $.turn.complete(turn(FAIL_F, { agentId: id, turnId: `${id}t` }))
  await w.clock.advance(1000)
  await w.clock.settle()
}

// ---- decision 1: Settings ----
test("PUB P25: F1 Settings' roles table has the Sonnet builder row, only if asked, on sonnet at high, after the three Opus builders", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armF($, w)
  // Settings opened, its roles fold opened, and every page's rows read in order, each once (loop-3's `settings2`).
  const ui = await bandC($, 20)
  await ui.press({ key: 'tab:settings' })
  for (let i = 0; i < 8 && (await ui.find({ key: 'fold:roles' })) === undefined && (await ui.find({ key: 'page:down' })) !== undefined; i++) await ui.press({ key: 'page:down' })
  await ui.press({ key: 'fold:roles' })
  for (let i = 0; i < 8 && (await ui.find({ key: 'page:up' })) !== undefined; i++) await ui.press({ key: 'page:up' })
  const rows: string[] = []
  for (let page = 0; page < 8; page++) {
    for (const row of await tabC(ui)) if (!rows.includes(row)) rows.push(row)
    if ((await ui.find({ key: 'page:down' })) === undefined) break
    await ui.press({ key: 'page:down' })
  }
  await ui.unmount()
  const role = (name: string, model: string, effort: string) => `${`  ${name}`.padEnd(32)}${model.padEnd(10)}${effort}`
  const at = rows.indexOf(role('Builder for the hardest work', 'opus', 'max'))
  expect([at > 0, rows[at + 1], rows.filter(row => row.includes('Sonnet builder')).length])
    .toEqual([true, role('Sonnet builder, only if asked', 'sonnet', 'high'), 1])
})

// ---- decisions 2 and 3: /ate status ----
test('PUB P25: F1 /ate status with the switch off reads as before: no builder words, even for a phase on the Sonnet builder', async ($, on) => {
  const w = world(on, filesB([sonnetF(0), block(1, 'none', 'none')]))
  await armF($, w)
  expect(await statusF($)).toBe('phase 0 of 2, armed, on todo-ops/RUN/LEDGER.md; backlog: empty.')
})

test('PUB P25: F1 /ate status with the switch on names the Sonnet builder for a phase on it', async ($, on) => {
  const w = world(on, filesB([sonnetF(0)]))
  await armF($, w, ' sonnet=on')
  expect(await statusF($)).toBe('phase 0 of 1, built by the Sonnet builder, armed, on todo-ops/RUN/LEDGER.md; backlog: empty.')
})

test('PUB P25: F1 /ate status with the switch on names Opus for a phase on an Opus tier', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armF($, w, ' sonnet=on')
  expect(await statusF($)).toBe('phase 0 of 1, built by Opus, armed, on todo-ops/RUN/LEDGER.md; backlog: empty.')
})

test('PUB P25: F1 /ate status with the switch on says a moved-up phase is moved up to Opus from its try', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetF(0)]))
  holdF(w)
  await armF($, w, ' sonnet=on')
  await failedF($, w)
  const once = await statusF($)
  await failedF($, w)
  expect([once, await statusF($)]).toEqual([
    'phase 0 (try 2) of 1, built by the Sonnet builder, armed, on todo-ops/RUN/LEDGER.md; backlog: empty.',
    'phase 0 (try 3) of 1, moved up to Opus from try 3, armed, on todo-ops/RUN/LEDGER.md; backlog: empty.',
  ])
})

// ---- decisions 2 and 4: the plan page's status block ----
const PAGE_F = `${RUN_DIR}/plan.html`
const PAGE_TEXT_F = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
// Each row's note on the page, by phase, the "started" time of the phase in hand left out.
const notesF = (w: World) => [...String(w.files[PAGE_F]).matchAll(/<span class="tbl-id">Phase (\d+)<\/span>.*<td>(.*)<\/td><\/tr>/g)]
  .map(([, n, note]) => [Number(n), (note ?? '').replace(/ · started <span class="date">[^<]*<\/span>/, '')])
const pageWorldF = (on: Parameters<typeof world>[0], blocks: string[]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  return world(on, { ...filesB(blocks), [PAGE_F]: PAGE_TEXT_F })
}

test("PUB P25: F1 the plan page with no switch line reads as before: no builder words in any row's note", async ($, on) => {
  const w = pageWorldF(on, [sonnetF(0), block(1, 'none', 'none')])
  await armF($, w)
  expect(notesF(w)).toEqual([[0, 'attempt 1'], [1, '']])
})

test("PUB P25: F1 the plan page with the switch line says who builds each phase from the plan's block: the Sonnet builder, Opus", async ($, on) => {
  const w = pageWorldF(on, [sonnetF(0), block(1, 'none', 'none'), sonnetF(2)])
  await armF($, w, ' sonnet=on')
  expect(notesF(w)).toEqual([[0, 'attempt 1 · built by the Sonnet builder'], [1, 'built by Opus'], [2, 'built by the Sonnet builder']])
})

test('PUB P25: F1 the plan page with the switch line says a moved-up phase is moved up to Opus from its try', { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on, [sonnetF(0), block(1, 'none', 'none')])
  holdF(w)
  await armF($, w, ' sonnet=on')
  await failedF($, w)
  await failedF($, w)
  expect(notesF(w)).toEqual([[0, 'attempt 3 · moved up to Opus from try 3'], [1, 'built by Opus']])
})
