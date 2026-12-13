// Phase 22, slice G (research/carried-items.md, slice G's rows): the tested Claude Code version (L5-3) and the reserve's
// resolution read from the records since its gate opened (F2-1). Each test's name carries its item's id after
// `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import { test, ROOT, LEDGER, ledgerAt, world, underRun, armed } from './kit'

type World = ReturnType<typeof world>
const EVENTS_G = `${ROOT}/ate.events.sess-1.jsonl`
const linesG = (w: World, name: string) =>
  (w.files[EVENTS_G] ?? '').split('\n').filter(l => l !== '').map(l => JSON.parse(l) as Record<string, unknown>).filter(l => l.event === name)
const ARMED_G = 'ATE armed on C:/toy/LEDGER.md at phase 1; kickoff queued.'

// ---- L5-3: the tested version is the Claude Code this phase's kit and live probe ran on ----

test('PUB P22: L5-3 the tested version is 2.1.346: an arm on 2.1.346 adds no untested note', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
  w.ctl.version = '2.1.346'
  const out = await armed($, 1)
  await w.clock.settle()
  expect([underRun(out.text), linesG(w, 'version-untested')]).toEqual([ARMED_G, []])
})

test('PUB P22: L5-3 the tested version is 2.1.346: an arm on 2.1.347 adds the untested note naming 2.1.346', async ($, on) => {
  const v = world(on, { [LEDGER]: ledgerAt(1, 0) })
  v.ctl.version = '2.1.347'
  const newer = await armed($, 1)
  await v.clock.settle()
  expect(underRun(newer.text)).toBe(`${ARMED_G}\nATE was tested on 2.1.346; this is 2.1.347.`)
  expect(linesG(v, 'version-untested').map(l => [l.version, l.tested])).toEqual([['2.1.347', '2.1.346']])
})
