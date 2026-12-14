import type { LookAsk, LookPhase, LoopView } from '../types'
import { CAP_HALT, CAP_STEP, clockOf, counted, elapsed, followRow, heldWords, lookState, MARKS, markWord, stateOf, waitsOn } from './look'
import type { Kept, LookState, Presence } from './look'

// The band's dashboard as pure functions: the view, the window and the band's own state in; rows of
// styled spans out, each a text with its look or a button with its press. No `$`, no I/O and no clock read here: the
// time is an input. `register.tsx` gathers the inputs and maps the spans to Box, Text and Button.

export type Look = { color?: string; bold?: boolean; dim?: boolean; inverse?: boolean }
// The band's own state: the open tab, how far the body is paged, whether it is opened, the one fold opened in it
// (Backlog's answered items, Agents' finished ones, Settings' more settings), and the item whose Type to explain field is
// open (S10t).
export type TabId = 'focus' | 'backlog' | 'timeline' | 'usage' | 'agents' | 'priorities' | 'settings'
export type Fold = 'answered' | 'settings' | 'roles'
export type BandUi = { tab: TabId; offset: number; opened: boolean; fold?: Fold; field?: string }
export const BAND_REST: BandUi = { tab: 'focus', offset: 0, opened: false }
export type Press =
  | { kind: 'approve' } | { kind: 'deny' } | { kind: 'clear' } | { kind: 'close' }
  | { kind: 'answer'; id: string; letter: string }
  | { kind: 'page'; ui: BandUi }
  // The footer's Undo (S10aa-3): the change Claude's tool made, by its id on the run, and the arming it was made in.
  | { kind: 'undo'; id: string; epoch: number | null }
  // The footer's Undo of an answer in the operator's own words (S10ad-2b): its item, its line's time, and its arming.
  | { kind: 'unanswer'; id: string; at: number; epoch: number | null }
  // Settings' `<` (-1) and `>` (+1) of a setting's row, by its key, or Yolo's (S13e; docs/SPEC.md L-226).
  | { kind: 'step'; key: string; dir: -1 | 1 }
  // `[ Take the run here ]` (C51; DECISIONS 2026-11-17): a second session moves the run to itself.
  | { kind: 'take' }
  // `[ Set up ATE ]` (Phase 17, slice C; DECISIONS 672 (2)): setup again, after the host refused its skill's start.
  | { kind: 'setup' }
  // In Focus's `[ Pause after this phase ]` (`set`) and `[ Cancel pause ]` (Phase 20, slice A; DECISIONS 874 (2)).
  | { kind: 'pause-after'; set: boolean }
// A button's role (v7-plan §B.3): what its press does, and so its label's colour; `off` (an end of a range) is drawn as
// dim Text, never a Button. The tabs, the paging row and the folds are `plain`: their label alone, with no brackets.
export type Role = 'go' | 'answer' | 'change' | 'stop' | 'open' | 'off'
export type Btn = { key: string; label: string; role: Role; press: Press; plain?: true; dim?: boolean; autoFocus?: true }
// A text field (an `Input`, S10t): its key, the item whose answer its Enter sends, its placeholder where it has one, and
// the band's `autoFocus` where it is the first field drawn (C11; `focused`).
export type Field = { key: string; id: string; placeholder?: string; autoFocus?: true }
// A drawn span: its text as the terminal shows it (a button's `[ Approve ]`), its look, and the button or the field where
// it is one.
export type Span = { text: string; look: Look; button?: Btn; field?: Field }
export type DashInput = {
  presence: Presence; view: LoopView | null; planned: number | null; now: number
  bodyColumns: number; maxRows: number; ui: BandUi
  // Ready's phase numbers, the plan's own (DECISIONS 732 (B) (7); `readyNs`); absent, null or not `planned` long: 1 on.
  phasesAt?: number[] | null
  // The surface draws a field (its table has `Input`; false on one that has none), and the item a plain message answers
  // (`messageAnswer`'s rule, D:227 point 3), whose field says so.
  fields?: boolean; chat?: string | null
  // The run a disarm kept, while Ready draws (C40): Ready names it, its phases done and the step that brings it back.
  kept?: Kept | null
  // A pause's halt (`haltBy: 'pause'`, the at-once pause or the pause after this phase), drawn ⏸️ paused (DECISIONS 874 (2)).
  paused?: boolean
  // The other tabs' sources (S10l), each from ATE's own state or the session's; one left out draws nothing of its own.
  items?: DashItem[]; record?: DashPhase[]; usage?: DashUsage | null; samples?: number[]; model?: string | null
  tools?: { name: string; mcp: boolean }[]; settings?: DashSettings | null; change?: DashChange | null
  // Main's effort, as the main loop's latest request named it (DECISIONS 2026-10-28); null where none did.
  effort?: string | null
  // Claude's tool acts here: a run armed here, halted or not, that this session holds (`changeCall`'s first two fences).
  // Settings' hint line, and Type to explain's "or say it in the chat" (S10ad-1), are drawn only then, so they are never
  // false (S10ac-2; DECISIONS 2026-10-26).
  toolActs?: boolean
  // A setup skill start the host refused (DECISIONS 672 (2)): its words, drawn on a row of their own under the tabs with
  // the button that runs setup; null or absent where none is due.
  setupRefused?: string | null
}
// The run's backlog items and record phases as the add-on keeps them; the session's usage figures; the run's settings
// (each absent where ATE keeps none); the newest change ATE made (an `ate.events*.jsonl` event).
export type DashItem = { id: string; kind: string; phase: number; text: string; status: string; settlesAt: string | null; options: string[]; answer: string | null }
export type DashPhase = { n: number; title: string; attempts: number; status: string; startedAt: string | null; doneAt: string | null }
export type DashUsage = { context: { tokens?: number; window: number; percent?: number }; rateLimits: { kind: string; percentUsed: number; resetsAt?: string }[]; cost?: { usd: number } }
// `steps`: each row with `<` `>` by its setting's key (`yolo` for Yolo's), whether each of its two buttons is on (S13e).
// `sources`: each row's source by its key, as drawn (`default`, `project`, `this machine`, `this run`); `idle`: with no
// run armed here, the next arm's values, with no roles table, and `budget` null where Compact at is pending (S13e-3).
export type DashSettings = {
  checker?: string; budget?: number | null; cap?: number; stall?: number; timer?: number; hours?: string; yolo: boolean; steps?: Record<string, [boolean, boolean]>
  // Continue until's rule while a run is armed (Phase 20, slice A; DECISIONS 874 (3)), `all` for none; absent with no run.
  until?: string
  // This machine's effort and notification level on Settings' own draw (Phase 20, slice B; DECISIONS 874 (4), (5)), armed
  // or not: `default` and `all` where unset.
  effort?: string; notify?: string
  sources?: Record<string, string>; idle?: true
  // S13e-6: `notes`, each settings file not read or its keys not read, a dim line each under the rows, in the toast's
  // words; `past`, by its key, a row's raw number in the file that gives it where it lies past its ends; `unshared`, the
  // dim line that names a line keeping `.ate/config.json` out of git, with the line to add after it.
  notes?: string[]; past?: Record<string, number>; unshared?: string
  // `held` (S13e-6): a run armed here that another session holds, where Claude's tool's set is kept in the settings files,
  // so Settings draws its hint line there too.
  held?: true
}
// `follow`, on an answer whose follow-up a block of a phase not yet done names: the phases and the chosen value (S10u).
// `setting`, on a change Claude's tool made or one taken back: the setting, its value before and after the change, and
// the arming it was made in (S10aa-3); `who` is `you` where Settings' press made it (S13e), `claude` where Claude's tool
// did with no words of the operator's (Phase 22, L5-5), else Claude's tool did with them;
// `file` the settings file a hand's edit of it made it (S13e-5b, the minute's reader); `adopted` where the tool's set of
// office hours was taken by the run armed with none (`hours-adopted`), which its undo takes back too (DECISIONS 614 (2)).
export type DashChange = {
  event: string; id?: string; at: number; follow?: { phases: number[]; chosen: string }
  setting?: { key: string; from: number | string; to: number | string; epoch: number | null; who?: 'you' | 'claude'; file?: string; adopted?: true }
  // The file ATE's tool unlocked with no words of the operator's (Phase 22, L5-5): its footer line reads `· Claude`.
  claude?: true
  // The run ATE's tool's `run` armed, whose kickoff the footer holds for its minute with [ Undo ] (Phase 17, slice E).
  run?: string
  // The file ATE's tool unlocked, whose footer line has [ Undo ] for its minute (Phase 18 fix turn K).
  path?: string
  // An answer in the operator's own words (S10ad-1): the answer the step wrote, whether it is one of the item's options,
  // and who gave it (`you asked`, through Claude's tool; `you`, a choice's Type to explain).
  words?: { text: string; option: boolean; who: string }
  // An answer that holds (S10ad-2b): the arming it was made in, so its line has [ Undo ].
  held?: { epoch: number | null }
}
export type Dash = { frame: { borderStyle: string; borderColor?: string; borderDimColor: boolean }; rows: Span[][] }

// ---- Cell width (v6-build-plan §1, rule 2) ----
const WIDE: [number, number][] = [
  [0x1100, 0x115f], [0x2e80, 0x303e], [0x3041, 0x33ff], [0x3400, 0x4dbf], [0x4e00, 0x9fff], [0xa000, 0xa4cf], [0xac00, 0xd7a3],
  [0xf900, 0xfaff], [0xfe30, 0xfe4f], [0xff00, 0xff60], [0xffe0, 0xffe6], [0x1f000, 0x1fbff], [0x20000, 0x3fffd],
]
// The cells a text takes: a wide or emoji code point 2, VS16 and combining marks 0 (VS16 after a text-style emoji, as
// `⏸️`, makes that pair an emoji's 2), anything else 1. Printable ASCII is 1 at once, none of it wide, a mark or a
// pictograph (Phase 22, L3-1: the band's draws spent most of their time here).
const PLAIN = { cells: 1, pictograph: false }
export function cells(text: string): number {
  let n = 0
  let last = { cells: 0, pictograph: false }
  for (const char of text) {
    const point = char.codePointAt(0) ?? 0
    if (point >= 0x20 && point < 0x7f) { n += 1; last = PLAIN; continue }
    if (point === 0xfe0f) {
      if (last.cells === 1 && last.pictograph) { n += 1; last = { cells: 2, pictograph: true } }
      continue
    }
    if (point === 0x200d || point === 0xfe0e || /\p{M}/u.test(char)) continue
    const wide = /\p{Emoji_Presentation}/u.test(char) || WIDE.some(([from, to]) => point >= from && point <= to)
    last = { cells: wide ? 2 : 1, pictograph: /\p{Extended_Pictographic}/u.test(char) }
    n += last.cells
  }
  return n
}

// A text cut to `w` cells with `…`; at a word, its trailing punctuation dropped (In Focus's goal, v6-plan §2).
function cutChars(text: string, w: number): string {
  if (cells(text) <= w) return text
  if (w <= 1) return ''
  let out = ''
  for (const char of text) {
    if (cells(out + char) > w - 1) break
    out += char
  }
  return `${out}…`
}
function cutWord(text: string, w: number): string {
  if (cells(text) <= w) return text
  const lead = /^ */.exec(text)?.[0] ?? ''
  let out = ''
  for (const word of text.slice(lead.length).split(' ')) {
    const longer = out === '' ? word : `${out} ${word}`
    if (cells(lead + longer) > w - 1) break
    out = longer
  }
  out = out.replace(/[,;:·\s]+$/, '')
  return out === '' ? '' : `${lead}${out}…`
}

// A row's parts before it is fit: a text kept whole (`t`), one that gives way first (`x`: cut at a character, at a word,
// or drawn whole or not at all), the room that is left (`f`, so what follows stands at the right), a button or a field.
type Seg = { k: 't' | 'x' | 'f' | 'b'; text: string; look: Look; cut?: 'word' | 'whole'; button?: Btn; field?: Field }
const T = (text: string, look: Look = {}): Seg => ({ k: 't', text, look })
const X = (text: string, look: Look = {}, cut?: 'word' | 'whole'): Seg => ({ k: 'x', text, look, cut })
const F = (): Seg => ({ k: 'f', text: '', look: {} })
// A button as the terminal draws it (d.ts:1089): `[ label ]`, a plain one its label alone; its label in its role's look.
// An off control is dim Text of the same cells, so it is no stop for the focus ring.
const shownAs = (button: Btn) => (button.plain === true ? button.label : `[ ${button.label} ]`)
export const B = (button: Btn): Seg => (button.role === 'off' ? T(shownAs(button), DIM) : { k: 'b', text: shownAs(button), look: ROLE_LOOK[button.role], button })
// A field as a row counts it (S10t): the page's 20 cells (page:950), never cut; left out, as a button is, where the row
// has no room. The band draws it as an `Input`, which the host sizes.
const FIELD_CELLS = 20
const I = (field: Field): Seg => ({ k: 'b', text: ' '.repeat(FIELD_CELLS), look: {}, field })

// A row fit to `w` cells (v6-plan §2's drop order): the whole-or-nothing tails go first, then the cut texts give way, and
// a text kept whole is cut only past them; a button is never cut, it is left out.
export function fit(segs: Seg[], w: number): Span[] {
  let left = w - segs.reduce((n, seg) => n + (seg.k === 't' || seg.k === 'b' ? cells(seg.text) : 0), 0)
  const room = segs.map(seg => {
    if (seg.k !== 'x') return 0
    let k = Math.max(0, Math.min(cells(seg.text), left))
    if (seg.cut === 'whole' && k < cells(seg.text)) k = 0
    left -= k
    return k
  })
  const fills = segs.filter(seg => seg.k === 'f').length
  let filled = 0
  const out: Span[] = []
  segs.forEach((seg, at) => {
    if (seg.k === 'x') {
      const cut = seg.cut === 'word' ? cutWord(seg.text, room[at] ?? 0) : cutChars(seg.text, room[at] ?? 0)
      out.push({ text: cut, look: seg.look })
      left += (room[at] ?? 0) - cells(cut)
    } else if (seg.k === 'f') {
      filled += 1
      const share = filled < fills ? Math.floor(left / fills) : left - Math.floor(left / fills) * (fills - 1)
      if (share > 0) out.push({ text: ' '.repeat(share), look: {} })
    } else {
      out.push(seg.field !== undefined ? { text: seg.text, look: seg.look, field: seg.field }
        : seg.button === undefined ? { text: seg.text, look: seg.look } : { text: seg.text, look: seg.look, button: seg.button })
    }
  })
  const kept: Span[] = []
  let n = 0
  for (const span of out) {
    if (span.text === '') continue
    const k = cells(span.text)
    if (n + k <= w) {
      kept.push(span)
      n += k
      continue
    }
    if (span.button === undefined && span.field === undefined) {
      const cut = cutChars(span.text, w - n)
      if (cut !== '') kept.push({ ...span, text: cut })
    }
    break
  }
  return kept
}

// ---- The frame (v6-plan §1) ----
// The heavy square line, `┏ ━ ┓ ┃ ┗ ┛`: Claude Code's reference lists `bold` among the Box's styles; that it draws heavy
// lines is Unverified until a live run.
export const BORDER_STYLE = 'bold'
// The theme keys: blue (`suggestion`; its hue Unverified), amber, red, green, and Claude's own.
const BLUE = 'suggestion'
const AMBER = 'warning'
const RED = 'error'
const GREEN = 'success'
const DIM: Look = { dim: true }
// Each role's label (v7-plan §B.3): green and bold goes on, amber answers, blue changes, red stops; open has no colour.
export const ROLE_LOOK: Record<Role, Look> = { go: { color: GREEN, bold: true }, answer: { color: AMBER }, change: { color: BLUE }, stop: { color: RED }, open: {}, off: DIM }
type BandState = LookState
const FRAME: Record<BandState, { color?: string; dim: boolean }> = {
  running: { color: BLUE, dim: false }, checking: { color: BLUE, dim: false }, compacting: { color: BLUE, dim: false }, refreshing: { color: BLUE, dim: false },
  'needs you': { color: AMBER, dim: false },
  approval: { color: AMBER, dim: false }, halted: { color: RED, dim: false }, done: { color: GREEN, dim: false },
  'limit wait': { dim: true }, paused: { dim: true }, ready: { dim: true }, 'no plan': { dim: true },
}
// The working states (page:419): In Focus draws the main session's context in these alone (D:200), and the band reads its
// two figures only while one shows.
const WORKING: ReadonlySet<BandState> = new Set<BandState>(['running', 'refreshing', 'checking', 'compacting', 'limit wait'])
export const isWorking = (view: LoopView) => WORKING.has(stateOf(view))

// What the band shows: the presence first (v6-build-plan §2), then the run's own state.
export function bandState(input: Pick<DashInput, 'presence' | 'view' | 'paused'>): BandState {
  if (input.presence === 'none') return 'no plan'
  if (input.presence === 'ready') return 'ready'
  if (input.presence === 'done' || input.view === null) return 'done'
  return input.paused === true ? 'paused' : lookState(input.view)
}

// ---- Times (v6-plan §4) ----
// A countdown under an hour (`in 42m`), the clock time beyond it (`at 18:10`).
export const when = (at: number, now: number) => (at - now < 3_600_000 ? `in ${elapsed(Math.max(0, at - now))}` : `at ${clockOf(new Date(at).toISOString())}`)

// ---- The tab rows (v6-plan §3) ----
export const TABS = [
  ['focus', 'In Focus'], ['backlog', 'Backlog'], ['timeline', 'Timeline'], ['usage', 'Usage'], ['agents', 'Agents'],
  ['priorities', 'Priorities'], ['settings', 'Settings'],
] as const
const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n: number) => (n > 0 ? [...String(n)].map(digit => SUPERSCRIPTS[Number(digit)]).join('') : '')
// Full names two spaces apart, wrapped greedily; a count, where ATE keeps one, as a superscript in its colour: the run's
// open items (Backlog, amber) and the agents running (Agents, blue). Every tab is a `plain` Button with no hotkey, whose
// press opens it (S10l): the open one bold and `autoFocus`, so the focus ring starts on it unless an answer field is
// drawn (C11; `focused`), with no `▸` and no inverse of
// ATE's own (DECISIONS 2026-10-26, round 1, Q3); the others dim.
function tabRows(open: TabId, counts: Partial<Record<TabId, number>>, w: number, opened: (id: TabId) => BandUi): Span[][] {
  const rows: Seg[][] = []
  let line: Seg[] = []
  let n = 0
  for (const [id, name] of TABS) {
    const count = sup(counts[id] ?? 0)
    const width = cells(name) + cells(count)
    if (line.length > 0 && n + 2 + width > w) {
      rows.push(line)
      line = []
      n = 0
    }
    if (line.length > 0) {
      line.push(T('  '))
      n += 2
    }
    const tab: Btn = { key: `tab:${id}`, role: 'open', plain: true, label: name, press: { kind: 'page', ui: opened(id) } }
    line.push(id === open ? { ...B({ ...tab, autoFocus: true }), look: { bold: true } } : { ...B({ ...tab, dim: true }), look: DIM })
    if (count !== '') line.push(T(count, { color: id === 'backlog' ? AMBER : BLUE }))
    n += width
  }
  rows.push(line)
  return rows.map(row => fit(row, w))
}

// ---- The progress line (v6-plan §3) ----
type Mark = { n: number; status: 'done' | 'live' | 'todo' }
// Ready's phase numbers (DECISIONS 732 (B) (7)): the plan's own where they are given for its count, else 1 to the count.
function readyNs(input: DashInput): number[] {
  const count = input.planned ?? 0
  const given = input.phasesAt ?? null
  return given !== null && given.length === count ? given : Array.from({ length: count }, (_, at) => at + 1)
}
const LIVE: Record<BandState, { mark: string; look: Look }> = {
  running: { mark: '▶', look: { color: BLUE } }, checking: { mark: '▶', look: { color: BLUE } }, compacting: { mark: '▶', look: { color: BLUE } },
  refreshing: { mark: '▶', look: { color: BLUE } }, 'limit wait': { mark: '▶', look: DIM },
  'needs you': { mark: '◆', look: { color: AMBER } }, approval: { mark: '◆', look: { color: AMBER } }, halted: { mark: '■', look: { color: RED } },
  paused: { mark: '‖', look: {} }, done: { mark: '✓', look: { color: GREEN } }, ready: { mark: '○', look: {} }, 'no plan': { mark: '○', look: {} },
}
const segsCells = (segs: Seg[]) => segs.reduce((n, seg) => n + cells(seg.text), 0)
// From border to border: the left part, the line's dashes, the right part.
const lined = (left: Seg[], right: Seg[], w: number) => fit([...left, T('─'.repeat(Math.max(2, w - segsCells(left) - segsCells(right))), DIM), ...right], w)
function progress(state: BandState, input: DashInput, w: number): Span[] {
  const head = [T('── ', DIM), T('ATE', { color: 'claude', bold: true }), T(' ── ', DIM)]
  if (state === 'no plan') return lined([...head, T('no plan here yet', DIM), T(' ')], [], w)
  const view = input.view
  const kept = state === 'ready' && (input.kept?.phases.length ?? 0) > 0 ? input.kept ?? null : null
  const marks: Mark[] = kept !== null
    ? kept.phases.map(phase => ({ n: phase.n, status: phase.status === 'done' ? 'done' : 'todo' }))
    : state === 'ready'
    ? readyNs(input).map(n => ({ n, status: 'todo' }))
    : (view?.phases ?? []).map(phase => ({
      n: phase.n, status: phase.status === 'done' || state === 'done' ? 'done' : String(phase.n) === view?.index ? 'live' : 'todo',
    }))
  const done = marks.filter(each => each.status === 'done').length
  const live = marks.find(each => each.status === 'live')
  if (marks.length === 0) {
    const where = view !== null && /^\d+$/.test(view.index) ? `phase ${view.index}` : ''
    return lined([...head, ...(where === '' ? [] : [T(where), T(' ')])], [], w)
  }
  const right = [T(' '), T(`${done}/${marks.length} done`, DIM), T(' ──', DIM)]
  const shapes = marks.flatMap((each, at) => [
    ...(at === 0 ? [] : [T(' ')]),
    each.status === 'done' ? T(`✓${each.n}`, { color: GREEN }) : each.status === 'todo' ? T(`○${each.n}`)
      : T(`${LIVE[state].mark}${each.n}`, { ...LIVE[state].look, bold: true }),
  ])
  if (segsCells(head) + segsCells(shapes) + 1 + 4 + segsCells(right) <= w) return lined([...head, ...shapes, T(' ')], right, w)
  // The numbers form: needs you then goes in words.
  const needs = state === 'needs you' || state === 'approval'
  const words = live === undefined
    ? (done === marks.length ? `all ${marks.length} phases` : `${marks.length} phases planned`)
    : `phase ${live.n} of ${marks.length}${needs ? ' · needs you' : ''}`
  return lined([...head, T(words, needs ? { color: AMBER } : {}), T(' ')], right, w)
}

// ---- The buttons (rule 4; DECISIONS 2026-10-24, "S10k's tab rows and buttons."; 2026-10-26, round 1) ----
// Each answer, approval and halt button is drawn in Claude Code's brackets, `[ Approve ]`, its label in its role's
// colour, with no hotkey: the band is worked by the arrow keys, clicks and typing (DECISIONS 2026-10-26, round 1, Q4).
const KIND: Record<string, string> = { choice: 'Pick one', credential: 'Needs a key', qa: 'Needs a look', goal: 'Needs an answer' }
// Buttons in rows, two spaces apart, wrapped as the tabs are, each counted as drawn, its brackets too.
function buttonRows(buttons: Btn[], w: number): Seg[][] {
  const rows: Seg[][] = []
  let line: Seg[] = []
  let n = 0
  for (const button of buttons) {
    const width = cells(shownAs(button))
    if (line.length > 0 && n + 2 + width > w) {
      rows.push(line)
      line = []
      n = 0
    }
    if (line.length > 0) {
      line.push(T('  '))
      n += 2
    }
    line.push(B(button))
    n += width
  }
  if (line.length > 0) rows.push(line)
  return rows
}

// ---- In Focus (v6-plan §5), each field from ATE's own state (rule 3) ----
type Line = { segs: Seg[]; block?: string }
const line = (...segs: Seg[]): Line => ({ segs })
const blocked = (color: string, lines: Seg[][]): Line[] => lines.map(segs => ({ segs, block: color }))
const next = (text: string) => line(T('Next  ', DIM), X(text))
const phaseOf = (view: LoopView) => view.phases.find(phase => String(phase.n) === view.index)

// An item's answers (D:227 point 2; page:948-956), in In Focus and in Backlog alike, the answer role throughout: a key or a
// look item `[ Done ]` then `[ Skip ]`; an item with options (a choice, a goal with options) its options, ★ on the one
// it settles on, then `[ Type to explain ]` last, whose press opens one field under them (the band's own state,
// `ui.field`; a second press closes it); a goal with no options its field at once. A field's Enter sends the operator's
// own words for that item; only the goal's, where a plain message would answer it too (`chat`), says so, and Type to
// explain's, where Claude's tool would answer it from the chat (`tool`, S10ad-1; DECISIONS 2026-10-26). Where the
// surface draws no field, the goal's row is the typed command's words, dim (`answerWith`), and no Type to explain is drawn;
// nor where In Focus's room is short (`explain` false; see focus).
type Answering = { ui: BandUi; fields: boolean; chat: string | null; explain: boolean; tool: boolean }
const answering = (input: DashInput): Answering => ({ ui: input.ui, fields: input.fields !== false, chat: input.chat ?? null, explain: true, tool: input.toolActs === true })
const explained = (ui: BandUi, id: string, open: boolean): BandUi => {
  const { field: _, ...rest } = ui
  return open ? { ...rest, field: id } : rest
}
function answerRows(item: { id: string; kind: string; options: string[] }, star: boolean, w: number, at: Answering): Seg[][] {
  const { id } = item
  if (item.kind === 'credential' || item.kind === 'qa') {
    const word = (letter: string, label: string): Btn => ({ key: `answer:${id}:${letter}`, role: 'answer', label, press: { kind: 'answer', id, letter } })
    return buttonRows([word('done', 'Done'), word('skip', 'Skip')], w)
  }
  const field = (label: string, key: string, placeholder?: string): Seg[] => [X(label, {}, 'word'),
    I({ key, id, ...(placeholder === undefined ? {} : { placeholder }) })]
  if (item.options.length === 0) {
    // Where the surface draws no field, the hint names no typed verb (Phase 17 slice G; DECISIONS 623 (4)): the chat's
    // words reach the item through ATE's tool.
    return [at.fields ? field('YOUR RESPONSE: ', `ans-${id}`, at.chat === id ? 'or type it in the chat' : undefined) : [T(`type your answer to ${id} in the chat`, DIM)]]
  }
  const buttons = item.options.map((option, k): Btn => {
    const letter = 'ABCDEF'[k] ?? '?'
    return { key: `answer:${id}:${letter}`, role: 'answer', label: `${option}${star && k === 0 ? ' ★' : ''}`, press: { kind: 'answer', id, letter } }
  })
  if (!at.fields || !at.explain) return buttonRows(buttons, w)
  const open = at.ui.field === id
  const explain: Btn = { key: `explain:${id}`, role: 'answer', label: 'Type to explain', press: { kind: 'page', ui: explained(at.ui, id, !open) } }
  return [...buttonRows([...buttons, explain], w), ...(open ? [field('YOUR RESPONSE: ', `ex-${id}`, at.tool ? 'or say it in the chat' : undefined)] : [])]
}

function askLines(asks: LookAsk[], view: LoopView, now: number, w: number, at: Answering): Line[] {
  if (asks.length === 0) return blocked(AMBER, [[X(view.waiting ?? '')]])
  return asks.flatMap(ask => {
    const settles = ask.kind === 'choice' && ask.settlesAt !== null ? Date.parse(ask.settlesAt) : null
    return blocked(AMBER, [
      [T(KIND[ask.kind] ?? ask.kind, { color: AMBER, bold: true }), T(` · ${ask.id}`, { color: AMBER }),
        ...(settles === null ? [] : [T(` · auto-answers ${when(settles, now)}`, DIM)])],
      [X(ask.text)],
      ...answerRows(ask, settles !== null, w - 2, at),
    ])
  })
}

// The state row (page:942): the state's emoji and its word as the status line has them, the word bold in the frame's tone
// (page:420; no colour where the frame is dim), then the stage, plain and cut at a word, and a time at the right, dim.
function stateRow(state: BandState, stage: string, right = ''): Line {
  const frame = FRAME[state]
  return line(T(`${MARKS[state]} `), T(markWord(state).slice(MARKS[state].length + 1), frame.dim ? { bold: true } : { color: frame.color, bold: true }),
    X(stage, {}, 'word'), F(), T(right === '' ? '' : `  ${right}`, DIM))
}
// A phase's row (page:943), with no mark: `Phase <n> · <title>` bold, the title cut at a word so its time and try stay at
// the right, dim; a phase not yet kicked has no time and no try.
function phaseRow(n: number, title: string | null, phase: LookPhase | undefined, attempts: number | null, now: number, timed: boolean): Line {
  const right = timed ? [...(phase?.startedAt ? [elapsed(now - Date.parse(phase.startedAt))] : []), ...(attempts !== null && attempts > 0 ? [`try ${attempts}`] : [])].join(' · ') : ''
  return line(T(`Phase ${n}`, { bold: true }), ...(title === null || title === '' ? [] : [X(` · ${title}`, { bold: true }, 'word')]), F(),
    T(right === '' ? '' : `  ${right}`, DIM))
}
// The phase the run takes after `n` (page:996): the first after it in the record's order that is not done, else the
// first before it; a parked phase counts. undefined where every other phase is done; null where the record holds no row
// for `n`, so no Next names one.
function phaseAfter(view: LoopView, n: string): LookPhase | undefined | null {
  const at = view.phases.findIndex(each => String(each.n) === n)
  if (at < 0) return null
  const open = (each: LookPhase) => each.status !== 'done'
  return view.phases.slice(at + 1).find(open) ?? view.phases.slice(0, at).find(open)
}
// The main session's context against Compact at (D:200; page:984-985); with no Compact at, against the session's window,
// as Usage's Context bar reads it; none with no context figure. Past Compact at the pips are full, the figures real.
function contextLine(input: DashInput): Line[] {
  const context = input.usage?.context
  const tokens = context?.tokens
  if (context === undefined || tokens === undefined) return []
  const budget = input.settings?.budget
  const against = typeof budget === 'number' && budget > 0 ? budget : context.window
  if (!(against > 0)) return []
  const percent = typeof budget === 'number' && budget > 0 ? tokens / budget * 100 : context.percent ?? tokens / context.window * 100
  return [line(T('Main', { bold: true }), T('  CTX ', DIM), T(pips(percent)), X(`  ${kText(tokens)} of ${kText(against)}`, DIM, 'whole'))]
}
// A halt's reason as the band shows it (page:966), red and bold: the re-kick cap's in the operator's words, `, set for this
// run` only where the run's arm set the cap, then its step where the row has room (`haltWords`); any other as ATE writes
// it. The stored reason and the log keep ATE's own words.
function haltReason(view: LoopView): Seg[] {
  if (view.paused === true) return [X(view.halted ?? '', { bold: true })]
  const red: Look = { color: RED, bold: true }
  const cap = CAP_HALT.exec(view.halted ?? '')
  if (cap === null) return [X(view.halted ?? '', red)]
  return [T(`Max restarts reached (${cap[1]}`, red), ...(view.capSet === true ? [X(', set for this run', red, 'whole')] : []), T(')', red), X(CAP_STEP, red, 'whole')]
}
// A main turn that ended after the halt (C77; docs/SPEC.md L-266), under its reason: its time and its banner, or how it
// ended where it had none.
function haltTurn(view: LoopView): Seg[][] {
  const turn = view.haltedTurn ?? null
  if (turn === null) return []
  const how = turn.banner ?? (turn.reason === 'aborted' ? 'interrupted' : turn.reason === 'refusal' ? 'refused' : turn.reason === 'error' ? 'failed' : 'no banner')
  return [[X(`A turn ended after the halt at ${clockOf(new Date(turn.at).toISOString())}: ${how}`)]]
}
// What a resume does at a halt (`reopened` in register.tsx): Clear halt reopens a blocked row, keeps a parked one
// parked and kicks the scheduler's choice; so the re-kick cap's next try, a blocked row's reopening, else the phase in
// hand goes on, and the run only where no phase in hand is one a resume restarts.
function haltNext(view: LoopView): string {
  const n = view.index
  const phase = phaseOf(view)
  if (!/^\d+$/.test(n) || phase?.status === 'parked') return 'the run goes on, once you resume'
  // A phase in hand done (S14o's D7.4: an answer unparked another): of the scheduler's picks the view holds only the
  // phase in progress, the first it takes; else the run.
  if (phase?.status === 'done') {
    const live = view.phases.find(each => each.status === 'in-progress')
    return live === undefined ? 'the run goes on, once you resume' : `phase ${live.n} goes on, once you resume`
  }
  if (CAP_HALT.test(view.halted ?? '') && view.attempt !== null) return `try ${view.attempt + 1}, once you resume`
  if (phase?.status === 'blocked') return `phase ${n} reopens, once you resume`
  return `phase ${n} goes on, once you resume`
}

// In Focus (v7-plan §C.1; version 8, page:969-1005): the state row first, the phase row, the main session's context in
// the working states, one block for what needs the operator, then Next. `room` is the body's rows unpaged.
function focus(state: BandState, input: DashInput, w: number, timelineUi: BandUi, room: number): Line[] {
  const { view, now } = input
  if (state === 'no plan') return [stateRow(state, ': /ate plan makes one')]
  // A run a disarm kept (C40): named, with the step that brings it back, in the disarm reply's words.
  const kept = input.kept ?? null
  if (state === 'ready' && kept !== null) {
    return [stateRow(state, `: the run ${kept.run} was disarmed; any other arm here drops it`), next(`/ate run ${kept.run} brings it back as it was (${kept.place})`)]
  }
  if (state === 'ready') return [stateRow(state, `: ${counted(input.planned ?? 0, 'phase')} planned · nothing runs yet`), next(`your yes to start, or /ate run, starts phase ${readyNs(input)[0] ?? 1}`)]
  if (view === null) return []
  if (state === 'done') {
    const starts = view.phases.map(phase => phase.startedAt).filter((at): at is string => at !== null).map(Date.parse)
    const ends = view.phases.map(phase => phase.doneAt).filter((at): at is string => at !== null).map(Date.parse)
    const span = starts.length > 0 && ends.length > 0 ? { from: Math.min(...starts), to: Math.max(...ends) } : null
    const twice = view.phases.filter(phase => phase.attempts > 1).length
    return [
      stateRow(state, `: all ${view.total === null ? 'phases' : counted(view.total, 'phase')} passed${span === null ? ''
        : ` · ${clockOf(new Date(span.from).toISOString())} to ${clockOf(new Date(span.to).toISOString())}`}`, span === null ? '' : elapsed(span.to - span.from)),
      line(T(counted(view.rekicks, 'restart')), X(` · ${counted(view.compactions, 'compaction')}`, {}, 'whole'),
        ...(twice === 0 ? [] : [X(` · ${counted(twice, 'phase')} took more than one try`, DIM, 'whole')])),
      next('plan another run with /ate plan'),
      line(B({ key: 'open:timeline', role: 'open', label: 'Open the timeline', press: { kind: 'page', ui: timelineUi } }), T('  '),
        B({ key: 'close', role: 'open', label: 'Close', press: { kind: 'close' } })),
    ]
  }
  const n = view.index
  const numbered = /^\d+$/.test(n)
  const moment = view.moment ?? null
  const waits = waitsOn(view)
  const ids = waits.ids.join(' and ')
  const before = [...view.phases].reverse().find(each => each.status === 'done' && String(each.n) !== n)
  const titles = new Map((input.record ?? []).map(phase => [phase.n, phase.title]))
  // The Escape beat (page:601) in the four states it reads in: while no turn runs in it, the run waits on the operator's
  // message (S13i, C12, C36); while one runs, it reads that message.
  const escaping = view.escape && (state === 'running' || state === 'checking' || state === 'needs you' || state === 'limit wait')
  // A `/resume` away (C23): the run stays with its own conversation, and the stage names it. Another session's live lease
  // (C51): the stage names its holder and last beat, and the press under it moves the run here.
  const holder = view.holder ?? null
  // A pause's halt (`haltBy: 'pause'`, DECISIONS 874 (2)): the paused state with a halt, drawn with the halted block.
  const pauseHalt = state === 'paused' && view.halted !== null
  const stage = typeof view.away === 'string' ? `: in conversation ${view.away}; /resume it`
    : holder !== null ? `: ${heldWords(holder, now)}`
    : escaping ? (view.escapeIdle === true ? ': waits on your message' : ': reading your message')
    : state === 'running' ? (numbered ? `: the session builds phase ${n}` : '')
      : state === 'refreshing' ? (moment?.cause === 'skip' ? `: phase ${n} starts in a fresh context` : `: phase ${n} goes on in a fresh context`)
        : state === 'checking' && view.recheck === true ? (view.checkerDue === true ? ': the final re-check starts' : ': the final re-check runs')
        : state === 'checking' ? (!numbered ? '' : view.checkerDue === true ? `: the checker starts on phase ${n}` : `: the checker reviews phase ${n}`)
          : state === 'compacting' ? (moment === null ? '' : `: phase ${moment.from} passed · phase ${moment.next} starts in a fresh context`)
            : state === 'needs you' ? (ids === '' ? '' : `: ${waits.phase === null ? 'the run' : `phase ${waits.phase}`} waits on ${ids}`)
              : state === 'approval' ? ': the session asks to go on'
                : state === 'limit wait' ? (view.backAt === null ? '' : `: back ${when(view.backAt, now)}`)
                  : state === 'halted' || pauseHalt ? (view.haltedAt === null ? '' : ` at ${clockOf(new Date(view.haltedAt).toISOString())}`)
                    : before === undefined ? '' : `: after phase ${before.n}`
  const rows: Line[] = [stateRow(state, stage)]
  if (typeof view.away !== 'string' && holder !== null) rows.push(line(B({ key: 'take', role: 'go', label: 'Take the run here', press: { kind: 'take' } })))
  // The phase row: needs you's the waiting phase's (its title only where it is the phase in hand), else the phase in hand.
  const shown = state === 'needs you' ? waits.phase : numbered ? Number(n) : null
  if (shown !== null) {
    const own = String(shown) === n
    rows.push(phaseRow(shown, own ? view.title : null, view.phases.find(each => each.n === shown), own ? view.attempt : view.phases.find(each => each.n === shown)?.attempts ?? null,
      now, state !== 'paused'))
  }
  if (WORKING.has(state)) rows.push(...contextLine(input))
  // One block for what needs the operator: the first open item the waiting phase waits on (page:957-961), the other items
  // left to Backlog (D:201); with no open item, the wait's own words.
  const first = state === 'needs you' ? view.asks.find(ask => ask.id === waits.ids[0]) : undefined
  const block = (explain: boolean) => askLines(first === undefined ? [] : [first], view, now, w, { ...answering(input), explain })
  const asked = state === 'needs you' ? block(true) : []
  rows.push(...asked)
  if (state === 'approval') {
    rows.push(...blocked(AMBER, [[T('The session asks: ', { color: AMBER, bold: true }), X(view.halted ?? '')],
      ...buttonRows([{ key: 'approve', role: 'go', label: 'Approve', press: { kind: 'approve' } },
        { key: 'deny', role: 'stop', label: 'Deny', press: { kind: 'deny' } }], w - 2)]))
  }
  // Open the log (D:204): Timeline, with the halted phase's row in view (its live row, centred).
  // A pause's halt (DECISIONS 874 (2)) has the same block, its reason drawn plain (`haltReason`), its bar the calm blue of
  // a planned change, never a fault's red (Phase 20, slice C; DECISIONS 878 (d)).
  if (state === 'halted' || pauseHalt) {
    rows.push(...blocked(RED, [haltReason(view), ...haltTurn(view),
      ...buttonRows([{ key: 'resume', role: 'go', label: 'Resume', press: { kind: 'clear' } },
        { key: 'open:log', role: 'open', label: 'Open the log', press: { kind: 'page', ui: timelineUi } }], w - 2)]).map(each => (pauseHalt ? { ...each, block: BLUE } : each)))
  }
  // Next (page:996-999), one for every state; none where it would name a phase the record does not hold.
  const after = numbered ? phaseAfter(view, n) : null
  // In the states whose Next names what follows the phase in hand, the pause after this phase in place of it, and a
  // continue until rule other than all after it (Phase 20, slice C; DECISIONS 878 (d)); with neither, as before.
  const ahead = (text: string) =>
    `${typeof view.pauseAfter === 'number' && numbered ? `the run pauses after phase ${n}` : text}${view.until === undefined || view.until === null ? '' : ` · until ${view.until}`}`
  const then = (lead: string) => (after === null ? null : ahead(after === undefined ? `${lead}the run is done` : `${lead}phase ${after.n}`))
  const said = escaping
    ? (state === 'running' ? (numbered ? `phase ${n} goes on after it` : null) : state === 'checking' ? 'the check goes on after it'
      : state === 'needs you' && ids !== '' ? `the wait on ${ids} goes on after it` : 'the wait goes on after it')
    : state === 'running' || state === 'refreshing' ? then(input.settings?.checker === undefined ? '' : 'the check, then ')
      : state === 'checking' ? then('the verdict, then ')
        : state === 'compacting' ? (moment === null ? null : ahead(`phase ${moment.next}${titles.get(moment.next) ? `: ${titles.get(moment.next)}` : ''}`))
          : state === 'needs you' ? `${waits.phase === null ? 'the run' : `phase ${waits.phase}`} goes on once you answer`
            : state === 'approval' ? `${numbered ? `phase ${n}` : 'the run'} goes on once you approve`
              : state === 'limit wait' ? (numbered ? `phase ${n} goes on by itself` : null)
                : state === 'halted' || pauseHalt ? haltNext(view)
                  : numbered ? `phase ${n}, once you go on` : null
  if (said !== null) rows.push(next(said))
  // Where the room is short (the small window), a block's buttons stay on the band's first page (D:200). Type to explain
  // is drawn only where the room holds the block with its field open once the Next line and needs you's phase row have
  // given way (DECISIONS 2026-10-27), so its press always draws the field under the buttons; else the block draws its
  // options alone, and Backlog still draws Type to explain. Then the Next line gives way first, then needs you's phase
  // row, which its state row names, as the block drawn needs.
  const yields = state === 'needs you' && !escaping && waits.phase !== null && shown !== null
  if (first !== undefined) {
    const open = askLines([first], view, now, w, { ...answering(input), ui: explained(input.ui, first.id, true), explain: true })
    const least = rows.length - asked.length + open.length - (said === null ? 0 : 1) - (yields ? 1 : 0)
    if (least > room) rows.splice(rows.indexOf(asked[0] as Line), asked.length, ...block(false))
  }
  if ((state === 'needs you' || state === 'approval' || state === 'halted' || pauseHalt) && rows.length > room) {
    if (said !== null) rows.pop()
    if (rows.length > room && yields) rows.splice(1, 1)
  }
  // The notice that the checks follow the operator's answer (D:198; page:1002), one row after Next: while that answer is
  // the newest change and FOOTER_MS has not passed since it, as the footer's, and never again. In the blocks that wait on
  // the operator it gives way first, drawn only where the room is left (D:200).
  const change = input.change ?? null
  const follow = change !== null && change.event === 'item-answered' && now - change.at < FOOTER_MS ? change.follow : undefined
  if (follow !== undefined && (!(state === 'needs you' || state === 'approval' || state === 'halted') || rows.length < room)) {
    rows.push(line(T('◆ ', { color: AMBER }), X(followRow(follow.phases, follow.chosen))))
  }
  // The pause after this phase (Phase 20, slice A; DECISIONS 874 (2)) while the run is armed and not halted, in this
  // session: `[ Pause after this phase ]` only where a phase follows the one in hand (at the last the pass completes the
  // run and drops the pause; Phase 22, polish 38), then `[ Cancel pause ]` once it is set, the last row; drawn only where
  // the room is left, so it gives way before every other row. Both in the change role, a planned change, never the stop role's
  // red (Phase 20, slice C; DECISIONS 878 (d)).
  const set = typeof view.pauseAfter === 'number'
  if (view.armed && view.halted === null && state !== 'paused' && holder === null && (set || (after !== null && after !== undefined)) && typeof view.away !== 'string' && rows.length < room) {
    rows.push(line(B({ key: 'pause-after', role: 'change', label: set ? 'Cancel pause' : 'Pause after this phase', press: { kind: 'pause-after', set: !set } })))
  }
  return rows
}

// ---- The other tabs (v6-plan §6), each field from ATE's own state or the session's (rule 3) ----
const folded = (ui: BandUi, fold: Fold, open: boolean): BandUi => {
  const { fold: _, ...rest } = ui
  return open ? { ...rest, fold } : rest
}
const foldButton = (ui: BandUi, fold: Fold, closed: string, opened: string) =>
  B({ key: `fold:${fold}`, role: 'open', plain: true, label: ui.fold === fold ? opened : closed, dim: true, press: { kind: 'page', ui: folded(ui, fold, ui.fold !== fold) } })
const padTo = (text: string, n: number) => `${cutChars(text, n)}${' '.repeat(Math.max(0, n - cells(cutChars(text, n))))}`
// Tokens as the page writes them: `76k`, `2.64M`.
export const kText = (n: number) => (n >= 1_000_000 ? `${Number((n / 1_000_000).toFixed(2))}M` : `${Math.round(n / 1000)}k`)

// Backlog: the open items, what the run waits on first (◆), then the soonest auto-answer, then the rest, in the file's
// order within each.
export function backlogOrder(items: DashItem[], waits: Set<string>): DashItem[] {
  const settles = (item: DashItem) => (item.kind === 'choice' && item.settlesAt !== null ? Date.parse(item.settlesAt) : null)
  const rank = (item: DashItem) => (waits.has(item.id) ? 0 : settles(item) === null ? 2 : 1)
  return items.filter(item => item.status === 'open')
    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 1 ? (settles(a) ?? 0) - (settles(b) ?? 0) : 0))
}
// Office hours pinned first; each open item's answers as In Focus draws them (`answerRows`), ★ on the choice it settles
// on (its recommended, first), with no number and no hotkey (DECISIONS 2026-10-26, round 1, Q4). A dim dashed row parts
// each two open items (D:196, point 4; page:1026). The answered items fold.
function backlog(input: DashInput, w: number): Line[] {
  const items = input.items ?? []
  const waits = new Set((input.presence === 'run' ? input.view?.asks ?? [] : []).map(ask => ask.id))
  const rows: Line[] = []
  if (input.settings?.hours !== undefined) rows.push(line(T('Office hours ', DIM), X(input.settings.hours)))
  const open = backlogOrder(items, waits)
  if (open.length === 0) rows.push(line(T('Nothing open', DIM)))
  open.forEach((item, k) => {
    const settles = item.kind === 'choice' && item.settlesAt !== null ? Date.parse(item.settlesAt) : null
    rows.push(line(T(waits.has(item.id) ? '◆ ' : '  ', { color: AMBER }), T(item.id, { bold: true }), X(` · ${KIND[item.kind] ?? item.kind} · P${item.phase}`, DIM), F(),
      T(settles === null ? ' only you' : ` auto-answers ${when(settles, input.now)}`, { color: settles === null ? AMBER : BLUE })))
    rows.push(line(X(item.text)))
    rows.push(...answerRows(item, settles !== null, w, answering(input)).map(segs => line(...segs)))
    // The box's inner width of `╌`, one row, none after the last open item.
    if (k < open.length - 1) rows.push(line(T('╌'.repeat(w), DIM)))
  })
  const done = items.filter(item => item.status !== 'open')
  if (done.length > 0) {
    rows.push(line(foldButton(input.ui, 'answered', `${done.length} answered ▸`, `${done.length} answered ▴`)))
    if (input.ui.fold === 'answered') {
      for (const item of done) rows.push(line(T(`✓ ${item.id} `, DIM), X(`${item.answer ?? ''} · ${item.status === 'settled' ? 'auto-answered' : 'you'}`, DIM)))
    }
  }
  return rows
}

// Timeline: the summary line, then one row per phase from the run's record, `✓ 3 Sync with the server  2h 19m · 2 tries`
// (tries only past one; the tokens have no source); no check column, no ✗, no bars. `live` is the live phase's row.
function timeline(state: BandState, input: DashInput): { lines: Line[]; live: number } {
  if (state === 'no plan') return { lines: [line(T('No plan yet', DIM), X(' · /ate plan makes one', DIM))], live: -1 }
  const view = input.view
  const titles = new Map((input.record ?? []).map(phase => [phase.n, phase.title]))
  const phases = state === 'ready'
    ? readyNs(input).map(n => ({ n, status: 'pending', attempts: 0, startedAt: null as string | null, doneAt: null as string | null }))
    : view?.phases ?? []
  const statusOf = (phase: { n: number; status: string }) =>
    (phase.status === 'done' || state === 'done' ? 'done' : view !== null && String(phase.n) === view.index ? 'live' : 'todo')
  const starts = phases.map(phase => phase.startedAt).filter((at): at is string => at !== null).map(Date.parse)
  const ends = phases.map(phase => phase.doneAt).filter((at): at is string => at !== null).map(Date.parse)
  const to = state === 'done' ? (ends.length > 0 ? Math.max(...ends) : null) : input.now
  const span = starts.length > 0 && to !== null ? elapsed(to - Math.min(...starts)) : null
  const done = phases.filter(phase => statusOf(phase) === 'done').length
  const lines: Line[] = [line(T(`${done} of ${phases.length} done`, { bold: true }), ...(span === null ? [] : [T(` · ${span}`, DIM)]),
    ...(view === null || state === 'ready' ? [] : [X(` · ${counted(view.rekicks, 'restart')}`, DIM, 'whole'), X(` · ${counted(view.compactions, 'compaction')}`, DIM, 'whole')]))]
  const numbers = Math.max(1, ...phases.map(phase => String(phase.n).length))
  const col = Math.min(20, Math.max(0, ...phases.map(phase => cells(titles.get(phase.n) ?? ''))))
  let live = -1
  phases.forEach(phase => {
    const status = statusOf(phase)
    const look: Look = status === 'done' ? { color: GREEN } : status === 'live' ? { ...LIVE[state].look, bold: true } : DIM
    const mark = status === 'done' ? '✓' : status === 'live' ? LIVE[state].mark : '○'
    const start = phase.startedAt === null ? null : Date.parse(phase.startedAt)
    const took = start === null ? null : status === 'done' ? (phase.doneAt === null ? null : Date.parse(phase.doneAt) - start) : status === 'live' ? input.now - start : null
    if (status === 'live') live = lines.length
    // The title in its column; the column's room goes before the time, so a row with none ends at its title.
    const title = cutChars(titles.get(phase.n) ?? '', col)
    const gap = ' '.repeat(col - cells(title))
    lines.push(line(T(`${mark} `, look), T(`${String(phase.n).padEnd(numbers)}${title === '' ? '' : ' '}`, look), ...(title === '' ? [] : [T(title, look)]),
      ...(took === null ? [] : [X(`${gap}  ${elapsed(took)}`, DIM, 'whole')]), ...(phase.attempts > 1 ? [X(` · ${phase.attempts} tries`, DIM, 'whole')] : [])))
  })
  return { lines, live }
}

// Usage: the bars as ten pips with the number always printed, △ in amber past 60% and ▲ in red past 80%; then the rate
// with its sparkline (an idle cell `·`, the newest bold). No `$`: the dollars belong to a run paid per token, a page
// control that is Phase 11's; the run's and each phase's tokens and the forecast have no source in ATE today.
const pips = (percent: number) => {
  const full = Math.max(0, Math.min(10, Math.round(percent / 10)))
  return `${'▰'.repeat(full)}${'▱'.repeat(10 - full)}`
}
const toneOf = (percent: number): { mark: string; look: Look } =>
  (percent > 80 ? { mark: ' ▲', look: { color: RED } } : percent > 60 ? { mark: ' △', look: { color: AMBER } } : { mark: '', look: {} })
const bar = (label: string, percent: number, tail: string) => {
  const tone = toneOf(percent)
  return line(T(label.padEnd(13), DIM), T(pips(percent), tone.look), T(` ${`${Math.round(percent)}%`.padStart(4)}`), T(tone.mark, tone.look), X(tail, DIM, 'word'))
}
const LIMITS = [['five_hour', '5-hour'], ['seven_day', '7-day']] as const
// The tokens per minute between samples taken 10 s apart, the last 20.
export const ratesOf = (samples: number[]) => samples.slice(1).map((tokens, at) => Math.max(0, tokens - (samples[at] ?? 0)) * 6).slice(-20)
function usageTab(input: DashInput): Line[] {
  const usage = input.usage
  const rows: Line[] = []
  for (const [kind, label] of LIMITS) {
    const limit = usage?.rateLimits.find(each => each.kind === kind)
    if (limit !== undefined) rows.push(bar(label, limit.percentUsed, limit.resetsAt === undefined ? '' : ` · resets ${when(Date.parse(limit.resetsAt), input.now)}`))
  }
  const context = usage?.context
  const percent = context?.percent ?? (context?.tokens === undefined || !(context.window > 0) ? undefined : context.tokens / context.window * 100)
  if (context !== undefined && percent !== undefined) rows.push(bar('Context', percent, context.tokens === undefined ? '' : ` · ${kText(context.tokens)} of ${kText(context.window)}`))
  const rates = ratesOf(input.samples ?? [])
  const latest = rates.at(-1) ?? 0
  const top = Math.max(1, ...rates)
  const cell = (rate: number) => (rate === 0 ? '·' : '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(rate / top * 7.999))] ?? '█')
  const tone: Look = latest > 0 ? { color: BLUE } : DIM
  rows.push(line(T('now ', DIM), T(latest >= 1000 ? `${(latest / 1000).toFixed(1)}k tokens/min` : latest > 0 ? 'under 1k tokens/min' : 'idle'),
    ...(rates.length === 0 ? [] : [T(' '), T(rates.slice(0, -1).map(cell).join(''), tone), T(cell(latest), { ...tone, bold: true })])))
  return rows
}

// Agents: the checker's row while it is out, with the fields ATE keeps, then Main's row from the session, ● and never
// ◆. The checker while it is out is the tab's count.
export const agentsOut = (input: DashInput) => (input.presence === 'run' && input.view?.checking === true ? 1 : 0)
function agentsTab(input: DashInput): Line[] {
  const rows: Line[] = []
  const view = input.presence === 'run' ? input.view : null
  const running: Look = { color: BLUE, bold: true }
  if (view?.checking === true) {
    rows.push(line(T('▶ ', { color: BLUE }), T((view.recheck === true ? 'Re-check' : 'Checker').padEnd(10), running),
      X(view.recheck === true ? "runs every phase's assertions" : `runs phase ${view.index}'s tests`),
      ...(input.settings?.checker === undefined ? [] : [X(`  ${input.settings.checker}`, DIM, 'whole')])))
  }
  const context = input.usage?.context
  const tokens = context?.tokens
  rows.push(line(T('● '), T('Main', { bold: true }), ...(input.model === undefined || input.model === null ? [] : [X(`${' '.repeat(6)}${input.model}`, DIM, 'whole')]),
    ...(context === undefined || tokens === undefined || !(context.window > 0) ? []
      : [T(input.model === undefined || input.model === null ? `${' '.repeat(6)}CTX ` : '  CTX ', DIM), T(pips(tokens / context.window * 100)), T(` ${kText(tokens)} of ${kText(context.window)}`, DIM)])))
  return rows
}

// Priorities: the capabilities the session can read, unranked, in the order the model sees them, an MCP server once;
// each row ends at its kind. No role letters, words or key; the levels, the count meter and the search come with Phase 11.
export function capabilities(tools: { name: string; mcp: boolean }[]): { name: string; kind: string }[] {
  const seen = new Set<string>()
  return tools.flatMap(tool => {
    const name = tool.mcp ? (/^mcp__(.+?)__/.exec(tool.name)?.[1] ?? tool.name) : tool.name
    const kind = tool.mcp ? 'MCP' : 'tool'
    if (seen.has(`${kind}:${name}`)) return []
    seen.add(`${kind}:${name}`)
    return [{ name, kind }]
  })
}
function prioritiesTab(input: DashInput, w: number): Line[] {
  const rows = capabilities(input.tools ?? [])
  if (rows.length === 0) return [line(T('Nothing read yet', DIM))]
  const col = Math.max(1, Math.min(w - 7, Math.max(...rows.map(row => cells(row.name)))))
  return rows.map(row => line(T(padTo(row.name, col)), T(`  ${row.kind}`, DIM)))
}

// Settings: the dot-leader rows, each from the run's own setting, the checker's model its own row with a checker
// (D:218); then the fold, Yolo's live value among its rows. Last, with a run's settings, the roles table behind its own
// fold (Phase 22, polish 44: so Settings opens on its values), every agent type with its model and effort at the page's
// widths (DECISIONS 2026-10-28): Main's as the session and the main loop's latest request give them, a dim — where they
// give none; the builders, the plan critic and the researcher as their agent files set them; the Checker and the final
// re-check only with a checker. A row with no setting behind it is left out. A row in
// `steps` holds its value between `[ < ]` and `[ > ]` (S13e; D:209 to D:212; docs/SPEC.md L-226), each the operator's own
// press, keyed by its row and side so a redraw keeps the focus on it, and `off` (dim Text) where it goes nowhere.
export const minutesText = (m: number) => (m >= 60 && m % 60 === 0 ? `${m / 60} h` : `${m} min`)
const arrow = (key: string, dir: -1 | 1, on: boolean): Btn =>
  ({ key: `step:${key}:${dir > 0 ? '+' : '-'}`, label: dir > 0 ? '>' : '<', role: on ? 'change' : 'off', press: { kind: 'step', key, dir } })
// Every value, or its `[ < ]`, starts at one column (S13e-3, ruling 9); a row's source (S13e-3) comes dim before its hint,
// each kept whole or left out, the hint first; a file's raw number past its ends (`past`, S13e-6) after its source word.
const dotted = (name: string, value: string, hint: string, step?: [string, [boolean, boolean] | undefined], source?: string, past?: number) =>
  line(T(` ${name} `), T(`${'·'.repeat(Math.max(2, 21 - cells(name)))} `, DIM),
    ...(step?.[1] === undefined ? [T(value)] : [B(arrow(step[0], -1, step[1][0])), T(` ${value} `), B(arrow(step[0], 1, step[1][1]))]),
    ...(source === undefined ? [X(`  ${hint}`, DIM, 'whole')]
      : [X(`  ${source}`, DIM, 'whole'), ...(past === undefined ? [] : [X(`, ${past} past its end`, DIM, 'whole')]), X(` · ${hint}`, DIM, 'whole')]))
// The fixed rows, each its agent file's `model:` and `effort:` (plugins/ate/agents/). The plan's critic and refine's
// attacker each go on the tier the plan's size gives (DECISIONS 727 (B) (3), 732 (B) (6)): opus-high for a small plan,
// opus-max for a large one. The Sonnet builder's row (Phase 25) says it builds only where the operator asked for it.
// The final re-check's effort (DECISIONS 885 (6)): its agent type's, its spawn line's and its row's in the table.
export const RECHECK_EFFORT = 'high'
const ROLES: [string, string, string][] = [
  ['Builder', 'opus', 'high'], ['Builder for design work', 'opus', 'xhigh'], ['Builder for the hardest work', 'opus', 'max'],
  ['Sonnet builder, only if asked', 'sonnet', 'high'],
  ['Plan critic, small plan', 'opus', 'high'], ['Plan critic, large plan', 'opus', 'max'],
  ['Refine attacker, small plan', 'opus', 'high'], ['Refine attacker, large plan', 'opus', 'max'], ['Researcher', 'sonnet', 'high'],
]
// A column of the table: its text, then spaces to its width, one at least.
const column = (text: string, width: number, look: Look = {}) => T(`${text}${' '.repeat(Math.max(1, width - cells(text)))}`, look)
const roleRow = (name: string, model: string | null | undefined, effort: string | null | undefined) =>
  line(column(`  ${name}`, 32), model === undefined || model === null ? column('—', 10, DIM) : column(model, 10),
    effort === undefined || effort === null ? T('—', DIM) : T(effort))
function settingsTab(input: DashInput): Line[] {
  const settings = input.settings
  const rows: Line[] = []
  // The first body line, dim, where Claude's tool can change these values (page:1191).
  if (input.toolActs === true || settings?.held === true) rows.push(line(T('  [ASK CLAUDE TO UPDATE THESE VALUES]', DIM)))
  // `cap` comes with every run's settings (settingsOf); with no run armed here (`idle`) Settings draws no table.
  const table = settings?.cap === undefined || settings.idle === true ? [] : [
    line(column('  ROLE', 32, DIM), column('MODEL', 10, DIM), T('EFFORT', DIM)),
    roleRow('Main', input.model, input.effort),
    ...ROLES.map(([name, model, effort]) => roleRow(name, model, effort)),
    ...(settings.checker === undefined ? [] : [
      roleRow('Checker', settings.checker, 'xhigh'),
      roleRow('Final re-check', settings.checker, RECHECK_EFFORT),
    ]),
  ]
  const step = (key: string): [string, [boolean, boolean] | undefined] => [key, settings?.steps?.[key]]
  const from = (key: string): [string | undefined, number | undefined] => [settings?.sources?.[key], settings?.past?.[key]]
  if (settings?.effort !== undefined) rows.push(dotted(SETTING_NAMES.effort ?? '', settings.effort, "a run's main turns", step('effort')))
  if (settings?.budget !== undefined) rows.push(dotted('Compact at', settings.budget === null ? 'auto · pending' : kText(settings.budget), 'compacts past this', step('compact_at'), ...from('compact_at')))
  if (settings?.cap !== undefined) rows.push(dotted('Max restarts', String(settings.cap), 'stops a looping run', step('max_restarts'), ...from('max_restarts')))
  if (settings?.stall !== undefined) rows.push(dotted('Wake if idle for', minutesText(settings.stall), 'wakes a stalled run', step('wake_if_idle_for'), ...from('wake_if_idle_for')))
  if (settings?.checker !== undefined) rows.push(dotted(SETTING_NAMES.checker_model ?? '', settings.checker, "checks each phase's end", step('checker_model'), ...from('checker_model')))
  if (settings?.until !== undefined) rows.push(dotted(SETTING_NAMES.until ?? '', settings.until, 'halts at a phase close', step('until')))
  const more = [
    ...(settings?.timer === undefined ? [] : [dotted('Auto-answer after', minutesText(settings.timer), "takes Claude's pick", step('auto_answer_after'), ...from('auto_answer_after'))]),
    ...(settings?.hours === undefined ? [] : [dotted('Office hours', settings.hours, 'when pop-ups may come', step('office_hours'))]),
    ...(settings?.notify === undefined ? [] : [dotted(SETTING_NAMES.notify ?? '', settings.notify, "ATE's own notices", step('notify'))]),
    ...(settings === undefined || settings === null ? [] : [dotted('Yolo', settings.yolo ? 'on' : 'off', 'may edit rule files', step('yolo'))]),
  ]
  if (input.ui.fold === 'settings') rows.push(...more)
  if (more.length > 0) rows.push(line(foldButton(input.ui, 'settings', `▸ ${more.length} more settings`, '▴ fewer settings')))
  // Under the rows (S13e-6): each file or key not read, then the line that keeps `.ate/config.json` out of git, each dim,
  // cut at a word where it runs past the band's room, ending `…` (S13e-6b, `cutWord`).
  for (const note of [...(settings?.notes ?? []), ...(settings?.unshared === undefined ? [] : [settings.unshared])]) rows.push(line(X(note, DIM, 'word')))
  if (table.length > 0) rows.push(line(foldButton(input.ui, 'roles', '▸ roles and models', '▴ roles and models')))
  if (input.ui.fold === 'roles') rows.push(...table)
  return rows
}

// The footer (v6-plan §6): the newest change ATE made, for about a minute after it, then hidden; it gives way before any
// body row does (v6-plan §2's drop order). An answer recorded, a halt cleared, an approval stop approved or denied and a
// run closed are the operator's own, with no button. A change Claude's tool made at the operator's ask (DECISIONS
// 2026-10-23) has [ Undo ], the operator's own press: its words are cut first, and the button is kept whole or left out.
// A change taken back is dim, with none.
export const FOOTER_MS = 60_000
const CHANGES: Record<string, (change: DashChange) => string> = {
  'item-answered': change => `${change.id ?? 'an item'} answered`,
  'halt-cleared': () => 'Resumed',
  // An approval stop's answer (Phase 20, slice C; DECISIONS 878 (a)): the operator's own, with no Undo.
  approved: () => 'Approved',
  denied: () => 'Denied',
  close: () => 'Run closed',
}
// A setting Claude's tool changes, by its Settings row's name (the checker's model by its own words), and a value as that
// row shows it, the model by its word; a change in words is `<Name> <from> → <to>` (docs/SPEC.md L-209).
export const SETTING_NAMES: Record<string, string> = {
  compact_at: 'Compact at', max_restarts: 'Max restarts', wake_if_idle_for: 'Wake if idle for', auto_answer_after: 'Auto-answer after', checker_model: "The checker's model",
  yolo: 'Yolo', office_hours: 'Office hours', until: 'Continue until', effort: 'Main effort', notify: 'Notifications',
}
export const settingText = (key: string, n: number | string) =>
  (typeof n === 'string' ? ownValue(n) : key === 'compact_at' ? kText(n) : key === 'max_restarts' ? String(n) : minutesText(n))
export const changeWords = (setting: { key: string; from: number | string; to: number | string }) =>
  `${SETTING_NAMES[setting.key]} ${settingText(setting.key, setting.from)} → ${settingText(setting.key, setting.to)}`
// Yolo's or office hours' value in the page's words: Yolo by its word, office hours by the command's echo, `off` for
// none, the word the preset cycle and ATE's tool use (Phase 22, polish 24 (b)).
export const ownValue = (value: number | string) => String(value)
// The footer: the newest change for its minute (DECISIONS 560: no change waits for a press past it).
function footer(input: DashInput, w: number): Span[] | null {
  const change = input.change
  if (change === undefined || change === null || input.now - change.at >= FOOTER_MS) return null
  const setting = change.setting
  // A press's change reads `· you`, the tool's `· you asked` (S13e) where the operator's words came with it, else
  // `· Claude` (Phase 22, L5-5), a hand's edit of a file `· from <file>` (S13e-5b);
  // Yolo's press has no Undo: its other button puts it back. The tool's set of Yolo has one (DECISIONS 560).
  const who = setting?.file !== undefined ? ` · from ${setting.file}` : setting?.who === 'you' ? ' · you' : setting?.who === 'claude' ? ' · Claude' : ' · you asked'
  if (change.event === 'setting-changed' && setting?.key === 'yolo' && setting.who === 'you') return fit([T('✓ ', { color: GREEN }), X(`Yolo ${setting.to}`), X(who, DIM, 'whole')], w)
  if (change.event === 'setting-changed' && setting !== undefined && change.id !== undefined) {
    const undo: Btn = { key: `undo:${change.id}`, role: 'change', label: 'Undo', press: { kind: 'undo', id: change.id, epoch: setting.epoch } }
    return fit([T('✓ ', { color: GREEN }), X(changeWords(setting)), X(who, DIM, 'whole'), F(), T(' '), B(undo)], w)
  }
  if (change.event === 'setting-undone' && setting !== undefined) return fit([T('↶ ', DIM), X(changeWords(setting), DIM), X(`${who} · undone`, DIM, 'whole')], w)
  // The run ATE's tool armed, its kickoff held for the minute (Phase 17, slice E): [ Undo ] stops it before it starts.
  if (change.event === 'run-held' && change.id !== undefined && change.held !== undefined) {
    const undo: Btn = { key: `undo:${change.id}`, role: 'change', label: 'Undo', press: { kind: 'undo', id: change.id, epoch: change.held.epoch } }
    return fit([T('✓ ', { color: GREEN }), X(`run ${change.run ?? ''} armed, its kickoff in a minute`), X(' · you asked', DIM, 'whole'), F(), T(' '), B(undo)], w)
  }
  // ATE's tool's unlock, for its minute (Phase 18 fix turn K): [ Undo ] takes it back before its edit.
  if (change.event === 'unlock-held' && change.id !== undefined) {
    const undo: Btn = { key: `undo:${change.id}`, role: 'change', label: 'Undo', press: { kind: 'undo', id: change.id, epoch: null } }
    return fit([T('✓ ', { color: GREEN }), X(`${change.path ?? 'a rule file'} unlocked for one edit`), X(change.claude === true ? ' · Claude' : ' · you asked', DIM, 'whole'), F(), T(' '), B(undo)], w)
  }
  if (change.event === 'unlock-undone') return fit([T('↶ ', DIM), X(`${change.path ?? 'a rule file'} unlocked for one edit`, DIM), X(' · undone', DIM, 'whole')], w)
  // An answer in the operator's own words (S10ad-1; D:205's preview): the words are cut first, the who words kept whole.
  // One that holds has [ Undo ], kept whole or left out (S10ad-2b); one taken back is dim, with none.
  const own = change.event === 'item-answered' || change.event === 'answer-undone' ? change.words : undefined
  if (own !== undefined) {
    const said = (look: Look) => [T(`${change.id ?? 'an item'} answered ${own.option ? '' : 'in your words: '}"`, look), X(own.text, look), T('"', look)]
    if (change.event === 'answer-undone') return fit([T('↶ ', DIM), ...said(DIM), T(` · ${own.who} · undone`, DIM)], w)
    const words = [T('✓ ', { color: GREEN }), ...said({}), T(` · ${own.who}`, DIM)]
    if (change.held === undefined || change.id === undefined) return fit(words, w)
    // Never once the run is disarmed (an answer that completed it at once), whose press is refused (DECISIONS 657 (1)).
    if (input.presence !== 'run') return fit(words, w)
    const unanswer: Btn = { key: `unanswer:${change.id}`, role: 'change', label: 'Undo', press: { kind: 'unanswer', id: change.id, at: change.at, epoch: change.held.epoch } }
    return fit([...words, F(), T(' '), B(unanswer)], w)
  }
  // The messages file at its cap (review C-3-6), said once: nothing more is saved there, and no button.
  if (change.event === 'messages-full') return fit([T('⚠ ', { color: AMBER }), X('Your messages are no longer saved: .ate/OPERATOR_MESSAGES.md is at its cap')], w)
  const words = CHANGES[change.event]
  return words === undefined ? null : fit([T('✓ ', { color: GREEN }), X(words(change)), X(' · you', DIM, 'whole')], w)
}

const drawn = (lines: Line[], w: number): Span[][] =>
  lines.map(each => (each.block === undefined ? fit(each.segs, w) : [{ text: '▎ ', look: { color: each.block } }, ...fit(each.segs, w - 2)]))

// ---- The room and the paging row (v6-plan §2; the paging row) ----
export const AT_REST = 10
export const OPENED = 15
// The body in its room: at most 10 rows at rest and 15 opened, never past what the window leaves; a tab's top two lines
// stay where they are while the rest is paged; the paging row `↑ 5 up  ▫▪▫  ↓ 2 more  ▴ less`. The first ↓ opens the
// body, and where opening gains no row (the small and medium windows) it also moves it; each ↓ after moves it 5 lines,
// or fewer where the view is smaller.
function geometry(length: number, avail: number, opened: boolean) {
  const cap = opened ? OPENED : AT_REST
  const space = Math.min(cap, avail - 1)
  const pin = Math.max(0, Math.min(2, space - 1))
  return { paging: length > Math.min(cap, avail) || opened, space, pin, window: Math.max(0, space - pin) }
}
// The offset at which the row `at` of a body stands in the middle of the paged window (Timeline's rows centre on the
// live phase); 0 where the body is not paged or the row is among the top lines.
function centred(length: number, at: number, avail: number): number {
  const { paging, pin, window } = geometry(length, avail, false)
  if (avail < 1 || !paging || at < pin) return 0
  return Math.max(0, Math.min(length - pin - window, at - pin - Math.floor(window / 2)))
}
function paged(body: Span[][], avail: number, ui: BandUi, w: number): { shown: Span[][]; pager: Span[] | null } {
  if (avail < 1) return { shown: [], pager: null }
  const { paging, pin, window } = geometry(body.length, avail, ui.opened)
  if (!paging) return { shown: body, pager: null }
  const rest = body.slice(pin)
  const step = Math.max(1, Math.min(5, window))
  const offset = Math.max(0, Math.min(rest.length - window, ui.offset))
  const above = offset
  const below = Math.max(0, rest.length - offset - window)
  const winRest = Math.min(AT_REST, avail - 1)
  const winOpen = Math.min(OPENED, avail - 1)
  const parts: Seg[] = []
  const add = (seg: Seg) => {
    if (parts.length > 0) parts.push(T('  '))
    parts.push(seg)
  }
  if (above > 0) add(B({ key: 'page:up', role: 'open', plain: true, label: `↑ ${above} up`, press: { kind: 'page', ui: { ...ui, offset: Math.max(0, offset - step) } } }))
  const pages = Math.ceil(rest.length / Math.max(1, window))
  if (pages > 1) {
    const count = Math.min(pages, 9)
    const at = below <= 0 ? count - 1 : Math.min(count - 1, Math.round(offset / Math.max(1, rest.length - window) * (count - 1)))
    add(T(`${'▫'.repeat(at)}▪${'▫'.repeat(count - at - 1)}`, DIM))
  }
  if (below > 0) {
    const down = ui.opened ? { ...ui, offset: offset + step } : { ...ui, opened: true, offset: winOpen <= winRest ? offset + step : offset }
    add(B({ key: 'page:down', role: 'open', plain: true, label: `↓ ${below} more`, press: { kind: 'page', ui: down } }))
  }
  if (ui.opened) add(B({ key: 'page:less', role: 'open', plain: true, label: '▴ less', dim: true, press: { kind: 'page', ui: { ...BAND_REST, tab: ui.tab } } }))
  return { shown: [...body.slice(0, pin), ...rest.slice(offset, offset + window)], pager: parts.length === 0 ? null : fit(parts, w) }
}

// ---- The box ----
export function dash(input: DashInput): Dash {
  const state = bandState(input)
  const w = Math.max(1, input.bodyColumns - 4)
  const frame = FRAME[state]
  const view = input.presence === 'run' ? input.view : null
  // The room left under the tab rows and the progress line; how many tab rows there are does not depend on their presses.
  const counts = { backlog: view?.openItems ?? 0, agents: agentsOut(input) }
  // A refused setup start's row, on every tab: its words, its button and the typed way.
  const refused = input.setupRefused == null ? []
    : drawn([line(X(`setup did not start: ${input.setupRefused} `), B({ key: 'setup', role: 'go', label: 'Set up ATE', press: { kind: 'setup' } }), T(' or type /ate setup'))], w)
  const avail = input.maxRows - 2 - tabRows(input.ui.tab, counts, w, () => BAND_REST).length - 1 - refused.length
  // A tab opens at its top, Timeline centred on its live phase (v6-plan §6).
  const times = timeline(state, input)
  const timelineUi: BandUi = { tab: 'timeline', offset: centred(times.lines.length, times.live, avail), opened: false }
  const opened = (id: TabId): BandUi => (id === 'timeline' ? timelineUi : { tab: id, offset: 0, opened: false })
  const chrome = [...tabRows(input.ui.tab, counts, w, opened), progress(state, input, w)]
  const tab = input.ui.tab
  const lines = tab === 'backlog' ? backlog(input, w) : tab === 'timeline' ? times.lines : tab === 'usage' ? usageTab(input)
    : tab === 'agents' ? agentsTab(input) : tab === 'priorities' ? prioritiesTab(input, w) : tab === 'settings' ? settingsTab(input)
      : focus(state, input, w, timelineUi, input.ui.opened ? Math.min(OPENED, avail - 1) : Math.min(AT_REST, avail))
  const body = drawn(lines, w)
  // The footer takes a row only where the body fits beside it unpaged; else it gives way first.
  const foot = footer(input, w)
  const withFoot = foot !== null && !input.ui.opened && body.length <= Math.min(AT_REST, avail - 1)
  const { shown, pager } = paged(body, withFoot ? avail - 1 : avail, input.ui, w)
  const rows = [...chrome, ...refused, ...shown, ...(pager === null ? [] : [pager]), ...(withFoot && foot !== null ? [foot] : [])]
  return { frame: { borderStyle: BORDER_STYLE, ...(frame.color === undefined ? {} : { borderColor: frame.color }), borderDimColor: frame.dim }, rows: focused(rows) }
}

// The band's one `autoFocus` (C11): the first answer field drawn takes it from the open tab (`tabRows`), so the host's
// take of the keyboard (a click on the box's cells that are not a button, or its focus chord) starts the ring on the
// field, and typed words land in it; with no field drawn, the open tab keeps it.
function focused(rows: Span[][]): Span[][] {
  const first = rows.flat().find(span => span.field !== undefined)
  if (first?.field === undefined) return rows
  const field: Field = { ...first.field, autoFocus: true }
  return rows.map(row => row.map(span => {
    if (span === first) return { ...span, field }
    if (span.button?.autoFocus !== true) return span
    const { autoFocus: _, ...button } = span.button
    return { ...span, button }
  }))
}
