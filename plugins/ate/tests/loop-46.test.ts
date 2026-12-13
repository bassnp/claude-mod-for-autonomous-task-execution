// Phase 22, slice C (the run's robustness; research/carried-items.md rows L1-1 with 53, 41, 37, 71 with L1-2, B-1): a
// decision whose record cannot be written halts the run naming the record, never dropped (L1-1); a ⏸️ or 🛑 that ends a
// main turn while the checker works is decided, its verdict then read at the halt (41); `until HH:MM` across a
// daylight-saving change (37); `stall=` takes 5 to 240 minutes (71); the nothing-runnable halt writes the claim's own
// lines before its `passed` (B-1). Each test's name carries its item's id after `PUB P22:`, which picks it for that
// item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import {
  test, world, ROOT, START, L, PRESENT, filesB, block, ateA, endsA, linesA, loopB, rowB, kicksB, turn, beforeAA, haltToast, EVENTS,
} from './kit'

type World = ReturnType<typeof world>
const UNWRITTEN_C = "the run's record could not be written"
const settleC = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// A world whose run record (`.ate/run/<NAME>.json`) refuses every write while `refuse.on` is set, as loop-3's O4 tests do.
const refusingC = (on: Parameters<typeof world>[0], files: Record<string, string>) => {
  const refuse = { on: false }
  const w = world(beforeAA(on, 'fs.write', e => {
    if (refuse.on && /[\\/]run[\\/][^\\/]+\.json$/.test(String(e.path))) throw new Error('EIO: the record write is refused')
  }), files)
  return { w, refuse }
}
const armC = async ($: Engine, w: World, words = '') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md${words}`)
  await w.clock.settle()
}
const threeC = () => filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')])
// git scripted as the compaction-cycle guard reads it (loop-39's `scriptB`, for a tree with no change): so a context
// refresh carries the phase's record (`cycleStep`), which is the write refused here.
const LOCK_C = '--no-optional-locks'
const TREE_C: Record<string, string> = { 'README.md': 'r1', 'src/a.txt': 'a1' }
const gitC = (w: World) => {
  const git = w.ctl.git
  git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  git['diff --quiet --ignore-submodules=none HEAD --'] = {}
  git['ls-files -z --others --exclude-standard'] = {}
  const idOf = (dir: string) => String(L.printOf(Object.entries(TREE_C).filter(([path]) => path.startsWith(`${dir}/`)).sort().join(';')))
  const dirs = new Map<string, Map<string, string>>()
  for (const path of Object.keys(TREE_C).sort()) {
    const parts = path.split('/')
    parts.forEach((name, at) => {
      const dir = parts.slice(0, at).join('/')
      const line = at === parts.length - 1 ? `100644 blob ${TREE_C[path]}\t${name}` : `040000 tree ${idOf(parts.slice(0, at + 1).join('/'))}\t${name}`
      if (!dirs.has(dir)) dirs.set(dir, new Map())
      dirs.get(dir)?.set(name, line)
    })
  }
  for (const [dir, entries] of dirs) git[`${LOCK_C} ls-tree --full-tree -z HEAD:./${dir}`] = { stdout: [...entries.values()].map(line => `${line}\0`).join('') }
  git[`${LOCK_C} diff --name-status -z --no-renames --relative --ignore-submodules=none HEAD --`] = { stdout: '' }
  git[`${LOCK_C} ls-files -z --others --exclude-standard`] = { stdout: '' }
}
// What a halt for an unwritable record leaves: halted naming the record, armed, its gate none, one halt toast, no decision
// dropped, and nothing kicked or compacted since `kicks` and `compacts`.
const strandedC = (w: World, kicks: number, compacts: number) => [
  String(loopB(w).halted).startsWith(UNWRITTEN_C), loopB(w).armed, loopB(w).gate ?? null, w.seen.toasts.filter(haltToast).length,
  linesA(w, 'decision-dropped').length, linesA(w, 'record-unwritten').length > 0, kicksB(w) - kicks, w.seen.compacts.length - compacts,
]
const STRANDED_C = [true, true, null, 1, 0, true, 0, 0]

// ---- L1-1 (with 53): a decision whose record cannot be written halts naming the record ----

test('PUB P22: L1-1 a ⏳ past the budget whose refresh cannot write the record halts naming the record, never stranded', async ($, on) => {
  const { w, refuse } = refusingC(on, threeC())
  gitC(w)
  await armC($, w, ' budget=300000')
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
  w.ctl.contextTokens = 310_000
  const [kicks, compacts] = [kicksB(w), w.seen.compacts.length]
  refuse.on = true
  await $.turn.complete(turn('Slice wrapped up; handoff written.\n⏳ HANDS OFF STOP', { turnId: 'k1' }))
  await settleC(w, 5000)
  refuse.on = false
  expect(strandedC(w, kicks, compacts)).toEqual(STRANDED_C)
})

test("PUB P22: L1-1 an API error end's refresh at the context limit that cannot write the record halts naming the record", async ($, on) => {
  const { w, refuse } = refusingC(on, threeC())
  gitC(w)
  await armC($, w, ' budget=300000')
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
  w.ctl.contextTokens = 310_000
  const [kicks, compacts] = [kicksB(w), w.seen.compacts.length]
  refuse.on = true
  await $.turn.complete(turn('', { reason: 'error', turnId: 'k1' }))
  await settleC(w, 5000)
  refuse.on = false
  expect(strandedC(w, kicks, compacts)).toEqual(STRANDED_C)
})

test('PUB P22: L1-1 a 🛑 whose blocked row cannot be written halts naming the record', async ($, on) => {
  const { w, refuse } = refusingC(on, threeC())
  await armC($, w)
  const [kicks, compacts] = [kicksB(w), w.seen.compacts.length]
  refuse.on = true
  await endsA($, w, 'The tests cannot run here.\n🛑 BLOCKED STOP')
  refuse.on = false
  expect([strandedC(w, kicks, compacts), rowB(w, 0).status]).toEqual([STRANDED_C, 'in-progress'])
})

// The checker out on the phase in hand, written by hand as a spawn that took (the kit's held spawn mints no agent id).
const tookC = (w: World) => {
  const { checkerDue: _due, ...run } = loopB(w)
  const id = `v${w.seen.spawns.length + 1}`
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending: { agentId: id, index: run.baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: [...(run.validators ?? []), id] }))
  return id
}
const replyC = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await settleC(w)
}

test('PUB P22: L1-1 a checker reply with no verdict whose re-check cannot write the record halts naming the record, no checker spawned', async ($, on) => {
  const { w, refuse } = refusingC(on, threeC())
  w.ctl.spawnGate = new Promise<void>(() => {})
  await armC($, w, ' validate')
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const id = tookC(w)
  const [kicks, compacts, spawns] = [kicksB(w), w.seen.compacts.length, w.seen.spawns.length]
  refuse.on = true
  await replyC($, w, id, 'I looked, but I give no verdict.')
  refuse.on = false
  expect([strandedC(w, kicks, compacts), w.seen.spawns.length - spawns, loopB(w).pending ?? null, loopB(w).checkerDue ?? null])
    .toEqual([STRANDED_C, 0, null, null])
})

test('PUB P22: L1-1 an overdue checker whose re-check cannot write the record halts naming the record, no checker spawned', { timeoutMs: 30_000 }, async ($, on) => {
  const { w, refuse } = refusingC(on, threeC())
  w.ctl.spawnGate = new Promise<void>(() => {})
  await armC($, w, ' validate')
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  tookC(w)
  // Its checker spawned 59 minutes ago (Phase 22, E-2): stored so, as `tookC` stores the claim, in place of 59 minute
  // ticks of the kit's clock (each a real tick of the add-on, about 4 s alone and past 30 s under the whole kit's load).
  const run = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending: { ...run.pending, at: Number(w.clock.now()) - 59 * 60_000 } }))
  const [kicks, compacts, spawns] = [kicksB(w), w.seen.compacts.length, w.seen.spawns.length]
  refuse.on = true
  await settleC(w, 2 * 60_000)
  refuse.on = false
  expect([linesA(w, 'checker-overdue').length, strandedC(w, kicks, compacts), w.seen.spawns.length - spawns, loopB(w).pending ?? null, loopB(w).checkerDue ?? null])
    .toEqual([1, STRANDED_C, 0, null, null])
})

// ---- 41: a ⏸️ or 🛑 that ends a main turn while the checker works is decided ----

const claimedC = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, threeC())
  w.ctl.spawnGate = new Promise<void>(() => {})
  await armC($, w, ' validate')
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  return { w, id: tookC(w) }
}

test('PUB P22: 41 a ⏸️ that ends a main turn while the checker works halts with the approval gate; the PASS that lands then is read at the halt', async ($, on) => {
  const { w, id } = await claimedC($, on)
  const kicks = kicksB(w)
  await endsA($, w, 'May I add a package?\n⏸️ APPROVAL STOP')
  const halt = [loopB(w).halted, loopB(w).gate, loopB(w).pending?.agentId ?? null, w.seen.toasts.filter(haltToast).length]
  await replyC($, w, id, 'All checks pass.\nVERDICT: PASS')
  expect([halt, rowB(w, 0).status, loopB(w).halted, loopB(w).gate, loopB(w).pending ?? null, linesA(w, 'passed').map(l => [l.phase, l.next]),
    linesA(w, 'rekick-skipped').length, kicksB(w) - kicks, w.seen.compacts.length])
    .toEqual([['approval requested', 'approval', id, 1], 'done', 'approval requested', 'approval', null, [[0, 1]], 1, 0, 0])
})

test('PUB P22: 41 a 🛑 that ends a main turn while the checker works halts blocked', async ($, on) => {
  const { w, id } = await claimedC($, on)
  const kicks = kicksB(w)
  await endsA($, w, 'The tests cannot run here.\n🛑 BLOCKED STOP')
  expect([loopB(w).halted, loopB(w).lastBanner, loopB(w).pending?.agentId ?? null, w.seen.toasts.filter(haltToast).length, kicksB(w) - kicks])
    .toEqual(['blocked', '🛑 BLOCKED STOP', id, 1, 0])
})

// ---- 37: `until HH:MM` across a daylight-saving change ----

// US Pacific: PDT (7 hours west) until 2026-11-01 09:00Z, PST (8 hours west) from then.
const PACIFIC_C = (ms: number) => (ms < Date.UTC(2026, 10, 1, 9) ? 420 : 480)
const atC = (value: string, now: number, offsetAt: (ms: number) => number) =>
  new Date(Number((L.untilParse(value, now, offsetAt, []) as { until: { at: number } }).until.at)).toISOString()

test('PUB P22: 37 until 08:00 the night before a daylight-saving change is 08:00 local after it', () => {
  // 23:00 PDT on 2026-10-31: the next 08:00 is 08:00 PST on 2026-11-01, 16:00Z.
  expect(atC('08:00', Date.parse('2026-11-01T06:00:00Z'), PACIFIC_C)).toBe('2026-11-01T16:00:00.000Z')
  // Before the change on the same local day: 01:30 PDT is 08:30Z.
  expect(atC('01:30', Date.parse('2026-11-01T06:00:00Z'), PACIFIC_C)).toBe('2026-11-01T08:30:00.000Z')
  // 01:00 PDT on 2026-11-01, the change still ahead the same day: 08:00 that day is 08:00 PST, 16:00Z.
  expect(atC('08:00', Date.parse('2026-11-01T08:00:00Z'), PACIFIC_C)).toBe('2026-11-01T16:00:00.000Z')
})

test('PUB P22: 37 until HH:MM with no daylight-saving change between now and the time is as before', () => {
  expect(atC('08:00', Date.parse('2026-10-20T06:00:00Z'), () => 420)).toBe('2026-10-20T15:00:00.000Z')
  expect(atC('08:00', Date.parse('2026-10-20T16:00:00Z'), () => 420)).toBe('2026-10-21T15:00:00.000Z')
  expect(atC('18:30', Date.parse('2026-12-11T10:00:00Z'), () => -60)).toBe('2026-12-11T17:30:00.000Z')
})

// ---- 71 (with L1-2): `stall=` takes 5 to 240 minutes ----

const RUN_REFUSED_C = '**ATE · run refused**\n\nusage: /ate run [<NAME>] [validator=<model>] [cap=<n>] [budget=<tokens|Nk>] [stall=<5-240 minutes>] [timer=<1-1440 minutes>] [reset], ' +
  'where <NAME> is letters, digits, _ or -. Nothing changed.'

test('PUB P22: 71 /ate run and /ate arm refuse stall= outside 5 to 240 with their usage words', async ($, on) => {
  const w = world(on, threeC())
  await $.session.start(START)
  const run = (words: string) => $.command.run({ command: 'ate', args: `run ${words}`, origin: { kind: 'composer' }, presentation: PRESENT }).then(out => out.text)
  for (const words of ['RUN stall=0', 'RUN stall=4', 'RUN stall=241']) expect([words, await run(words)]).toEqual([words, RUN_REFUSED_C])
  for (const words of ['stall=0', 'stall=241']) {
    expect([words, String((await ateA($, `arm todo-ops/RUN/LEDGER.md ${words}`)).text).startsWith('Usage: /ate arm <ledger path> ')]).toEqual([words, true])
  }
  expect(w.store.get(`loop:${ROOT}`)).toBe(undefined)
})

test('PUB P22: 71 stall=5 and stall=240 are taken: /ate run reads them, and an arm with them is armed with those minutes', async ($, on) => {
  expect([L.runWords('RUN stall=5')?.stallMinutes, L.runWords('RUN stall=240')?.stallMinutes]).toEqual([5, 240])
  const w = world(on, threeC())
  await armC($, w, ' stall=240')
  const first = [loopB(w).armed, loopB(w).stallMinutes]
  await ateA($, 'disarm')
  w.store.delete(`loop:${ROOT}`)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md stall=5')
  await w.clock.settle()
  expect([first, loopB(w).armed, loopB(w).stallMinutes]).toEqual([[true, 240], true, 5])
})

// ---- B-1: the nothing-runnable halt writes the claim's own lines, then its passed line ----

test("PUB P22: B-1 a claim whose pass leaves nothing runnable writes the claim's own lines, then passed, then the halt, once each", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 2', 'none'), block(2, 'phase 1', 'none')]))
  await armC($, w)
  const count = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').length
  await endsA($, w, 'Phase 0 done.\n🟢 COMPLETION STOP')
  const lines = (w.files[EVENTS] ?? '').split('\n').filter(l => l !== '').slice(count).map(l => JSON.parse(l) as Record<string, unknown>)
  const named = lines.filter(l => l.event === 'claim-mismatch' || l.event === 'passed' || l.event === 'decision').map(l => [l.event, l.kind ?? null])
  expect([loopB(w).halted, named]).toEqual([
    'nothing runnable: phases 1, 2 wait on phases that are not done',
    [['claim-mismatch', null], ['decision', 'claim'], ['passed', null], ['decision', 'halt']],
  ])
})

// ---- Phase 22, slice Cb (research/carried-items.md rows C-1 to C-3): the same two defects in places L1-1's and 41's rows
// did not name ----

// ---- C-1: the held wait's refresh whose record cannot be written halts naming the record ----

test("PUB P22: C-1 a held wait's refresh whose record cannot be written halts naming the record, never dropped", async ($, on) => {
  // A 🔵 on phase 0, which phases 1 and 2 wait on: the run waits on the operator. Past the budget, a ⏳ is the wait's
  // refresh (`haltedTurn`), git scripted so the compaction-cycle guard's record goes with it: that is the write refused.
  const { w, refuse } = refusingC(on, threeC())
  gitC(w)
  await armC($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
  const waiting = loopB(w).waiting ?? null
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const [kicks, compacts, toasts] = [kicksB(w), w.seen.compacts.length, w.seen.toasts.filter(haltToast).length]
  refuse.on = true
  await endsA($, w, "Nothing else to do without the region.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  await settleC(w, 5000)
  refuse.on = false
  const stranded = strandedC(w, kicks, compacts)
  stranded[3] = w.seen.toasts.filter(haltToast).length - toasts
  expect([typeof waiting, stranded, loopB(w).waiting ?? null]).toEqual(['string', STRANDED_C, null])
})

// ---- C-2: a ⏸️ or 🛑 that ends a main turn during the checker's usage wait is decided ----

// Phase 0's checker (`claimedC`) ends on an API error with no reset: its claim waits an API error's first wait, 60 s
// (`checkerErred`, C32), its checker due at the wait's end. The kit's spawns are held, so a spawn is read by its count.
const usageWaitC = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const { w, id } = await claimedC($, on)
  await $.turn.complete(turn('', { agentId: id, turnId: `${id}t`, reason: 'error' }))
  await settleC(w)
  return w
}
const waitOfC = (w: World) => [loopB(w).usage?.checker ?? null, loopB(w).checkerDue ?? null, loopB(w).pending ?? null]
const WAIT_C = [{ index: 0, retried: false }, true, null]
const typedC = async (w: World, $: Engine, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
}

test("PUB P22: C-2 a ⏸️ that ends a main turn during the checker's usage wait halts with the approval gate; its checker goes once the gate is answered, and its PASS is read", { timeoutMs: 30_000 }, async ($, on) => {
  const w = await usageWaitC($, on)
  const before = waitOfC(w)
  const [kicks, spawns] = [kicksB(w), w.seen.spawns.length]
  await endsA($, w, 'May I add a package?\n⏸️ APPROVAL STOP')
  const halt = [loopB(w).halted, loopB(w).gate, waitOfC(w), w.seen.toasts.filter(haltToast).length, kicksB(w) - kicks]
  // The wait ends at the halt: no checker goes at a halt, and the wait stands for the gate's answer.
  await settleC(w, 2 * 60_000)
  const atHalt = [w.seen.spawns.length - spawns, waitOfC(w), linesA(w, 'rate-limit-resume-skipped').map(l => l.halted ?? null)]
  await typedC(w, $, 'approve')
  await settleC(w, 60_000)
  const resumed = [loopB(w).halted, w.seen.spawns.length - spawns, linesA(w, 'checker-error-resume').map(l => [l.index, l.retried])]
  await replyC($, w, tookC(w), 'All checks pass.\nVERDICT: PASS')
  expect([before, halt, atHalt, resumed, rowB(w, 0).status, linesA(w, 'passed').map(l => [l.phase, l.next])]).toEqual([
    WAIT_C, ['approval requested', 'approval', WAIT_C, 1, 0], [0, WAIT_C, ['approval requested']], [null, 1, [[0, false]]], 'done', [[0, 1]],
  ])
})

test("PUB P22: C-2 a 🛑 that ends a main turn during the checker's usage wait halts blocked; a typed resume starts its checker in place of a kick, and its PASS is read", { timeoutMs: 30_000 }, async ($, on) => {
  const w = await usageWaitC($, on)
  const [kicks, spawns] = [kicksB(w), w.seen.spawns.length]
  await endsA($, w, 'The tests cannot run here.\n🛑 BLOCKED STOP')
  const halt = [loopB(w).halted, loopB(w).lastBanner, waitOfC(w), w.seen.toasts.filter(haltToast).length, kicksB(w) - kicks]
  await settleC(w, 2 * 60_000)
  const atHalt = [w.seen.spawns.length - spawns, waitOfC(w)]
  const [submits, skills] = [w.seen.submits.length, w.seen.skills.length]
  await typedC(w, $, 'resume')
  await settleC(w)
  // The typed `resume` goes on as typed (the kit's submit hook sees it), and no kick is sent.
  const resumed = [loopB(w).halted, w.seen.spawns.length - spawns, linesA(w, 'checker-error-resume').map(l => [l.index, l.retried]),
    linesA(w, 'clear-kick').length, [...w.seen.submits.slice(submits), ...w.seen.skills.slice(skills)]]
  await replyC($, w, tookC(w), 'All checks pass.\nVERDICT: PASS')
  expect([halt, atHalt, resumed, rowB(w, 0).status, linesA(w, 'passed').map(l => [l.phase, l.next])]).toEqual([
    ['blocked', '🛑 BLOCKED STOP', WAIT_C, 1, 0], [0, WAIT_C], [null, 1, [[0, false]], 0, ['resume']], 'done', [[0, 1]],
  ])
})
