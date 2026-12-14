// Phase 17, slice A (DECISIONS 562, 568): ATE runs one session's loop; the
// launcher's crash restart, `[ Take the run here ]`, the lease and the plain SDK
// `/ate run` stay, held by the tests named in the slice's evidence.
import { expect } from 'claude-code/testing'
import { test, ROOT, LEDGER, ledgerAt, world, armed, START, PRESENT } from './kit'

const NODE_A = {
  run: 'C:/run', name: 'orchestrator', parent: 'operator', depth: 1, maxDepth: 3, model: 'opus', effort: 'high',
  settings: '{"autoCompactWindow":450000}', armArgs: 'LEDGER.md validate', site: 'C:/run/site',
}
const ARM_USAGE_A =
  'Usage: /ate arm <ledger path> [validate] [validator=<model>] [cap=<n>] [budget=<tokens|Nk>] ' +
  '[stall=<5-240 minutes>] [timer=<1-1440 minutes>] [reserve=deps] [grant=<names, comma-separated>] [rebuild=off] [sonnet=on]'

// The legacy options and a NODE.json at the root: a session that was a tree's node before this slice. Its start lists
// no child tool, runs no 5 s node timer and writes no `tree-off` line.
test('PUB P17: A no child tool and no tree parts after session.start', async ($, on) => {
  const told: string[] = []
  on('ui.log', ($, e) => {
    told.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, { [LEDGER]: ledgerAt(1, 0), [`${ROOT}/NODE.json`]: JSON.stringify(NODE_A) })
  await armed($, 1)
  await w.clock.settle()
  expect([
    w.seen.tools.includes('ate_child'),
    w.seen.periods.filter(ms => ms === 5000).length,
    told.filter(line => line.includes('"event":"tree-off"')).length,
  ]).toEqual([false, 0, 0])
})

// `rejoin`, a word only the relay sent, is no arm word: with nothing stored, and over the
// session's own armed run, `/ate arm <ledger> rejoin` answers the arm's usage words and the store is left as it was.
test('PUB P17: A a word only the relay sent is refused', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
  await $.session.start(START)
  const run = (args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' }, presentation: PRESENT })
  const fresh = await run('arm LEDGER.md rejoin')
  const unarmed = w.store.get(`loop:${ROOT}`) ?? null
  await run('arm LEDGER.md')
  await w.clock.settle()
  const before = w.store.get(`loop:${ROOT}`)
  const over = await run('arm LEDGER.md rejoin')
  expect([String(fresh.text), unarmed, String(over.text), w.store.get(`loop:${ROOT}`) === before])
    .toEqual([ARM_USAGE_A, null, ARM_USAGE_A, true])
})
