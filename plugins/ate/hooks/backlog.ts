// The backlog (docs/SPEC.md L-171 to L-175): every question only the operator can answer,
// one file per run beside its record, `<project>/.ate/backlog/<NAME>.json` (`store.ts`'s `backlogName`), and its render,
// `todo-ops/<NAME>/BACKLOG.md`. Pure: when the file is written, and with whose print, is `register.tsx`'s. The model only
// proposes an item, through the add-on's own tool; the add-on checks it and writes it.
import { readBanner, stripEmphasis } from './banner'
import { RECORD_CAP } from './loop'
import { redact } from './redact'

export type ItemKind = 'goal' | 'credential' | 'qa' | 'choice'
export const ITEM_KINDS: ItemKind[] = ['goal', 'credential', 'qa', 'choice']
export type BacklogItem = {
  // `P0.<k>` for a Phase 0 prerequisite, else `BL-<n>`.
  id: string
  kind: ItemKind
  phase: number
  // One line, at most TEXT_CAP characters, redacted.
  text: string
  options?: string[]
  recommended?: string
  category?: string
  // Why a proposal is not what it was proposed as (a choice outside the approved categories counts as a goal).
  note?: string
  // `plan`: a `P0.<k>` line or a `HITL flags` item; `tool`: the model's proposal; `banner`: an implied item (a 🔵's).
  source: 'plan' | 'tool' | 'banner'
  // The proposing loop's agent id, null for the main loop.
  by?: string | null
  proposedAt: string
  // A choice only: when the quiet timer settles it on its recommendation.
  settlesAt?: string
  status: 'open' | 'answered' | 'settled'
  answer?: string
  answeredAt?: string
  answeredBy?: 'operator' | 'timer'
  via?: string
  // The phases parked on it: the record's parked rows that name it, kept at a park and at an unpark (`withParks`).
  parks: number[]
  // A tool item: the attempt of its phase it was raised in, which the cap counts (section C.2); one from before 0.9.42 has
  // none, and counts in every attempt.
  attempt?: number
}
export type FollowUp = { id: string; item: string; used: string; chosen: string; at: string; done: boolean; doneAt?: string }
export type Backlog = { schema: 1; name: string; next: number; categories: string[]; items: BacklogItem[]; followUps: FollowUp[] }
// An item before the add-on takes it: its id is the add-on's to give (a plan item's `P0.<k>` is the plan's).
export type NewItem = Omit<BacklogItem, 'id' | 'status' | 'parks'> & { id?: string }

export const TEXT_CAP = 500
export const OPTION_CAP = 120
export const TOOL_ITEMS_CAP = 20
// The quiet timer's length when nothing sets another (design note 4, section H): a run's own is its `timerMinutes`, taken at arm; after arm only Claude's tool changes it, as Auto-answer after (docs/SPEC.md L-211).
export const TIMER_MINUTES = 60
export const BACKLOG_FILE = 'BACKLOG.md'
// The kinds that wait on the operator: a choice never does (it settles itself, section F).
export const WAITING_KINDS: ItemKind[] = ['goal', 'credential', 'qa']

const oneLine = (text: string) => text.replace(/\s+/g, ' ').trim()

export function emptyBacklog(name: string, categories: string[]): Backlog {
  return { schema: 1, name, next: 1, categories, items: [], followUps: [] }
}

// The file as written: JSON, at most RECORD_CAP characters (the record's cap); past it, it throws and nothing is written.
export function backlogText(backlog: Backlog): string {
  const text = `${JSON.stringify(backlog, null, 2)}\n`
  if (text.length > RECORD_CAP) throw new Error(`the backlog would be ${text.length} characters, over its cap of ${RECORD_CAP}`)
  return text
}

// A file read back: schema 1 with its items, or it throws (a file of another schema is refused).
export function parseBacklog(text: string): Backlog {
  const value = JSON.parse(text) as Partial<Backlog> | null
  if (value === null || value.schema !== 1 || !Array.isArray(value.items) || !Array.isArray(value.followUps)) {
    throw new Error('the backlog is not a schema 1 backlog')
  }
  return value as Backlog
}

// The one-raise rule (section C.1): an open item of the same kind and text is not raised twice, and a plan's `P0.<k>` is
// raised once whatever became of it, as is a phase's plan item: a plan item of the same kind, text and phase held in any
// status, so an arm that gives the phase its first kick again never raises an answered one anew. `fresh` is false where
// the item held is answered instead.
export function raised(backlog: Backlog, item: NewItem): { backlog: Backlog; item: BacklogItem; fresh: boolean } {
  const held = backlog.items.find(each => (item.id !== undefined && each.id === item.id)
    || (each.status === 'open' && each.kind === item.kind && each.text === item.text)
    || (item.source === 'plan' && each.source === 'plan' && each.kind === item.kind && each.text === item.text && each.phase === item.phase))
  if (held !== undefined) return { backlog, item: held, fresh: false }
  const id = item.id ?? `BL-${backlog.next}`
  const taken: BacklogItem = { ...item, id, status: 'open', parks: [] }
  const next = item.id === undefined ? backlog.next + 1 : backlog.next
  return { backlog: { ...backlog, next, items: [...backlog.items, taken] }, item: taken, fresh: true }
}

function raisedAll(backlog: Backlog, items: NewItem[]): { backlog: Backlog; fresh: BacklogItem[] } {
  const fresh: BacklogItem[] = []
  let now = backlog
  for (const item of items) {
    const step = raised(now, item)
    now = step.backlog
    if (step.fresh) fresh.push(step.item)
  }
  return { backlog: now, fresh }
}

// A plan line's text as an item keeps it: one line, redacted, cut.
const planText = (text: string) => redact(oneLine(text)).slice(0, TEXT_CAP)

// Phase 0's approved choice categories (`- Approved choice categories: a, b`, check-plan's grammar): none with no line,
// `none`, or no block.
export function categoriesOf(block: string | null): string[] {
  const line = (block ?? '').split(/\r?\n/).find(each => /^- Approved choice categories:/.test(each))
  if (line === undefined) return []
  const value = line.slice('- Approved choice categories:'.length).trim()
  if (value.toLowerCase() === 'none') return []
  return value.split(',').map(each => oneLine(each)).filter(each => each !== '')
}

// The file seeded at the record's creation (sections B and C.1): one open item per `P0.<k>` line of Phase 0's block (its
// kind and text the line's), and the approved categories, read once: a file already held keeps its own.
export function seedBacklog(held: Backlog | null, name: string, block0: string | null, at: string): { backlog: Backlog; fresh: BacklogItem[] } {
  const base = held ?? emptyBacklog(name, categoriesOf(block0))
  const items = (block0 ?? '').split(/\r?\n/).flatMap((line): NewItem[] => {
    const found = /^\s*- P0\.(\d+) (credential|goal): (\S.*)$/.exec(line)
    if (found === null) return []
    return [{ id: `P0.${found[1]}`, kind: found[2] as ItemKind, phase: 0, text: planText(found[3] ?? ''), source: 'plan', by: null, proposedAt: at }]
  })
  return raisedAll(base, items)
}

// A phase's `HITL flags` items (check-plan's grammar: `goal:`, `credential:` and `qa:` items parted at a "; " before a
// kind), the last phase's `qa: QA sign-off: ...` among them: raised at the phase's first kick (section C.1), once.
export function planItems(block: string, phase: number, at: string): NewItem[] {
  const line = block.split(/\r?\n/).find(each => /^- HITL flags:/.test(each))
  if (line === undefined) return []
  const value = line.slice('- HITL flags:'.length).trim()
  if (value === '' || value.toLowerCase() === 'none') return []
  return value.split(/; (?=(?:goal|credential|qa): )/).flatMap((each): NewItem[] => {
    const found = /^(goal|credential|qa): (.+)$/.exec(each.trim())
    if (found === null) return []
    return [{ kind: found[1] as ItemKind, phase, text: planText(found[2] ?? ''), source: 'plan', by: null, proposedAt: at }]
  })
}

export function withPlanItems(backlog: Backlog, block: string, phase: number, at: string): { backlog: Backlog; fresh: BacklogItem[] } {
  return raisedAll(backlog, planItems(block, phase, at))
}

// Each item's `parks` in step with the record (section B; DECISIONS 2026-10-19 (d)): the phases whose row is parked on it.
// The backlog as it was where no item's parks change.
export function withParks(backlog: Backlog, phases: { n: number; status: string; parkedOn?: string[] }[]): Backlog {
  let changed = false
  const items = backlog.items.map(item => {
    const parks = phases.filter(phase => phase.status === 'parked' && (phase.parkedOn ?? []).includes(item.id)).map(phase => phase.n)
    if (parks.join() === (item.parks ?? []).join()) return item
    changed = true
    return { ...item, parks }
  })
  return changed ? { ...backlog, items } : backlog
}

// What the tool's hook knows when it checks a proposal: the approved categories, the phase in hand, its attempt (null
// where the record cannot be read) and when.
export type ProposalContext = {
  categories: string[]; phase: number; attempt: number | null; at: string; timerMinutes: number; by: string | null; held: BacklogItem[]
}

// A clean text: a string, one line once trimmed, 1 to `cap` characters, and nothing of a secret's shape (B19).
function cleanText(value: unknown, cap: number): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text === '' || text.length > cap || /[\r\n]/.test(text)) return null
  return text
}
const secretShaped = (value: unknown) => typeof value === 'string' && redact(value) !== value

// The tool's proposal checked (section C.2): the reason it is refused, or the item to raise. A refused proposal's text is
// neither stored nor logged; only the reason is. The phase, the id and the times are the add-on's, never the model's.
export function proposalChecks(input: Record<string, unknown>, context: ProposalContext): { why: string } | { item: NewItem } {
  for (const key of ['phase', 'id', 'proposedAt', 'settlesAt']) {
    if (input[key] !== undefined) return { why: `${key} is ATE's to set, never the proposal's` }
  }
  const kind = input.kind
  if (typeof kind !== 'string' || !(ITEM_KINDS as string[]).includes(kind)) return { why: 'kind must be goal, credential, qa or choice' }
  if (secretShaped(input.text)) return { why: 'the text has the shape of a secret: name what is needed, never its value' }
  const text = cleanText(input.text, TEXT_CAP)
  if (text === null) return { why: `text must be one line of 1 to ${TEXT_CAP} characters` }
  const raw = input.options
  let options: string[] | undefined
  if (raw !== undefined) {
    if (kind === 'credential' || kind === 'qa') return { why: `a ${kind} item takes no options: it is answered done or skip` }
    if (!Array.isArray(raw) || raw.length < 2 || raw.length > 6) return { why: 'options must be 2 to 6 texts' }
    if (raw.some(secretShaped)) return { why: 'an option has the shape of a secret' }
    const clean = raw.map(each => cleanText(each, OPTION_CAP))
    if (clean.some(each => each === null)) return { why: `each option must be one line of 1 to ${OPTION_CAP} characters` }
    options = clean as string[]
    if (new Set(options.map(each => each.toLowerCase())).size !== options.length) return { why: 'the options must differ' }
  }
  if (kind === 'choice' && options === undefined) return { why: 'a choice needs 2 to 6 options' }
  const recommended = input.recommended
  if (recommended !== undefined && (options === undefined || typeof recommended !== 'string' || !options.includes(recommended.trim()))) {
    return { why: 'recommended must be one of the options' }
  }
  if (kind === 'choice' && recommended === undefined) return { why: 'a choice needs its recommended option' }
  if (secretShaped(input.category)) return { why: 'the category has the shape of a secret' }
  const category = input.category === undefined ? undefined : cleanText(input.category, OPTION_CAP)
  if (category === null) return { why: `category must be one line of 1 to ${OPTION_CAP} characters` }
  if (kind === 'choice' && category === undefined) return { why: 'a choice needs its category' }
  // The cap counts the phase attempt in hand (section C.2); an item with no attempt counts in every one.
  const open = context.held.filter(each => each.source === 'tool' && each.status === 'open' && each.phase === context.phase
    && (each.attempt === undefined || context.attempt === null || each.attempt === context.attempt))
  if (open.length >= TOOL_ITEMS_CAP) return { why: `phase ${context.phase} already holds ${TOOL_ITEMS_CAP} open items raised through the tool` }
  const base: NewItem = {
    kind: kind as ItemKind, phase: context.phase, text, source: 'tool', by: context.by, proposedAt: context.at,
    ...(context.attempt === null ? {} : { attempt: context.attempt }),
    ...(options === undefined ? {} : { options }),
    ...(typeof recommended === 'string' ? { recommended: recommended.trim() } : {}),
    ...(category === undefined ? {} : { category }),
  }
  if (kind !== 'choice') return { item: base }
  const approved = context.categories.some(each => each.toLowerCase() === (category ?? '').toLowerCase())
  if (!approved) return { item: { ...base, kind: 'goal', note: 'the category is not approved; it counts as a goal item' } }
  return { item: { ...base, settlesAt: new Date(Date.parse(context.at) + context.timerMinutes * 60_000).toISOString() } }
}

// What the model reads back for an item taken (section C.2), or for one ATE already held.
export function raiseReply(item: BacklogItem, fresh: boolean): string {
  if (!fresh) return `ATE already holds this as ${item.id} (${item.kind}); nothing new was raised.`
  if (item.kind === 'choice') {
    return `ATE took ${item.id} (choice, "${item.category ?? ''}"): it settles on "${item.recommended ?? ''}" at ${item.settlesAt ?? ''} ` +
      'unless the operator answers first; go on with the recommendation.'
  }
  if (item.kind === 'qa') return `ATE took ${item.id} (qa): the operator's look comes after the work; never end on 🔵 HANDOFF STOP for it while work is left.`
  const note = item.note === undefined ? '' : ` The category "${item.category ?? ''}" is not approved, so it counts as a goal item and never settles.`
  return `ATE took ${item.id} (${item.kind}) for phase ${item.phase}: it waits for the operator. Work on what does not need it, and end ` +
    `the turn 🔵 HANDOFF STOP naming ${item.id} only when nothing else can go on.${note}`
}

// The open items a 🔵's answer names (`BL-<n>`, `P0.<k>`), in the order the backlog holds them.
export function namedItems(answer: string, items: BacklogItem[]): string[] {
  const named = new Set(answer.match(/\b(BL-\d+|P0\.\d+)\b/g) ?? [])
  return items.filter(item => item.status === 'open' && named.has(item.id)).map(item => item.id)
}

// The open items a 🔵's banner line names (the stuck audit's fix 1): the line the turn's banner is read from (`readBanner`:
// the one that 🔵 leads, Phase 17 fix turn T8), read as `namedItems` reads the answer, so each id once; none where the
// turn's banner is not a 🔵.
export function bannerItems(answer: string, items: BacklogItem[]): string[] {
  const read = readBanner(answer)
  return read === null || read.banner !== '🔵 HANDOFF STOP' ? [] : namedItems(read.line, items)
}

// The implied item of a 🔵 that names no open item (section C.3): a goal, its text the last non-empty line before the
// banner (the line its banner is read from, `readBanner`: Phase 17 fix turn T8; else the last that holds a 🔵), redacted
// and cut; null where the answer names an open item.
export function impliedItem(answer: string, items: BacklogItem[], phase: number, at: string): NewItem | null {
  if (namedItems(answer, items).length > 0) return null
  const lines = answer.split(/\r?\n/)
  const read = readBanner(answer)
  const led = read === null ? -1 : lines.map(line => stripEmphasis(line).trim()).lastIndexOf(read.line)
  const banner = led >= 0 ? led : lines.map(line => line.includes('🔵')).lastIndexOf(true)
  const before = (banner === -1 ? lines : lines.slice(0, banner)).map(line => line.trim()).filter(line => line !== '')
  const text = redact(oneLine(before.at(-1) ?? (banner === -1 ? '' : lines[banner] ?? ''))).slice(0, TEXT_CAP)
  return { kind: 'goal', phase, text: text === '' ? 'the session ended its turn on 🔵' : text, source: 'banner', by: null, proposedAt: at }
}

// ---- Answers (design note 4, section D; docs/SPEC.md L-177) ----

// The cap on a goal's free-text answer.
export const ANSWER_TEXT_CAP = 2000

// An answer's refusal: `why`, the word the `command-refused` line logs, and `text`, the reply's reason. A credential's or
// a qa's text other than done or skip is refused with neither of them holding it (B19).
export type AnswerRefusal = { why: string; text: string }

// An option named by its text (case-folded) or by its letter as `BACKLOG.md` prints it (`lettered`: the recommended first).
function optionNamed(item: BacklogItem, typed: string): string | null {
  const options = item.options ?? []
  const byText = options.find(each => each.toLowerCase() === typed.toLowerCase())
  if (byText !== undefined) return byText
  const at = /^[A-Fa-f]$/.test(typed) ? LETTERS.indexOf(typed.toUpperCase()) : -1
  return at < 0 ? null : (lettered(item)[at]?.replace(/^[A-F]\. /, '').replace(/ \(recommended\)$/, '') ?? null)
}

// The operator's words for an item checked by its kind's rule (section D): the answer to keep, or the refusal. An item
// answered already takes none; a settled choice takes one more (row 15: "it stays changeable"). `own` says the words are
// the operator's own (the band's answer field, D:205 and D:227 point 1): there a choice takes words that name none of its
// options, as a goal does; a button's press passes none, so it stays exact and a letter or label not offered is refused.
export function answerChecks(item: BacklogItem, words: string, own = false): AnswerRefusal | { answer: string } {
  if (item.status === 'answered') {
    return { why: 'answered', text: `${item.id} was answered on ${(item.answeredAt ?? '').slice(0, 10)}; it cannot be answered again` }
  }
  const typed = words.trim()
  if (item.kind === 'credential' || item.kind === 'qa') {
    const word = typed.toLowerCase()
    if (word === 'done' || word === 'skip') return { answer: word }
    return item.kind === 'credential'
      ? { why: 'credential-value', text: 'a credential answer is done or skip: the secret goes into your own environment or secret store, never into ATE' }
      : { why: 'qa-word', text: `a qa answer is done or skip: ${item.id}'s Done or Skip in the box` }
  }
  const option = optionNamed(item, typed)
  if (option !== null) return { answer: option }
  if (item.kind === 'choice' && !own) return { why: 'option', text: `${item.id} takes one of its options: ${lettered(item).join('; ')}` }
  const text = redact(oneLine(typed))
  if (text === '' || text.length > ANSWER_TEXT_CAP) {
    return item.kind === 'choice'
      ? { why: 'words-text', text: `an answer in your own words is 1 to ${ANSWER_TEXT_CAP} characters` }
      : { why: 'goal-text', text: `a goal answer is 1 to ${ANSWER_TEXT_CAP} characters` }
  }
  return { answer: text }
}

// The answer's one step on the file (section D): the item answered by the operator; a choice answered otherwise than what
// the work used (its recommendation, or its settlement) opens a follow-up.
export function answered(backlog: Backlog, id: string, answer: string, at: string, via: string): { backlog: Backlog; item: BacklogItem; followUp: FollowUp | null } {
  const held = backlog.items.find(each => each.id === id) as BacklogItem
  const item: BacklogItem = { ...held, status: 'answered', answer, answeredAt: at, answeredBy: 'operator', via }
  const used = held.status === 'settled' ? held.answer : held.recommended
  const followUp = held.kind === 'choice' && used !== undefined && used !== answer
    ? { id: `FU-${backlog.followUps.length + 1}`, item: id, used, chosen: answer, at, done: false }
    : null
  return {
    backlog: { ...backlog, items: backlog.items.map(each => (each.id === id ? item : each)), followUps: followUp === null ? backlog.followUps : [...backlog.followUps, followUp] },
    item, followUp,
  }
}

// ---- The quiet timer (design note 4, section F; docs/SPEC.md L-186 to L-189) ----

// The choices the quiet timer settles at `now` (clock ms): each open `choice` whose `settlesAt` is at or before it. Only
// a choice has a `settlesAt`; an answered or settled item is never taken again.
export function dueChoices(items: BacklogItem[], now: number): BacklogItem[] {
  return items.filter(item => item.kind === 'choice' && item.status === 'open' && item.settlesAt !== undefined && Date.parse(item.settlesAt) <= now)
}

// The settlement's one step on the file: each named choice settled by the timer on its recommendation, at `at`.
export function settled(backlog: Backlog, ids: string[], at: string): Backlog {
  const settle = (item: BacklogItem): BacklogItem => ({ ...item, status: 'settled', answer: item.recommended, answeredAt: at, answeredBy: 'timer' })
  return { ...backlog, items: backlog.items.map(item => (ids.includes(item.id) ? settle(item) : item)) }
}

// `/ate status`'s count (section J): `; backlog: <open> open, <waiting> wait on you[, <n> follow-ups]`, or `; backlog:
// empty`; nothing for a run with no backlog file.
export function backlogCount(backlog: Backlog | null): string {
  if (backlog === null) return ''
  const open = backlog.items.filter(item => item.status === 'open')
  const waiting = open.filter(item => WAITING_KINDS.includes(item.kind)).length
  const followUps = backlog.followUps.filter(each => !each.done).length
  if (open.length === 0 && followUps === 0) return '; backlog: empty'
  return `; backlog: ${open.length} open, ${waiting} wait on you${followUps === 0 ? '' : `, ${followUps} follow-ups`}`
}

const cell = (text: string) => text.replace(/\|/g, '\\|')
const LETTERS = 'ABCDEF'

// A choice's or a goal's options as `BACKLOG.md` prints them: the recommended first, each with its letter.
export function lettered(item: BacklogItem): string[] {
  const options = item.options ?? []
  const first = item.recommended === undefined ? options : [item.recommended, ...options.filter(each => each !== item.recommended)]
  return first.map((each, at) => `${LETTERS[at] ?? '?'}. ${each}${each === item.recommended ? ' (recommended)' : ''}`)
}

// `BACKLOG.md`'s Answer with column (Phase 17, slice G; DECISIONS 626 (2)): the box or the chat, in words, as the five
// commands leave it; no typed verb.
export function answerWith(item: BacklogItem): string {
  if (item.kind === 'credential' || item.kind === 'qa') return 'Done or Skip in the box, or say which in the chat'
  const letters = (item.options ?? []).length
  if (letters > 0) return `its letter, A to ${LETTERS[letters - 1] ?? 'F'}, in the box, or say it in the chat`
  return 'your words in the box, or say them in the chat'
}

// `BACKLOG.md` (section B), rendered by the add-on from the file at every write and at `/ate status`; a change made to it
// is overwritten by the next render.
export function renderBacklog(backlog: Backlog, at: string): string {
  const open = backlog.items.filter(item => item.status === 'open')
  const closed = backlog.items.filter(item => item.status !== 'open')
    .sort((a, b) => (b.answeredAt ?? '').localeCompare(a.answeredAt ?? '')).slice(0, 50)
  const followUps = backlog.followUps.filter(each => !each.done)
  return [
    `# Backlog: ${backlog.name}`, '',
    `## Open (${open.length})`, '',
    '| Id | Kind | Phase | Raised | Question | Options (recommended first) | Settles | Answer with |', '|---|---|---|---|---|---|---|---|',
    ...open.map(item => `| ${item.id} | ${item.kind} | ${item.phase} | ${item.proposedAt} | ${cell(item.text)}${item.note === undefined ? '' : ` (${item.note})`} | ` +
      `${cell(lettered(item).join('; ')) || '—'} | ${item.settlesAt ?? '—'} | ${answerWith(item)} |`),
    '', `## Follow-ups (${followUps.length} open)`, '',
    ...backlog.followUps.map(each => `- ${each.id} (${each.item}): the work used "${cell(each.used)}"; the operator chose "${cell(each.chosen)}"` +
      `${each.done ? `; done ${each.doneAt ?? ''}` : ''}`),
    '', '## Answered and settled (newest first, 50 kept)', '',
    '| Id | Kind | Phase | Question | Answer | By | When |', '|---|---|---|---|---|---|---|',
    ...closed.map(item => `| ${item.id} | ${item.kind} | ${item.phase} | ${cell(item.text)} | ${cell(item.answer ?? '')} | ` +
      `${item.status === 'settled' ? 'settled by the timer' : (item.answeredBy ?? '')} | ${item.answeredAt ?? ''} |`),
    '', `Rendered by ATE from its backlog at ${at}; a change made here is overwritten.`, '',
  ].join('\n')
}
