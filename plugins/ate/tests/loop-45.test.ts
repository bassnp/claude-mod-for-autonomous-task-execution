// Phase 22, slice B (speed and the end of a run; research/carried-items.md rows 74, L3-1, C3, L3-2, L3-5, 75): the end
// kick names the plan page only where the run has one (74); the band's width count takes printable ASCII at once (L3-1);
// the band's draw time is on record (C3); the run's-life branches of the phase skill live in RUN_LIFE.md, which the kicks
// that need them name (L3-2); past the slice budget the whole wrap-up note goes once a turn (L3-5); and the last phase's
// `passed` line where an item holds the end (75). Row 49 (the checker's effort on its spawn line) is held by
// host/p22-b.test.mjs: the kit's spawn mints no agent id, so no `validator-spawn` line is written here. Each test's name
// carries its item's id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import * as DASH from '../hooks/dash'
import { test, world, ROOT, START, filesB, block, ateA, endsA, raiseA, linesA, turn, bandC, RUN_DIR } from './kit'

type World = ReturnType<typeof world>
const PAGE_B = `${RUN_DIR}/plan.html`
const PAGE_TEXT_B = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
// The end's kicks (`endKick`), skill runs and prompts alike: each says the last phase passed.
const endKicksB = (w: World) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The last phase passed.'))
// A plan of one phase, with its page where `page` is set (the plan checker's run on it passes), armed with no checker.
const oneB = async ($: Engine, on: Parameters<typeof world>[0], page: boolean) => {
  if (page) on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), ...(page ? { [PAGE_B]: PAGE_TEXT_B } : {}) })
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  return w
}

// ---- 74: the end kick names the page only where the run has one ----

test('PUB P22: 74 a run with no plan page passes its last phase: its end kick names no page, held by an item or not', async ($, on) => {
  const w = await oneB($, on, false)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const complete = endKicksB(w)
  expect([complete.length, complete.filter(text => /page/i.test(text)), complete.every(text => text.includes("The last phase passed. Commit the plan's files, by path."))])
    .toEqual([1, [], true])
})

test('PUB P22: 74 a run with no plan page whose QA item holds its end: the end kick names no page', async ($, on) => {
  const w = await oneB($, on, false)
  await raiseA($, { kind: 'qa', text: 'look at the tool' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const held = endKicksB(w)
  expect([held.length, held.filter(text => /page/i.test(text)), held.every(text => text.includes("The run then waits on the operator for BL-1: once the plan's files are committed, end your turn with 🔵 HANDOFF STOP"))])
    .toEqual([1, [], true])
})

test('PUB P22: 74 a run with a plan page whose QA item holds its end: the end kick still asks for the page redrawn marked done', async ($, on) => {
  const w = await oneB($, on, true)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const held = endKicksB(w)
  expect([held.length, held.every(text => text.includes("The last phase passed. Once the page is redrawn marked done, commit it with the plan's files, by path.")),
    held.every(text => text.includes('once the page is committed, end your turn with 🔵 HANDOFF STOP'))]).toEqual([1, true, true])
})

// The held kick's words on what stands uncommitted, in a run with no page: committed before the turn ends, as the run
// then waits on the operator; never "with the page", nor "before you ask what next" (the run asks nothing next here).
test('PUB P22: 74 a run with no plan page whose QA item holds its end, with changes standing: the end kick asks them committed before the turn ends', async ($, on) => {
  const w = await oneB($, on, false)
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 1 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: 'todo-ops/RUN/LEDGER.md\0' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  await raiseA($, { kind: 'qa', text: 'look at the tool' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const held = endKicksB(w)
  expect([held.length, held.filter(text => /page|ask what next/i.test(text)), held.every(text => text.includes("Commit the plan's files, by path. " +
    "Uncommitted changes stand (todo-ops/RUN/LEDGER.md), ATE's own writes among them: commit them by path before you end your turn. The run then waits on the operator for BL-1"))])
    .toEqual([1, [], true])
})

// ---- L3-2: the kicks that need a run's-life branch name RUN_LIFE.md ----

test('PUB P22: L3-2 the end kick names RUN_LIFE.md, the file of the end', async ($, on) => {
  const w = await oneB($, on, false)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const ends = endKicksB(w)
  expect([ends.length, ends.every(text => text.includes("Read RUN_LIFE.md in this skill's folder first. The last phase passed."))]).toEqual([1, true])
})

test("PUB P22: L3-2 the done page's hold kick names RUN_LIFE.md, the file of the hold", async ($, on) => {
  const w = await oneB($, on, true)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const holds = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes("The run's completion is held:"))
  expect([holds.length, holds.every(text => text.includes("Read RUN_LIFE.md in this skill's folder first. The run's completion is held:"))]).toEqual([1, true])
})

// ---- 75: the last phase's `passed` line where an item, or the done page, holds the end ----

test('PUB P22: 75 a run whose QA item holds its end writes the passed line for its last phase (the wait)', async ($, on) => {
  const w = await oneB($, on, false)
  await raiseA($, { kind: 'qa', text: 'look at the tool' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([linesA(w, 'complete-held').length, linesA(w, 'passed').map(line => [line.phase, line.next])]).toEqual([1, [[0, null]]])
})

test("PUB P22: 75 a run whose done page holds its end writes the passed line for its last phase (the done page's hold)", async ($, on) => {
  const w = await oneB($, on, true)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([linesA(w, 'complete-held').map(line => line.why), linesA(w, 'passed').map(line => [line.phase, line.next])]).toEqual([['done-page'], [[0, null]]])
})

// ---- L3-5: past the slice budget, the whole note once a turn, then one short line ----

const BUDGET_SHORT_B = 'ATE budget: past the slice budget; finish, write the handoff, end the turn.'
const contextB = (out: unknown) => ((out as { context?: string[] }).context ?? [])
test('PUB P22: L3-5 past the slice budget the first tool result of a turn carries the whole note, the rest of the turn only the short line', async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [`${ROOT}/a.txt`]: 'a' })
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md budget=300k')
  await w.clock.settle()
  const read = (id: string) => $.tool.call({ tool: 'Read', file_path: `${ROOT}/a.txt`, tool_use_id: id })
  w.ctl.contextTokens = 305_000
  const first = contextB(await read('r1'))
  const second = contextB(await read('r2'))
  const third = contextB(await read('r3'))
  // A main turn's end: the next turn's first result carries the whole note again.
  await $.turn.complete(turn('Still on it.', { turnId: 'm1' }))
  await w.clock.settle()
  const next = contextB(await read('r4'))
  expect([first.length, first.join('').includes('past the 300000-token slice budget'), second, third, next.length, next.join('').includes('past the 300000-token slice budget')])
    .toEqual([1, true, [BUDGET_SHORT_B], [BUDGET_SHORT_B], 1, true])
})

// ---- L3-1: the width count's ASCII fast path changes no width ----

test('PUB P22: L3-1 cells counts each width as before: ASCII, CJK, a text-style emoji with VS16, a pictograph with VS16, a combining mark', () => {
  const table: [string, number][] = [
    ['', 0], [' ', 1], ['abc XYZ 012 ~!@#$%^&*()_+-={}[]|\\:;"\'<>,.?/`', 44], ['漢字', 4], ['ｱ', 1], ['Ａ', 2], ['⏸️', 2], ['⏸', 1], ['©️', 2], ['©', 1],
    ['e\u{301}', 1], ['a\u{FE0F}', 1], ['#\u{FE0F}', 1], ['🔵', 2], ['▶ Phase 3', 9], ['a漢⏸️b', 6], ['\u{200D}', 0],
  ]
  expect(table.map(([text]) => [text, DASH.cells(text)])).toEqual(table)
})

// ---- C3: the band's draw time on record ----

// The kit's clock, made slow while `slow.on`: each read then comes 60 ms after the one before it, so a band draw (the
// read before it and the one after it) takes 60 ms or more.
const slowClockB = (on: On, slow: { on: boolean; n: number }) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  return ((name: string, ...rest: unknown[]) => {
    if (name !== 'clock.now') return raw(name, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(name, ...rest.slice(0, -1), async (...args: unknown[]) => {
      const out = await handler(...args) as number | { value: number }
      if (!slow.on) return out
      slow.n += 1
      return typeof out === 'number' ? out + slow.n * 60 : { ...out, value: out.value + slow.n * 60 }
    })
  }) as unknown as On
}
const drawB = async ($: Engine) => {
  const ui = await bandC($)
  await ui.drawn()
  await ui.unmount()
}

test("PUB P22: C3 the band's drawn line holds the draw's milliseconds, and the first draw over 50 ms writes one draw-slow line, a second none", async ($, on) => {
  const slow = { on: false, n: 0 }
  const w = world(slowClockB(on, slow), filesB([block(0, 'none', 'none')]))
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await drawB($)
  const drawn = linesA(w, 'drawn').filter(line => line.element === 'band').map(line => [line.surface, typeof line.ms, line.ms])
  const before = linesA(w, 'draw-slow').length
  slow.on = true
  await drawB($)
  await drawB($)
  slow.on = false
  const slowLines = linesA(w, 'draw-slow').map(line => [line.surface, typeof line.ms === 'number' && line.ms > 50])
  expect([drawn, before, slowLines]).toEqual([[['terminal', 'number', 0]], 0, [['terminal', true]]])
})
