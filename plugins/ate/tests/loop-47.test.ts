// Phase 22, slice D (research/carried-items.md rows 73 with L1-3 and 56, L1-4 with 28, 12, 36, 50 with 51, 19, Cb-4): a
// kick the no-stacking bar skips is owed to the barring turn's end, an owed send outlives a pending kick, and a second
// owed send says it replaced the first (73, L1-3, 56); at notify `gates` a halt the run reached by itself is shown, a
// pause asked for is not (L1-4); the unsolicited toasts go through the notification level (12); no `effort` line for
// the turn a run was armed in (36); the claim's and setup's git reads take no optional lock and read a cut list as
// failed (50, 51); a failed writing act of ATE's tool past its first read says the change may have been made (19); the
// minute's sweep that retries a wait's reopen whose record stays unwritable halts naming the record (Cb-4). Each test's
// name carries its item's id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import {
  test, world, ROOT, START, filesB, block, ateA, armA, endsA, linesA, loopB, kicksB, turn, step, beforeAA, bandC, callAA,
  untilAE1, heldQ, RECORD_B, haltToast, waitsAD2,
} from './kit'
import { setupRefusals } from '../hooks/setup'
import * as fail from '../hooks/fail'
import type { HookFailure } from 'claude-code'

type World = ReturnType<typeof world>
const settleD = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
const twoD = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
// Every prompt ATE sent: the phase skill's runs and the plain prompts.
const sentD = (w: World) => [...w.seen.skills, ...w.seen.submits]
const startD = ($: Engine, id: string, text: string) => $.turn.start({ text, turnId: id })
const endD = async ($: Engine, w: World, id: string, answer: string) => {
  await $.turn.complete(turn(answer, { turnId: id }))
  await settleD(w)
}
const owedLines = (w: World, event: string) => linesA(w, event).map(l => [l.why, l.barred ?? l.changed ?? l.was ?? null])

// ---- 73, L1-3, 56: the owed-send slot ----

// A run of three phases whose skill kick after phase 0's PASS the host refused (C78): an Escape cancels the compaction
// and the skill run after it throws, so the kick is kept due on the stored run (`keptKick`), as loop-44's `keptH`.
const keptD = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const host = { refusing: false, refused: [] as string[] }
  const w = world(beforeAA(on, 'command.run', e => {
    if (!host.refusing || e.command !== 'ate:ate-phase') return
    host.refused.push(String(e.args))
    throw new Error('the session was stopped and nobody has sent input since')
  }), filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')]))
  await armA($, w)
  w.ctl.compactSkip = 'Compaction canceled.'
  host.refusing = true
  await $.turn.complete(turn('Phase 0 is done.\n🟡 COMPACTION STOP'))
  await settleD(w)
  host.refusing = false
  return { w, host }
}

test('PUB P22: 73 a kept kick the bar skips is owed to the barring turn, and sent at its end where the run has not moved', { timeoutMs: 30_000 }, async ($, on) => {
  const { w, host } = await keptD($, on)
  const kicks = kicksB(w)
  // The operator's message ends with no banner: the kept kick is due 500 ms on. Before then, a main turn starts (the
  // operator's next message), and runs when the kick is due: it is skipped, and owed to that turn's end.
  await startD($, 'm1', 'Go on.')
  await w.clock.settle()
  await $.turn.complete(turn('Going on.', { turnId: 'm1' }))
  await untilAE1(() => loopB(w).keptKick === undefined)
  await startD($, 'm2', 'And check the header too.')
  await settleD(w)
  const during = [kicksB(w) - kicks, linesA(w, 'message-rekick-skipped').map(l => [l.kept, l.barred ?? null]), owedLines(w, 'send-owed')]
  // That turn ends with nothing that moves the run: the kept kick goes there, once.
  const skills = w.seen.skills.length
  await endD($, w, 'm2', 'The header is fine.')
  await settleD(w, 60_000)
  expect([during, kicksB(w) - kicks, w.seen.skills.slice(skills).filter(args => args === host.refused[0]).length, owedLines(w, 'send-owed-sent')])
    .toEqual([[0, [[true, 'turn-running']], [['kept', 'turn-running']]], 1, 1, [['kept', null]]])
})

const REFRESH_D = "⏳ HANDS OFF STOP — context refresh (ATE's budget)"
const WAIT_D = 'The run waits on the operator for BL-1: work on what does not need them, then end your turn with 🔵 HANDOFF STOP naming them.'

test("PUB P22: 73 the refresh's kick while the run waits, skipped by a running turn, is owed to that turn and sent at its end where the run has not moved", { timeoutMs: 30_000 }, async ($, on) => {
  // As loop-44's row 8: one phase parked on BL-1, the run waits; past the budget, a refresh; a main turn starts while
  // the run's record is read after the compaction, so the wait's kick is due while that turn runs.
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const before = sentD(w).length
  let open = () => {}
  w.ctl.compactGate = new Promise<void>(resolve => { open = resolve })
  await $.turn.complete(turn(`Nothing else to do without the region.\n${REFRESH_D}`))
  await w.clock.advance(1000)
  let release = () => {}
  const released = new Promise<void>(resolve => { release = resolve })
  const hold = { path: RECORD_B, held: false, released, release: () => release() }
  w.ctl.hold = hold
  w.ctl.compactGate = null
  open()
  await heldQ(hold)
  await startD($, 'm2', 'Use eu.')
  hold.release()
  w.ctl.hold = null
  await settleD(w)
  const during = [sentD(w).length - before, linesA(w, 'rekick-skipped').map(l => l.why), owedLines(w, 'send-owed')]
  // The turn ends inside the budget with nothing that moves the run: the wait's kick goes there, once.
  w.ctl.contextTokens = 10_000
  await endD($, w, 'm2', 'Noted.')
  await settleD(w, 60_000)
  const kicks = sentD(w).slice(before)
  expect([during, kicks.length, kicks.at(-1)?.includes(WAIT_D), owedLines(w, 'send-owed-sent')])
    .toEqual([[0, ['turn-running'], [['wait-kick', 'turn-running']]], 1, true, [['wait-kick', null]]])
})

const ANSWER_D = (n: number) => `APPROVED by the operator (a typed reply in the terminal, ${n}). Proceed. Continue without asking.`

test("PUB P22: L1-3 an owed send whose turn's end finds a kick pending stays owed, and goes at the end of the turn that takes that kick", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Hold on.' })).startsWith('paused: the run is halted')).toBe(true)
  await startD($, 'm1', `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`)
  // Clear halt pressed while that turn runs: its kick is owed to the turn's end.
  const ui = await bandC($)
  await ui.press({ key: 'resume' })
  await settleD(w)
  await ui.unmount()
  // A held answer step the minute meets with the turn running: owed to the same end.
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStep: { kind: 'answer', text: ANSWER_D(1) } }))
  await settleD(w, 61_000)
  const sent = sentD(w).length
  // That end sends the clear's kick first, so a kick is pending when the owed send is read.
  await endD($, w, 'm1', 'Here it is.\n⏳ HANDS OFF STOP — waiting on ATE')
  const atEnd = [sentD(w).length - sent, owedLines(w, 'send-owed-kept'), owedLines(w, 'send-owed-skipped')]
  // The turn that takes the clear's kick ends with nothing that moves the run: the owed answer goes there, once.
  await startD($, 'm2', `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`)
  await endD($, w, 'm2', 'Building phase 0.\n⏳ HANDS OFF STOP — awaiting the builder')
  expect([atEnd, sentD(w).length - sent, sentD(w).at(-1), owedLines(w, 'send-owed-sent')])
    .toEqual([[1, [['answer', 'kick-pending']], []], 2, ANSWER_D(1), [['answer', null]]])
})

test('PUB P22: 56 a second owed send in one turn replaces the first with one send-owed-replaced line naming the first', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  await startD($, 'm1', `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`)
  const sent = sentD(w).length
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStep: { kind: 'answer', text: ANSWER_D(1) } }))
  await settleD(w, 61_000)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStep: { kind: 'answer', text: ANSWER_D(2) } }))
  await settleD(w, 61_000)
  const during = [sentD(w).length - sent, owedLines(w, 'send-owed'), owedLines(w, 'send-owed-replaced')]
  await endD($, w, 'm1', 'Here it is.\n⏳ HANDS OFF STOP — waiting on ATE')
  expect([during, sentD(w).length - sent, sentD(w).at(-1)])
    .toEqual([[0, [['answer', 'turn-running'], ['answer', 'turn-running']], [['answer', 'answer']]], 1, ANSWER_D(2)])
})

// ---- L1-4: at notify gates, a halt the run reached by itself is shown; a pause asked for is not ----

const LOCAL_D = `${ROOT}/.ate/config.local.json`
const machineD = (fields: Record<string, unknown>) => `${JSON.stringify({ schema: 1, ...fields }, null, 2)}\n`
const threeD = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const suppressedD = (w: World) => linesA(w, 'notice-suppressed').map(l => [l.kind, l.via])
const popupsD = (w: World) => linesA(w, 'popup-sent').map(l => l.kind)
const typedD = async ($: Engine, w: World, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await settleD(w)
}
// Office hours by the machine's own clock, as loop-36's `worldB`: local noon on the world's first day, the window from 10
// minutes before to 50 after, its start's pop-up already sent; so a pop-up goes at once.
const NOON_Z_D = Date.parse('2026-10-01T12:00:00Z')
const localMinD = (ms: number) => new Date(ms).getHours() * 60 + new Date(ms).getMinutes()
const T0_D = NOON_Z_D + ((((12 * 60 - localMinD(NOON_Z_D)) % 1440) + 1440) % 1440) * 60_000
const hhmmD = (minutes: number) => {
  const at = new Date(T0_D + minutes * 60_000)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
const worldD = async (on: Parameters<typeof world>[0], files: Record<string, string>) => {
  const w = world(on, files, undefined, {
    hours: { schema: 1, start: hhmmD(-10), end: hhmmD(50), days: 'daily', setAt: new Date(T0_D - 2 * 86_400_000).toISOString(), setBy: 'sess-1', via: 'a typed command in the terminal' },
    popup: { schema: 1, nextStartAt: null, lastWindow: { startAt: T0_D - 600_000, by: 'sess-0', at: new Date(T0_D).toISOString(), sent: true } },
  })
  await w.clock.set(T0_D)
  return w
}

test('PUB P22: L1-4 at notify gates a 🛑 halt the run reached shows its toast and its block pop-up; a pause after this phase and a continue until halt stay quiet', { timeoutMs: 30_000 }, async ($, on) => {
  const w = await worldD(on, { ...threeD(), [LOCAL_D]: machineD({ notify: 'gates' }) })
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  const paused = (from: number) => w.seen.toasts.slice(from).filter(text => text.startsWith('⏸️'))
  // Pause after this phase, asked for: the run halts at phase 0's close, quietly.
  await callAA($, { action: 'pause-after' })
  let toasts = w.seen.toasts.length
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const after = [loopB(w).haltBy, paused(toasts).length, w.seen.toasts.slice(toasts).filter(haltToast).length, popupsD(w), suppressedD(w)]
  // Continue until phase 1, asked for: the run halts at phase 1's close, quietly.
  await typedD($, w, 'resume')
  await callAA($, { action: 'set', setting: 'until', value: 'phase 1' })
  toasts = w.seen.toasts.length
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const until = [loopB(w).halted, paused(toasts).length, w.seen.toasts.slice(toasts).filter(haltToast).length, popupsD(w), suppressedD(w).slice(2)]
  // A 🛑 the session ended on: the run halts by itself, and its toast and its block pop-up go.
  await typedD($, w, 'resume')
  toasts = w.seen.toasts.length
  await endsA($, w, 'Cannot go on.\n🛑 BLOCKED STOP')
  expect([after, until, w.seen.toasts.slice(toasts).filter(text => text.startsWith('🛑')).length, popupsD(w), suppressedD(w).slice(4)]).toEqual([
    ['pause', 0, 0, [], [['pause', 'toast'], ['pause', 'popup']]],
    ['until reached: phase 1', 0, 0, [], [['pause', 'toast'], ['pause', 'popup']]],
    1, ['block'], [],
  ])
})

// ---- 12: the unsolicited toasts go through the notification level ----

const MEMORY_D = 'C:/profiles/lab/projects/C--toy/memory'
const PLAN_D = `${ROOT}/TODO_RUN.md`

test('PUB P22: 12 at notify none the memory note and the plan read at a resume show no toast and write notice-suppressed lines of their kinds', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, { ...twoD(), [LOCAL_D]: machineD({ notify: 'none' }), [`${MEMORY_D}/MEMORY.md`]: '- [a](a.md)\n', [`${MEMORY_D}/a.md`]: 'a\n' })
  w.ctl.env.CLAUDE_CONFIG_DIR = 'C:/profiles/lab'
  await armA($, w)
  // The agent's shell changes a note: the memory folder's change is found at the next turn's end.
  w.files[`${MEMORY_D}/a.md`] = 'a, changed\n'
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const memory = [linesA(w, 'memory-changed').length, w.seen.toasts.filter(text => text.includes("Claude's memory folder changed")).length]
  // A pause, the plan gains a phase, and the resume reads it.
  await callAA($, { action: 'pause', words: 'hold on, the plan changes' })
  w.files[PLAN_D] = `${w.files[PLAN_D]}\n${block(2, 'none', 'none')}`
  await $.prompt.submit({ text: 'Yes, go on.', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  await callAA($, { action: 'resume', words: 'Yes, go on.' })
  await settleD(w)
  const read = [linesA(w, 'plan-taken').length, w.seen.toasts.filter(text => text.startsWith('ATE: the run read the plan as it went on')).length]
  expect([memory, read, linesA(w, 'notice-suppressed').map(l => l.kind).filter(kind => kind === 'memory-changed' || kind === 'plan-read')])
    .toEqual([[1, 0], [1, 0], ['memory-changed', 'plan-read']])
})

// ---- 36: no effort line for the turn the run was armed in ----

test('PUB P22: 36 a run armed inside a main turn writes no effort line for that turn, and one for the next turn', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, { ...twoD(), [LOCAL_D]: machineD({ effort: 'xhigh' }) })
  await $.session.start(START)
  await startD($, 'm1', 'Arm the run.')
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await step($, 'opus', 'm1', undefined, 'high')
  await step($, 'opus', 'm1', undefined, 'high')
  const arming = [loopB(w).armed, linesA(w, 'effort').length]
  await $.turn.complete(turn('Armed.', { turnId: 'm1' }))
  await settleD(w)
  await step($, 'opus', 'm2', undefined, 'high')
  expect([arming, linesA(w, 'effort').map(l => l.effort)]).toEqual([[true, 0], ['xhigh']])
})

// ---- 50, 51: the claim's and setup's git reads ----

const claimD = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
// A repository at the root with a clean tree, as setup's facts and the claim's check read it.
const gitD = (w: World) => {
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` },
    'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'diff --quiet --ignore-submodules=none HEAD --': { exitCode: 0 },
    'diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --': { stdout: '' },
    'ls-files -z --others --exclude-standard': { stdout: '' },
  }
}
const READS_D = ['rev-parse --show-toplevel', 'rev-parse --verify HEAD', 'config user.name', 'config user.email', 'diff --quiet', 'diff --name-only -z', 'ls-files -z --others']
// The git reads since `from` that setup's facts or the claim's check make: each as [whether it takes no optional lock, its words].
const readsD = (w: World, from: number) => w.seen.runs.slice(from).filter(argv => argv[0] === 'git').map(argv => {
  const flagged = argv[3] === '--no-optional-locks'
  return [flagged, argv.slice(flagged ? 4 : 3).join(' ')] as [boolean, string]
}).filter(([, words]) => READS_D.some(read => words.startsWith(read)))

test("PUB P22: 50 setup's facts and the claim's uncommitted check read git with --no-optional-locks, every read", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  gitD(w)
  await $.session.start(START)
  let from = w.seen.runs.length
  await ateA($, 'setup')
  const setup = readsD(w, from)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  from = w.seen.runs.length
  const said = await claimD($, 'c1')
  const claim = readsD(w, from)
  expect([setup.filter(([flagged]) => !flagged), setup.some(([, words]) => words === 'config user.email'), claim.filter(([flagged]) => !flagged),
    claim.some(([, words]) => words.startsWith('ls-files -z --others')), said.startsWith('ATE took the claim on phase ')]).toEqual([[], true, [], true, true])
})

test('PUB P22: 51 a cut listing is a failed read: the claim is taken as it is with one claim-unchecked line naming the cut, and setup says the list is cut', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  gitD(w)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: 'a.md\0b.md\0c', cut: true }
  const said = await claimD($, 'c1')
  const ok = { exitCode: 0, stdout: '', stderr: '' }
  const facts = {
    armed: false, repo: true, toplevel: ok, head: ok, diff: ok, names: null, others: { ...ok, stdout: 'a.md\0b.md\0c', cut: true as const },
    userName: { ...ok, stdout: 'The Operator\n' }, userEmail: { ...ok, stdout: 'the-operators-address\n' }, node: true, pending: [],
  }
  expect([said.startsWith('ATE took the claim on phase '), linesA(w, 'claim-unchecked').map(l => l.why), setupRefusals(facts)])
    .toEqual([true, ['git ls-files failed: the list is cut'], { why: 'dirty', text: 'the tree has changes you have not committed: a.md, b.md, c (the list is cut); commit or stash them' }])
})

// ---- 19: a failed writing act of ATE's tool past its first read says the change may have been made ----

const MAY_D = '; the change may have been made: look at the band before calling again'
test("PUB P22: 19 a pause after this phase through ATE's tool that throws after the hold is written says the change may have been made; so does a failure of pause-after-off, hide-band or show-band", async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  w.ctl.storeDown = key => key.startsWith('loop:') && (loopB(w).pauseAfter ?? null) !== null
  const said = await callAA($, { action: 'pause-after' })
  w.ctl.storeDown = false
  const fault: HookFailure = { kind: 'throw', message: 'EIO: a test fault', budget: 1000 }
  const next = Object.assign((_e?: unknown) => ({ result: 'ran' }), { called: false, error: fault }) as never
  const failed = (action: string) => String((fail.changeFailed(() => undefined, { action }, next, true) as { deny?: unknown }).deny)
  expect([loopB(w).pauseAfter, said.includes(MAY_D), ['pause-after', 'pause-after-off', 'hide-band', 'show-band'].filter(action => !failed(action).includes(MAY_D))])
    .toEqual([0, true, []])
})

// ---- Cb-4: the minute's sweep that retries a wait's reopen whose record stays unwritable halts naming the record ----

const UNWRITTEN_D = "the run's record could not be written"

test("PUB P22: Cb-4 a wait answered while the run's record cannot be written stands; the minute's sweep that tries its reopen again with the record still unwritable halts naming the record, once", { timeoutMs: 30_000 }, async ($, on) => {
  // While on, the first write of the run's record lands (the answer's unpark of phase 0) and every later one is refused.
  const refuse = { on: false, landed: 0 }
  const w = world(beforeAA(on, 'fs.write', e => {
    if (refuse.on && /[\\/]run[\\/][^\\/]+\.json$/.test(String(e.path)) && refuse.landed++ > 0) throw new Error('EIO: the record write is refused')
  }), twoD())
  await waitsAD2($, w)
  await settleD(w, 10_000)
  const kicks = kicksB(w)
  refuse.on = true
  // The operator's message answers BL-1, the item the run waits on, and goes on as typed: the reopen cannot write the
  // record, so the wait stands.
  await typedD($, w, 'deep blue')
  const answered = [loopB(w).halted ?? null, typeof loopB(w).waiting === 'string', linesA(w, 'record-unwritten').length]
  const toasts = w.seen.toasts.length
  // The minute's sweep tries the reopen again, the record still unwritable: the run halts naming the record.
  await settleD(w, 60_000)
  const swept = [String(loopB(w).halted ?? '').startsWith(UNWRITTEN_D), loopB(w).armed, linesA(w, 'record-unwritten').length,
    w.seen.toasts.slice(toasts).filter(haltToast).length]
  // The minute after: the halted run is not swept again.
  await settleD(w, 60_000)
  expect([answered, swept, linesA(w, 'record-unwritten').length, kicksB(w) - kicks, linesA(w, 'sweep-failed').length]).toEqual([[null, true, 1], [true, true, 2, 1], 2, 1, 0])
})
