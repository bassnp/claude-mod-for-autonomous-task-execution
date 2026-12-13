// verify-dev-env's readiness list (Phase 17 slice D; DECISIONS 549, 544, 545, 554): the facts gathered before a run
// in, one row per check out, each ready, not ready (with what to do) or could not check (with why). Pure: slice F's
// `verify` act of ATE's tool calls it with the skill's shell-side facts as the model sent them (Claude Code's version,
// each tool, runtime, CLI and connector the plan names) and the hook-side facts only ATE's hooks hold (the session's
// mode, the hooks' own answer, the checker started on a one-line task, a test pop-up), and answers its text.
// Its rules: a fact not gathered, or of no shape known here, is could not check, never ready; a mode other than bypass
// is not ready, and the restart line is left to the run's start, which alone builds it; a tool or connector the plan
// names and the skill did not find is not ready, by its name; the list is ready only when every row is. The version
// is judged by ATE's one floor (`versionVerdict`, the arm's own check), so this file holds no number of its own; and
// no fact here can say a key is in place: keys are the operator's, never checked by the session (DECISIONS 545).
import { VERSION_FLOOR, VERSION_TESTED, versionVerdict } from './loop'

// A fact as gathered: found (with the words found: a version, a mode, an agent's start), looked for and absent (with
// why, and what to do where the gatherer knows it), or a look that failed (with why). A fact left out was not gathered.
export type Fact =
  | { state: 'present'; found: string }
  | { state: 'absent'; why?: string; todo?: string }
  | { state: 'failed'; why: string }

// The hooks' side, gathered by the act itself, never taken from the model's input.
export interface HookFacts { mode?: Fact; hooks?: Fact; checker?: Fact; popup?: Fact }

type Readiness = 'ready' | 'not ready' | 'could not check'
type ReadyCheck = 'claude' | 'mode' | 'hooks' | 'checker' | 'popup' | 'tool' | 'connector' | 'named'
interface ReadyRow { check: ReadyCheck; name: string; status: Readiness; text: string }
export interface ReadyList { ready: boolean; rows: ReadyRow[]; text: string }

// The mode a classic hook's `permission_mode` gives for bypass (register's `modeSeen`).
export const BYPASS_MODE = 'bypassPermissions'

const NOT_GATHERED = 'nothing was gathered for this check'

// Words from the input as one line, cut to a length a row can carry; null for no words.
function wordsOf(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const line = value.replace(/\s+/g, ' ').trim()
  return line === '' ? null : line.slice(0, 300)
}

// A fact from the input, or null where it is no fact of a known shape (which is a fact not gathered).
function factOf(value: unknown): Fact | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const fact = value as Record<string, unknown>
  if (fact.state === 'present') {
    const found = wordsOf(fact.found)
    return found === null ? null : { state: 'present', found }
  }
  if (fact.state === 'absent') {
    const why = wordsOf(fact.why)
    const todo = wordsOf(fact.todo)
    return { state: 'absent', ...(why === null ? {} : { why }), ...(todo === null ? {} : { todo }) }
  }
  if (fact.state === 'failed') return { state: 'failed', why: wordsOf(fact.why) ?? 'the look failed and gave no reason' }
  return null
}

const row = (check: ReadyCheck, name: string, status: Readiness, text: string): ReadyRow => ({ check, name, status, text })
// A fact not gathered or a look that failed: could not check, with why.
const unchecked = (check: ReadyCheck, name: string, fact: Fact | null): ReadyRow =>
  row(check, name, 'could not check', fact !== null && fact.state === 'failed' ? fact.why : NOT_GATHERED)
// What an absent fact says: its why, then what to do (the gatherer's, else the check's own).
const absentText = (fact: { why?: string; todo?: string }, what: string, todo: string) =>
  `${fact.why ?? what}. ${fact.todo ?? todo}`

function claudeRow(fact: Fact | null): ReadyRow {
  const name = "Claude Code's version"
  if (fact === null || fact.state === 'failed') return unchecked('claude', name, fact)
  if (fact.state === 'absent') {
    return row('claude', name, 'not ready', absentText(fact, 'the claude command was not found',
      'Make sure `claude` runs in your terminal: the restart into bypass mode and every later session start with it. Then ask to check again.'))
  }
  const verdict = versionVerdict(fact.found)
  if (verdict.kind === 'unreadable') return row('claude', name, 'could not check', `${verdict.reason}: ATE cannot judge it`)
  if (verdict.kind === 'old') {
    return row('claude', name, 'not ready',
      `${fact.found} is older than ATE needs (${VERSION_FLOOR} or later), and ATE refuses to arm a run on it. Update Claude Code (claude update), then ask to check again.`)
  }
  if (verdict.kind === 'untested') return row('claude', name, 'ready', `${fact.found}: newer than ${VERSION_TESTED}, the version ATE was tested on; ATE works on it and notes the version.`)
  return row('claude', name, 'ready', fact.found)
}

// Only a mode the hooks saw can be judged: an absent one is no mode, so it is not checked either.
function modeRow(fact: Fact | null): ReadyRow {
  const name = 'Bypass mode'
  if (fact === null || fact.state !== 'present') return unchecked('mode', name, fact)
  if (fact.found === BYPASS_MODE) return row('mode', name, 'ready', `this session is in bypass mode (${BYPASS_MODE})`)
  return row('mode', name, 'not ready',
    `this session is in ${fact.found} mode, and a run needs bypass mode. When you say start, the run's start gives the one line that reopens this conversation in bypass mode: type it in your terminal, then say start there.`)
}

// One of the hook-side facts that is simply there or not: the hooks' answer, the checker's start, the test pop-up.
function hookRow(check: 'hooks' | 'checker' | 'popup', name: string, fact: Fact | null, what: string, todo: string): ReadyRow {
  if (fact === null || fact.state === 'failed') return unchecked(check, name, fact)
  if (fact.state === 'absent') return row(check, name, 'not ready', absentText(fact, what, todo))
  return row(check, name, 'ready', fact.found)
}

function namedRows(value: unknown): ReadyRow[] {
  const name = "The plan's tools and connectors"
  if (!Array.isArray(value)) return [row('named', name, 'could not check', 'the skill gave no list of what the plan names')]
  if (value.length === 0) return [row('named', name, 'ready', 'the plan names no tool, runtime, CLI or connector')]
  return value.map((entry: unknown): ReadyRow => {
    const named = typeof entry === 'object' && entry !== null ? entry as Record<string, unknown> : {}
    const check = named.kind === 'connector' ? 'connector' : 'tool'
    const called = wordsOf(named.name) ?? '(a name not given)'
    const fact = factOf(named.fact)
    if (fact === null || fact.state === 'failed') return unchecked(check, called, fact)
    if (fact.state === 'present') return row(check, called, 'ready', fact.found)
    return check === 'connector'
      ? row(check, called, 'not ready', absentText(fact, 'the session lists none of its tools',
        'Connect it for this session (type /mcp to see your connectors and sign in), then ask to check again.'))
      : row(check, called, 'not ready', absentText(fact, 'not found on this machine',
        'The plan needs it: install it, or say how this machine gets it, then ask to check again.'))
  })
}

// The list: the five checks of DECISIONS 549 in their order, then what the plan names; ready only when every row is.
export function readiness(shell: unknown, hook: HookFacts): ReadyList {
  const side = typeof shell === 'object' && shell !== null && !Array.isArray(shell) ? shell as Record<string, unknown> : {}
  const rows = [
    claudeRow(factOf(side.claude)),
    modeRow(factOf(hook.mode)),
    hookRow('hooks', "ATE's hooks", factOf(hook.hooks), "ATE's hooks did not answer",
      'Check that ATE is installed and on for this project (/plugin), type /reload-plugins, then ask to check again.'),
    hookRow('checker', "ATE's checker", factOf(hook.checker), "ATE's checker did not start",
      'No phase can pass without it: type /reload-plugins, then ask to check again; if it still does not start, these words are what to report.'),
    hookRow('popup', 'A test pop-up', factOf(hook.popup), 'the test pop-up was not shown',
      "In a run, what waits for you would then reach you only by ATE's band and /ate status: fix what these words name, then ask to check again."),
    ...namedRows(side.named),
  ]
  const ready = rows.every(each => each.status === 'ready')
  const count = (status: Readiness) => rows.filter(each => each.status === status).length
  const head = ready
    ? 'Ready: every check passed.'
    : `Not ready yet: ${count('not ready')} not ready, ${count('could not check')} could not be checked, ${count('ready')} ready.`
  return { ready, rows, text: [head, ...rows.map(each => `- ${each.status}: ${each.name}: ${each.text}`)].join('\n') }
}
