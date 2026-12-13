import type { LoopView } from '../types'

// The look's shared marks and header. A mark
// is a glyph before its state's word, lowercase or capitalized, so no mark with its word is ever a banner: the matcher
// (`banner.ts`) reads a glyph and its uppercase words, case-sensitively. An approval waits on the operator's yes as a
// question does, so it reads as needs you; ⏸️ is paused alone. Running is 🛠️ (U+1F6E0 then VS16);
// compacting and refreshing are the moments between a decision and its kick.
export const MARKS = {
  running: '\u{1F6E0}\u{FE0F}', checking: '⏳', compacting: '\u{1F7E1}', refreshing: '⏳', 'limit wait': '⏳', 'needs you': '🔵', approval: '🔵',
  paused: '⏸️', halted: '🛑', done: '🟢', ready: '○', 'no plan': '○',
} as const
export type LookState = keyof typeof MARKS
const WORDS: Record<LookState, string> = {
  running: 'running', checking: 'checking', compacting: 'compacting', refreshing: 'refreshing', 'limit wait': 'limit wait', 'needs you': 'needs you',
  approval: 'needs you', paused: 'paused', halted: 'halted', done: 'done', ready: 'ready', 'no plan': 'no plan yet',
}

export const mark = (state: LookState) => `${MARKS[state]} ${WORDS[state]}`
// The status line's form of a mark: its word capitalized (`🔵 Needs you`).
export const markWord = (state: LookState) => `${MARKS[state]} ${WORDS[state].charAt(0).toUpperCase()}${WORDS[state].slice(1)}`

// The theme key a state's line takes where a surface is drawn (cap. row 25).
export function colorOf(state: LookState): string {
  if (state === 'halted') return 'error'
  if (state === 'done') return 'success'
  if (state === 'approval' || state === 'needs you') return 'warning'
  return 'claude'
}

// The run's state as the view holds it: an approval gate, a halt, a wait on the operator (🔵, as the banners use it), a
// usage-limit wait, the moment between a decision and its kick (compacting or refreshing), the checker out on a claim
// or due to be, else running.
export function stateOf(view: LoopView): LookState {
  if (view.gate === 'approval') return 'approval'
  if (view.halted !== null) return 'halted'
  if (view.waiting !== null) return 'needs you'
  if (view.limitWait) return 'limit wait'
  const moment = view.moment ?? null
  if (moment !== null) return moment.kind
  return view.checking ? 'checking' : 'running'
}
// The state the header, the status line and the band name (polish 18): a pause's halt (`haltBy: 'pause'`) reads ⏸️ paused.
export const lookState = (view: LoopView): LookState => (view.paused === true ? 'paused' : stateOf(view))

// The re-kick cap's halt in the operator's words (Phase 22, L2-3), as the band, the halt toast, its pop-up and /ate status
// say it: the Settings row's name and the one step that lifts it, `, set for this run` only where the run's arm set the
// cap. Every other reason as ATE writes it; the stored reason keeps ATE's own words, which other places match.
export const CAP_HALT = /^re-kick cap (\d+) reached$/
export const CAP_STEP = ': raise Max restarts in Settings, then resume'
export function haltWords(reason: string, capSet = false): string {
  const cap = CAP_HALT.exec(reason)
  return cap === null ? reason : `Max restarts reached (${cap[1]}${capSet ? ', set for this run' : ''})${CAP_STEP}`
}

// What the status line and the band draw (v6-build-plan §2, the presence rule): a run (armed, or halted), the kept Done
// (the finished run, kept from the finish until the next arm), Ready (a plan at the root `/ate run` would take, no run
// armed: `planned` is its phases), or No plan.
export type Presence = 'run' | 'done' | 'ready' | 'none'
export function presenceOf(loop: { armed: boolean; halted: string | null; baseline: unknown } | null, planned: number | null): Presence {
  if (loop !== null && (loop.armed || loop.halted !== null)) return 'run'
  if (loop !== null && loop.baseline === 'COMPLETE') return 'done'
  return planned === null ? 'none' : 'ready'
}
// The run a disarm kept, while Ready draws (C40; docs/SPEC.md L-08): its name, its place in the disarm reply's words
// (`phase <i> of <n>`, its halt where it is halted), and its ledger's phases, by number and status.
export type Kept = { run: string; place: string; phases: { n: number; status: string }[] }

// This Claude Code session's counts (DECISIONS 2026-10-24, "The status line's counts: the details."): its compactions,
// the commits made in the project since it started, the subagents it spawned, and when ATE first saw its id (clock ms).
export type SessionCounts = { since: number; compactions: number; commits: number; agents: number }
// `1 compaction`, `2 compactions`, 0 included.
export const counted = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
// v6's short form of a time: `0m`, `42m`, `4h 12m`.
export function elapsed(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000))
  return minutes < 60 ? `${minutes}m` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}
const countsText = (counts: SessionCounts, now: number) =>
  [counted(counts.compactions, 'compaction'), counted(counts.commits, 'commit'), counted(counts.agents, 'agent'), elapsed(now - counts.since)].join(' · ')

// The phases done of the run's record, `<done>/<total> done`; empty where the record could not be read.
export const progressOf = (view: LoopView) => (view.total === null ? '' : `${view.done ?? 0}/${view.total} done`)

// Where the run is: `phase <n>: <title>` (the title from the run's record, where it has one), or the progress once no
// phase is in hand.
export function whereOf(view: LoopView): string {
  if (/^\d+$/.test(view.index)) return `phase ${view.index}${view.title === null || view.title === '' ? '' : `: ${view.title}`}`
  return progressOf(view) || 'done'
}

// `ATE · <mark> <state> · <run> · <where>`: the band's first line, the approval card's, and S10c's run pane and replies.
export const header = (view: LoopView) => `ATE · ${mark(lookState(view))} · ${view.run} · ${whereOf(view)}`

// A clock time as `HH:MM`, in the local time of the machine that shows it.
export function clockOf(iso: string): string {
  const at = new Date(iso)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}

// A second session's words for the run's holder (C51): its id's first 8 characters and its last beat's age by the draw's
// clock, in seconds under two minutes, then in minutes.
export function beatAgo(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  return s < 120 ? `${s} s` : `${Math.floor(s / 60)} min`
}
export const heldWords = (holder: { id: string; beat: number }, now: number) => `held by ${holder.id}, beat ${beatAgo(now - holder.beat)} ago`
// An agent of the run told quiet (S13v, C39): its words and its last step's age by the draw's clock.
export const quietWords = (quiet: { who: string; since: number }, now: number) => `no step from ${quiet.who} for ${beatAgo(now - quiet.since)}`

// The status line (v6-build-plan §2): `<mark> <Word> · <where> · <c> compactions · <k> commits · <a> agents · <time>`,
// with no word of ATE's own (D:213), the phase as `Phase <n>` alone and, in the Escape beat, `reading your message`
// after it, or `waits on your message` while no turn runs in it (S13i, C12, C36); No plan has no counts. A usage-limit
// wait is the same line in its state (docs/SPEC.md L-34, L-60).
export function statusBar(presence: Presence, view: LoopView | null, planned: number | null, counts: SessionCounts, now: number, kept: Kept | null = null): string {
  if (presence === 'none') return `${markWord('no plan')} · /ate plan makes one`
  const tail = countsText(counts, now)
  // A run a disarm kept: the step that brings it back, in the disarm reply's words (C40), after the counts.
  if (presence === 'ready' && kept !== null) return `${markWord('ready')} · ${counted(planned ?? 0, 'phase')} planned · ${tail} · /ate run ${kept.run} brings it back as it was (${kept.place})`
  if (presence === 'ready') return `${markWord('ready')} · ${counted(planned ?? 0, 'phase')} planned · ${tail}`
  if (presence === 'done' || view === null) {
    return `${markWord('done')} · ${view === null || view.total === null ? 'all phases' : `all ${counted(view.total, 'phase')}`} · ${tail}`
  }
  // A pause's halt (`haltBy: 'pause'`) reads ⏸️ Paused, as the band's state row does (Phase 20, slice C; DECISIONS 878 (d)).
  const state = lookState(view)
  // At a wait, the phase the wait is on, as the band's stage names it (S14f: the band said phase 2, the line Phase 3).
  const waits = state === 'needs you' ? waitsOn(view).phase : null
  // The final re-check while it runs (DECISIONS 885 (6)), named where the phase is.
  const where = waits !== null ? `Phase ${waits}` : state === 'checking' && view.recheck === true ? 'Final re-check' : /^\d+$/.test(view.index) ? `Phase ${view.index}` : progressOf(view)
  // A `/resume` away (C23): the run's own conversation named after the phase. Another session's live lease (C51): its
  // holder and last beat.
  const holder = view.holder ?? null
  const beat = typeof view.away === 'string' ? [`in conversation ${view.away}; /resume it`]
    : holder !== null ? [heldWords(holder, now)]
    : view.escape && state === 'running' ? [view.escapeIdle === true ? 'waits on your message' : 'reading your message'] : []
  // An agent told quiet (S13v, C39): after the slot's note, before the counts.
  const quiet = view.quiet ?? null
  return [markWord(state), ...(where === '' ? [] : [where]), ...beat, ...(quiet === null ? [] : [quietWords(quiet, now)]), tail].join(' · ')
}

// The spinner's word while a run is armed (N2): the phase, the attempt, and whether the checker is out; null where the
// run has no phase in hand, is halted, waits on the operator or is compacting or refreshing, so the engine's own word
// stays.
export function spinnerWord(view: LoopView): string | null {
  if (!view.armed || view.halted !== null || view.waiting !== null || (view.moment ?? null) !== null || !/^\d+$/.test(view.index)) return null
  if (view.checking && view.recheck === true) return 'Final re-check · checking'
  return `Phase ${view.index} · try ${view.attempt ?? 1} · ${view.checking ? 'checking' : 'working'}`
}

// What the run waits on (D:218; In Focus asks the same): the lowest-numbered phase whose row is parked on at least one
// item the wait names (`view.asks`, its open items; or `open`, where a caller reads the open ids itself), with those ids
// in `parkedOn`'s order; with no such phase, no phase and those open items.
export function waitsOn(view: LoopView, open = view.asks.map(ask => ask.id)): { phase: number | null; ids: string[] } {
  const held = view.phases
    .filter(phase => phase.status === 'parked')
    .map(phase => ({ n: phase.n, ids: (phase.parkedOn ?? []).filter(id => open.includes(id)) }))
    .filter(phase => phase.ids.length > 0)
    .sort((a, b) => a.n - b.n)[0]
  return held === undefined ? { phase: null, ids: open } : { phase: held.n, ids: held.ids }
}

// The hint under the prompt (N3): the one thing to type while the run is halted or waits on the operator; else null.
// A wait names its phase and items (page:1312): `Phase 4 waits on BL-4 · answer in the box`, a goal first `· type your
// answer`; `The run waits on …` with no phase parked on one; a wait that names no item, `type your answer`, naming no
// command (C04). Running in the Escape beat with no turn running, the run waits on the operator's message: `type a
// message to go on` (S13i, C12, C36).
export function hintOf(view: LoopView): string | null {
  const state = stateOf(view)
  if (state === 'approval') return 'type approve or deny'
  if (state === 'halted') return 'type resume'
  if (state === 'running' && view.escape && view.escapeIdle === true) return 'type a message to go on'
  if (state !== 'needs you') return null
  const { phase, ids } = waitsOn(view)
  if (ids.length === 0) return 'type your answer'
  const first = view.asks.find(ask => ask.id === ids[0])
  return `${phase === null ? 'The run' : `Phase ${phase}`} waits on ${ids.join(' and ')} · ${first?.kind === 'goal' ? 'type your answer' : 'answer in the box'}`
}

// A band press's reply as a toast (v7-plan §C.1.3; the stuck audit's fix 2; page:1390-1392): `<mark> · <run>: <id>
// answered "<word>"<tail>`, the mark the run's state after the step (`state`, where the view alone cannot say it).
export const pressToast = (after: LoopView, id: string, word: string, tail: string, state: LookState = stateOf(after)) =>
  `${mark(state)} · ${after.run}: ${id} answered "${toastWords(word)}"${tail}`
// The words a toast quotes (S10t): past 60 characters, cut at a word with `…` (59 characters at most before it), its
// trailing punctuation dropped; a first word past that room is cut at a character. The record, the DECISIONS row and the
// reply keep them whole.
export const TOAST_WORDS = 60
export function toastWords(words: string): string {
  const chars = [...words]
  if (chars.length <= TOAST_WORDS) return words
  const head = chars.slice(0, TOAST_WORDS - 1).join('')
  const whole = chars[TOAST_WORDS - 1] === ' ' ? head : head.slice(0, Math.max(0, head.lastIndexOf(' ')))
  return `${(whole === '' ? head : whole).replace(/[,;:·\s]+$/u, '')}…`
}
// Its tail, where the item was among what the run waited on before the step (`held`, as `waitsOn` read it): `; phase
// <n> still waits on <ids>` while open ids (`open`, after the step) still hold that phase's parked row, `; phase <n> goes
// on` where none do and the step kicked that phase, else nothing.
export function pressTail(id: string, held: { phase: number | null; ids: string[] }, after: LoopView, open: string[], kicked: number | null): string {
  if (held.phase === null || !held.ids.includes(id)) return ''
  const row = after.phases.find(phase => phase.n === held.phase)
  const still = row?.status === 'parked' ? (row.parkedOn ?? []).filter(each => open.includes(each)) : []
  if (still.length > 0) return `; phase ${held.phase} still waits on ${still.join(' and ')}`
  return kicked === held.phase ? `; phase ${held.phase} goes on` : ''
}
// Its tail where the answer's step waits the footer's minute (S10ad-2a; docs/SPEC.md L-219): the phase the scheduler
// names, where it names one; else, where the step's go ends the run's last wait (`complete`; DECISIONS 703 (1)), that the
// run completes then; where that go makes the final re-check due (`recheck`; DECISIONS 889 (4) (i)), that the re-check
// runs then and the run completes on its PASS.
export function heldTail(phase: number | null, complete: boolean, recheck = false): string {
  return phase !== null ? `; phase ${phase} starts after the footer's minute`
    : complete && recheck ? "; the final re-check runs after the footer's minute, and the run completes on its PASS"
      : complete ? "; the run completes after the footer's minute" : "; the run goes on after the footer's minute"
}
// Its tail where the footer shows the answer's [ Undo ] (S10ad-2b; docs/SPEC.md L-220): after a held step's words, that
// the Undo takes the answer back until the step goes; else that it does so within the footer's minute.
export function undoTail(held: boolean): string {
  return held ? '; its Undo takes the answer back until then' : "; the footer's Undo takes the answer back within the minute"
}

// The notice that later checks follow the operator's answer (DECISIONS 2026-10-26; the stuck audit's option (d), as a
// notice only; page:1002, :2044), given once where an answer's follow-up has a used value that the block of a phase not
// yet done names (`namesUsed`). The phases: `phase 1`, `phases 1 and 2`, `phases 1, 2 and 3`.
export function phasesNamed(phases: number[]): string {
  if (phases.length === 1) return `phase ${phases[0]}`
  return `phases ${phases.slice(0, -1).join(', ')} and ${phases.at(-1)}`
}
const capitalOf = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`
// A value as the checker's brief quotes it: on one line, cut to 160 characters.
const lineOf = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, 160)
// A band press's or the answer field's toast tail, each value cut as the toast's words are.
export const followTail = (phases: number[], used: string, chosen: string) =>
  `; ${phasesNamed(phases)}'s checks will look for "${toastWords(chosen)}" where they name "${toastWords(used)}"`
// An answer's reply sentence (ATE's tool's), each value on one line and cut to 160 characters.
export const followSentence = (phases: number[], used: string, chosen: string) =>
  `${capitalOf(phasesNamed(phases))}'s checks will look for "${lineOf(chosen)}" where they name "${lineOf(used)}".`
// In Focus's ◆ row's words: the chosen value on one line, which the band cuts to its width.
export const followRow = (phases: number[], chosen: string) =>
  `${capitalOf(phasesNamed(phases))}'s checks follow your answer: ${chosen.replace(/\s+/g, ' ').trim()}`

// ATE's own prompt as one compact row (design note 5, E): what the message is, never its words; the model and ctrl+o
// still have the full text.
export function compactRow(text: string): string {
  const first = text.split('\n')[0] ?? ''
  const kicked = /^ATE loop: read .*?do exactly ONE phase - phase (\d+) of /.exec(first)
  if (kicked !== null) return `▸ ATE ${MARKS.running} kicked phase ${kicked[1]}`
  if (/^ATE loop: read .*ATE started no phase/.test(first)) return `▸ ATE ${MARKS.running} kicked: no phase to run`
  if (/^ATE loop: your context was refreshed/.test(first)) return `▸ ATE ${MARKS.running} woke the session: a refresh`
  if (/^ATE loop: your context was not refreshed/.test(first)) return `▸ ATE ${MARKS.running} woke the session: a refresh, not compacted`
  if (/^ATE loop: you ended with /.test(first)) return `▸ ATE ${MARKS.running} woke the session: a stall wake`
  if (/^ATE loop: the agent you were waiting on/.test(first)) return `▸ ATE ${MARKS.running} woke the session: an agent ended`
  const answer = /^(APPROVED|DENIED) by the operator \((.*?)\)[.:]/.exec(first)
  if (answer !== null) return `▸ ATE · ${answer[1] === 'DENIED' ? 'denied' : 'approved'} by the operator (${answer[2]})`
  if (/^Current phase block /.test(first)) return "▸ ATE · the run's state, rebuilt after the compaction"
  return '▸ ATE · a message from the loop'
}

// A reply to `/ate` (design note 5, B; DECISIONS 2026-10-22, the replies' first line only): its first line is the bold
// header, `ATE · <verb> <outcome>` (or the run's `header`), then a blank line and the rest of its words as they were.
export const reply = (head: string, rest = '') => `**${head}**${rest === '' ? '' : `\n\n${rest}`}`
// A refusal's reply: `ATE · <verb> refused`, then its reason's words, and "Nothing changed." last.
export const refusedReply = (verb: string, why: string) => reply(`ATE · ${verb} refused`, `${why}. Nothing changed.`)
// A reply as a line ATE sends by `$.ui.log` (validator 108's Low): plain text on one line, the header and the rest joined
// by a colon, no bold marks; any other text unchanged.
export function logLine(text: string): string {
  const drawn = /^\*\*(.+?)\*\*(?:\n\n([\s\S]*))?$/.exec(text)
  return drawn === null ? text : drawn[2] === undefined ? drawn[1] ?? '' : `${drawn[1]}: ${drawn[2].replace(/\s*\n+\s*/g, ' ')}`
}

// A refusal or an answer not delivered, as a toast (design note 5, A4): its word first, its reason's words kept, and
// "Nothing changed." where the refusal has it. A refusal comes as `refusedReply` draws it. The answers a gate does not
// take all begin `ate: ` (the grant missing among them: its gate stays open for the answer that comes with the grant).
// Any other text is shown as it is.
export function refusalToast(text: string): string {
  const refused = /^\*\*ATE · (.+?) refused\*\*\n\n([\s\S]*)$/.exec(text)
  if (refused !== null) return `refused · ${refused[1]}: ${refused[2]}`
  const undelivered = /^ate: (?:that answer was not delivered: ([\s\S]*)|([\s\S]*?)(?:; it was| was) not delivered\.)$/.exec(text)
  if (undelivered !== null) return `not delivered · ${undelivered[1] ?? undelivered[2]}`
  const own = /^ate: ([\s\S]*)$/.exec(text)
  return own === null ? text : `not delivered · ${own[1]}`
}
