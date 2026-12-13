// Office hours and the quiet timer's length: the setting's grammar, its window over local
// time, and the add-on's texts. Pure: nothing here reads the clock, the store or a file.

export type DayName = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
export type Days = 'daily' | 'weekdays' | 'weekends' | DayName[]
// The window a run takes at arm (`LoopState.hours`).
export type HoursWindow = { start: string; end: string; days: Days }
// The setting: one record per profile in the add-on's store, under HOURS_KEY.
export type HoursSetting = HoursWindow & { schema: 1; timerMinutes?: number; setAt: string; setBy: string; via: string }
export type HoursRefusal = 'time' | 'short' | 'midnight' | 'days' | 'timer' | 'form'
export type HoursWords = { off: true } | { hours: HoursWindow & { timerMinutes?: number } } | { why: HoursRefusal; text: string }

export const HOURS_KEY = 'hours'
export const HOURS_FORM = 'The form: <HH:MM>-<HH:MM> [daily|weekdays|weekends|mon,...,sun] [timer=<minutes, 1 to 1440>], or off.'
const SHORTEST_MINUTES = 5
const REASONS: Record<HoursRefusal, string> = {
  time: 'each time is a 24-hour HH:MM, 00:00 to 23:59',
  short: 'the end must be at least 5 minutes after the start',
  midnight: 'a window across midnight is not taken in 1.0: the end must come after the start on the same day',
  days: 'the days are one word: daily, weekdays, weekends, or a comma list of mon to sun, each once',
  timer: 'timer= takes whole minutes, 1 to 1440',
  form: 'the window <HH:MM>-<HH:MM> is given once, with at most one days word and one timer=, or off alone',
}
// In the order of `Date.prototype.getUTCDay`.
const DAY_NAMES: DayName[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const DAY_MS = 86_400_000

// `timer=<minutes>`: whole minutes from 1 to 1440; undefined for any other word.
export function timerOf(word: string): number | undefined {
  const minutes = Number(/^timer=(\d+)$/.exec(word)?.[1] ?? Number.NaN)
  return minutes >= 1 && minutes <= 1440 ? minutes : undefined
}

// A 24-hour `HH:MM` as minutes past midnight; null for anything else.
function minutesOf(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time)
  return match === null ? null : Number(match[1]) * 60 + Number(match[2])
}

function daysOf(words: readonly string[]): Days | null {
  if (words.length === 0) return 'daily'
  const word = words[0] as string
  if (words.length > 1) return null
  if (word === 'daily' || word === 'weekdays' || word === 'weekends') return word
  const names = word.split(',')
  const known = names.every(name => (DAY_NAMES as string[]).includes(name))
  return known && new Set(names).size === names.length ? (names as DayName[]) : null
}

// Office hours' words, as ATE's tool's set takes them: `<HH:MM>-<HH:MM> [days] [timer=<minutes>]`, or `off` alone. A
// word with a digit that is no `timer=` is the window, any other word the days; a bad word is one refusal, its reason
// named.
export function parseHours(words: readonly string[]): HoursWords {
  const refused = (why: HoursRefusal) => ({ why, text: REASONS[why] })
  if (words.includes('off')) return words.length === 1 ? { off: true } : refused('form')
  const timers = words.filter(word => word.startsWith('timer='))
  const windows = words.filter(word => !word.startsWith('timer=') && /\d/.test(word))
  if (windows.length !== 1 || timers.length > 1) return refused('form')
  const ends = (windows[0] as string).split('-')
  const [start, end] = ends.length === 2 ? ends.map(minutesOf) : [null, null]
  if (start === null || end === null || start === undefined || end === undefined) return refused('time')
  if (end < start) return refused('midnight')
  if (end - start < SHORTEST_MINUTES) return refused('short')
  const days = daysOf(words.filter(word => !word.startsWith('timer=') && !/\d/.test(word)))
  if (days === null) return refused('days')
  const timerMinutes = timers.length === 0 ? undefined : timerOf(timers[0] as string)
  if (timers.length === 1 && timerMinutes === undefined) return refused('timer')
  return { hours: { start: ends[0] as string, end: ends[1] as string, days, ...(timerMinutes === undefined ? {} : { timerMinutes }) } }
}

// The setting in the command's own words, as the replies echo it.
export function hoursEcho(hours: HoursWindow & { timerMinutes?: number }): string {
  const days = Array.isArray(hours.days) ? hours.days.join(',') : hours.days
  return `${hours.start}-${hours.end} ${days}${hours.timerMinutes === undefined ? '' : ` timer=${hours.timerMinutes}`}`
}

// Settings' `<` `>` of office hours (Phase 20, slice C; DECISIONS 878 (b)): the set windows in this order, `off` first.
const HOURS_PRESETS = ['off', '09:00-17:00 weekdays', '17:00-22:00 daily', '08:00-22:00 daily']
// The setting a step goes to from `now` (the stored setting's echo, `off` for none), in the command's own words: the
// presets in order, then each window in force that is none of them (the stored one, then `kept`, the armed run's own),
// so the arrows come back to it while it is in force; `now`'s `timer=` kept, `off` taking none. Null past either end:
// the ends do not wrap.
export function hoursStep(now: string, dir: -1 | 1, kept: string | null = null): string | null {
  const timer = / timer=\d+$/.exec(now)?.[0] ?? ''
  const window = now.slice(0, now.length - timer.length)
  const cycle = [...HOURS_PRESETS, ...[window, kept].filter((each, i, all): each is string =>
    each !== null && !HOURS_PRESETS.includes(each) && all.indexOf(each) === i)]
  const to = cycle[cycle.indexOf(window) + dir]
  return to === undefined ? null : to === 'off' ? 'off' : `${to}${timer}`
}

function onDay(days: Days, weekday: number): boolean {
  if (days === 'daily') return true
  if (days === 'weekdays') return weekday >= 1 && weekday <= 5
  if (days === 'weekends') return weekday === 0 || weekday === 6
  return days.includes(DAY_NAMES[weekday] as DayName)
}

// The offset at a clock ms, in minutes west of UTC as `getTimezoneOffset` gives it: the add-on passes the machine's, the
// tests one that changes at a clock change.
export type OffsetAt = (ms: number) => number

// The window of office hours that holds `nowMs`, or else the next one, over local time: `tzOffsetMinutes` as
// `getTimezoneOffset` gives it (minutes west of UTC; the add-on passes today's, the tests a fixed one). `startAt` and
// `endAt` are clock ms, the start inside the window and the end not; `dayKey` is the window's local date, YYYY-MM-DD.
export function windowOf(hours: HoursWindow, nowMs: number, tzOffsetMinutes: number): { inWindow: boolean; startAt: number; endAt: number; dayKey: string } {
  const shift = tzOffsetMinutes * 60_000
  const today = Math.floor((nowMs - shift) / DAY_MS) * DAY_MS
  const start = (minutesOf(hours.start) ?? 0) * 60_000
  const end = (minutesOf(hours.end) ?? 0) * 60_000
  // Eight days: today, each other weekday, and today a week on (a single day whose window today has ended).
  for (let ahead = 0; ahead <= 7; ahead++) {
    const day = today + ahead * DAY_MS
    const endAt = day + end + shift
    if (!onDay(hours.days, new Date(day).getUTCDay()) || nowMs >= endAt) continue
    const startAt = day + start + shift
    return { inWindow: nowMs >= startAt, startAt, endAt, dayKey: new Date(day).toISOString().slice(0, 10) }
  }
  throw new Error('the office hours name no day')
}

// The pop-up's schedule (design note 4, section I): one record per profile in the add-on's store, under POPUP_KEY.
// `startAt` and `nextStartAt` are clock ms; `by` is the session whose ballot it is, `at` when it was written, `sent`
// whether that window's start pop-up went out, `offset` the minutes west of UTC its `startAt` was reckoned at (none in a
// ballot written before 1.0.0's L1-1 fix), `tries` 2 for a window's second try (none reads as its first, L2-48-1), and
// `settled` where no pop-up was due or could be shown (nothing waiting, or off Windows), so it is never tried again.
export type PopupWindow = { startAt: number; by: string; at: string; sent: boolean; offset?: number; tries?: number; settled?: true }
export type PopupRecord = { schema: 1; nextStartAt: number | null; lastWindow: PopupWindow | null }
export const POPUP_KEY = 'popup'
const KEPT_MS = 7 * DAY_MS

// The record as stored, or null for none or one of another shape.
export function popupOf(held: unknown): PopupRecord | null {
  if (typeof held !== 'object' || held === null || (held as PopupRecord).schema !== 1) return null
  const { nextStartAt, lastWindow } = held as PopupRecord
  const last = typeof lastWindow === 'object' && lastWindow !== null && typeof lastWindow.startAt === 'number' && typeof lastWindow.by === 'string'
  return { schema: 1, nextStartAt: typeof nextStartAt === 'number' ? nextStartAt : null, lastWindow: last ? lastWindow : null }
}

// The start of the window that began most recently, at or before `nowMs`: today's once it has passed, else an earlier
// day's (a window missed while no session ran). A start more than 7 days old is dropped (null), and so is one before
// the hours were set: that window began before these hours were set (DECISIONS, 2026-10-19 (a)). `setLocalMs` is the
// hours' `setAt` as the wall clock read it then (its clock ms less its own offset), set against the start's local time,
// so on a clock-change day both are read on one clock (L1-1b). NaN, for an empty or unreadable `setAt`, bounds nothing.
export function dueStart(hours: HoursWindow, nowMs: number, tzOffsetMinutes: number, setLocalMs: number): number | null {
  const shift = tzOffsetMinutes * 60_000
  const today = Math.floor((nowMs - shift) / DAY_MS) * DAY_MS
  const start = (minutesOf(hours.start) ?? 0) * 60_000
  for (let back = 0; back <= 7; back++) {
    const day = today - back * DAY_MS
    const startAt = day + start + shift
    if (onDay(hours.days, new Date(day).getUTCDay()) && startAt <= nowMs) return nowMs - startAt > KEPT_MS || day + start < setLocalMs ? null : startAt
  }
  return null
}

// The start of the next window after `nowMs`: the one ahead, or, inside one, the one after it.
export function nextStart(hours: HoursWindow, nowMs: number, tzOffsetMinutes: number): number {
  const window = windowOf(hours, nowMs, tzOffsetMinutes)
  return window.inWindow ? windowOf(hours, window.endAt, tzOffsetMinutes).startAt : window.startAt
}

// The election's ballot (section I): what this session writes for the window that began at `due`, reckoned at `offset`,
// where that window has no ballot yet; null where none is due or it has one. A window is known by its local start, its
// `startAt` less its offset, so a clock change between two ticks, which moves `due` an hour, finds the window's ballot
// standing (L1-1); a ballot with no offset is reckoned at this one's. The same window's ballot, not sent and not settled,
// on its first try and older than RETRY_MS (a failed send, or a sender that ended first), is elected once more, as its
// second try (L2-48-1). The caller waits, reads again, and sends only where it still stands.
export const RETRY_MS = 120_000 // the ballot's wait (at most 750 ms) and the send's bound (60 s, `popup`), with a minute tick's room
export function electionStep(held: PopupRecord | null, due: number | null, me: string, at: string, nextStartAt: number, offset = 0): PopupRecord | null {
  const last = held?.lastWindow ?? null
  const local = (startAt: number, minutes: number) => startAt - minutes * 60_000
  const lastAt = last === null ? Number.NEGATIVE_INFINITY : local(last.startAt, typeof last.offset === 'number' ? last.offset : offset)
  const again = due !== null && last !== null && lastAt === local(due, offset) && last.sent === false && last.settled !== true && (last.tries ?? 1) < 2 &&
    Date.parse(at) - Date.parse(last.at) > RETRY_MS
  if (due === null || (lastAt >= local(due, offset) && !again)) return null
  return { schema: 1, nextStartAt, lastWindow: { startAt: due, by: me, at, sent: false, offset, ...(again ? { tries: 2 } : {}) } }
}

// Whether `nowMs` is inside a window of office hours, at the offset then: the one rule of every pop-up, each new item's
// and halt's (`popupNow`) and a window's start (`startBallot`), so a window's last minute is inside for both (L1-4).
export function inHours(hours: HoursWindow, nowMs: number, offsetAt: OffsetAt): boolean {
  return windowOf(hours, nowMs, offsetAt(nowMs)).inWindow
}

// The tick's ballot (section I): `electionStep` for the window open now, after the hours were set (the set read at its
// own offset, L1-1b), reckoned at the offset now; none outside a window, whose items wait for the next start (L1-4). One
// function for `popupTick`, so a test can change the offset between two ticks (L1-1).
export function startBallot(held: PopupRecord | null, hours: HoursSetting, nowMs: number, offsetAt: OffsetAt, me: string, at: string): PopupRecord | null {
  if (!inHours(hours, nowMs, offsetAt)) return null
  const offset = offsetAt(nowMs)
  const setAt = typeof hours.setAt === 'string' ? Date.parse(hours.setAt) : Number.NaN
  return electionStep(held, dueStart(hours, nowMs, offset, setAt - offsetAt(setAt) * 60_000), me, at, nextStart(hours, nowMs, offset), offset)
}

// What waits in one run, for the start pop-up: its project's folder name, its run name, its open items, its halt.
export type Waiting = { project: string; name: string; items: { kind: string; id: string; text: string }[]; halted: string | null; paused?: boolean }
export type PopupText = { title: string; text: string; items: number; runs: number }
const POPUP_TEXT_CAP = 400

// A folder's own name, the project as a pop-up names it.
export const projectOf = (root: string) => root.replace(/\\/g, '/').replace(/\/+$/, '').split('/').at(-1) || root

// The entries joined, and past 400 characters as many as fit, then `and <n> more`.
function listed(entries: string[]): string {
  const all = entries.join('; ')
  if (all.length <= POPUP_TEXT_CAP) return all
  const kept: string[] = []
  for (const entry of entries) {
    if ([...kept, entry].join('; ').length + `; and ${entries.length - kept.length - 1} more`.length > POPUP_TEXT_CAP) break
    kept.push(entry)
  }
  return [...kept, `and ${entries.length - kept.length} more`].join('; ')
}

// The start of a window: what waits across the profile's projects, each open item and each halted run; null for nothing.
// The pop-ups are in words, with no emoji (design note 5, F1): which run and what happened, then the phase, the reason
// and the one thing to type, an answer by the letters `BACKLOG.md` shows.
export function startText(runs: Waiting[]): PopupText | null {
  const items = runs.flatMap(run => run.items.map(item => `${run.project}: ${item.id} "${item.text.slice(0, 60)}"`))
  const halts = runs.flatMap(run => (run.halted === null ? [] : [`${run.name} ${run.paused === true ? 'paused' : 'halted'}: ${run.halted.slice(0, 60)}`]))
  if (items.length + halts.length === 0) return null
  return { title: `ATE: ${items.length + halts.length} waiting`, text: listed([...items, ...halts]), items: items.length, runs: halts.length }
}

// A new item; the items one step raised share one pop-up, each named. Its options are lettered as `BACKLOG.md` letters
// them, the recommended first.
export function itemText(
  name: string, items: { kind: string; id: string; phase: number; text: string; options?: string[]; recommended?: string }[],
): PopupText {
  const answer = (item: { kind: string; id: string; options?: string[]; recommended?: string }) => {
    if (item.kind === 'credential' || item.kind === 'qa') return ': Done or Skip in the box'
    const options = item.options ?? []
    if (options.length === 0) return ': answer in the box or in the chat'
    const first = item.recommended === undefined ? options : [item.recommended, ...options.filter(each => each !== item.recommended)]
    return ` ${first.map((each, at) => `${'ABCDEF'[at] ?? '?'} ${each}`).join(', ')}: press one in the box`
  }
  return {
    title: `ATE: ${items.map(item => item.id).join(', ')} ${items.length === 1 ? 'needs' : 'need'} you (${name})`,
    text: items.map(item => `${item.text}${answer(item)}`).join('; '),
    items: items.length, runs: 0,
  }
}

// The phase a halt's toast and pop-up name before its reason (polish 70, L2-2): none where the reason names its own, as
// a pause after a phase and continue until halt with the next phase already in hand.
const NAMES_PHASE = /^Phase \d+:|^paused after phase \d+|^until reached: phase \d+/
export const haltPhase = (reason: string, phase: number | null) => (phase === null || NAMES_PHASE.test(reason) ? null : phase)

// A halt or a block, at the phase it stopped; an approval says so, and names the words that answer it; a pause's halt
// (`paused`) is titled paused (polish 39).
export function haltText(reason: string, name: string, project: string, phase: number | null = null, approval = false, paused = false): PopupText {
  const shown = haltPhase(reason, phase)
  const at = shown === null ? '' : `phase ${shown}: `
  return {
    title: approval ? `ATE: ${name} needs your approval` : paused ? `ATE: ${name} paused` : `ATE: ${name} halted`,
    text: `${at}${reason.slice(0, 300)}. In ${project}: ${approval ? 'approve or deny' : '/ate status'}`, items: 0, runs: 1,
  }
}
