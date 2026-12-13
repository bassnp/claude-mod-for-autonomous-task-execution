// Phase 17, slice F (the run's life): two windows, a stored run going on by itself, the plan page's marks, the `verify`
// act and the hook's side of the phase skill's §5.
import { expect, test as kitTest } from 'claude-code/testing'
import {
  test, world, START, ROOT, LEDGER, ledgerAt, linesA, loopB, kicksB, filesA, armA, endsA, reloadsLoseTimers, filesB, block, CATEGORIES_D, RECORD_B, recordA, phaseA,
  BACKLOG, backlogE, RUN_LEDGER, bandC, USAGE_FIVE, HALTED_B, RUN_DIR, ateA, callAA, rowB, raiseA, itemB, boxE, beforeAA, enterT, LAYOUT_D,
} from './kit'
import type { Engine } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { ClassicHooks } from './kit'
import { freshState } from '../hooks/loop'
import { judgedRow } from '../hooks/setup'

const NOW_F = Date.parse('2026-10-01T12:00:00Z')
// A run whose holder went quiet two minutes ago, its lease marked.
const lapsedF = (extra: Record<string, unknown> = {}) => ({
  [`loop:${ROOT}`]: { ...freshState(LEDGER, 2), owner: 'dead-sess', mark: 'dead-mark', beat: NOW_F - 120_000, rekicks: 1, ...extra },
})
// Another window's take written over the run: its own session id and mark, its beat now.
const otherTookF = (w: ReturnType<typeof world>) =>
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'sess-2', mark: 'other-mark', beat: NOW_F }))
// A run with a plan, its record and its backlog, as `loop-3.test.ts`'s S13m builds them (its `filesS13m`, `storedS13m`):
// phase 0 done, phase 1 as given, phase 2 pending; the stored run's holder by its id, the old process's mark and its beat.
const filesF = (one: Record<string, unknown>, items: Record<string, unknown>[] = []) => ({
  ...filesB([block(0, 'none', 'none', CATEGORIES_D), block(1, 'none', 'none'), block(2, 'none', 'none')]),
  [RECORD_B]: `${JSON.stringify(recordA([phaseA(0, 'done', []), one, phaseA(2, 'pending', [])]), null, 2)}\n`,
  [BACKLOG]: backlogE('RUN', items),
})
const storedF = (owner: string, beat: number, more: Record<string, unknown> = {}) =>
  ({ [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1, false), owner, mark: 'first-process', beat, epoch: 1, run: 'RUN', ...more } })
// The band as this session draws it: the status line's holder words and whether the press `[ Take the run here ]` is drawn.
const holderF = async ($: Engine, w: ReturnType<typeof world>) => {
  const ui = await bandC($)
  const take = (await ui.findAll({ type: 'Button' })).some(button => button.key === 'take')
  await ui.unmount()
  return [String(w.seen.status.at(-1)).split(' · ').filter(part => part.startsWith('held by')).map(part => part.split(',')[0]), take]
}

// §1, two windows (code map §2.5; slice F2's `## For F`; DECISIONS 679). Both windows see the run lapsed and both write
// their take; the later write stands. Each reads the run again before its take's kick or checker, and only the one whose
// take stands goes on. A kick checks the lease too (`holdsLease`, as `unlockKick` does): a process that is not the stored
// run's holder never kicks, while the holder's own process kicks on a lapsed beat.
test("PUB P17: F two windows: the take whose write stands kicks once, and logs no take-lost line", async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(2, 1) }, undefined, lapsedF())
  await $.session.start(START)
  await w.clock.advance(3500)
  expect([kicksB(w), loopB(w).owner, linesA(w, 'resume-after-restart').length, linesA(w, 'take-lost').length]).toEqual([1, 'sess-1', 1, 0])
})

// The other window's take lands after this one's write and before its ballot is read (the take's timers read it first).
test("PUB P17: F two windows: the loser of a take's ballot kicks nothing, logs take-lost, writes nothing of its take, and its band reads the run as the other window's", async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('dead-sess', NOW_F - 120_000))
  await $.session.start(START)
  otherTookF(w)
  await w.clock.advance(3500)
  expect([kicksB(w), loopB(w).owner, loopB(w).mark, linesA(w, 'take-lost').map(l => l.why), linesA(w, 'resume-after-restart').length, w.seen.spawns.length,
    await holderF($, w)]).toEqual([0, 'sess-2', 'other-mark', ['another-owner'], 0, 0, [['held by sess-2'], true]])
})

test("PUB P17: F two windows: a kick whose lease moved to another window since its take sends nothing", async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(2, 1) }, undefined, lapsedF())
  await $.session.start(START)
  await w.clock.advance(1000)
  // Past the ballot and before the take's kick: another window takes the lease.
  otherTookF(w)
  await w.clock.advance(3000)
  expect([kicksB(w), loopB(w).owner, linesA(w, 'resume-skipped').length]).toEqual([0, 'sess-2', 1])
})

// The ballot is never read before its own drawn wait (DECISIONS 683 (3)): a timer due sooner (an Escape's wake already
// due) waits for it, so another window's take written within the wait wins, and this take writes nothing of its own.
test('PUB P17: F two windows: a take whose wake is due at once reads its ballot only after its wait, and a take overwritten within it writes nothing of its own', async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('dead-sess', NOW_F - 120_000, { wake: { at: NOW_F - 1000, minutes: 20, turns: 0, escape: true } }))
  await $.session.start(START)
  await w.clock.advance(10)
  otherTookF(w)
  await w.clock.advance(3500)
  expect([loopB(w).owner, loopB(w).mark, linesA(w, 'take-lost').length, linesA(w, 'resume-after-restart').length, kicksB(w), w.seen.spawns.length])
    .toEqual(['sess-2', 'other-mark', 1, 0, 0, 0])
})

// A ballot whose read of the run fails judges nothing (DECISIONS 681 (3)): the take's write landed, so the take goes on,
// and the kick's own check reads the run again. C35's world (`loop-3.test.ts`'s `PUB P14: C35 a press whose take line
// throws …`), with the refusal on the ballot's own read: the first read of the run after the take's write.
test('PUB P17: F two windows: a take whose ballot read fails still goes on, its kick once', async ($, on) => {
  const wake = { at: NOW_F + 10 * 60_000, minutes: 20, turns: 0 }
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('sess-1', NOW_F - 5000, { wake }))
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await w.clock.settle()
  let refused = 0
  const ui = await bandC($)
  await Promise.resolve(ui.press({ key: 'take' })).catch(() => undefined)
  await ui.unmount()
  w.ctl.storeDown = (key: string) => key === `loop:${ROOT}` && loopB(w).owner === 'sess-2' && refused++ === 0
  await w.clock.advance(3500)
  w.ctl.storeDown = false
  const pressed = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('(the press [ Take the run here ]: this session took the run over)'))
  expect([refused > 0, loopB(w).owner, linesA(w, 'take-lost').length, linesA(w, 'take-pressed').length, kicksB(w), pressed.length]).toEqual([true, 'sess-2', 0, 1, 1, 1])
})

// A taken row as the stored setup record holds it (`judgedRow`'s own contract; DECISIONS 681 (4)): its reason on one line
// and redacted, the second layer under the record's own redaction (`redactRecord`).
test("PUB P17: F judgedRow: a taken row's reason is on one line and redacted", async () => {
  const row = judgedRow({ path: 'notes/keys.md', action: 'remove', reason: '  holds a key\n\n  AKIAABCDEFGHIJKLMNOP   in plain text ', lines: undefined }, 'abc')
  expect([row.reason, row.action, row.path]).toEqual(['holds a key [REDACTED] in plain text', 'remove', 'notes/keys.md'])
})

// A halted run keeps its halt as the lease moves (the brief's §1): only the lease moves, to the session that pressed
// `[ Take the run here ]` while its holder beats, or to a new session at its start where the holder went quiet; nothing
// is kicked. (A ⏸️'s is `loop-3.test.ts`'s `PUB P13: a press at an approval stop …`.)
const haltF = { halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP' }
test("PUB P17: F two windows: a halted run keeps its halt as a press moves its lease, and nothing is kicked", async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('sess-1', NOW_F - 5000, haltF))
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await w.clock.settle()
  const ui = await bandC($)
  await ui.press({ key: 'take' })
  await ui.unmount()
  await w.clock.advance(3500)
  expect([loopB(w).owner, loopB(w).mark === 'first-process', loopB(w).halted, kicksB(w), linesA(w, 'take-pressed').length]).toEqual(['sess-2', false, HALTED_B, 0, 1])
})
// A start takes no halted run (`mayTakeOver`), even where its holder went quiet: the halt and its holder stay, nothing is
// kicked, and the halt is answered here by its own buttons (a Clear halt there takes the run, CORE T3).
test("PUB P17: F two windows: a halted run whose holder went quiet keeps its halt and its holder at a new session's start, and nothing is kicked", async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('dead-sess', NOW_F - 120_000, haltF))
  await $.session.start(START)
  await w.clock.advance(3500)
  expect([loopB(w).owner, loopB(w).halted, kicksB(w), linesA(w, 'resume-after-restart').length]).toEqual(['dead-sess', HALTED_B, 0, 0])
})

// §2, resume by itself (code map §2.4; DECISIONS 558, 544, 668). A new session in bypass mode that finds the stored run
// lapsed takes it and kicks, with no command. One not in bypass mode keeps the run armed and holds nothing of it: where
// the mode is not known at the take, its kick's own prompt hook blocks that kick and hands the lease back, lapsed; where
// a classic hook saw the mode first, the take takes nothing. Either way it says the restart line, with this
// conversation's id, once.
const promptF = ($: Engine, prompt: string, mode: string) =>
  ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt, permission_mode: mode }) as Promise<{ block?: string }>
const RESTART_F = (mode: string) =>
  `ATE: this session is in ${mode} mode, not bypass, so the run waits here, armed. To go on, restart this conversation in bypass mode: claude --dangerously-skip-permissions --resume sess-1`
test('PUB P17: F resume by itself: a new session in bypass mode takes the lapsed run and kicks, and its kick goes on', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(2, 1) }, undefined, lapsedF())
  await $.session.start(START)
  await w.clock.advance(3500)
  const answer = await promptF($, w.seen.submits.at(-1) ?? '', 'bypassPermissions')
  await w.clock.advance(60_000)
  expect([kicksB(w), answer.block ?? null, loopB(w).armed, loopB(w).owner, loopB(w).beat > 0, linesA(w, 'resume-held').length]).toEqual([1, null, true, 'sess-1', true, 0])
})
test("PUB P17: F resume by itself: outside bypass mode the take's kick is blocked, the run stays armed, its lease goes back lapsed, and the restart line with the session id is said once", async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(2, 1) }, undefined, lapsedF())
  await $.session.start(START)
  await w.clock.advance(3500)
  const answer = await promptF($, w.seen.submits.at(-1) ?? '', 'default')
  await w.clock.advance(3 * 60_000)
  expect([kicksB(w), answer.block, loopB(w).armed, loopB(w).owner, loopB(w).mark, loopB(w).beat, linesA(w, 'resume-held').map(l => l.mode),
    w.seen.toasts.filter(t => t === RESTART_F('default')).length]).toEqual([1, RESTART_F('default'), true, 'dead-sess', 'dead-mark', 0, ['default'], 1])
})
test('PUB P17: F resume by itself: a session a classic hook saw outside bypass mode takes nothing when the run lapses, kicks nothing, and says the restart line once', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(2, 1) }, undefined, lapsedF({ beat: NOW_F - 5000 }))
  await $.session.start(START)
  await promptF($, 'hello', 'acceptEdits')
  await w.clock.advance(4 * 60_000)
  expect([kicksB(w), loopB(w).armed, loopB(w).owner, linesA(w, 'resume-held').map(l => l.mode), w.seen.toasts.filter(t => t === RESTART_F('acceptEdits')).length])
    .toEqual([0, true, 'dead-sess', ['acceptEdits'], 1])
})

// §3, the page's marks (code map §3.4; slice B's line 71; DECISIONS 550). At every write of the run's record, the plan
// page in the ledger's folder gets the record's status block between its markers, where the page was read and the block
// changed; the next kick's args line then carries `page: stale`. A page with no markers is one `page-skipped` line, and
// nothing halts.
const PAGE_F = `${RUN_DIR}/plan.html`
const pageF = (inner: string) => `<html><body>\n<h1>RUN</h1>\n${inner}\n</body></html>\n`
const MARKED_F = pageF('<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->')
test("PUB P17: F the page's marks: a phase pass rewrites the page's block, and the kick after it carries page: stale", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_F]: MARKED_F })
  await armA($, w)
  await endsA($, w, 'Phase 0 is done.\n🟡 COMPACTION STOP')
  const page = String(w.files[PAGE_F])
  const inner = page.slice(page.indexOf('<!-- ate-status -->'), page.indexOf('<!-- /ate-status -->'))
  expect([page.startsWith('<html><body>\n<h1>RUN</h1>\n'), inner.includes('not yet'), inner.includes('1 of '), inner.includes('<span class="mark mark-done">Done</span>'),
    inner.includes('Phase 1 is in hand.'), (w.seen.skills.at(-1) ?? '').includes(' page: stale '), linesA(w, 'page-skipped').length]).toEqual([true, false, true, true, true, true, 0])
})
test("PUB P17: F the page's marks: a page with no markers is left as it is, one page-skipped line says why, and the run goes on", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_F]: pageF('<p>no markers here</p>') })
  await armA($, w)
  const before = kicksB(w)
  await endsA($, w, 'Phase 0 is done.\n🟡 COMPACTION STOP')
  expect([String(w.files[PAGE_F]) === pageF('<p>no markers here</p>'), linesA(w, 'page-skipped').map(l => l.why), loopB(w).halted, kicksB(w) - before,
    (w.seen.skills.at(-1) ?? '').includes('page: stale')]).toEqual([true, ['markers-missing'], null, 1, false])
})

// The page is read and written as the add-on's own files are (`ownTarget`, `readOwn`; L-125, L-126): through a link
// out of the session's folder nothing is read or written, and the record and the ledger stand as written.
test("PUB P17: F the plan page: a plan.html that is a link out of the session's folder is neither read nor written, and one page-skipped line says why", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_F]: MARKED_F })
  w.ctl.links[PAGE_F] = 'C:\\elsewhere\\plan.html'
  await armA($, w)
  await endsA($, w, 'Phase 0 is done.\n🟡 COMPACTION STOP')
  expect([w.files[PAGE_F] === MARKED_F, typeof w.files[RECORD_B] === 'string', w.files[RUN_LEDGER] !== filesA()[RUN_LEDGER], linesA(w, 'page-skipped').map(l => l.why),
    (w.seen.skills.at(-1) ?? '').includes('page: stale')]).toEqual([true, true, true, ['not-own'], false])
})

// The mark is held in `$.state`, which a hot reload keeps (378 (6)): the holder's own kicks go on after it, so no run stalls.
test("PUB P17: F two windows: the holder's kicks go on after a hot reload of ATE, its mark kept", async ($, on) => {
  const reload = reloadsLoseTimers(on)
  const w = world(on, filesA())
  await armA($, w)
  const mark = loopB(w).mark
  const before = kicksB(w)
  await reload($)
  await endsA($, w, 'Phase 0 is done.\n🟡 COMPACTION STOP')
  expect([typeof mark === 'string' && mark !== '', loopB(w).mark === mark, loopB(w).owner, kicksB(w) - before]).toEqual([true, true, 'sess-1', 1])
})

// The run's mode refusal gives the restart line (DECISIONS 686 (2), 544, 668): at the preflight, where a classic hook saw
// the mode, and at the kickoff's own prompt hook, where none had; each names this conversation's id.
const MODE_F = (mode: string, id: string) =>
  `this session is in ${mode} mode, not bypass, so the run would stop at permission prompts; restart this conversation in bypass mode: ` +
  `claude --dangerously-skip-permissions --resume ${id}; or, in a session started that way, press Shift+Tab until it reads bypass, then type /ate run RUN again`
test("PUB P17: F the run's mode refusal: at the preflight it names this conversation's restart line", async ($, on) => {
  const w = world(on, filesA())
  w.ctl.session = 'conv-7f'
  await $.session.start(START)
  await promptF($, 'hello', 'acceptEdits')
  expect([String((await ateA($, 'run RUN')).text), w.store.get(`loop:${ROOT}`) ?? null])
    .toEqual([`**ATE · run refused**\n\n${MODE_F('acceptEdits', 'conv-7f')}. Nothing changed.`, null])
})
test("PUB P17: F the run's mode refusal: at the kickoff's own prompt hook it names this conversation's restart line", async ($, on) => {
  const w = world(on, filesA())
  w.ctl.session = 'conv-7f'
  await $.session.start(START)
  await ateA($, 'run RUN')
  await w.clock.settle()
  const answer = await promptF($, 'go', 'default')
  expect([answer.block, w.seen.toasts.includes(`run refused · ${MODE_F('default', 'conv-7f')}; the run is disarmed`), w.store.get(`loop:${ROOT}`) ?? null])
    .toEqual([`ATE: run refused: ${MODE_F('default', 'conv-7f')}. The run is disarmed.`, true, null])
})

// A press is mode-checked where the mode is known (DECISIONS 686 (3), 544, 558): a run still needs bypass mode, so in a
// session a classic hook saw in another mode, `[ Take the run here ]` takes nothing, halted run or not, and its reply is
// the restart line at every press. With no mode seen the press goes as today, and marks no mode to wait for: the next
// prompt there is the person's own, never blocked.
const PRESS_HELD_F = (mode: string) =>
  `ATE: this session is in ${mode} mode, not bypass, so it takes no run. To take the run here, restart this conversation in bypass mode: claude --dangerously-skip-permissions --resume sess-2`
// Each press refused for the mode logs one line beside its toast (DECISIONS 690 (1), 546).
const refusedF = (w: ReturnType<typeof world>) => linesA(w, 'take-refused').map(line => [line.why, line.mode])
const pressF = async ($: Engine) => {
  const ui = await bandC($)
  await ui.press({ key: 'take' })
  await ui.unmount()
}
test('PUB P17: F a press outside bypass mode takes nothing of an armed run, and its reply at every press is the restart line', async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('sess-1', NOW_F - 5000))
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await promptF($, 'hello', 'acceptEdits')
  await w.clock.settle()
  await pressF($)
  await pressF($)
  await w.clock.advance(3500)
  expect([loopB(w).owner, loopB(w).mark, kicksB(w), linesA(w, 'take-pressed').length, w.seen.toasts.filter(t => t === PRESS_HELD_F('acceptEdits')).length, refusedF(w)])
    .toEqual(['sess-1', 'first-process', 0, 0, 2, [['mode', 'acceptEdits'], ['mode', 'acceptEdits']]])
})
test('PUB P17: F a press outside bypass mode takes nothing of a halted run, its halt and holder kept', async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('sess-1', NOW_F - 5000, haltF))
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await promptF($, 'hello', 'default')
  await w.clock.settle()
  await pressF($)
  await w.clock.advance(3500)
  expect([loopB(w).owner, loopB(w).halted, kicksB(w), w.seen.toasts.filter(t => t === PRESS_HELD_F('default')).length, refusedF(w)])
    .toEqual(['sess-1', HALTED_B, 0, 1, [['mode', 'default']]])
})
test('PUB P17: F a press with no mode seen takes the run as before, and the next prompt in another mode is not blocked', async ($, on) => {
  const w = world(on, filesF(phaseA(1, 'pending', [])), undefined, storedF('sess-1', NOW_F - 5000))
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await w.clock.settle()
  await pressF($)
  await w.clock.advance(3500)
  const answer = await promptF($, 'hello', 'default')
  await w.clock.advance(60_000)
  expect([loopB(w).owner, loopB(w).armed, linesA(w, 'take-pressed').length, answer.block ?? null, linesA(w, 'resume-held').length]).toEqual(['sess-2', true, 1, null, 0])
})

// §4, the `verify` act (slice D's `## For F`; DECISIONS 585, 549): ATE's tool's `verify` takes the skill's facts (`claude`,
// `named`) from its input and gathers the four the hooks hold itself, never from the input: the mode a classic hook saw,
// its own answer, its checker started on a one-line task, a test pop-up. It answers the readiness list, writes one
// `verify-listed` line, and changes no run state. Off Windows the pop-up is present, in words that say none is used
// (585 (1)); while a run is armed here, the checker and the pop-up are each failed with why, and neither is tried
// (585 (2)); the version is the engine's where it gives one, else the skill's (585 (3)).
const debugF = (on: On) => {
  const lines: Record<string, unknown>[] = []
  on('ui.log', (_, e) => {
    const text = String(e.text)
    if (text.startsWith('ate: {')) lines.push(JSON.parse(text.slice('ate: '.length)) as Record<string, unknown>)
    return { value: undefined }
  })
  return (name: string, w: ReturnType<typeof world>) => [...lines, ...linesA(w, name)].filter(line => line.event === name)
}
const SKILL_F = { claude: { state: 'present', found: '2.1.300' }, named: [] }
// The input also carries hook-side facts of its own: the act must never take them.
const LIES_F = { mode: { state: 'present', found: 'bypassPermissions' }, checker: { state: 'present', found: 'v9' }, popup: { state: 'present', found: 'shown' }, hooks: { state: 'absent' } }
const verifyF = ($: Engine, input: Record<string, unknown> = {}) => callAA($, { action: 'verify', ...SKILL_F, ...LIES_F, ...input })
const rowF = (text: string, name: string) => text.split('\n').find(line => line.includes(`: ${name}: `)) ?? null
const pad2 = (n: number) => String(n).padStart(2, '0')
// Office hours by the machine's own hour at the kit's clock: the hour that holds it, or a half-hour three hours on.
const hoursF = (inside: boolean) => {
  const hour = new Date(NOW_F).getHours()
  const at = inside ? hour : (hour + 3) % 24
  return { hours: { schema: 1, start: `${pad2(at)}:00`, end: `${pad2(at)}:${inside ? '59' : '30'}`, days: 'daily', setAt: '2026-09-01T00:00:00.000Z', setBy: 'sess-1', via: 'a typed command in the terminal' } }
}
const toastsRunF = (w: ReturnType<typeof world>) => w.seen.runs.filter(argv => argv.some(arg => arg.endsWith('/host/toast.ps1'))).length
test('PUB P17: F the verify act: it gathers each hook-side fact itself, never from the input, and answers the readiness list with one verify-listed line', async ($, on) => {
  const debug = debugF(on)
  const w = world(on, {}, undefined, hoursF(true))
  await $.session.start(START)
  await promptF($, 'hello', 'acceptEdits')
  const text = await verifyF($)
  // The kit's spawn mints no agent id (only the real engine does), so the checker's fact here is absent, `no agent id`.
  expect([text.split('\n')[0]?.startsWith('Not ready yet: 2 not ready, 0 could not be checked'), rowF(text, 'Bypass mode')?.startsWith('- not ready: Bypass mode: this session is in acceptEdits mode'),
    rowF(text, "ATE's hooks")?.startsWith("- ready: ATE's hooks: ATE ") && rowF(text, "ATE's hooks")?.endsWith("'s verify act answered"),
    rowF(text, "ATE's checker")?.startsWith("- not ready: ATE's checker: no agent id. "), rowF(text, 'A test pop-up')?.startsWith('- ready: A test pop-up: shown at '), w.seen.spawns, toastsRunF(w),
    debug('verify-listed', w).map(l => l.rows), w.store.get(`loop:${ROOT}`) ?? null]).toEqual([true, true, true, true, true, ['ate:validator'], 1,
    [[['claude', 'ready'], ['mode', 'not ready'], ['hooks', 'ready'], ['checker', 'not ready'], ['popup', 'ready'], ['named', 'ready']]], null])
})
test('PUB P17: F the verify act: no mode seen, no office hours, or outside them, each row says so', async ($, on) => {
  const w = world(on, {})
  await $.session.start(START)
  const none = await verifyF($)
  w.store.set('hours', JSON.stringify(hoursF(false).hours))
  const outside = await verifyF($)
  expect([rowF(none, 'Bypass mode'), rowF(none, 'A test pop-up'), rowF(outside, 'A test pop-up')?.startsWith('- could not check: A test pop-up: it is outside your office hours ('), toastsRunF(w)]).toEqual([
    "- could not check: Bypass mode: no hook of ATE's has seen this session's mode yet",
    "- ready: A test pop-up: no office hours are set, so no pop-up is shown: what waits for you reaches you by ATE's band and /ate status (set office hours to be reached by one)", true, 0])
})
test("PUB P17: F the verify act: off Windows its pop-up fact is present, saying no pop-up is used and how waits reach the operator, and none is tried (585 (1))", async ($, on) => {
  const w = world(on, {}, undefined, hoursF(true))
  w.ctl.root = '/toy'
  await $.session.start(START)
  await promptF($, 'hello', 'bypassPermissions')
  const text = await verifyF($)
  expect([rowF(text, 'A test pop-up'), toastsRunF(w)])
    .toEqual(["- ready: A test pop-up: no pop-up is used on this machine: what waits for you reaches you by ATE's band and /ate status", 0])
})
test('PUB P17: F the verify act: while a run is armed here the checker and the pop-up are each failed with why, neither is tried, and the run is as it was (585 (2))', async ($, on) => {
  const w = world(on, filesA(), undefined, hoursF(true))
  await armA($, w)
  const run = w.store.get(`loop:${ROOT}`)
  const spawns = w.seen.spawns.length
  const runs = toastsRunF(w)
  const text = await verifyF($)
  expect([rowF(text, "ATE's checker"), rowF(text, 'A test pop-up'), w.seen.spawns.length - spawns, toastsRunF(w) - runs, w.store.get(`loop:${ROOT}`) === run]).toEqual([
    "- could not check: ATE's checker: a run is armed: checked when it is not", '- could not check: A test pop-up: a run is armed: checked when it is not', 0, 0, true])
})
test("PUB P17: F the verify act: the version is the engine's where it gives one, else the skill's (585 (3))", async ($, on) => {
  const w = world(on, {})
  await $.session.start(START)
  const engine = await verifyF($)
  w.ctl.version = null
  const skill = await verifyF($)
  expect([rowF(engine, "Claude Code's version")?.startsWith("- ready: Claude Code's version: 2.1.296"), rowF(skill, "Claude Code's version")?.startsWith("- ready: Claude Code's version: 2.1.300")]).toEqual([true, true])
})

// §5, one plan runs at a time among many (DECISIONS 556): while a run is armed here, a run of another plan, by the `run`
// act or a typed `/ate run`, is refused with words that name the running one, and nothing changes.
const OTHER_REFUSED_F = '**ATE · run refused**\n\nthe run RUN (phase 0 of 3) is armed here, and one plan runs at a time; ask the session to stop it before OTHER runs, ' +
  'or go on with resume if it is halted. Nothing changed.'
test('PUB P17: F one plan runs at a time: a run of another plan while one is armed is refused, naming the running one, by the run act and by /ate run', async ($, on) => {
  const w = world(on, { ...filesA(), [`${ROOT}/TODO_OTHER.md`]: '# OTHER\n' })
  await armA($, w)
  const run = w.store.get(`loop:${ROOT}`)
  const typed = String((await ateA($, 'run OTHER')).text)
  const act = await callAA($, { action: 'run', plan: 'OTHER', words: 'run the other plan' })
  expect([typed, act, w.store.get(`loop:${ROOT}`) === run]).toEqual([OTHER_REFUSED_F, OTHER_REFUSED_F, true])
})

// §5, a paused run's resume keeps its place (DECISIONS 547; the brief's 19:30 addition): a pause's planning round is the
// session's talk in chat, so under a run paused by the `pause` act the operator's own messages and a turn that ends with
// no banner neither lift the pause, nor kick, nor halt it again, nor move its place; the `resume` act then goes on from
// where it paused, its kick naming the same phase.
const runF = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.session.start(START)
  await promptF($, 'hello', 'bypassPermissions')
  await ateA($, 'run RUN')
  await w.clock.settle()
}
const placeF = (w: ReturnType<typeof world>) => [loopB(w).armed, loopB(w).baseline, loopB(w).halted, rowB(w, 0).status, rowB(w, 0).attempts]
const PAUSED_F = `paused through ATE's tool: "hold on, the plan changes"`
test("PUB P17: F a paused run's planning round: the operator's messages and a turn end with no banner neither lift the pause nor kick nor move its place, and the resume act goes on from where it paused", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runF($, w)
  // The run's kicks are skill runs here: the operator's own messages are the kit's submits.
  const kicks = w.seen.skills.length
  const first = w.seen.skills.at(-1) ?? ''
  await callAA($, { action: 'pause', words: 'hold on, the plan changes' })
  const before = placeF(w)
  await $.prompt.submit({ text: 'phase 1 should also cover the export', origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
  await endsA($, w, 'Noted: phase 1 now covers the export too. Shall I update the plan?')
  await $.prompt.submit({ text: 'yes, update it', origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
  await endsA($, w, 'The plan is updated.')
  const during = [placeF(w), w.seen.skills.length - kicks]
  const resumed = await callAA($, { action: 'resume', words: 'go on with the run' })
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([before, during, resumed, placeF(w), w.seen.skills.length - kicks, [first, w.seen.skills.at(-1) ?? ''].map(text => text.includes('Phase 0 of TODO_RUN.md, attempt 1 of 5'))]).toEqual([
    [true, 0, PAUSED_F, 'in-progress', 1], [[true, 0, PAUSED_F, 'in-progress', 1], 0], 'resumed: the halt is lifted, and the run goes on',
    [true, 0, null, 'in-progress', 1], 1, [true, true],
  ])
})

// §5, a pause stands under an answer (DECISIONS 693 (1), (2); 547): an answer that unparks a phase of a run paused by the
// `pause` act is recorded and its phase unparked, but the pause stands and nothing is kicked, whether it came in the box
// or as an SDK host's text; only Clear halt, a typed `resume` and the `resume` act lift it.
const pausedParkF = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  await callAA($, { action: 'pause', words: 'hold on, the plan changes' })
}
const pauseHeldF = (w: ReturnType<typeof world>) => [itemB(w, 'BL-1').status, rowB(w, 0).status, loopB(w).halted, loopB(w).haltBy]
test('PUB P17: F a box answer at a pause: the answer is recorded and its phase unparked, the pause stands and nothing is kicked; the resume act then lifts it', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await pausedParkF($, w)
  const parked = [rowB(w, 0).status, loopB(w).halted, loopB(w).haltBy]
  const kicks = kicksB(w)
  await boxE($, w, 'answer BL-1 deep blue')
  await w.clock.advance(1000)
  await w.clock.settle()
  const answered = [...pauseHeldF(w), kicksB(w) - kicks]
  await callAA($, { action: 'resume', words: 'go on with the run' })
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([parked, answered, loopB(w).halted, kicksB(w) - kicks]).toEqual([['parked', PAUSED_F, 'pause'], ['answered', 'pending', PAUSED_F, 'pause', 0], null, 1])
})

// The host's text at a pause answers nothing: a message answers an item only while the run waits on the operator
// (`waitsOnOperator`), and a pause names no banner, even after a planning round's turn that ends on 🔵.
test("PUB P17: F an SDK host's text at a pause: it answers nothing and goes on as sent, the pause stands and nothing is kicked", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await pausedParkF($, w)
  await endsA($, w, 'Which colour should it be (BL-1)?\n🔵 HANDOFF STOP')
  const asked = [loopB(w).halted, loopB(w).lastBanner]
  const skills = w.seen.skills.length
  const sent = await $.prompt.submit({ text: 'deep blue', origin: { kind: 'sdk' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([asked, ...pauseHeldF(w), itemB(w, 'BL-1').answer, w.seen.skills.length - skills, String(sent.text).split('\n')[0]]).toEqual([[PAUSED_F, null], 'open', 'parked', PAUSED_F, 'pause', undefined, 0, 'deep blue'])
})

// §5.3, the end (DECISIONS 693 (3), 542): the last claim's answer names ⏳ HANDS OFF STOP, as every claim's does, so the
// operator is asked only after the pass. On the last phase's PASS, ATE sends the session one kick whose line says the last
// phase passed: with items holding the run's end, that the run waits on the operator for them, by id, naming 🔵 HANDOFF
// STOP; with none, that the run is complete, naming 🟢 COMPLETION STOP. The phase skill's §5 ("The end") reads that line.
const endKicksF = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The last phase passed.'))
// The complete line (DECISIONS 732 (B) (2), 542; Phase 17 slice N): what was built, then what next, then the 🟢 banner.
const COMPLETE_F = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
const claimLastF = async ($: Engine) => String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: 'c1', action: 'claim' } as never)) as { result?: unknown }).result)
test("PUB P17: F the end: with the QA sign-off open, the last claim's answer names ⏳, and the last phase's pass sends one kick saying it passed and the run waits on the operator for it, naming 🔵", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const answer = await claimLastF($)
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  const kicks = endKicksF(w)
  // The session's wrap-up turn asks for the sign-off and ends on that 🔵: the run still waits, and nothing parks.
  await endsA($, w, 'Wrap-up written; please run the QA steps and sign off (BL-1).\n🔵 HANDOFF STOP')
  expect([answer, kicks.length, kicks.map(text => text.includes("The last phase passed. Commit the plan's files, by path. The run then waits on the operator for BL-1: once the plan's files are committed, end your turn with 🔵 HANDOFF STOP; past ATE's context budget before then, end it with ⏳ HANDS OFF STOP for a context refresh, and ATE then sends this again, or, once the operator has answered, what comes next.")),
    rowB(w, 1).status, loopB(w).waiting, loopB(w).armed, endKicksF(w).length, linesA(w, 'parked').length]).toEqual([
    "ATE took the claim on phase 1: no checker runs: ATE passes phase 1 once this turn ends. End this turn with ⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1.",
    1, [true], 'done', 'every phase done; 1 item waits on you (BL-1)', true, 1, 0,
  ])
})
test("PUB P17: F the end: with nothing open, the last phase's pass sends one kick saying it passed, and the run completes naming 🟢, its page's status block done", async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [PAGE_F]: MARKED_F })
  await armA($, w)
  await claimLastF($)
  await endsA($, w, "Phase 0 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0")
  const kicks = endKicksF(w)
  // Rebased for Phase 17 fix turn T9 (DECISIONS 808 (A) (1)): with a page, the pass's one kick says it passed and holds
  // the completion on the done page; the operator's typed resume completes it as it stands, its line naming 🟢.
  const held = [loopB(w).armed, loopB(w).baseline]
  const typed = await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
  const page = String(w.files[PAGE_F])
  const inner = page.slice(page.indexOf('<!-- ate-status -->'), page.indexOf('<!-- /ate-status -->'))
  // Rewritten for Phase 17 slice N (DECISIONS 732 (B) (2)): the complete line asks what next before the 🟢 banner.
  expect([held, kicks.length, kicks.map(text => text.includes("The last phase passed. Read RUN_LIFE.md in this skill's folder first. The run's completion is held: ")), loopB(w).armed, loopB(w).baseline,
    String((typed as { text?: string }).text).endsWith(`${COMPLETE_F}.`), endKicksF(w).length,
    inner.includes('<span class="mark mark-done">Done</span>'), inner.includes('Every phase is done.')]).toEqual([[true, 0], 1, [true], false, 'COMPLETE', true, 1, true, true])
})

// The tool's answer at a pause (DECISIONS 697 (2), 547): the answer is recorded and its phase unparked, but no step is held
// for the footer's minute, since nothing starts until the pause is lifted; its reply says the run stays paused.
test("PUB P17: F the tool's answer at a pause: the answer is recorded and its phase unparked, its reply says the run stays paused and no phase starts, no step is held, and nothing is kicked", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await pausedParkF($, w)
  const kicks = kicksB(w)
  const said = await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
  const held = loopB(w).heldStart ?? null
  await w.clock.advance(70_000)
  await w.clock.settle()
  expect([said.includes('starts'), said.includes('The run stays paused: resume lifts it.'), held, linesA(w, 'start-held').length, ...pauseHeldF(w), kicksB(w) - kicks]).toEqual([
    false, true, null, 0, 'answered', 'pending', PAUSED_F, 'pause', 0,
  ])
})

// The sign-off in the box (DECISIONS 693 (3), 542): the answer that ends the end's wait completes the run and gives the
// session one prompt saying so, naming 🟢 COMPLETION STOP, as the run's last act; before it, a 🟢 of the session's is
// not taken: the run stays armed and waits.
const signOffOpenF = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimLastF($)
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}
const SIGNED_F = `ATE: BL-1 answered in the box. ${COMPLETE_F}.`
test("PUB P17: F the end: the sign-off in the box completes the run and sends the session one prompt saying so, naming 🟢", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await signOffOpenF($, w)
  const kicks = kicksB(w)
  await boxE($, w, 'answer BL-1 done')
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([itemB(w, 'BL-1').status, loopB(w).armed, loopB(w).baseline, kicksB(w) - kicks, w.seen.submits.filter(text => text === SIGNED_F).length]).toEqual(['answered', false, 'COMPLETE', 1, 1])
})
test("PUB P17: F the end: a 🟢 before the sign-off is not taken: the run stays armed, waits on the operator for it, and is not complete", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await signOffOpenF($, w)
  const waiting = loopB(w).waiting
  await endsA($, w, 'Wrap-up written; the run is done.\n🟢 COMPLETION STOP')
  await w.clock.advance(1000)
  await w.clock.settle()
  // Nor is it the last pass again: the end's kick and its `complete-held` line stay one each.
  expect([waiting, loopB(w).armed, loopB(w).halted, loopB(w).waiting, loopB(w).baseline === 'COMPLETE', itemB(w, 'BL-1').status, endKicksF(w).length, linesA(w, 'complete-held').length]).toEqual([
    'every phase done; 1 item waits on you (BL-1)', true, null, 'every phase done; 1 item waits on you (BL-1)', false, 'open', 1, 1,
  ])
})

// The held end (DECISIONS 700 (3), 542, 693 (3)): the sign-off through ATE's tool, in the operator's words, holds the end's
// wait for the footer's minute (`startHold`). Its reply says the run completes then, with the Undo's tail; at the go the run
// completes and the session gets one prompt saying so, naming 🟢 COMPLETION STOP; an Undo in the minute leaves it waiting.
// Rewritten for Phase 17 slice N (DECISIONS 732 (B) (2)): the complete line asks what next before the 🟢 banner.
const HELD_END_F = /^ATE: .+\. The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP\.$/
const heldEndsF = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => HELD_END_F.test(text))
const signedByToolF = ($: Engine) => callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I looked at the page, sign it off' })
test("PUB P17: F the end: the sign-off through ATE's tool says the run completes after the footer's minute, and at its go the run completes and the session gets one prompt naming 🟢", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await signOffOpenF($, w)
  const kicks = kicksB(w)
  const said = await signedByToolF($)
  const held = [loopB(w).armed, loopB(w).heldStart?.kind ?? null, heldEndsF(w).length]
  await w.clock.advance(70_000)
  await w.clock.settle()
  expect([said.includes("The run completes after the footer's minute; its Undo takes the answer back until then."), said.includes('The run goes on'), held,
    itemB(w, 'BL-1').status, loopB(w).armed, loopB(w).baseline, heldEndsF(w).length, kicksB(w) - kicks]).toEqual([true, false, [true, 'wait', 0], 'answered', false, 'COMPLETE', 1, 1])
})
test("PUB P17: F the end: the sign-off through ATE's tool, undone within the footer's minute, leaves the run waiting on it, with no prompt", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await signOffOpenF($, w)
  const kicks = kicksB(w)
  await signedByToolF($)
  const undone = await callAA($, { action: 'undo' })
  await w.clock.advance(70_000)
  await w.clock.settle()
  expect([undone.includes('BL-1'), itemB(w, 'BL-1').status, loopB(w).armed, loopB(w).baseline === 'COMPLETE', loopB(w).heldStart ?? null, loopB(w).waiting, heldEndsF(w).length, kicksB(w) - kicks]).toEqual([
    true, 'open', true, false, null, 'every phase done; 1 item waits on you (BL-1)', 0, 0,
  ])
})

// The box toast at a held end (DECISIONS 706 (C), 703 (1)): a choice answered in the box in the operator's own words at the
// end's wait holds the wait's end for the footer's minute, and its toast's tail says the run completes then. A choice never
// holds the end itself (`holdsComplete`: a goal, credential or qa item), so the world is the end's wait on goal BL-1, its
// answer through ATE's tool held for the minute (the held end), and choice BL-2 answered in the box within that minute,
// which takes the held step on.
test("PUB P17: F the end: a choice answered in the box in the operator's own words at the end's wait shows a toast whose tail says the run completes after the footer's minute", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none', CATEGORIES_D)]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await raiseA($, { ...LAYOUT_D, text: 'which layout' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const waiting = loopB(w).waiting
  await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
  await w.clock.advance(10_000)
  await w.clock.settle()
  const ui = await bandC($)
  await ui.press({ key: 'tab:backlog' })
  await ui.press({ key: 'explain:BL-2' })
  const toasts = await enterT(w, ui, 'ex-BL-2', 'flat on a phone, nested elsewhere')
  await ui.unmount()
  expect([waiting, loopB(w).heldStart?.kind ?? null, toasts.filter(text => text.includes("; the run completes after the footer's minute")).length,
    toasts.some(text => text.includes('the run goes on'))]).toEqual(['every phase done; 1 item waits on you (BL-1)', 'wait', 1, false])
})

// The O6 reply (DECISIONS 706 (B)): where no step is held and the answer's go stores a halt (its kick's start unrecorded)
// while its step read a phase, the reply names the halt, not that phase. The tool's answer ends S10ad-2a's wait (BL-1
// parks phase 0, phase 1 done); the held step's own read of the record (the second after the unpark's write, the first
// being `parksKept`'s) is refused once, so nothing is held, and the go's `in-progress` write is refused, so the go halts.
test("PUB P17: F the O6 reply: the tool's answer whose go halts the run, its kick's start unrecorded, while its step read phase 0, says the run halts and not that phase 0 runs next", async ($, on) => {
  const RECORD = /[\\/]run[\\/][^\\/]+\.json$/
  const fault = { on: false, reads: 0, once: false }
  const w = world(beforeAA(beforeAA(on, 'fs.write', e => {
    if (!fault.on || !RECORD.test(String(e.path))) return
    if (String(e.text).includes('in-progress')) throw new Error('EIO: the record write is refused')
    if (!fault.once) fault.reads = 2
    fault.once = true
  }), 'fs.read', e => {
    if (fault.reads === 0 || !RECORD.test(String(e.path))) return
    fault.reads -= 1
    if (fault.reads === 0) throw new Error('EIO: the record read is refused')
  }), filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  const waiting = typeof loopB(w).waiting
  fault.on = true
  const said = await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
  fault.on = false
  const halted = String(loopB(w).halted)
  expect([waiting, halted.includes("the run's record could not be written"), loopB(w).heldStart ?? null, said]).toEqual([
    'string', true, null, `**ATE · BL-1 answered "deep blue"**\n\nThe run halts: ${halted}. The footer's Undo takes the answer back within the minute.`,
  ])
})

// §7, the run's two switches set in planning (DECISIONS 666, 706 (F)(2)): `/ate run` reads the plan's optional lines under
// `## Constraints` by their starts. `- New packages: need a yes (fine: …)` arms the run with `reserve=deps` and the fine
// ones granted; `- Context rebuild: off` arms it with the rebuild off. With neither, a run never stops for a package, and
// the rebuild stays on.
const switchesF = (lines: string[]) => {
  const files = filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
  const plan = `${ROOT}/TODO_RUN.md`
  return {
    ...files, [`${ROOT}/package.json`]: JSON.stringify({ dependencies: { express: '^5' } }),
    [plan]: String(files[plan]).replace('# TODO_RUN\n', ['# TODO_RUN', '', '## Constraints', '- Node 20 only (from: the goal as typed)', ...lines, '', '## Phases', ''].join('\n')),
  }
}
const installF = async ($: Engine, command: string) =>
  ((await $.tool.check({ tool: 'Bash', input: { command }, tool_use_id: `i-${command}` } as never)) as { decision?: string }).decision
test("PUB P17: F the plan's switches: a plan that says new packages need a yes, naming one that is fine, arms with reserve=deps and that grant, so a new package stops the run and the fine one does not", async ($, on) => {
  const w = world(on, switchesF(['- New packages: need a yes (fine: zod) (from: answer 3)']))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  expect([loopB(w).armed, loopB(w).reserve, await installF($, 'npm i left-pad'), await installF($, 'npm i zod'), linesA(w, 'reserve-deny').map(line => line.names)]).toEqual([
    true, ['deps'], 'deny', 'allow', [['left-pad']],
  ])
})
test("PUB P17: F the plan's switches: a plan that says nothing of them never stops for a new package and keeps the context rebuild on", async ($, on) => {
  const w = world(on, switchesF([]))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  expect([loopB(w).armed, loopB(w).reserve ?? null, loopB(w).rebuild ?? null, await installF($, 'npm i left-pad'), linesA(w, 'reserve-deny').length]).toEqual([true, null, null, 'allow', 0])
})
test("PUB P17: F the plan's switches: a plan that says the context rebuild is off arms with the rebuild off, and never stops for a new package", async ($, on) => {
  const w = world(on, switchesF(['- Context rebuild: off (from: answer 4)']))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  expect([loopB(w).armed, loopB(w).rebuild ?? null, loopB(w).reserve ?? null, await installF($, 'npm i left-pad')]).toEqual([true, false, null, 'allow'])
})

// The security review's finding (DECISIONS 708): no change of a guard setting goes unrecorded. A grant from the plan's
// `(fine: …)` names the plan as its source; the run's record keeps the switches the run last armed with, and an `/ate run`
// on a held record whose plan's switches differ writes one `run-switches-changed` line, before and after, and its reply
// says so in one sentence; unchanged switches add nothing.
const grantsF = (w: ReturnType<typeof world>) => String(w.files[`${ROOT}/.ate/grants.jsonl`] ?? '').split('\n').filter(line => line.trim() !== '')
  .map(line => JSON.parse(line) as Record<string, unknown>).filter(record => record.kind === 'grant').map(record => [record.names, record.via])
const PACKAGES_F = '- New packages: need a yes (fine: zod) (from: answer 3)'
const rerunF = async ($: Engine, w: ReturnType<typeof world>, lines: string[]) => {
  await callAA($, { action: 'stop', words: 'stop the run for now' })
  w.files[`${ROOT}/TODO_RUN.md`] = switchesF(lines)[`${ROOT}/TODO_RUN.md`]
  const said = String((await ateA($, 'run RUN')).text)
  await w.clock.settle()
  return said
}
test("PUB P17: F the plan's switches: a grant from the plan's fine packages names the plan as its source, not the typed arm", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  await runF($, w)
  expect(grantsF(w)).toEqual([[['zod'], 'the plan TODO_RUN.md (## Constraints)']])
})
test("PUB P17: F the plan's switches: a run again on a plan whose packages line was dropped writes one run-switches-changed line with the before and the after, and its reply says the switches changed", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  await runF($, w)
  const said = await rerunF($, w, [])
  expect([loopB(w).armed, loopB(w).reserve ?? null, linesA(w, 'run-switches-changed').map(line => [line.before, line.after]),
    said.includes("The plan's switches changed since this run last armed: before, new packages need a yes (fine: zod), the context rebuild on; now, new packages need no yes, the context rebuild on.")]).toEqual([
    true, null, [[{ reserve: ['deps'], grants: ['zod'], rebuild: true }, { reserve: [], grants: [], rebuild: true }]], true,
  ])
})
test("PUB P17: F the plan's switches: a run again on a plan whose switches are unchanged writes no run-switches-changed line and says nothing of them", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  await runF($, w)
  const said = await rerunF($, w, [PACKAGES_F])
  expect([loopB(w).armed, loopB(w).reserve ?? null, linesA(w, 'run-switches-changed').length, said.includes('switches changed')]).toEqual([true, ['deps'], 0, false])
})

// A fine package dropped from the plan (DECISIONS 710 (C)): at an `/ate run` whose plan's switches differ from the record's,
// the names the record's grants hold and the plan's lack are denied in one record whose via is the plan's source, where the
// last record naming each is the plan's grant; a name granted since by another way keeps its grant.
const deniesF = (w: ReturnType<typeof world>) => String(w.files[`${ROOT}/.ate/grants.jsonl`] ?? '').split('\n').filter(line => line.trim() !== '')
  .map(line => JSON.parse(line) as Record<string, unknown>).filter(record => record.kind === 'deny').map(record => [record.names, record.via])
const PLAN_VIA_F = 'the plan TODO_RUN.md (## Constraints)'
test("PUB P17: F the plan's switches: a fine package dropped from the plan since the run last armed stops the run at its install, while a kept one does not", async ($, on) => {
  const w = world(on, switchesF(['- New packages: need a yes (fine: zod, lodash) (from: answer 3)']))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  await rerunF($, w, ['- New packages: need a yes (fine: lodash) (from: answer 3)'])
  expect([loopB(w).armed, deniesF(w), await installF($, 'npm i lodash'), await installF($, 'npm i zod'), linesA(w, 'reserve-deny').map(line => line.names)]).toEqual([
    true, [[['zod'], PLAN_VIA_F]], 'allow', 'deny', [['zod']],
  ])
})
test("PUB P17: F the plan's switches: a fine package dropped with the plan's whole packages line is denied, so the line put back without it grants nothing", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  await rerunF($, w, [])
  const dropped = deniesF(w)
  await rerunF($, w, ['- New packages: need a yes (from: answer 3)'])
  // With the packages line gone the gate is off and nothing is asked: the deny waits for the next gated arm (DECISIONS 711 (b)).
  expect([dropped, deniesF(w), loopB(w).reserve, await installF($, 'npm i zod')]).toEqual([[], [[['zod'], PLAN_VIA_F]], ['deps'], 'deny'])
})
// The security review's findings (DECISIONS 711): one key for a name, and the deny read from the grant file itself.
test("PUB P17: F the plan's switches: a fine package written with its version, then dropped from the plan, stops the run at its install", async ($, on) => {
  const w = world(on, switchesF(['- New packages: need a yes (fine: zod@3) (from: answer 3)']))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  const granted = grantsF(w)
  await rerunF($, w, ['- New packages: need a yes (from: answer 3)'])
  expect([granted, linesA(w, 'run-switches-changed').map(line => (line.before as { grants: string[] }).grants), deniesF(w), await installF($, 'npm i zod')]).toEqual([
    [[['zod'], PLAN_VIA_F]], [['zod']], [[['zod'], PLAN_VIA_F]], 'deny',
  ])
})
test("PUB P17: F the plan's switches: a fine package whose version the plan drops keeps its grant, with no deny", async ($, on) => {
  const w = world(on, switchesF(['- New packages: need a yes (fine: zod@3) (from: answer 3)']))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  const said = await rerunF($, w, [PACKAGES_F])
  expect([deniesF(w), await installF($, 'npm i zod'), linesA(w, 'run-switches-changed').length, said.includes('switches changed')]).toEqual([[], 'allow', 0, false])
})
test("PUB P17: F the plan's switches: a run again whose grant file cannot be read halts, and the run after it writes the deny, so the dropped name stops the run", async ($, on) => {
  const fault = { on: false }
  const w = world(beforeAA(on, 'fs.read', e => {
    if (fault.on && /grants\.jsonl$/.test(String(e.path))) throw new Error('EIO: the grant file read is refused')
  }), switchesF([PACKAGES_F]))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  fault.on = true
  await rerunF($, w, ['- New packages: need a yes (from: answer 3)'])
  fault.on = false
  const halted = String(loopB(w).halted)
  const before = deniesF(w)
  await rerunF($, w, ['- New packages: need a yes (from: answer 3)'])
  expect([halted.includes('the grant file could not be read'), before, loopB(w).armed, deniesF(w), await installF($, 'npm i zod')]).toEqual([true, [], true, [[['zod'], PLAN_VIA_F]], 'deny'])
})
test("PUB P17: F the plan's switches: a fine package the operator granted after the plan's grant keeps its grant when the plan drops it", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  await callAA($, { action: 'stop', words: 'stop the run for now' })
  const grants = `${ROOT}/.ate/grants.jsonl`
  w.files[grants] = `${String(w.files[grants])}${JSON.stringify({ at: '2026-10-01T12:30:00.000Z', kind: 'grant', names: ['zod'], via: 'an answer through ATE\'s tool' })}\n`
  w.files[`${ROOT}/TODO_RUN.md`] = switchesF(['- New packages: need a yes (from: answer 3)'])[`${ROOT}/TODO_RUN.md`]
  await ateA($, 'run RUN')
  await w.clock.settle()
  expect([loopB(w).armed, loopB(w).reserve, deniesF(w), await installF($, 'npm i zod')]).toEqual([true, ['deps'], [], 'allow'])
})
test("PUB P17: F the plan's switches: a run again on a plan whose switches are unchanged writes no deny", async ($, on) => {
  const w = world(on, switchesF([PACKAGES_F]))
  on('tool.check', () => ({ decision: 'allow' as const }))
  await runF($, w)
  await rerunF($, w, [PACKAGES_F])
  expect([loopB(w).armed, deniesF(w), await installF($, 'npm i zod')]).toEqual([true, [], 'allow'])
})

// The typed `/ate arm` goes for the operator and the session (DECISIONS 666, 710 (D)): it is answered with the usage text,
// as the retired verbs are, and changes and logs nothing. The kit alone keeps arming by typing, through an option the
// manifest never declares (`kitArm`), set by the kit's LEGACY_OPTIONS and by any kit test that calls the engine's test.
const typedArmF = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.session.start(START)
  const before = JSON.stringify(w.files)
  const text = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text)
  await w.clock.settle()
  return { text, same: JSON.stringify(w.files) === before, stored: w.store.get(`loop:${ROOT}`) ?? null }
}
kitTest("PUB P17: F the kit's arm option: an option the manifest never declares, given through the engine's test options, reaches the hooks, so the typed /ate arm arms", { options: { yolo: false, kitArm: true } }, async ($, on) => {
  const w = world(on, filesA())
  await typedArmF($, w)
  expect([loopB(w).armed, linesA(w, 'arm').length]).toEqual([true, 1])
})
kitTest("PUB P17: F the kit's arm option: without it, the typed /ate arm is answered with the usage text and changes and logs nothing", { options: { yolo: false } }, async ($, on) => {
  const w = world(on, filesA())
  expect(await typedArmF($, w)).toEqual({ text: USAGE_FIVE, same: true, stored: null })
})
