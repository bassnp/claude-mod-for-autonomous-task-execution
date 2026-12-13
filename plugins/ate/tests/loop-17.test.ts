// Phase 17, fix turn T8 (DECISIONS 805 (A), 378 (6), 542): what validator 99's carry-on of the live probe found. A turn's
// banner is the one that leads its banner line (E251); a session past ATE's context budget is refreshed while the run
// waits or its end is held; the run's complete waits for the done page; the claim after a pause's redraw (E230); and
// the status line after the undo.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_DIR, filesB, block, armA, endsA, callAA, linesA, loopB, raiseA, turn, rowB, itemB } from './kit'
import { BANNERS, detectBanner } from '../hooks/banner'
import { bannerItems, impliedItem } from '../hooks/backlog'

const PLAN_T8 = `${ROOT}/TODO_RUN.md`
const TAKEN_T8 = 'ATE took the claim on phase '
const twoT8 = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const typedT8 = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
}
const claimT8 = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const endedT8 = async ($: Engine, w: ReturnType<typeof world>, answer: string, turnId: string, extra: Record<string, unknown> = {}) => {
  await $.turn.complete(turn(answer, { turnId, ...extra }))
  await w.clock.advance(1000)
  await w.clock.settle()
}

// ---- 1. A turn's banner is the one that leads its banner line (validator 99's E251; DECISIONS 805 (A) (1)) ----

const PROBE_LINE_T8 = "⏳ HANDS OFF STOP — context refresh for the done-page redraw on phase 4 (ATE's budget); not 🔵 HANDOFF STOP, since BL-1 is the operator's look after the work"

test("PUB P17: T8 each of the six banners leading its line is read as its own, with another banner's name later in that line or in a later line", () => {
  const other = (at: number) => BANNERS[(at + 1) % BANNERS.length] as string
  const inLine = BANNERS.map((banner, at) => detectBanner(`Phase 4 is built.\n${banner} — the step named; not ${other(at)} yet`))
  const below = BANNERS.map((banner, at) => detectBanner(`Phase 4 is built.\n${banner} — the step named\n(ending on ${other(at)} would be wrong here)`))
  expect([inLine, below]).toEqual([[...BANNERS], [...BANNERS]])
})

test("PUB P17: T8 the probe's refresh line is read as ⏳ HANDS OFF STOP, and a 🔵's items are read from the line its banner leads", () => {
  const items = [{ id: 'BL-1', kind: 'qa', status: 'open' }, { id: 'BL-2', kind: 'goal', status: 'open' }] as never
  const handoff = '🔵 HANDOFF STOP — waiting on BL-2, the region\n(BL-1 is the look after the work, never a 🔵 HANDOFF STOP)'
  expect([detectBanner(`Phase 4 passed.\n${PROBE_LINE_T8}`), bannerItems(handoff, items)]).toEqual(['⏳ HANDS OFF STOP', ['BL-2']])
})

test("PUB P17: T8 a 🔵 that names no open item implies its item from the line before the line its banner leads, not before a later line's 🔵", () => {
  const item = impliedItem('Which region, us or eu?\n🔵 HANDOFF STOP — the region\n(a 🔵 here parks phase 1)', [], 1, '2026-11-28T00:00:00Z')
  expect(item?.text).toBe('Which region, us or eu?')
})

// ---- 2. A session past the budget is refreshed while the run waits (DECISIONS 805 (A) (2)) ----

const endKicksT8 = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The last phase passed.'))
// A run at its end, waiting on the operator's QA sign-off (BL-1), as loop-11's `qaEndN` brings it there.
const qaEndT8 = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimT8($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}
const WAITING_T8 = 'every phase done; 1 item waits on you (BL-1)'

test("PUB P17: T8 past the budget at the run's end held by the QA item, the probe's refresh line is refreshed and the end kick sent again; under it, nothing", async ($, on) => {
  const w = world(on, twoT8())
  await qaEndT8($, w)
  // The kit's arm sets no slice budget; `/ate run`'s default (60% of a 200000-token window) is set on the stored run.
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  const budget = loopB(w).budget as number
  const [ends, compacts] = [endKicksT8(w).length, w.seen.compacts.length]
  await endsA($, w, `Phase 1 passed.\n${PROBE_LINE_T8}`)
  const under = [endKicksT8(w).length - ends, w.seen.compacts.length - compacts]
  w.ctl.contextTokens = budget + 1000
  await endsA($, w, `Phase 1 passed.\n${PROBE_LINE_T8}`)
  expect([typeof budget, under, endKicksT8(w).length - ends, w.seen.compacts.length - compacts, endKicksT8(w).at(-1)?.includes("ATE refreshed the context: the session passed its slice budget. Read RUN_LIFE.md in this skill's folder first. The last phase passed."), loopB(w).waiting])
    .toEqual(['number', [0, 0], 1, 1, true, WAITING_T8])
})

// ---- 4. The claim after the pause's redraw, in the probe's order (validator 99's E230; DECISIONS 805 (A) (4)) ----

const PAGE_T8 = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T8 = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const NEW_T8 = 'exits 0 and prints 13.'
const amendT8 = (w: ReturnType<typeof world>, n: number) => {
  w.files[PLAN_T8] = String(w.files[PLAN_T8]).replace(`\`node check.mjs ${n}\` exits 0.`, `\`node check.mjs ${n}\` ${NEW_T8}`)
}
// The world with the page; every Bash command is answered as the plan checker's passing run, and the host allows it.
const pageWorldT8 = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...twoT8(), [PAGE_T8]: PAGE_TEXT_T8 })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const ADDON_T8 = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const CHECKER_T8 = `${ADDON_T8}/skills/ate-plan/check-plan.mjs`
const writePageT8 = async ($: Engine, w: ReturnType<typeof world>, words: string) => {
  const content = String(w.files[PAGE_T8] ?? PAGE_TEXT_T8).replace(/<p>The plan[^<]*<\/p>/, `<p>The plan, ${words}.</p>`)
  w.files[PAGE_T8] = content
  await $.tool.call({ tool: 'Write', tool_use_id: `w-${words}`, file_path: PAGE_T8, content } as never)
}
const bashT8 = ($: Engine, id: string, command: string) => $.tool.call({ tool: 'Bash', tool_use_id: id, command } as never)
const agentT8 = ($: Engine, id: string, type: string) =>
  $.tool.call({ tool: 'Agent', tool_use_id: id, prompt: 'check the page', description: 'page check', subagent_type: type } as never)

// Its own limit: some thirty tool calls, turns and acts in one test (848 ms alone), past 5000 ms in a sharded kit run
// under load (5037 ms in fix turn R's `kit1`); the work is the probe's order, so it is kept whole.
test("PUB P17: T8 the pause's redraw in the probe's order, its check alone passing, its commit, the yes, the re-take, the owed kick and the builder: the claim is taken", { timeoutMs: 15_000 }, async ($, on) => {
  const w = pageWorldT8(on)
  await armA($, w)
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
  await typedT8($, w, 'Pause: phase 0 should print 13.')
  expect((await callAA($, { action: 'pause', words: 'Pause: phase 0 should print 13.' })).startsWith('paused: the run is halted')).toBe(true)
  amendT8(w, 0)
  await writePageT8($, w, 'phase 0 prints 13')
  await bashT8($, 'p1', `node "${CHECKER_T8}" TODO_RUN.md`)
  await bashT8($, 'p2', `node "${CHECKER_T8}" todo-ops/RUN/plan.html`)
  for (const id of ['r1', 'r2', 'r3', 'r4']) await agentT8($, id, 'ate:sonnet-high')
  await writePageT8($, w, 'phase 0 prints 13, fixed')
  await bashT8($, 'p3', `node "${CHECKER_T8}" TODO_RUN.md`)
  await bashT8($, 'p4', `node "${CHECKER_T8}" todo-ops/RUN/plan.html`)
  await bashT8($, 'g1', 'git add TODO_RUN.md todo-ops/RUN/plan.html && git commit -m "Plan RUN: phase 0 prints 13, page redrawn during the pause"')
  await endedT8($, w, 'To resume, reply yes to the updated plan in this chat.\n🔵 HANDOFF STOP — your yes to the updated plan', 'k1')
  await $.turn.start({ text: 'Yes.', turnId: 'y1' })
  await typedT8($, w, 'Yes.')
  const resumed = await callAA($, { action: 'resume', words: 'Yes.' })
  await endedT8($, w, "Resumed.\n⏳ HANDS OFF STOP — waiting on ATE's kick for phase 0", 'y1')
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k2' })
  await agentT8($, 'b1', 'ate:opus-high')
  const said = await claimT8($, 'c1')
  expect([resumed, linesA(w, 'plan-taken').map(line => line.retaken), said.startsWith(`${TAKEN_T8}0`) ? 'taken' : said, loopB(w).pageMark ?? null])
    .toEqual(['resumed: the halt is lifted, and the run goes on', [[0]], 'taken', loopB(w).pageMark ?? null])
})

// ---- Fix turn T8b, 1. The run's complete waits for the done page (DECISIONS 805 (A) (3), 807 (A) (1), 542) ----

const DONE_HELD_T8B = 'every phase done; the run completes once the done page is on record: '
const RESUME_T8B = '; type resume to complete it as it stands'
const UNDRAWN_T8B = 'the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed'
const heldKicksT8b = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes("The run's completion is held: "))
const heldWordsT8b = (owed: string) => `The run's completion is held: ${owed}. Redraw the page marked done, run the plan checker alone on it until Page: PASS, ` +
  "and commit it with the plan's files, by path; the run completes once that is on record. End your turn with ⏳ HANDS OFF STOP."
// The QA sign-off answered through ATE's tool at the run's end, its footer's minute passed.
const answeredT8b = async ($: Engine, w: ReturnType<typeof world>) => {
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran both QA steps. Done.' })
  await w.clock.advance(70_000)
  await w.clock.settle()
}
const minuteT8b = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
// git in the project's root: a repository with nothing standing but what ATE wrote, and HEAD's page as given (null: none).
const gitT8b = (w: ReturnType<typeof world>, head: string | null) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: '' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = head === null ? { exitCode: 128, stderr: 'fatal: path not in HEAD' } : { stdout: head }
}

test("PUB P17: T8b an answer that would complete the run before the done redraw is kept, the completion held with its reason in the box, and the session kicked once to make it", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  await minuteT8b(w)
  const held = linesA(w, 'complete-held').at(-1) ?? {}
  expect([loopB(w).armed, loopB(w).baseline, loopB(w).waiting, linesA(w, 'item-answered').length, [held.why, held.owed], heldKicksT8b(w).length, heldKicksT8b(w).at(-1)?.includes(heldWordsT8b(UNDRAWN_T8B))])
    .toEqual([true, 1, `${DONE_HELD_T8B}${UNDRAWN_T8B}${RESUME_T8B}`, 1, ['done-page', UNDRAWN_T8B], 1, true])
})

test("PUB P17: T8b the done redraw made, checked and then committed after the held answer completes the run at the minute's sweep, and the session is told", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  const drawn = String(w.files[PAGE_T8])
  await writePageT8($, w, 'done')
  await bashT8($, 'd1', `node "${CHECKER_T8}" todo-ops/RUN/plan.html`)
  // Written and checked, but HEAD holds the page as it was before the redraw: still held, for the commit.
  gitT8b(w, drawn)
  await minuteT8b(w)
  // The session is told the run is complete only at its completion, never while the hold stands.
  const told = () => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('ATE: the done page is on record, so the run is complete. The run is complete: say what was built')).length
  const uncommitted = [loopB(w).baseline, loopB(w).waiting, told()]
  gitT8b(w, String(w.files[PAGE_T8]))
  await minuteT8b(w)
  expect([uncommitted, loopB(w).baseline, linesA(w, 'complete').at(-1)?.by, told(), heldKicksT8b(w).length])
    .toEqual([[1, `${DONE_HELD_T8B}the plan page, todo-ops/RUN/plan.html, is not committed${RESUME_T8B}`, 0], 'COMPLETE', 'answer', 1, 1])
})

test("PUB P17: T8b the operator's typed resume at the done page's hold completes the run with no redraw", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  const box = String(loopB(w).waiting)
  await typedT8($, w, 'resume')
  expect([box.startsWith(DONE_HELD_T8B) && box.endsWith(RESUME_T8B), loopB(w).baseline, linesA(w, 'complete').at(-1)?.by]).toEqual([true, 'COMPLETE', 'resume'])
})

test("PUB P17: T8b past the budget at the done page's hold, a ⏳ turn end is one compaction and then the hold's kick again", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const compacts = w.seen.compacts.length
  await endsA($, w, "The page redraw is owed.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  expect([w.seen.compacts.length - compacts, heldKicksT8b(w).length, heldKicksT8b(w).at(-1)?.includes(`ATE refreshed the context: the session passed its slice budget. Read RUN_LIFE.md in this skill's folder first. ${heldWordsT8b(UNDRAWN_T8B)}`), loopB(w).baseline])
    .toEqual([1, 2, true, 1])
})

for (const road of ['a plan with no page file', 'an old store']) {
  test(`PUB P17: T8b ${road}: the answer that ends the run's last wait completes it as before`, async ($, on) => {
    const w = road === 'an old store' ? pageWorldT8(on) : world(on, twoT8())
    await qaEndT8($, w)
    const kept = 'doneSeq' in loopB(w)
    if (road === 'an old store') {
      const old = loopB(w)
      delete old.doneSeq
      w.store.set(`loop:${ROOT}`, JSON.stringify(old))
    }
    await answeredT8b($, w)
    expect([kept, loopB(w).baseline, linesA(w, 'complete').at(-1)?.by, heldKicksT8b(w).length]).toEqual([road === 'an old store', 'COMPLETE', 'answer', 0])
  })
}

// ---- Fix turn T8b, 2. The refresh's mid-run kick (DECISIONS 805 (A) (2), 807 (A) (2)) ----

test("PUB P17: T8b past the budget mid-run with a phase parked on a goal item, a ⏳ turn end is one compaction and then the wait's line", async ($, on) => {
  // One phase, parked on the item its 🔵 implies: the run waits with that phase left.
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
  const waiting = loopB(w).waiting
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const compacts = w.seen.compacts.length
  await endsA($, w, "Nothing else to do without the region.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  const kicks = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The run waits on the operator for BL-1: work on what does not need them'))
  expect([typeof waiting, w.seen.compacts.length - compacts, kicks.length, kicks.at(-1)?.includes('ATE: ATE refreshed the context: the session passed its slice budget. The run waits on the operator for BL-1'), endKicksT8(w).length, loopB(w).waiting])
    .toEqual(['string', 1, 1, true, 0, waiting])
})

// ---- Fix turn T8b, 3. The redraw refusal says which step is owed (DECISIONS 807 (B); validator 99's finding 2) ----

const CHECK_OWED_T8B = 'the plan page, todo-ops/RUN/plan.html, was written after its last check, with the plan unchanged since, so only its check is owed: ' +
  `run the plan checker alone on the page until it prints Page: PASS (its one command, from the project's root: node "${CHECKER_T8}" todo-ops/RUN/plan.html), ` +
  'read the final file whole, then publish it; then claim again'
const WHOLE_T8B = "the plan changed after its page, todo-ops/RUN/plan.html, was last redrawn and checked; redraw the page by the plan skill's §7 and §8 whole " +
  '(its check, its four checkers, its last look and its commit), then claim again'
const refusedT8b = (w: ReturnType<typeof world>) => {
  const line = linesA(w, 'item-refused').at(-1) ?? {}
  return [line.why, line.owed, line.seq, line.checked, line.planSame]
}

test("PUB P17: T8b a claim refused for a page written after its last check, the plan unchanged, owes the check alone and its line says so; after the check, the whole Read and the publish, the claim is taken", async ($, on) => {
  const w = pageWorldT8(on)
  await armA($, w)
  await writePageT8($, w, 'touched')
  const said = await claimT8($, 'c1')
  const line = refusedT8b(w)
  await bashT8($, 'p1', `node "${CHECKER_T8}" todo-ops/RUN/plan.html`)
  await $.tool.call({ tool: 'Read', tool_use_id: 'r1', file_path: PAGE_T8 } as never)
  const published = ((await $.tool.check({ tool: 'Artifact', input: { file_path: PAGE_T8 }, tool_use_id: 'a1' })) as { decision?: string }).decision
  const again = await claimT8($, 'c2')
  expect([said, line, said.includes('four checkers'), published, again.startsWith(`${TAKEN_T8}0`) ? 'taken' : again])
    .toEqual([`ATE took nothing: ${CHECK_OWED_T8B}.`, [CHECK_OWED_T8B, 'check', 1, false, true], false, 'allow', 'taken'])
})

test("PUB P17: T8b a claim refused for a plan changed after the page's last write owes the whole redraw, and its line says so", async ($, on) => {
  const w = pageWorldT8(on)
  await armA($, w)
  amendT8(w, 0)
  const said = await claimT8($, 'c1')
  expect([said, refusedT8b(w)]).toEqual([`ATE took nothing: ${WHOLE_T8B}.`, [WHOLE_T8B, 'redraw', 0, true, false]])
})

// ---- Fix turn T9, 1. The pass's complete waits for the done page too (DECISIONS 542, 805 (A) (3), 808 (A) (1)) ----

// A run of two phases at its last phase's pass, with no item holding its end.
const passEndT9 = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimT8($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}
const HELD_BOX_T9 = `${DONE_HELD_T8B}${UNDRAWN_T8B}${RESUME_T8B}`
const COMPLETE_T9 = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
const toldT9 = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(`ATE: the done page is on record, so the run is complete. ${COMPLETE_T9}.`)).length

test("PUB P17: T9 the last phase's pass with no item holding the end is held for the done page where the run has one: its words in the box, one complete-held line, and one kick, the hold's, led by the pass", async ($, on) => {
  const w = pageWorldT8(on)
  await passEndT9($, w)
  await minuteT8b(w)
  const held = linesA(w, 'complete-held').at(-1) ?? {}
  expect([loopB(w).armed, loopB(w).baseline, loopB(w).waiting, [held.why, held.owed], linesA(w, 'complete').length, heldKicksT8b(w).length,
    heldKicksT8b(w).at(-1)?.includes(`The last phase passed. Read RUN_LIFE.md in this skill's folder first. ${heldWordsT8b(UNDRAWN_T8B)}`), linesA(w, 'end-kick').length, linesA(w, 'done-kick').length])
    .toEqual([true, 1, HELD_BOX_T9, ['done-page', UNDRAWN_T8B], 0, 1, true, 0, 1])
})

test("PUB P17: T9 the done redraw made, checked and committed after the pass's hold completes the run at the minute's sweep, by the pass, and the session is told", async ($, on) => {
  const w = pageWorldT8(on)
  await passEndT9($, w)
  await writePageT8($, w, 'done')
  await bashT8($, 'd1', `node "${CHECKER_T8}" todo-ops/RUN/plan.html`)
  gitT8b(w, String(w.files[PAGE_T8]))
  await minuteT8b(w)
  expect([loopB(w).baseline, linesA(w, 'complete').at(-1)?.by, toldT9(w), linesA(w, 'end-kick').length, heldKicksT8b(w).length]).toEqual(['COMPLETE', 'pass', 1, 0, 1])
})

test("PUB P17: T9 the operator's typed resume at the pass's hold completes the run with no redraw", async ($, on) => {
  const w = pageWorldT8(on)
  await passEndT9($, w)
  const box = loopB(w).waiting
  await typedT8($, w, 'resume')
  expect([box, loopB(w).baseline, linesA(w, 'complete').at(-1)?.by]).toEqual([HELD_BOX_T9, 'COMPLETE', 'resume'])
})

test('PUB P17: T9 a plan with no page file: the last phase\'s pass with no item holding the end completes the run at once, with the end kick, as before', async ($, on) => {
  const w = world(on, twoT8())
  await passEndT9($, w)
  expect([loopB(w).baseline, linesA(w, 'complete').length, linesA(w, 'end-kick').length, linesA(w, 'complete-held').length, heldKicksT8b(w).length])
    .toEqual(['COMPLETE', 1, 1, 0, 0])
})

// ---- Fix turn T9, 2. Nothing of the run stands uncommitted at what next (DECISIONS 542, 805, 808 (A) (2)) ----

// git in the project's root: a repository with the tracked changes given and nothing untracked.
const gitT9 = (w: ReturnType<typeof world>, tracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
}
// ATE's own writes at and after the answer: the ledger, the plan's backlog and its decisions.
const OWN_T9 = ['todo-ops/RUN/LEDGER.md', 'todo-ops/RUN/BACKLOG.md', 'todo-ops/RUN/DECISIONS.md']
const OWN_LINE_T9 = `Uncommitted changes stand (${OWN_T9.join(', ')}), ATE's own writes among them: commit them by path before you ask what next. `
const completesT9 = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(COMPLETE_T9))

for (const road of ["ATE's own writes", 'nothing']) {
  test(`PUB P17: T9 the complete line after the answer that ends the run names what stands uncommitted, ATE's own writes among them, to commit by path before what next (${road} standing)`, async ($, on) => {
    const w = world(on, twoT8())
    await qaEndT8($, w)
    gitT9(w, road === 'nothing' ? [] : OWN_T9)
    await answeredT8b($, w)
    const sent = completesT9(w)
    expect([loopB(w).baseline, sent.length, sent.every(text => text.includes(`${road === 'nothing' ? '' : OWN_LINE_T9}${COMPLETE_T9}.`)), sent.some(text => text.includes('Uncommitted changes stand'))])
      .toEqual(['COMPLETE', 1, true, road !== 'nothing'])
  })
}

test("PUB P17: T9 the operator's typed resume at the done page's hold names ATE's own writes left uncommitted, to commit by path before what next", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  gitT9(w, OWN_T9)
  const typed = await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
  expect([loopB(w).baseline, String((typed as { text?: string }).text).endsWith(`ATE: the operator's resume completes the run with no done page. ${OWN_LINE_T9}${COMPLETE_T9}.`)])
    .toEqual(['COMPLETE', true])
})

test("PUB P17: T9 a git read that fails at the run's completion is named in the complete line, and the run completes as it would", async ($, on) => {
  const w = world(on, twoT8())
  await qaEndT8($, w)
  gitT9(w, OWN_T9)
  w.ctl.git['ls-files -z --others --exclude-standard'] = { exitCode: 128, stderr: 'fatal: index file corrupt' }
  await answeredT8b($, w)
  const sent = completesT9(w)
  const unread = "The changes left uncommitted could not be read (git ls-files failed: fatal: index file corrupt): commit the plan's files by path before you ask what next. "
  expect([loopB(w).baseline, sent.length, sent.at(-1)?.includes(`${unread}${COMPLETE_T9}.`)]).toEqual(['COMPLETE', 1, true])
})

// ---- Fix turn T9, 4. ATE's tool's resume at the done page's hold (DECISIONS 531, 545, 808 (A) (4)) ----

const HOLD_REFUSED_T9 = "the run is not halted: its completion is held on the done page; the operator types resume to complete it as it stands, or says so to the session, whose resume through this tool then carries their words"

test("PUB P17: T9 ATE's tool's resume at the done page's hold, with the operator's words that asked for it, completes the run with no redraw, recorded as the session's act with those words", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  const said = String(await callAA($, { action: 'resume', words: 'Complete it as it stands.' }))
  await w.clock.settle()
  const act = linesA(w, 'session-act').at(-1) ?? {}
  const done = linesA(w, 'complete').at(-1) ?? {}
  expect([said.startsWith('resumed: the run is complete with no done page. '), said.endsWith(`${COMPLETE_T9}.`), [act.act, act.words], [done.by, done.via], loopB(w).baseline])
    .toEqual([true, true, ['resume', 'Complete it as it stands.'], ['resume', 'ATE\'s tool, asked "Complete it as it stands."'], 'COMPLETE'])
})

test("PUB P17: T9 ATE's tool's resume at the done page's hold with no words that asked for it is refused with words that name the hold and the operator's way on, and completes nothing", async ($, on) => {
  const w = pageWorldT8(on)
  await qaEndT8($, w)
  await answeredT8b($, w)
  const said = String(await callAA($, { action: 'resume' }))
  await w.clock.settle()
  expect([said.includes(HOLD_REFUSED_T9), said.includes('no run is halted here'), loopB(w).baseline, linesA(w, 'complete').length]).toEqual([true, false, 1, 0])
})

// ---- Fix turn T10 (DECISIONS 811): the turn's banner and its line are read from the LAST of two lines a banner leads ----

test("PUB P17: T10 a reply whose earlier line is led by a 🔵 naming one open item, and whose last line is led by a 🔵 naming another, parks on the last line's item alone", async ($, on) => {
  const w = world(on, twoT8())
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await raiseA($, { kind: 'goal', text: 'which size' })
  await endsA($, w, 'Phase 0 is built.\n🔵 HANDOFF STOP: BL-2, the size\nOn second thought the size can wait.\n🔵 HANDOFF STOP: BL-1, the colour')
  expect([linesA(w, 'parked').map(l => [l.phase, l.items]), linesA(w, 'decision').filter(l => l.kind === 'park').map(l => [l.phase, l.items]), rowB(w, 0).parkedOn, itemB(w, 'BL-2').status]).toEqual([
    [[0, ['BL-1']]], [[0, ['BL-1']]], ['BL-1'], 'open',
  ])
})

test("PUB P17: T10 a turn whose earlier line is led by a 🔵 naming an open item, and whose last line is led by ⏳ HANDS OFF STOP, is decided as the ⏳: nothing parks", async ($, on) => {
  const w = world(on, twoT8())
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, "Phase 0 is built.\n🔵 HANDOFF STOP: BL-1, the colour\nThe colour can wait for the pass.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0")
  expect([linesA(w, 'decision').at(-1)?.banner, linesA(w, 'parked').length, linesA(w, 'decision').filter(l => l.kind === 'park').length, rowB(w, 0).parkedOn ?? null, loopB(w).waiting ?? null]).toEqual([
    '⏳ HANDS OFF STOP', 0, 0, null, null,
  ])
})

// DECISIONS 812 (B): the QA item's kick line at the run's end forbids the 🔵 for it while work is left (T8's rule).
test("PUB P17: T10 the run's end kick, with the last phase's QA item open, names it on a line that says never to end 🔵 HANDOFF STOP for it while work is left", async ($, on) => {
  const w = world(on, twoT8())
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimT8($, 'n1')
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  const [skills, submits] = [w.seen.skills.length, w.seen.submits.length]
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  const kicks = [...w.seen.skills.slice(skills), ...w.seen.submits.slice(submits)]
  const end = kicks.at(-1) ?? ''
  expect([kicks.length, end.includes('The last phase passed.'), end.includes('ATE holds BL-1 (qa) for this phase'),
    end.includes("It is ATE's sign-off, answered after the work: never end 🔵 HANDOFF STOP for it while work is left.")]).toEqual([1, true, true, true])
})
