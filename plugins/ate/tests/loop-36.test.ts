// Phase 20, slice B (DECISIONS 874 (4), (5)): the effort and the notification level, two of the operator's own settings
// kept per machine in .ate/config.local.json beside the run settings, reached through ATE's tool (asked in plain words)
// and Settings' rows, with or without a run armed. The effort is yielded on an armed run's main-turn steps; the level
// filters ATE's unsolicited notices through one seam, after office hours, and never a reply.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { freshState } from '../hooks/loop'
import {
  test, world, ROOT, START, LEDGER, RUN_DIR, ledgerAt, filesB, block, armA, ateA, endsA, raiseA, callAA, undoAA, linesA, loopB, bandC, tabC, pressAA, turn, bandRows,
  step,
} from './kit'

const LOCAL_B = `${ROOT}/.ate/config.local.json`
const SHARED_B = `${ROOT}/.ate/config.json`
const threeB = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const machineB = (fields: Record<string, unknown>) => `${JSON.stringify({ schema: 1, ...fields }, null, 2)}\n`
const localB = (w: ReturnType<typeof world>) => (w.files[LOCAL_B] === undefined ? null : JSON.parse(String(w.files[LOCAL_B])) as Record<string, unknown>)
const setB = ($: Engine, setting: string, value: unknown, extra: Record<string, unknown> = {}) => callAA($, { action: 'set', setting, value, ...extra })
const REFUSED_B = (verb: string, why: string) => `**ATE · ${verb} refused**\n\n${why}. Nothing changed.`
const suppressedB = (w: ReturnType<typeof world>) => linesA(w, 'notice-suppressed').map(l => [l.kind, l.via, l.level])
const changedB = (w: ReturnType<typeof world>, key: string) => linesA(w, 'setting-changed').filter(l => l.key === key)
type BandB = Awaited<ReturnType<typeof bandC>>
const footerB = async (ui: BandB) => bandRows(await ui.drawn()).at(-1)?.replace(/\s+/g, ' ').trim()
const keysB = async (ui: BandB) => (await ui.findAll({ type: 'Button' })).map(each => String(each.key))
// Settings opened at its first page, then paged down (its folds opened on the way, each once: rebased for Phase 22,
// polish 44, whose roles table is behind its own fold) until the row named shows: that row, its runs of spaces made one;
// null where no page has it.
const settingB = async (ui: BandB, name: string) => {
  await ui.press({ key: 'tab:settings' })
  for (let i = 0; i < 16 && (await keysB(ui)).includes('page:up'); i++) await ui.press({ key: 'page:up' })
  const opened = new Set<string>()
  for (let i = 0; i < 16; i++) {
    const rows = await tabC(ui)
    const found = rows.find(each => each.trim().startsWith(name))
    if (found !== undefined) return found.replace(/\s+/g, ' ').trim()
    const keys = await keysB(ui)
    const fold = keys.includes('fold:settings') && !opened.has('settings') && rows.some(each => each.includes('more settings')) ? 'settings'
      : keys.includes('fold:roles') && !opened.has('roles') && rows.some(each => each.includes('▸ roles and models')) ? 'roles' : null
    if (fold !== null) {
      opened.add(fold)
      await ui.press({ key: `fold:${fold}` })
    } else if (keys.includes('page:down')) await ui.press({ key: 'page:down' })
    else return null
  }
  return null
}
const stepKeysB = async (ui: BandB, key: string) => (await keysB(ui)).filter(each => each.startsWith(`step:${key}:`))
// The requests the engine was sent, as the kit's own model step got them (under ATE's hook); the stream's handler is
// wrapped by one of its own kind.
const sentB = (on: Parameters<typeof world>[0]) => {
  const sent: Record<string, unknown>[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = (name: string, ...rest: unknown[]) => {
    if (name !== 'turn.step') return raw(name, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => AsyncGenerator<unknown, unknown, unknown>
    return raw(name, ...rest.slice(0, -1), async function* (...args: unknown[]) {
      sent.push({ ...(args[1] as Record<string, unknown>) })
      return yield* handler(...args)
    })
  }
  return { on: wrapped as unknown as Parameters<typeof world>[0], sent }
}
// A message typed by the operator in the terminal.
const typedB = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}
// The checker out on the phase in hand (the kit mints no checker of its own), as slice A's tests store it.
const checkerB = (w: ReturnType<typeof world>) => w.store.set(`loop:${ROOT}`, JSON.stringify({
  ...loopB(w), pending: { agentId: 'v1', index: loopB(w).baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: ['v1'],
}))
const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'

// Office hours by the machine's own clock (as loop-3's S8d tests set them): local noon on the world's first day, the
// window from 10 minutes before to 50 after, set two days before, its start's pop-up already sent.
const NOON_Z_B = Date.parse('2026-10-01T12:00:00Z')
const localMinB = (ms: number) => new Date(ms).getHours() * 60 + new Date(ms).getMinutes()
const T0_B = NOON_Z_B + ((((12 * 60 - localMinB(NOON_Z_B)) % 1440) + 1440) % 1440) * 60_000
const hhmmB = (minutes: number) => {
  const at = new Date(T0_B + minutes * 60_000)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
const hoursB = (from: number, to: number) => ({
  schema: 1, start: hhmmB(from), end: hhmmB(to), days: 'daily', setAt: new Date(T0_B - 2 * 86_400_000).toISOString(), setBy: 'sess-1', via: 'a typed command in the terminal',
})
const electedB = (startAt: number) => ({ schema: 1, nextStartAt: null, lastWindow: { startAt, by: 'sess-0', at: new Date(T0_B).toISOString(), sent: true } })
const worldB = async (on: Parameters<typeof world>[0], files: Record<string, string>, inside = true, elected = true) => {
  const w = world(on, files, undefined, {
    hours: inside ? hoursB(-10, 50) : hoursB(180, 240), ...(elected ? { popup: electedB(T0_B - 600_000) } : {}),
  })
  await w.clock.set(T0_B)
  return w
}
const popupsB = (w: ReturnType<typeof world>) => linesA(w, 'popup-sent').map(l => l.kind)
const powershellB = (w: ReturnType<typeof world>) => w.seen.runs.filter(argv => /powershell\.exe$/i.test(argv[0] ?? '')).length

// ---- 1. Both settings: the tool, the file, the refusals ----

test("PUB P20: B the effort set through ATE's tool with no run armed is kept in this machine's .ate/config.local.json, with one setting-changed line and the footer's [ Undo ]; default takes it out", async ($, on) => {
  const w = world(on, threeB())
  await $.session.start(START)
  const said = await setB($, 'effort', 'XHigh')
  const kept = localB(w)
  const ui = await bandC($)
  const footer = await footerB(ui)
  const again = await setB($, 'effort', 'xhigh')
  const unset = await setB($, 'effort', 'default')
  expect([said.startsWith('**ATE · effort set**\n\n'), said.includes('kept in .ate/config.local.json'), kept?.effort, kept?.schema, w.files[SHARED_B] === undefined || !String(w.files[SHARED_B]).includes('effort'),
    footer, again, unset.startsWith('**ATE · effort set**'), localB(w)?.effort ?? null, changedB(w, 'effort').map(l => [l.from, l.to, l.file, /^y\d+$/.test(String(l.id))])]).toEqual([
    true, true, 'xhigh', 1, true, '✓ Main effort default → xhigh · Claude [ Undo ]', '**ATE · effort unchanged**\n\nMain effort is xhigh already; nothing changed.', true, null,
    [['default', 'xhigh', '.ate/config.local.json', true], ['xhigh', 'default', '.ate/config.local.json', true]],
  ])
})

test("PUB P20: B the notification level set through ATE's tool with a run armed is kept in this machine's file beside the run settings there, which stay as they were", async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ wake_if_idle_for: 35 }) })
  await armA($, w)
  const said = await setB($, 'notify', 'gates')
  expect([said.startsWith('**ATE · notify set**\n\n'), localB(w), loopB(w).stallMinutes, changedB(w, 'notify').map(l => [l.from, l.to])]).toEqual([
    true, { schema: 1, wake_if_idle_for: 35, notify: 'gates' }, 35, [['all', 'gates']],
  ])
})

test('PUB P20: B a set of either with scope project is refused, Nothing changed., and no file is written, armed or not', async ($, on) => {
  const w = world(on, threeB())
  await $.session.start(START)
  const idle = await setB($, 'effort', 'high', { scope: 'project' })
  const idleFiles = [w.files[LOCAL_B] ?? null, w.files[SHARED_B] ?? null]
  await armA($, w)
  const shared = w.files[SHARED_B] ?? null
  const armed = await setB($, 'notify', 'none', { scope: 'project' })
  const why = (name: string) => `${name} is kept per machine, in .ate/config.local.json, never in the project's .ate/config.json`
  expect([idle, idleFiles, armed, w.files[SHARED_B] ?? null, localB(w)?.notify ?? null, changedB(w, 'notify').length + changedB(w, 'effort').length]).toEqual([
    REFUSED_B('effort', why('Main effort')), [null, null], REFUSED_B('notify', why('Notifications')), shared, null, 0,
  ])
})

test('PUB P20: B a malformed value of either is refused with the forms it takes, Nothing changed.', async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'low' }) })
  await $.session.start(START)
  expect([await setB($, 'effort', 'huge'), await setB($, 'notify', 'loud'), await setB($, 'effort', 7), localB(w)]).toEqual([
    REFUSED_B('effort', 'effort takes low, medium, high, xhigh, max, or default to unset it'), REFUSED_B('notify', 'notify takes all, gates or none'),
    REFUSED_B('effort', 'effort takes low, medium, high, xhigh, max, or default to unset it'), { schema: 1, effort: 'low' },
  ])
})

test("PUB P20: B an arm takes this machine's two keys with no notice, and names either in the project's .ate/config.json as not read, kept per machine only", async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'high', notify: 'gates' }), [SHARED_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  expect([linesA(w, 'config-unread').map(l => [l.file, l.keys]), w.seen.toasts.filter(text => text.startsWith('ATE: in .ate/config.local.json')), await setB($, 'notify', 'gates')]).toEqual([
    [['.ate/config.json', ['notify']]], [], '**ATE · notify unchanged**\n\nNotifications is gates already; nothing changed.',
  ])
})

// ---- 2. The effort's rule ----

test("PUB P20: B with a run armed the effort is yielded on the main turn's steps, with one effort line per turn naming it", async ($, on) => {
  const seen = sentB(on)
  const w = world(seen.on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'xhigh' }) })
  await armA($, w)
  await step($, 'opus', 'm1', undefined, 'high')
  await step($, 'opus', 'm1', undefined, 'high')
  await step($, 'opus', 'm2')
  expect([seen.sent.filter(e => e.turnId === 'm1' || e.turnId === 'm2').map(e => [e.turnId, e.effort]), linesA(w, 'effort').map(l => l.effort)]).toEqual([
    [['m1', 'xhigh'], ['m1', 'xhigh'], ['m2', 'xhigh']], ['xhigh', 'xhigh'],
  ])
})

test("PUB P20: B the effort never touches a step that carries an agentId: a subagent's request keeps its own effort, and no effort line is written for it", async ($, on) => {
  const seen = sentB(on)
  const w = world(seen.on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'low' }) })
  await armA($, w)
  await step($, 'opus', 'v1t', 'v1', 'max')
  await step($, 'opus', 'v2t', 'v2')
  const checker = seen.sent.filter(e => e.agentId !== undefined).map(e => [e.agentId, e.effort ?? null, 'effort' in e])
  expect([checker, linesA(w, 'effort').length]).toEqual([[['v1', 'max', true], ['v2', null, false]], 0])
})

test('PUB P20: B an unset effort leaves every step as it came, byte for byte, and writes no effort line; a request on another model is pinned with no effort added', async ($, on) => {
  const seen = sentB(on)
  const w = world(seen.on, threeB())
  await armA($, w)
  await step($, 'opus', 'm1', undefined, 'high')
  await step($, 'opus', 'm2')
  await step($, 'haiku', 'm3')
  expect([seen.sent.filter(e => ['m1', 'm2', 'm3'].includes(String(e.turnId))).map(e => JSON.stringify(e)), linesA(w, 'effort').length]).toEqual([[
    JSON.stringify({ turnId: 'm1', index: 0, model: 'opus', messageCount: 1, effort: 'high' }), JSON.stringify({ turnId: 'm2', index: 0, model: 'opus', messageCount: 1 }),
    JSON.stringify({ turnId: 'm3', index: 0, model: 'opus', messageCount: 1 }),
  ], 0])
})

test('PUB P20: B the effort is never applied with no run armed: the step goes as it came and no line is written', async ($, on) => {
  const seen = sentB(on)
  const w = world(seen.on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'max' }) })
  await $.session.start(START)
  await step($, 'opus', 'm1', undefined, 'low')
  expect([seen.sent.filter(e => e.turnId === 'm1').map(e => e.effort), linesA(w, 'effort').length]).toEqual([['low'], 0])
})

test("PUB P20: B the effort never changes the model pin: a request naming another model goes on the run's, with the effort, and one model-pinned line", async ($, on) => {
  const seen = sentB(on)
  const w = world(seen.on, { ...threeB(), [LOCAL_B]: machineB({ effort: 'medium' }) })
  await armA($, w)
  await step($, 'opus', 'm1')
  await step($, 'haiku', 'm2', undefined, 'high')
  expect([seen.sent.filter(e => e.turnId === 'm1' || e.turnId === 'm2').map(e => [e.model, e.effort]), loopB(w).model, linesA(w, 'model-pinned').map(l => [l.asked, l.pinned])]).toEqual([
    [['opus', 'medium'], ['opus', 'medium']], 'opus', [['haiku', 'opus']],
  ])
})

// ---- 3. Settings' rows ----

test("PUB P20: B Settings draws Main effort with [ < ] [ > ] with no run armed and with one; a press steps it, answers with a toast, and the footer's [ Undo ] takes it back; Main's roles row keeps the host's effort", async ($, on) => {
  const w = world(on, threeB())
  await $.session.start(START)
  const ui = await bandC($, 45)
  const idle = [await settingB(ui, 'Main effort'), await stepKeysB(ui, 'effort')]
  const pressed = await pressAA(w, ui, 'step:effort:+')
  const kept = localB(w)?.effort
  await armA($, w)
  await step($, 'opus', 'm1', undefined, 'high')
  const armed = [await settingB(ui, 'Main  '), await settingB(ui, 'Main effort')]
  await pressAA(w, ui, 'step:effort:+')
  const id = String(changedB(w, 'effort').at(-1)?.id)
  await ui.press({ key: 'tab:focus' })
  const footer = await footerB(ui)
  const undone = await pressAA(w, ui, `undo:${id}`)
  expect([idle, pressed, kept, armed, footer, undone, localB(w)?.effort, changedB(w, 'effort').map(l => [l.from, l.to, l.undid ?? null])]).toEqual([
    ["Main effort ·········· [ < ] default [ > ] a run's main turns", ['step:effort:+']], ['✓ Main effort low · this machine'], 'low',
    ['Main — high', "Main effort ·········· [ < ] low [ > ] a run's main turns"], '✓ Main effort low → medium · you [ Undo ]', [], 'low',
    [['default', 'low', null], ['low', 'medium', null], ['medium', 'low', id]],
  ])
})

test("PUB P20: B Settings draws Notifications in the fold with [ < ] [ > ]; a press steps all, gates, none in order and answers with a toast", async ($, on) => {
  const w = world(on, threeB())
  await armA($, w)
  const ui = await bandC($, 45)
  const first = await settingB(ui, 'Notifications')
  const one = await pressAA(w, ui, 'step:notify:+')
  const two = await pressAA(w, ui, 'step:notify:+')
  const end = [await settingB(ui, 'Notifications'), await stepKeysB(ui, 'notify')]
  expect([first, one, two, end, localB(w)?.notify]).toEqual([
    "Notifications ········ [ < ] all [ > ] ATE's own notices", ['✓ Notifications gates · this machine'], ['✓ Notifications none · this machine'],
    ["Notifications ········ [ < ] none [ > ] ATE's own notices", ['step:notify:-']], 'none',
  ])
})

test("PUB P20: B ATE's tool's undo takes back a set of the effort in its minute, as the footer's [ Undo ] does", async ($, on) => {
  const w = world(on, threeB())
  await armA($, w)
  await setB($, 'effort', 'max')
  const set = localB(w)?.effort
  const undone = await undoAA($)
  expect([set, undone, localB(w)?.effort ?? null]).toEqual(['max', 'undone: Main effort default → max', null])
})

// ---- 4. The notification level's rule ----

test('PUB P20: B at none a halt sends no toast and no pop-up, each logged notice-suppressed with its kind; the halt itself, the band and the status line still show it', async ($, on) => {
  const w = await worldB(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  const toasts = w.seen.toasts.length
  await endsA($, w, 'Cannot go on.\n🛑 BLOCKED STOP')
  const ui = await bandC($)
  const rows = bandRows(await ui.drawn())
  expect([w.seen.toasts.slice(toasts).filter(text => text.startsWith('🛑')), popupsB(w), powershellB(w), suppressedB(w), loopB(w).halted !== null, rows.some(row => row.includes('[ Resume ]')),
    /halt/i.test(String(w.seen.status.at(-1)))]).toEqual([[], [], 0, [['halt', 'toast', 'none'], ['block', 'popup', 'none']], true, true, true])
})

test("PUB P20: B at none an approval sends no toast, no pop-up and no push, each logged; the gate still waits", async ($, on) => {
  const w = await worldB(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  const toasts = w.seen.toasts.length
  await endsA($, w, 'Need a YES.\n⏸️ APPROVAL STOP')
  expect([w.seen.toasts.slice(toasts).filter(text => text.startsWith('🔵')), popupsB(w), linesA(w, 'push').length, suppressedB(w), loopB(w).gate]).toEqual([
    [], [], 0, [['approval', 'toast', 'none'], ['approval', 'popup', 'none'], ['approval', 'push', 'none']], 'approval',
  ])
})

test("PUB P20: B at none a phase's compacting toast and the run's completion toast are not sent, each logged; the run still completes", async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  const toasts = w.seen.toasts.length
  await endsA($, w, PASS_0)
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  await endsA($, w, 'Phase 2 done.\n🟢 COMPLETION STOP')
  const kinds = suppressedB(w).map(each => each[0])
  expect([w.seen.toasts.slice(toasts).filter(text => text.includes('fresh context') || text.includes('every phase done')), kinds.includes('compacting'), kinds.includes('complete'),
    loopB(w).armed, loopB(w).baseline]).toEqual([[], true, true, false, 'COMPLETE'])
})

test("PUB P20: B at none a checker's FAIL sends no sent-back toast, logged; the phase's next try still starts", async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  checkerB(w)
  await $.turn.complete(turn('Check 1 FAIL\nVERDICT: FAIL', { agentId: 'v1' }))
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([w.seen.toasts.filter(text => text.includes('sent it back')), suppressedB(w), linesA(w, 'failed').length]).toEqual([[], [['sent-back', 'toast', 'none']], 1])
})

test("PUB P20: B a notice that goes at all is redacted as every toast is: a run named in a secret's shape is not shown in the sent-back toast", async ($, on) => {
  // A run's name of a secret's shape, built in pieces so no scan of this file finds one (as loop-2's S10p test does).
  const secret = ['gh', 'p_', 'c'.repeat(36)].join('')
  const w = world(on, threeB())
  await armA($, w)
  checkerB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), run: secret }))
  await $.turn.complete(turn('Check 1 FAIL\nVERDICT: FAIL', { agentId: 'v1' }))
  await w.clock.advance(1000)
  await w.clock.settle()
  const shown = w.seen.toasts.filter(text => text.includes('sent it back'))
  expect([shown.length, shown.some(text => text.includes(secret)), suppressedB(w)]).toEqual([1, false, []])
})

test("PUB P20: B at none a quiet checker's turn-quiet toast and notification and its overdue toast are not sent, each logged; the overdue checker is still replaced", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await armA($, w)
  checkerB(w)
  await step($, 'haiku', 'v1t', 'v1')
  await w.clock.advance(61 * 60_000)
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([w.seen.toasts.filter(text => text.includes('no step') || text.includes('no sign of life')), w.seen.notifies, suppressedB(w).slice(0, 2), linesA(w, 'turn-quiet').length,
    linesA(w, 'checker-overdue').length]).toEqual([[], [], [['turn-quiet', 'toast', 'none'], ['checker-overdue', 'toast', 'none']], 1, 1])
})

test("PUB P20: B at none a new item's pop-up and a window's start pop-up are not sent, each logged, and the start is settled with no second try and no failure toast", { timeoutMs: 30_000 }, async ($, on) => {
  // The window opens 2 minutes after the arm, yesterday's start sent: the first item waits outside it, and the start lists it.
  const w = world(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) }, undefined, { hours: hoursB(2, 62), popup: electedB(T0_B + 120_000 - 86_400_000) })
  await w.clock.set(T0_B)
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await w.clock.settle()
  await w.clock.advance(3 * 60_000)
  await raiseA($, { kind: 'goal', text: 'which size' })
  await w.clock.settle()
  await w.clock.advance(3 * 60_000)
  const popup = JSON.parse(String(w.store.get('popup'))) as Record<string, any>
  expect([linesA(w, 'popup-deferred').map(l => l.kind), powershellB(w), suppressedB(w), [popup.lastWindow?.sent, popup.lastWindow?.settled],
    w.seen.toasts.filter(text => text.includes('start pop-up'))]).toEqual([['item'], 0, [['start', 'popup', 'none'], ['item', 'popup', 'none']], [false, true], []])
})

test('PUB P20: B at none a restart\'s takeover sends no toast, logged; the run is still taken and kicked', async ($, on) => {
  const left = { [`loop:${ROOT}`]: { ...freshState(LEDGER, 2), owner: 'sess-1', beat: 0, rekicks: 1, mark: 'first-process' } }
  const w = world(on, { [LEDGER]: ledgerAt(2, 1), [LOCAL_B]: machineB({ notify: 'none' }) }, undefined, left)
  await w.clock.advance(5000)
  await $.session.start(START)
  await w.clock.advance(3500)
  expect([w.seen.toasts.filter(text => text.includes('took the run over')), suppressedB(w), linesA(w, 'resume-after-restart').length, w.seen.submits.length]).toEqual([
    [], [['take', 'toast', 'none']], 1, 1,
  ])
})

test("PUB P20: B at none the plan page's failed write and a root move's halt send no toast, each logged; the run goes on, then halts", async ($, on) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  const fail = { on: false }
  const failing = ((event: string, ...rest: unknown[]) => {
    if (event !== 'fs.write') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      if (fail.on && String((args[1] as { path: string }).path).replace(/\\/g, '/').endsWith('/todo-ops/RUN/plan.html')) throw new Error('disk full')
      return handler(...args)
    })
  }) as unknown as Parameters<typeof world>[0]
  const page = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
  const w = world(failing, { ...threeB(), [`${RUN_DIR}/plan.html`]: page, [LOCAL_B]: machineB({ notify: 'none' }) })
  w.ctl.git['symbolic-ref --quiet --short HEAD'] = { stdout: 'main\n' }
  await armA($, w)
  fail.on = true
  await endsA($, w, PASS_0)
  const paged = [linesA(w, 'page-unwritten').length, loopB(w).halted]
  fail.on = false
  w.ctl.root = 'C:/toy/sub'
  await $.turn.complete(turn('Phase 1 done.\n🟡 COMPACTION STOP'))
  await w.clock.advance(5000)
  await w.clock.settle()
  expect([paged, w.seen.toasts.filter(text => text.includes('plan page could not be written') || text.includes("the session's folder moved")),
    ['page-unwritten', 'tripwire'].map(kind => suppressedB(w).filter(each => each[0] === kind).length), linesA(w, 'root-moved').length]).toEqual([[1, null], [], [1, 1], 1])
})

test("PUB P20: B at gates an approval's toast, pop-up and push still go, the toast redacted as ever, and a new item's pop-up, and a 🛑 halt's toast and block pop-up (Phase 22, L1-4); a compacting toast does not", async ($, on) => {
  const secret = `${'gh'}${'p_'}${'b'.repeat(15)}${'8'.repeat(15)}`
  const w = await worldB(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'gates' }) })
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md reserve=deps')
  await w.clock.settle()
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await w.clock.settle()
  await endsA($, w, PASS_0)
  await endsA($, w, 'Cannot go on.\n🛑 BLOCKED STOP')
  const dropped = [w.seen.toasts.filter(text => text.startsWith('🛑') || text.includes('fresh context')), suppressedB(w).map(each => [each[0], each[1]])]
  await typedB($, w, 'resume')
  await endsA($, w, `I need it.\nRESERVED: deps ${secret}\n⏸️ APPROVAL STOP`)
  const approval = w.seen.toasts.filter(text => text.startsWith('🔵 needs you · '))
  expect([dropped, approval.length, approval.every(text => text.includes('[REDACTED]') && !text.includes(secret)), popupsB(w),
    linesA(w, 'push').map(l => String(l.reason).includes(secret)), suppressedB(w).length]).toEqual([
    [['🛑 halted · RUN phase 1: blocked'], [['compacting', 'toast']]], 1, true, ['item', 'block', 'halt'], [false], 1,
  ])
})

test("PUB P20: B at none no reply is filtered: the tool's replies, a press's toast, verify's test pop-up and the until reset's toast all still go", async ($, on) => {
  const w = await worldB(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) })
  await $.session.start(START)
  const verified = await callAA($, { action: 'verify', claude: { state: 'present', found: '2.1.300' }, named: [] })
  // With no run armed its popup-sent line goes to the debug log; the pop-up itself is the script's run.
  const popups = powershellB(w)
  const ui = await bandC($, 45)
  await settingB(ui, 'Notifications')
  const pressed = await pressAA(w, ui, 'step:notify:-')
  const reply = await setB($, 'notify', 'none')
  await armA($, w)
  await callAA($, { action: 'set', setting: 'until', value: 'phase 0' })
  await endsA($, w, PASS_0)
  const halted = loopB(w).halted
  await typedB($, w, 'resume')
  expect([verified.includes('A test pop-up: shown at'), popups, pressed, reply.startsWith('**ATE · notify set**'), halted,
    w.seen.toasts.filter(text => text === 'ATE: continue until is back to all (it was phase 0)').length, suppressedB(w).every(each => each[0] === 'pause' || each[0] === 'compacting')]).toEqual([
    true, 1, ['✓ Notifications gates · this machine'], true, 'until reached: phase 0', 1, true,
  ])
})

test('PUB P20: B office hours apply first: outside them a new item at none is deferred as ever, and no notice-suppressed line is written', async ($, on) => {
  const w = await worldB(on, { ...threeB(), [LOCAL_B]: machineB({ notify: 'none' }) }, false)
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await w.clock.settle()
  expect([linesA(w, 'popup-deferred').map(l => l.kind), suppressedB(w), powershellB(w)]).toEqual([['item'], [], 0])
})

test("PUB P20: B at all, the default, every notice goes as today: a halt's toast and pop-up, and no notice-suppressed line", async ($, on) => {
  const w = await worldB(on, threeB())
  await armA($, w)
  await endsA($, w, 'Cannot go on.\n🛑 BLOCKED STOP')
  expect([w.seen.toasts.filter(text => text.startsWith('🛑 halted · ')).length, popupsB(w), suppressedB(w)]).toEqual([1, ['block'], []])
})
