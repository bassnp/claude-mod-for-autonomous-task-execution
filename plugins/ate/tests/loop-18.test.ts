// Phase 17, fix turn T11 (DECISIONS 812 (A)): validator 100's defects 1 and 2. A ⏳ past the slice budget while the run
// waits reads the run again after its compaction and kicks the wait only where `kick()`'s re-checks hold; a step held for
// an answer's footer minute gets no wait kick, since the minute's own go kicks it. The done page's hold owes the redraw
// where the plan changed since the page's last write, and the check alone only where it did not.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_DIR, filesB, block, armA, ateA, endsA, callAA, linesA, loopB, raiseA, turn } from './kit'

const twoT11 = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const claimT11 = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const sentT11 = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits]
const minuteT11 = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
// The stored run given `/ate run`'s default slice budget (the kit's arm sets none), and the session's context past it.
const overT11 = (w: ReturnType<typeof world>) => {
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
}
const REFRESH_T11 = "⏳ HANDS OFF STOP — context refresh (ATE's budget)"
const REFRESHED_T11 = 'ATE refreshed the context: the session passed its slice budget.'
// The wait kick that names no ids, and any kick that asks for the 🔵.
const wrongT11 = (kicks: string[]) => kicks.filter(text => text.includes('waits on the operator for :') || text.includes('🔵 HANDOFF STOP')).length
const skippedT11 = (w: ReturnType<typeof world>) => linesA(w, 'rekick-skipped').at(-1)?.why
// A run of two phases at its end, waiting on the operator's QA sign-off (BL-1).
const qaEndT11 = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimT11($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}
// One phase, parked on the goal item its 🔵 implies (BL-1): the run waits on the operator with phase 0 left.
const parkedT11 = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
}

// ---- 1. The refresh's kick while the run waits (validator 100's defect 1; DECISIONS 812 (A) (1)) ----

// Its own limit: this file's first test, it pays the process's cold start (~2 s alone, its first arm), past 5000 ms under load.
test("PUB P17: T11 past the budget in the footer's minute of the QA sign-off answered at the run's end: one compaction and no kick, then the minute completes the run with its line", async ($, on) => {
  const w = world(on, twoT11())
  await qaEndT11($, w)
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran both QA steps. Done.' })
  const inMinute = loopB(w).waiting
  overT11(w)
  const [before, compacts] = [sentT11(w).length, w.seen.compacts.length]
  await endsA($, w, `Thanks for the sign-off.\n${REFRESH_T11}`)
  const refreshed = sentT11(w).slice(before)
  const skipped = skippedT11(w)
  await minuteT11(w)
  const later = sentT11(w).slice(before + refreshed.length)
  expect({ inMinute, compacted: w.seen.compacts.length - compacts, refreshed, skipped, later: later.length, wrong: wrongT11([...refreshed, ...later]),
    went: later.at(-1)?.includes("BL-1's answer went on at the footer's minute."), completion: later.at(-1)?.includes('🟢 COMPLETION STOP'), baseline: loopB(w).baseline })
    .toEqual({ inMinute: "the run completes after the footer's minute", compacted: 1, refreshed: [], skipped: 'held-start', later: 1, wrong: 0, went: true, completion: true, baseline: 'COMPLETE' })
})

test("PUB P17: T11 past the budget in the footer's minute of the answer that frees the parked phase: one compaction and no kick, then the minute kicks the phase", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await parkedT11($, w)
  await callAA($, { action: 'answer', id: 'BL-1', value: 'us', words: 'Use us.' })
  const inMinute = loopB(w).waiting
  overT11(w)
  const [before, compacts] = [sentT11(w).length, w.seen.compacts.length]
  await endsA($, w, `Noted the region.\n${REFRESH_T11}`)
  const refreshed = sentT11(w).slice(before)
  const skipped = skippedT11(w)
  await minuteT11(w)
  const later = sentT11(w).slice(before + refreshed.length)
  // The phase's own kick names the banners in its rules: only the refresh's kicks are counted for a 🔵 asked.
  expect({ inMinute, compacted: w.seen.compacts.length - compacts, refreshed, skipped, later: later.length, wrong: wrongT11(refreshed),
    kicked: linesA(w, 'clear-kick').map(line => line.index), waiting: loopB(w).waiting ?? null })
    .toEqual({ inMinute: "phase 0 starts after the footer's minute", compacted: 1, refreshed: [], skipped: 'held-start', later: 1, wrong: 0, kicked: [0], waiting: null })
})

// A ⏳ past the budget whose compaction waits at the kit's gate until `open()`: what a test does meanwhile lands during
// the compaction. The clock is only advanced while the gate holds (the add-on's own compaction is still in flight).
const gatedT11 = async ($: Engine, w: ReturnType<typeof world>, answer: string) => {
  let release = () => {}
  w.ctl.compactGate = new Promise<void>(resolve => { release = resolve })
  await $.turn.complete(turn(`${answer}\n${REFRESH_T11}`))
  await w.clock.advance(1000)
  return async () => {
    w.ctl.compactGate = null
    release()
    await w.clock.advance(1000)
    await w.clock.settle()
  }
}

test('PUB P17: T11 a refresh while the run waits on BL-1, the run disarmed during the compaction: no stale kick', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await parkedT11($, w)
  overT11(w)
  const before = sentT11(w).length
  const open = await gatedT11($, w, 'Nothing else to do without the region.')
  const held = w.ctl.compactHeld
  await callAA($, { action: 'stop', words: 'Stop the run.' })
  await open()
  const kicks = sentT11(w).slice(before)
  // A stopped run leaves no stored loop, so no run's events file takes a skip line.
  const stored = w.store.get(`loop:${ROOT}`)
  expect([held, w.seen.compacts.length > 0, (stored ?? null) === null ? false : JSON.parse(String(stored)).armed, kicks.filter(text => text.includes(REFRESHED_T11)).length, wrongT11(kicks)])
    .toEqual([true, true, false, 0, 0])
})

test('PUB P17: T11 a refresh while the run waits on BL-1, the run halted during the compaction: no stale kick', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await parkedT11($, w)
  overT11(w)
  const before = sentT11(w).length
  const open = await gatedT11($, w, 'Nothing else to do without the region.')
  const held = w.ctl.compactHeld
  const paused = String(await callAA($, { action: 'pause', words: 'hold on, the plan changes' }))
  await open()
  const kicks = sentT11(w).slice(before)
  expect([held, paused.startsWith('paused: the run is halted'), loopB(w).halted !== null, kicks.filter(text => text.includes(REFRESHED_T11)).length, wrongT11(kicks), skippedT11(w)])
    .toEqual([true, true, true, 0, 0, 'halted'])
})

test('PUB P17: T11 a refresh while the run waits on BL-1, the run re-armed during the compaction: no stale kick', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await parkedT11($, w)
  overT11(w)
  const epoch = loopB(w).epoch
  const before = sentT11(w).length
  const open = await gatedT11($, w, 'Nothing else to do without the region.')
  const held = w.ctl.compactHeld
  await callAA($, { action: 'stop', words: 'Stop the run, then arm it again.' })
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await open()
  const kicks = sentT11(w).slice(before)
  expect([held, loopB(w).armed, loopB(w).epoch !== epoch, kicks.filter(text => text.includes(REFRESHED_T11)).length, skippedT11(w)])
    .toEqual([true, true, true, 0, 'moved'])
})

test('PUB P17: T11 a refresh while the run waits on BL-1 with nothing changed during the compaction: the wait kicked once, naming BL-1, as before', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await parkedT11($, w)
  overT11(w)
  const before = sentT11(w).length
  const open = await gatedT11($, w, 'Nothing else to do without the region.')
  await open()
  const kicks = sentT11(w).slice(before)
  expect([kicks.length, kicks.at(-1)?.includes(`ATE: ${REFRESHED_T11} The run waits on the operator for BL-1: work on what does not need them, then end your turn with 🔵 HANDOFF STOP naming them.`)])
    .toEqual([1, true])
})

// ---- 2. The done page's hold owes the redraw where the plan changed (validator 100's defect 2; DECISIONS 812 (A) (2)) ----

const PLAN_T11 = `${ROOT}/TODO_RUN.md`
const PAGE_T11 = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T11 = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
// The world with the page; every Bash command is answered as the plan checker's passing run, and the host allows it.
const pageWorldT11 = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...twoT11(), [PAGE_T11]: PAGE_TEXT_T11 })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const ADDON_T11 = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const CHECKER_T11 = `${ADDON_T11}/skills/ate-plan/check-plan.mjs`
const writePageT11 = async ($: Engine, w: ReturnType<typeof world>, words: string) => {
  const content = String(w.files[PAGE_T11] ?? PAGE_TEXT_T11).replace(/<p>The plan[^<]*<\/p>/, `<p>The plan, ${words}.</p>`)
  w.files[PAGE_T11] = content
  await $.tool.call({ tool: 'Write', tool_use_id: `w-${words}`, file_path: PAGE_T11, content } as never)
}
const checkT11 = ($: Engine, id: string) => $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${CHECKER_T11}" todo-ops/RUN/plan.html` } as never)
const editT11 = (w: ReturnType<typeof world>) => {
  w.files[PLAN_T11] = `${String(w.files[PLAN_T11])}\n<!-- edited after the done redraw -->\n`
}
// git in the project's root: a repository with nothing standing but what ATE wrote, and HEAD's page as given.
const gitT11 = (w: ReturnType<typeof world>, head: string) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: '' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: head }
}
// A run of two phases at its last phase's pass, with no item holding its end: the pass's hold (fix turn T9).
const passEndT11 = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimT11($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}
const boxT11 = (owed: string) => `every phase done; the run completes once the done page is on record: ${owed}; type resume to complete it as it stands`
const CHANGED_T11 = 'the plan changed since the plan page, todo-ops/RUN/plan.html, was drawn (redraw it marked done, check it and commit it)'
const CHECK_T11 = 'the plan page, todo-ops/RUN/plan.html, has no passing check at the plan as it stands (the plan checker alone on it until Page: PASS)'
const GONE_T11 = 'the plan page, todo-ops/RUN/plan.html, is not there (redraw it marked done, check it and commit it)'
const heldKicksT11 = (w: ReturnType<typeof world>) => sentT11(w).filter(text => text.includes("The run's completion is held: "))
const toldT11 = (w: ReturnType<typeof world>) => sentT11(w).filter(text => text.includes('ATE: the done page is on record, so the run is complete.')).length

test("PUB P17: T11 at the pass's hold, the plan edited after the done redraw and its check: the box owes the redraw, before and after a check alone, and the refresh's hold kick names it", async ($, on) => {
  const w = pageWorldT11(on)
  await passEndT11($, w)
  await writePageT11($, w, 'done')
  await checkT11($, 'd1')
  editT11(w)
  await minuteT11(w)
  const afterEdit = loopB(w).waiting
  await checkT11($, 'd2')
  await minuteT11(w)
  const afterCheck = loopB(w).waiting
  overT11(w)
  const kicks = heldKicksT11(w).length
  await endsA($, w, `The plan changed; the page is owed.\n${REFRESH_T11}`)
  expect([afterEdit, afterCheck, heldKicksT11(w).length - kicks, heldKicksT11(w).at(-1)?.includes(`${REFRESHED_T11} Read RUN_LIFE.md in this skill's folder first. The run's completion is held: ${CHANGED_T11}. Redraw the page marked done`), loopB(w).baseline])
    .toEqual([boxT11(CHANGED_T11), boxT11(CHANGED_T11), 1, true, 1])
})

test("PUB P17: T11 at the pass's hold, the plan edited after the done redraw: the redraw made, checked and committed completes the run at the sweep, as before", async ($, on) => {
  const w = pageWorldT11(on)
  await passEndT11($, w)
  await writePageT11($, w, 'done')
  await checkT11($, 'd1')
  editT11(w)
  await minuteT11(w)
  const owed = loopB(w).waiting
  await writePageT11($, w, 'done again')
  await checkT11($, 'd2')
  gitT11(w, String(w.files[PAGE_T11]))
  await minuteT11(w)
  expect([owed, loopB(w).baseline, linesA(w, 'complete').at(-1)?.by, toldT11(w)]).toEqual([boxT11(CHANGED_T11), 'COMPLETE', 'pass', 1])
})

test("PUB P17: T11 at the pass's hold, the page written after its check with the plan unchanged: the check alone is owed, as before", async ($, on) => {
  const w = pageWorldT11(on)
  await passEndT11($, w)
  await writePageT11($, w, 'done')
  await checkT11($, 'd1')
  await writePageT11($, w, 'touched')
  await minuteT11(w)
  expect(loopB(w).waiting).toEqual(boxT11(CHECK_T11))
})

test("PUB P17: T11 at the pass's hold, the page gone after the done redraw: its redraw is owed, in words that name no plan change", async ($, on) => {
  const w = pageWorldT11(on)
  await passEndT11($, w)
  await writePageT11($, w, 'done')
  await checkT11($, 'd1')
  delete w.files[PAGE_T11]
  await minuteT11(w)
  expect(loopB(w).waiting).toEqual(boxT11(GONE_T11))
})

test("PUB P17: T11 a refresh at the done page's hold, the redraw put on record and the run completed by the sweep during the compaction: no stale hold kick", async ($, on) => {
  const w = pageWorldT11(on)
  await passEndT11($, w)
  await minuteT11(w)
  overT11(w)
  const [kicks, before] = [heldKicksT11(w).length, sentT11(w).length]
  const open = await gatedT11($, w, 'The page redraw is owed.')
  const held = w.ctl.compactHeld
  await writePageT11($, w, 'done')
  await checkT11($, 'd1')
  gitT11(w, String(w.files[PAGE_T11]))
  await w.clock.advance(70_000)
  await w.clock.advance(1000)
  const swept = loopB(w).baseline
  await open()
  expect([held, swept, loopB(w).baseline, toldT11(w), heldKicksT11(w).length - kicks, sentT11(w).slice(before).filter(text => text.includes(REFRESHED_T11)).length, skippedT11(w)])
    .toEqual([true, 'COMPLETE', 'COMPLETE', 1, 0, 0, 'moved'])
})
