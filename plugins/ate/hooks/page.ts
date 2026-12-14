// The plan page's status block (Phase 17 slice B; DECISIONS 550, 555; the code map's Q3, sections 3.2 and 3.4). The page
// is `todo-ops/<NAME>/plan.html`, drawn by the plan skill from `page/plan.html` in ATE's one look. Between its two
// markers it holds the run's status marks, which ATE writes from its record (the record, not the page, is the truth)
// with no model turn: `pageStatus` renders the block beside `renderLedger`, and `rewriteStatus` puts it between the
// markers, changing nothing else, or writes nothing where a marker is missing, doubled or out of order. Both are pure.
// The skill's checker (`skills/ate-plan/check-plan.mjs`, run on a page) holds the same two markers, and a host-suite
// test holds the two files to one text.
import { holdsComplete } from './loop'
import type { ItemState, PhaseRecord, PhaseStatus, RunRecord } from './loop'

export const STATUS_OPEN = '<!-- ate-status -->'
export const STATUS_CLOSE = '<!-- /ate-status -->'

// Each phase status's mark, in the kit's words and classes (`page/kit.css`: `.mark-*`). The accent (`mark-you`) is only
// what waits on the operator; red (`mark-risk`) only a phase stopped or failed.
const PAGE_MARKS: Record<PhaseStatus, { cls: string; word: string }> = {
  pending: { cls: 'mark-next', word: 'To come' },
  'in-progress': { cls: 'mark-hand', word: 'In hand' },
  done: { cls: 'mark-done', word: 'Done' },
  parked: { cls: 'mark-you', word: 'Waits for you' },
  blocked: { cls: 'mark-risk', word: 'Stopped' },
  failed: { cls: 'mark-risk', word: 'Failed' },
}

// Text from the record (a phase's title, a reason) as page text: it can add no markup.
function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const two = (n: number) => String(n).padStart(2, '0')
// An ISO time as the page writes a time ("26 Nov 09:20 UTC"), in UTC so the block is the same wherever it is written;
// a text that is no time stands as it is, escaped.
function pageTime(iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return escapeHtml(iso)
  return `${at.getUTCDate()} ${MONTHS[at.getUTCMonth()]} ${two(at.getUTCHours())}:${two(at.getUTCMinutes())} UTC`
}

// The phase's expected duration once started (DECISIONS 551), from its block as the plan had it at its first kick (the
// `Expected duration:` line the plan skill writes); null where the block or the line is not kept.
function expectedOf(phase: PhaseRecord): string | null {
  const line = /^- Expected duration:(.*)$/m.exec(phase.snapshot?.block ?? '')
  const value = line?.[1]?.trim() ?? ''
  return value === '' ? null : value
}

// A row's note: how the phase stands, in a few words. Only the phase in hand carries a time: its start, beside how long
// it is expected to take (the current task's deadline, DECISIONS 551); no other phase carries a date.
function noteOf(phase: PhaseRecord): string {
  const reason = phase.reason === undefined || phase.reason.trim() === '' ? null : escapeHtml(phase.reason)
  switch (phase.status) {
    case 'in-progress': {
      const expected = expectedOf(phase)
      return [
        `attempt ${phase.attempts}`,
        phase.startedAt === null ? null : `started <span class="date">${pageTime(phase.startedAt)}</span>`,
        expected === null ? null : `expected: ${escapeHtml(expected)}`,
      ].filter(each => each !== null).join(' · ')
    }
    case 'parked':
      return phase.parkedOn === undefined || phase.parkedOn.length === 0 ? 'waits on your answer' : `waits on your answer to ${escapeHtml(phase.parkedOn.join(', '))}`
    case 'blocked':
      return reason === null ? 'stopped' : `stopped: ${reason}`
    case 'failed':
      return reason === null ? 'runs again' : `runs again: ${reason}`
    case 'done':
      return phase.attempts > 1 ? `passed on attempt ${phase.attempts}` : 'passed'
    default:
      return ''
  }
}

// Where the run itself stands (review A-2-3), from the stored loop: a run going says nothing more; a paused, halted or
// stopped one leads the block's line with it, so the page never reads as running while the run waits or is gone.
export type PageRun = 'going' | 'paused' | 'halted' | 'stopped'
const RUN_WORDS: Record<PageRun, string[]> = {
  going: [], paused: ['The run is paused.'], halted: ['The run is halted and waits for you.'], stopped: ['The run is stopped.'],
}

// The status block, from the run's record at `at` (an ISO time), its backlog items and the run's own state: one line
// of where the run stands, then one row per phase with its mark and its note, in the kit's table.
// `builders` (Phase 25, rule 5): who builds each phase, by its number, in `builderWords`' words, given only with the
// Sonnet builder's switch on; each goes after its row's note.
export function pageStatus(record: RunRecord, at: string, items: ItemState[] = [], run: PageRun = 'going', builders: ReadonlyMap<number, string> = new Map()): string {
  const total = record.phases.length
  const done = record.phases.filter(phase => phase.status === 'done').length
  const open = holdsComplete(items)
  const of = (status: PhaseStatus) => record.phases.filter(phase => phase.status === status).map(phase => phase.n)
  const words = total > 0 && done === total
    ? [open.length === 0 ? 'Every phase is done.' : `Every phase is done; the run waits on your open items: ${escapeHtml(open.join(', '))}.`]
    : [
        ...RUN_WORDS[run],
        `${done} of ${total} phases done.`,
        ...of('in-progress').map(n => `Phase ${n} is in hand.`),
        ...of('parked').map(n => `Phase ${n} waits for you.`),
        ...of('blocked').map(n => `Phase ${n} is stopped.`),
        ...(open.length === 0 ? [] : [`Yours to do: ${escapeHtml(open.join(', '))}.`]),
      ]
  const rows = record.phases.map(phase => {
    const mark = PAGE_MARKS[phase.status] ?? PAGE_MARKS.pending
    return `<tr><th scope="row"><span class="tbl-id">Phase ${phase.n}</span>${escapeHtml(phase.title)}</th>` +
      `<td><span class="mark ${mark.cls}">${mark.word}</span></td><td>${[noteOf(phase), builders.get(phase.n) ?? ''].filter(each => each !== '').join(' · ')}</td></tr>`
  })
  return [
    `<p class="txt">As of <span class="date">${pageTime(at)}</span>: ${words.join(' ')}</p>`,
    '<div class="tbl-scroll" tabindex="0" role="group" aria-label="The phases and where each stands. Scrolls sideways on a small screen.">',
    '<table class="tbl">',
    '<thead><tr><th scope="col">Phase</th><th scope="col">Where it stands</th><th scope="col">Note</th></tr></thead>',
    '<tbody>',
    ...rows,
    '</tbody>',
    '</table>',
    '</div>',
  ].join('\n')
}

// The page with the text between its two markers replaced by `block`, on its own lines in the page's own line ends, and
// nothing else changed; `changed` false where the block was there already. Or no page, with the reason and its words,
// where either marker is missing, either stands more than once, or the closing one comes first: then nothing is written
// (slice F logs `page-skipped` with the words, and never halts).
type StatusWrite =
  | { page: string; changed: boolean }
  | { page: null; reason: 'markers-missing' | 'markers-doubled' | 'markers-out-of-order'; text: string }

const timesIn = (text: string, mark: string) => text.split(mark).length - 1

// Two pages whose blocks differ only in their "As of" time hold the same marks (review B-3-1): slice F writes the
// block, and marks the page stale, only where its rows or words changed.
const untimed = (page: string) => page.replace(/As of <span class="date">[^<]*<\/span>/g, 'As of')
export const sameMarks = (before: string, after: string) => untimed(before) === untimed(after)

export function rewriteStatus(page: string, block: string): StatusWrite {
  const opens = timesIn(page, STATUS_OPEN)
  const closes = timesIn(page, STATUS_CLOSE)
  if (opens === 0 || closes === 0) {
    const missing = [opens === 0 ? STATUS_OPEN : null, closes === 0 ? STATUS_CLOSE : null].filter(each => each !== null)
    return { page: null, reason: 'markers-missing', text: `the page has no ${missing.join(' and no ')} marker, so its status block was not written` }
  }
  if (opens > 1 || closes > 1) {
    return { page: null, reason: 'markers-doubled', text: `the page has ${STATUS_OPEN} ${opens} times and ${STATUS_CLOSE} ${closes} times; each must stand once, so its status block was not written` }
  }
  const start = page.indexOf(STATUS_OPEN) + STATUS_OPEN.length
  const end = page.indexOf(STATUS_CLOSE)
  if (end < start) {
    return { page: null, reason: 'markers-out-of-order', text: `the page has ${STATUS_CLOSE} before ${STATUS_OPEN}, so its status block was not written` }
  }
  const eol = page.includes('\r\n') ? '\r\n' : '\n'
  // The closing marker keeps the indent its line had.
  const indent = /\n([ \t]*)$/.exec(page.slice(0, end))?.[1] ?? ''
  const inner = `${eol}${block.split(/\r?\n/).join(eol)}${eol}${indent}`
  const next = page.slice(0, start) + inner + page.slice(end)
  return { page: next, changed: next !== page }
}
