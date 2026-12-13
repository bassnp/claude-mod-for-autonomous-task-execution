// Phase 20, slice C (DECISIONS 878 (a) to (d)): the band's details. The footer's Approved and Denied lines after an
// approval stop's answer; Office hours' [ < ] [ > ] over a few set windows, through the tool's own path; hiding and
// showing the band by plain words (two acts of ATE's tool), a hidden band shown again by itself at any halt or approval
// stop; and the pause's own look (polish entries 4, 8, 9): ⏸️ in the status line and its toast, calm colours, and Next.
// The tags in the names, `(footer)`, `(hours)`, `(hide)` and `(pause)`, pick these tests for each planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import type { LoopView } from '../types'
import * as DASH from '../hooks/dash'
import { test, world, ROOT, START, LEDGER, ledgerAt, filesB, block, armA, armed, endsA, callAA, setAA, linesA, loopB, bandC, tabC, pressAA, turn, bandRows, shownOf } from './kit'

const threeC = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
type BandC = Awaited<ReturnType<typeof bandC>>
const keysC = async (ui: BandC) => (await ui.findAll({ type: 'Button' })).map(each => String(each.key))
const rowsC = async (ui: BandC) => bandRows(await ui.drawn()).map(row => row.replace(/\s+/g, ' ').trim())
const footerC = async (ui: BandC) => (await rowsC(ui)).at(-1)
// Settings opened at its first page, then paged down (its fold opened on the way) until the row named shows: that row,
// its runs of spaces made one; null where no page has it.
const settingC = async (ui: BandC, name: string) => {
  await ui.press({ key: 'tab:settings' })
  for (let i = 0; i < 16 && (await keysC(ui)).includes('page:up'); i++) await ui.press({ key: 'page:up' })
  for (let i = 0; i < 16; i++) {
    const rows = await tabC(ui)
    const found = rows.find(each => each.trim().startsWith(name))
    if (found !== undefined) return found.replace(/\s+/g, ' ').trim()
    const keys = await keysC(ui)
    if (keys.includes('fold:settings') && rows.some(each => each.includes('more settings'))) await ui.press({ key: 'fold:settings' })
    else if (keys.includes('page:down')) await ui.press({ key: 'page:down' })
    else return null
  }
  return null
}
const stepKeysC = async (ui: BandC, key: string) => (await keysC(ui)).filter(each => each.startsWith(`step:${key}:`))
const hoursRow = (value: string, hint = 'when pop-ups may come') => `Office hours ········· [ < ] ${value} [ > ] ${hint}`
// A message typed by the operator in the terminal.
const typedC = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}
const statusC = (w: ReturnType<typeof world>) => String(w.seen.status.at(-1)).replace(/ · \d+ compactions? · .*$/, '')
const storedHours = (w: ReturnType<typeof world>) => {
  const held = w.store.get('hours')
  return held === undefined ? null : JSON.parse(String(held)) as Record<string, unknown>
}
// The hours tests page Settings again and again; a sharded run under load stretches them past the 5000 ms default.
const HOURS_LONG = { timeoutMs: 20_000 }
const PRESS_C = 'a button press in the ATE band (terminal)'
const APPROVAL_C = 'Need a YES.\n⏸️ APPROVAL STOP'
const BLOCKED_C = 'I am stuck.\n🛑 BLOCKED STOP'
const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'
const PASS_1 = 'Phase 1 done.\n🟡 COMPACTION STOP'
const HIDDEN_C = `band-hidden:${ROOT}`
const hideC = ($: Engine, extra: Record<string, unknown> = {}) => callAA($, { action: 'hide-band', ...extra })
const showC = ($: Engine, extra: Record<string, unknown> = {}) => callAA($, { action: 'show-band', ...extra })
// What the band draws: the engine's own (`engine`, the kit's stand-in for whatever lies beneath) where ATE draws
// nothing above the prompt, else ATE's rows.
const drawnC = async (ui: BandC) => {
  const tree = await ui.drawn()
  return bandRows(tree).length === 0 ? shownOf(tree) : 'ATE'
}

// ---- (a) The footer's Approved and Denied lines ----

test("PUB P20: C (footer) a press of In Focus's Approve at an approval stop shows ✓ Approved · you in the footer for its minute, with no Undo, then the line goes", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  await endsA($, w, APPROVAL_C)
  const ui = await bandC($)
  const asked = (await keysC(ui)).filter(key => key === 'approve' || key === 'deny')
  await pressAA(w, ui, 'approve')
  const shown = [await footerC(ui), (await keysC(ui)).filter(key => key.startsWith('undo:') || key.startsWith('unanswer:'))]
  await w.clock.advance(61_000)
  await w.clock.settle()
  const later = (await rowsC(ui)).some(row => row.includes('Approved'))
  expect([asked, loopB(w).gate ?? null, loopB(w).halted, linesA(w, 'operator').map(l => [l.answer, l.via]), shown, later]).toEqual([
    ['approve', 'deny'], null, null, [['approve', PRESS_C]], ['✓ Approved · you', []], false,
  ])
})

test("PUB P20: C (footer) a press of In Focus's Deny at an approval stop shows ✓ Denied · you in the footer, with no Undo", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  await endsA($, w, APPROVAL_C)
  const ui = await bandC($)
  await pressAA(w, ui, 'deny')
  expect([loopB(w).gate ?? null, linesA(w, 'operator').map(l => [l.answer, l.via]), await footerC(ui), (await keysC(ui)).filter(key => key.startsWith('undo:'))]).toEqual([
    null, [['deny', PRESS_C]], '✓ Denied · you', [],
  ])
})

test('PUB P20: C (footer) an approval typed in the chat takes the same path as the press: its operator line, and the footer shows ✓ Approved · you', async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  await endsA($, w, APPROVAL_C)
  const ui = await bandC($)
  await typedC($, w, 'approve')
  expect([loopB(w).gate ?? null, linesA(w, 'operator').map(l => [l.answer, l.via]), await footerC(ui)]).toEqual([
    null, [['approve', 'a typed reply in the terminal']], '✓ Approved · you',
  ])
})

test("PUB P20: C (footer) the add-on's own answer from the grant file is no operator act: its gate closes and the footer shows no Approved line", async ($, on) => {
  const w = world(on, {
    [LEDGER]: ledgerAt(1, 0), [`${ROOT}/package.json`]: JSON.stringify({ name: 'site', dependencies: { express: '^5' } }, null, 2),
    [`${ROOT}/.ate/grants.jsonl`]: `${JSON.stringify({ at: '2026-10-01T12:00:00.000Z', kind: 'grant', names: ['zod'], via: 'the pane' })}\n`,
  })
  await armed($, 1, ' reserve=deps')
  await w.clock.settle()
  const ui = await bandC($)
  await w.clock.advance(1000)
  await $.turn.complete(turn('I need it.\nRESERVED: deps zod\n⏸️ APPROVAL STOP'))
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([linesA(w, 'operator').map(l => [l.answer, l.via]), loopB(w).halted, (await rowsC(ui)).some(row => row.includes('Approved'))]).toEqual([
    [['approve', "the operator's decision on file"]], null, false,
  ])
})

// ---- (b) Office hours' [ < ] [ > ] ----

test("PUB P20: C (hours) Settings' Office hours row steps off, 09:00-17:00 weekdays, 17:00-22:00 daily, 08:00-22:00 daily in that order; the ends do not wrap, an end's arrow drawn off; the row shows the setting the arrows change", HOURS_LONG, async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($, 45)
  const seen: unknown[] = [[await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')]]
  const toasts: string[][] = []
  for (const _ of [1, 2, 3]) {
    toasts.push(await pressAA(w, ui, 'step:office_hours:+'))
    seen.push([await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')])
  }
  toasts.push(await pressAA(w, ui, 'step:office_hours:-'))
  seen.push([await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')])
  expect([seen, toasts, loopB(w).hours, storedHours(w)?.days]).toEqual([
    [
      [hoursRow('off'), ['step:office_hours:+']],
      [hoursRow('09:00-17:00 weekdays'), ['step:office_hours:-', 'step:office_hours:+']],
      [hoursRow('17:00-22:00 daily'), ['step:office_hours:-', 'step:office_hours:+']],
      [hoursRow('08:00-22:00 daily'), ['step:office_hours:-']],
      [hoursRow('17:00-22:00 daily'), ['step:office_hours:-', 'step:office_hours:+']],
    ],
    [
      ['✓ Office hours 09:00-17:00 weekdays · RUN takes them'],
      ['✓ Office hours 17:00-22:00 daily · RUN keeps 09:00-17:00 weekdays until its next arm'],
      ['✓ Office hours 08:00-22:00 daily · RUN keeps 09:00-17:00 weekdays until its next arm'],
      ['✓ Office hours 17:00-22:00 daily · RUN keeps 09:00-17:00 weekdays until its next arm'],
    ],
    { start: '09:00', end: '17:00', days: 'weekdays' }, 'daily',
  ])
})

test("PUB P20: C (hours) a step goes the tool's own way: the store's record with the press's via, its setting-changed and hours-set lines, a run armed with none adopting the first hours, and the footer's line with [ Undo ], which puts all of it back", HOURS_LONG, async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($, 45)
  await settingC(ui, 'Office hours')
  await pressAA(w, ui, 'step:office_hours:+')
  const changed = linesA(w, 'setting-changed').filter(l => l.key === 'office_hours')
  const id = String(changed.at(-1)?.id)
  const record = storedHours(w)
  const set = [record?.start, record?.end, record?.days, record?.via, loopB(w).hours,
    changed.map(l => [l.from, l.to, l.via, /^y\d+$/.test(String(l.id))]), linesA(w, 'hours-set').map(l => [l.start, l.end, l.days]), linesA(w, 'hours-adopted').map(l => l.run)]
  await ui.press({ key: 'tab:focus' })
  const footer = await footerC(ui)
  const undone = await pressAA(w, ui, `undo:${id}`)
  expect([set, footer, undone, storedHours(w), loopB(w).hours ?? null, linesA(w, 'hours-adoption-undone').map(l => l.undid), await footerC(ui)]).toEqual([
    ['09:00', '17:00', 'weekdays', PRESS_C, { start: '09:00', end: '17:00', days: 'weekdays' },
      [['off', '09:00-17:00 weekdays', PRESS_C, true]], [['09:00', '17:00', 'weekdays']], ['RUN']],
    '✓ Office hours off → 09:00-17:00 weekdays · you [ Undo ]', [], null, null, [id], '↶ Office hours off → 09:00-17:00 weekdays · you · undone',
  ])
})

test('PUB P20: C (hours) a current window that is none of the presets is kept in the cycle after the last while it is in force, and a step keeps the current timer=', HOURS_LONG, async ($, on) => {
  const w = world(on, threeC())
  await $.session.start(START)
  await setAA($, 'office_hours', '10:00-16:00 daily timer=30')
  await armA($, w)
  const ui = await bandC($, 45)
  const first = [await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')]
  const down = await pressAA(w, ui, 'step:office_hours:-')
  const left = [await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours'), storedHours(w)?.timerMinutes]
  await pressAA(w, ui, 'step:office_hours:+')
  const back = [await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours'), storedHours(w)?.timerMinutes]
  expect([first, down, left, back, loopB(w).hours]).toEqual([
    [hoursRow('10:00-16:00 daily timer=30'), ['step:office_hours:-']],
    ['✓ Office hours 08:00-22:00 daily timer=30 · RUN keeps 10:00-16:00 daily until its next arm'],
    [hoursRow('08:00-22:00 daily timer=30'), ['step:office_hours:-', 'step:office_hours:+'], 30],
    [hoursRow('10:00-16:00 daily timer=30'), ['step:office_hours:-'], 30],
    { start: '10:00', end: '16:00', days: 'daily' },
  ])
})

test('PUB P20: C (hours) a custom window the run does not hold leaves the cycle once a step leaves it; a step to off and back drops nothing else', HOURS_LONG, async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  await setAA($, 'office_hours', '09:00-17:00 weekdays')
  await setAA($, 'office_hours', '10:00-16:00 daily')
  const ui = await bandC($, 45)
  const first = [await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')]
  await pressAA(w, ui, 'step:office_hours:-')
  const left = [await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours')]
  expect([first, left, loopB(w).hours]).toEqual([
    [hoursRow('10:00-16:00 daily'), ['step:office_hours:-']],
    [hoursRow('08:00-22:00 daily'), ['step:office_hours:-']],
    { start: '09:00', end: '17:00', days: 'weekdays' },
  ])
})

test("PUB P20: C (hours) where another session holds the run, the Office hours arrows are drawn off, as Yolo's are", HOURS_LONG, async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'sess-9', mark: 'another-process', beat: Number(await w.clock.now()) }))
  const ui = await bandC($, 45)
  expect([await settingC(ui, 'Office hours'), await stepKeysC(ui, 'office_hours'), await stepKeysC(ui, 'yolo')]).toEqual([hoursRow('off'), [], []])
})

// ---- (c) Hide and show the band, by plain words ----

test("PUB P20: C (hide) hide-band through ATE's tool with a run armed: the band draws nothing above the prompt, the store keeps band-hidden:<root>, one band-hidden line and its session-act, a reply in the act's shape; the status line goes on; the tool names both acts", async ($, on) => {
  const described: string[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'tool.register') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const e = args[1] as { name?: unknown; description?: unknown }
      if (e.name === 'ate_change') described.push(String(e.description))
      return handler(...args)
    })
  }) as unknown as typeof on
  const w = world(wrapped, threeC())
  await armA($, w)
  const ui = await bandC($)
  const before = await drawnC(ui)
  const said = await hideC($, { words: 'hide the band' })
  const after = await drawnC(ui)
  const draws = w.seen.status.length
  await w.clock.advance(60_000)
  await w.clock.settle()
  const held = JSON.parse(String(w.store.get(HIDDEN_C))) as Record<string, unknown>
  const schema = w.seen.schemas.ate_change as { properties: { action: { enum: string[] } } }
  expect([before, said.startsWith('**ATE · band hidden**\n\n'), after, [held.schema, typeof held.at, held.via], linesA(w, 'band-hidden').map(l => l.via),
    linesA(w, 'session-act').map(l => [l.act, l.words]), w.seen.status.length > draws, statusC(w), schema.properties.action.enum.filter(each => each.endsWith('-band')),
    described.at(-1)?.includes('hide-band') === true && described.at(-1)?.includes('show-band') === true]).toEqual([
    'ATE', true, 'engine', [1, 'string', `ATE's tool, asked "hide the band"`], [`ATE's tool, asked "hide the band"`], [['hide-band', 'hide the band']], true,
    '\u{1F6E0}\u{FE0F} Running · Phase 0', ['hide-band', 'show-band'], true,
  ])
})

test("PUB P20: C (hide) show-band draws the band again and clears the key; asking for the state the band has already answers unchanged and writes nothing", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($)
  const shownAlready = await showC($)
  await hideC($)
  const at = (JSON.parse(String(w.store.get(HIDDEN_C))) as Record<string, unknown>).at
  await w.clock.advance(5000)
  const hiddenAlready = await hideC($)
  const still = [(JSON.parse(String(w.store.get(HIDDEN_C))) as Record<string, unknown>).at === at, await drawnC(ui)]
  const shown = await showC($)
  expect([shownAlready, hiddenAlready, still, shown.startsWith('**ATE · band shown**\n\n'), w.store.get(HIDDEN_C), await drawnC(ui),
    linesA(w, 'band-hidden').length, linesA(w, 'band-shown').length]).toEqual([
    '**ATE · band unchanged**\n\nit is shown already; nothing changed.', '**ATE · band unchanged**\n\nit is hidden already; nothing changed.', [true, 'engine'], true,
    undefined, 'ATE', 1, 1,
  ])
})

test('PUB P20: C (hide) a hidden band is shown again by itself at a halt, its key cleared and one band-shown line, the halt toast still sent; it stays shown after the resume', async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($)
  await hideC($)
  const hidden = await drawnC(ui)
  const toasts = w.seen.toasts.length
  await endsA($, w, BLOCKED_C)
  const reason = String(loopB(w).halted)
  const halted = [await drawnC(ui), (await keysC(ui)).includes('resume'), w.store.get(HIDDEN_C), linesA(w, 'band-shown').map(l => l.why),
    w.seen.toasts.slice(toasts).filter(text => text.startsWith('🛑 halted'))]
  await typedC($, w, 'resume')
  expect([hidden, halted, loopB(w).halted, await drawnC(ui), w.store.get(HIDDEN_C)]).toEqual([
    'engine', ['ATE', true, undefined, ['halt'], [`🛑 halted · RUN phase 0: ${reason}`]], null, 'ATE', undefined,
  ])
})

test("PUB P20: C (hide) a hidden band is shown again by itself at an approval stop and at a pause's halt, its key cleared each time", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($)
  await hideC($)
  await endsA($, w, APPROVAL_C)
  const approval = [await drawnC(ui), (await keysC(ui)).includes('approve'), w.store.get(HIDDEN_C)]
  await pressAA(w, ui, 'approve')
  await hideC($)
  const hidden = await drawnC(ui)
  await callAA($, { action: 'pause', words: 'hold on' })
  const paused = [await drawnC(ui), (await keysC(ui)).includes('resume'), w.store.get(HIDDEN_C)]
  expect([approval, hidden, paused, linesA(w, 'band-shown').map(l => l.why)]).toEqual([['ATE', true, undefined], 'engine', ['ATE', true, undefined], ['approval', 'halt']])
})

test('PUB P20: C (hide) with no run armed the band hides and shows too; the state outlives a restart of the session and holds in another window of the project', async ($, on) => {
  const w = world(on, threeC())
  await $.session.start(START)
  await w.clock.settle()
  const ui = await bandC($)
  const ready = await drawnC(ui)
  const said = await hideC($)
  const hidden = await drawnC(ui)
  await ui.unmount()
  await $.session.start(START)
  await w.clock.settle()
  const again = await bandC($)
  const restarted = await drawnC(again)
  await again.unmount()
  w.ctl.session = 'sess-2'
  await $.session.start(START)
  await w.clock.settle()
  const other = await bandC($)
  const elsewhere = await drawnC(other)
  await showC($)
  expect([ready, said.startsWith('**ATE · band hidden**'), hidden, restarted, elsewhere, await drawnC(other), w.store.get(HIDDEN_C)]).toEqual([
    'ATE', true, 'engine', 'engine', 'engine', 'ATE', undefined,
  ])
})

test("PUB P20: C (hide) the acts are refused from a subagent, Nothing changed; hide-band is refused while the run is halted, since a halt shows the band", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const sub = await hideC($, { agentId: 'a1' })
  const subKey = w.store.get(HIDDEN_C)
  await endsA($, w, BLOCKED_C)
  const reason = String(loopB(w).halted)
  const halted = await hideC($)
  expect([sub, subKey, halted, w.store.get(HIDDEN_C), linesA(w, 'band-hidden').length]).toEqual([
    '**ATE · change refused**\n\nthe call came from a subagent; only the main session hears the operator. Nothing changed.', undefined,
    `**ATE · hide-band refused**\n\nthe run is halted (${reason}), and a halt or an approval stop shows the band. Nothing changed.`, undefined, 0,
  ])
})

test('PUB P20: C (hide) a halt whose clear of the key the store could not make still draws the band at the halt, and so does a redraw that reads the key still there', async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($)
  await hideC($)
  w.ctl.storeDown = key => key.startsWith('band-hidden:')
  await endsA($, w, BLOCKED_C)
  w.ctl.storeDown = false
  const halted = [typeof loopB(w).halted, typeof w.store.get(HIDDEN_C), await drawnC(ui), (await keysC(ui)).includes('resume')]
  // A redraw with no write of the run between (paging), the key still in the store: the halt draws the band whatever it holds.
  await ui.press({ key: 'tab:settings' })
  await ui.press({ key: 'tab:focus' })
  expect([halted, typeof w.store.get(HIDDEN_C), await drawnC(ui), (await keysC(ui)).includes('resume')]).toEqual([['string', 'string', 'ATE', true], 'string', 'ATE', true])
})

// ---- (d) The pause's own look ----

test("PUB P20: C (pause look) a pause's halt reads ⏸️ in the status line and in its halt toast: the at-once pause, the pause after this phase and continue until", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const shownSince = (from: number) => w.seen.toasts.slice(from).filter(text => /^(?:🛑 halted|⏸️ paused) · /.test(text))
  let from = w.seen.toasts.length
  await callAA($, { action: 'pause', words: 'hold on' })
  const once = [statusC(w), shownSince(from)]
  await typedC($, w, 'resume')
  await callAA($, { action: 'pause-after' })
  from = w.seen.toasts.length
  await endsA($, w, PASS_0)
  const after = [statusC(w), shownSince(from)]
  await typedC($, w, 'resume')
  await callAA($, { action: 'set', setting: 'until', value: 'phase 1' })
  from = w.seen.toasts.length
  await endsA($, w, PASS_1)
  const until = [statusC(w), shownSince(from)]
  expect([once, after, until]).toEqual([
    ['⏸️ Paused · Phase 0', ['⏸️ paused · RUN phase 0: paused through ATE\'s tool: "hold on"']],
    ['⏸️ Paused · Phase 1', ['⏸️ paused · RUN: paused after phase 0']],
    ['⏸️ Paused · Phase 2', ['⏸️ paused · RUN: until reached: phase 1']],
  ])
})

test('PUB P20: C (pause look) every other halt keeps 🛑 in the status line and its toast', async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const from = w.seen.toasts.length
  await endsA($, w, BLOCKED_C)
  expect([statusC(w), w.seen.toasts.slice(from).filter(text => /^(?:🛑 halted|⏸️ paused) · /.test(text))]).toEqual([
    '🛑 Halted · Phase 0', [`🛑 halted · RUN phase 0: ${String(loopB(w).halted)}`],
  ])
})

// The look's sample run, as In Focus draws it from ATE's own view (a pure draw).
const NOW_C = new Date('2026-10-24T14:20:00').getTime()
const phasesC = (live: number) => [1, 2, 3, 4, 5, 6].map(n => ({
  n, status: n < live ? 'done' : n === live ? 'in-progress' : 'pending', attempts: n > live ? 0 : 1,
  startedAt: n <= live ? new Date(NOW_C - 600_000).toISOString() : null, doneAt: n < live ? new Date(NOW_C - 300_000).toISOString() : null,
}))
const VIEW_C: LoopView = {
  armed: true, ledger: 'C:/toy/todo-ops/TOY5/LEDGER.md', index: '4', rekicks: 0, compactions: 0, halted: null, waiting: null, gate: null, lastBanner: null,
  run: 'TOY5', title: 'Search', attempt: 1, done: 3, total: 6, checking: false, asks: [], limitWait: false, escape: false, phases: phasesC(4), openItems: 0,
  haltedAt: null, backAt: null,
}
const drawC = (view: LoopView, extra: Partial<DASH.DashInput> = {}) =>
  DASH.dash({ presence: 'run', view, planned: null, now: NOW_C, bodyColumns: 75, maxRows: 17, ui: { tab: 'focus', offset: 0, opened: false }, ...extra }).rows
const textC = (row: DASH.Span[]) => row.map(span => span.text).join('').replace(/\s+$/, '')
const nextC = (view: LoopView, extra: Partial<DASH.DashInput> = {}) => drawC(view, extra).map(textC).find(row => row.startsWith('Next  ')) ?? null
const barsC = (rows: DASH.Span[][]) => [...new Set(rows.filter(row => row[0]?.text === '▎ ').map(row => row[0]?.look.color))]

test("PUB P20: C (pause look) [ Pause after this phase ] is drawn in the change role, blue, not the stop role's red; a pause's halt block takes the same blue, and a fault's halt block stays red", () => {
  const button = drawC(VIEW_C).flat().find(span => span.button?.key === 'pause-after')
  const cancel = drawC({ ...VIEW_C, pauseAfter: 4 }).flat().find(span => span.button?.key === 'pause-after')
  const paused = { ...VIEW_C, halted: 'paused after phase 3', paused: true, haltedAt: NOW_C - 60_000 }
  const fault = { ...VIEW_C, halted: 'handoff: the operator must act', haltedAt: NOW_C - 60_000 }
  expect([[button?.button?.role, button?.look], [cancel?.button?.role, cancel?.text], barsC(drawC(paused, { paused: true })), barsC(drawC(fault))]).toEqual([
    ['change', { color: 'suggestion' }], ['change', '[ Cancel pause ]'], ['suggestion'], ['error'],
  ])
})

test("PUB P20: C (pause look) In Focus's Next says when a pause after this phase is set and when a Continue until rule other than all is set, both together, in each state that names what follows the phase; with neither it reads as today", () => {
  const checking = { ...VIEW_C, checking: true }
  const compacting = { ...VIEW_C, index: '5', moment: { kind: 'compacting' as const, cause: 'pass' as const, from: 4, next: 5 } }
  expect([
    nextC(VIEW_C), nextC({ ...VIEW_C, pauseAfter: 4 }), nextC({ ...VIEW_C, until: 'phase 6' }), nextC({ ...VIEW_C, pauseAfter: 4, until: 'phase 6' }),
    nextC(checking), nextC({ ...checking, until: '18:30' }), nextC({ ...checking, pauseAfter: 4 }),
    nextC(compacting), nextC({ ...compacting, pauseAfter: 5, until: '2h' }), nextC({ ...VIEW_C, until: null, pauseAfter: null }),
  ]).toEqual([
    'Next  phase 5', 'Next  the run pauses after phase 4', 'Next  phase 5 · until phase 6', 'Next  the run pauses after phase 4 · until phase 6',
    'Next  the verdict, then phase 5', 'Next  the verdict, then phase 5 · until 18:30', 'Next  the run pauses after phase 4',
    'Next  phase 5', 'Next  the run pauses after phase 5 · until 2h', 'Next  phase 5',
  ])
})

test("PUB P20: C (pause look) the band's Next reads the run as stored: as today with nothing set, then the rule, the pause with it, the pause alone, and as today once both are gone", async ($, on) => {
  const w = world(on, threeC())
  await armA($, w)
  const ui = await bandC($)
  const next = async () => (await rowsC(ui)).find(row => row.startsWith('Next ')) ?? null
  const plain = await next()
  await callAA($, { action: 'set', setting: 'until', value: 'phase 2' })
  const rule = await next()
  await callAA($, { action: 'pause-after' })
  const both = await next()
  await callAA($, { action: 'set', setting: 'until', value: 'all' })
  const pause = await next()
  await callAA($, { action: 'pause-after-off' })
  expect([plain, rule, both, pause, await next()]).toEqual([
    'Next phase 1', 'Next phase 1 · until phase 2', 'Next the run pauses after phase 0 · until phase 2', 'Next the run pauses after phase 0', 'Next phase 1',
  ])
})
