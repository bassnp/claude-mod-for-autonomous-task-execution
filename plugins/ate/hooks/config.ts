// The project's settings files (docs/SPEC.md L-224): `.ate/config.json`,
// the project's, and `.ate/config.local.json`, this machine's, each read whole or not at all and checked, the local
// file's keys winning over the project's key by key. Its reads and writes go through the files its caller hands it, so
// nothing here reaches the engine.
import { CHECKER_MODELS, MACHINE_KEYS, MACHINE_STEPS, SETTING_KEYS, machineValue, settingEnds, settingValue } from './loop'
import type { LoopState, MachineKey, SettingKey } from './loop'
import { redact } from './redact'

export type ConfigScope = 'shared' | 'local'
// Each file by its path from the session's root, as lines and toasts name it.
export const CONFIG_FILES: Record<ConfigScope, string> = { shared: '.ate/config.json', local: '.ate/config.local.json' }
// The hover help's schema file beside them (docs/SPEC.md L-225): the add-on's own text (`configSchema`), which
// VS Code-based editors show as a setting is hovered over or typed; kept out of git by `.ate/.gitignore`'s `*`.
export const CONFIG_SCHEMA = '.ate/config.schema.json'
// Where a press or an ask first keeps a settings file's text that is not read, before it writes that file new (Phase
// 12's study; docs/SPEC.md L-226): one copy, the newest; never read.
export const CONFIG_BAD = '.ate/config.bad.json'
// The cap: a file of more bytes than this, in UTF-8, is not read.
export const CONFIG_CAP = 16_384
// The files as an arm read them (`LoopState.configSeen`), and one file's keys read.
export type ConfigSeen = NonNullable<LoopState['configSeen']>
export type ConfigValues = NonNullable<ConfigSeen['shared']>
export type ConfigFiles = { exists(path: string): Promise<boolean>; read(path: string): Promise<string>; write(path: string, text: string): Promise<void> }
// One file's read: its values, or why it was not read; and each key not read with its reason, in the file's order.
export type ConfigRead = { scope: ConfigScope; file: string; values: ConfigValues | null; why?: string; unread: { key: string; why: string }[] }
// What an arm takes from the files: each setting by its field on the stored run, at or inside its ends, with the file
// that gave it (`from`); the files as read (`seen`); and each read with a notice, the project's first.
export type ConfigTaken = {
  seen: ConfigSeen; notices: ConfigRead[]; from: Partial<Record<SettingKey, string>>
  budget?: number; cap?: number; stallMinutes?: number; timerMinutes?: number; validatorModel?: string
}

// `auto` is taken by the two the arm computes (`budgetFor`, `capFor`) and by the timer, whose own default is the office
// hours' timer where a set gave one, else 60; the two in minutes are read as whole minutes, as the arm's words
// take them.
const AUTO: readonly SettingKey[] = ['compact_at', 'max_restarts', 'auto_answer_after']
const MINUTES: readonly string[] = ['wake_if_idle_for', 'auto_answer_after']
const errorWords = (error: unknown) => redact(error instanceof Error ? error.message : String(error)).slice(0, 300)

// A text's length in bytes of UTF-8.
function utf8Bytes(text: string): number {
  let bytes = 0
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4
  }
  return bytes
}

// A file's text checked whole: its keys, or why it is not read.
function configBody(text: string): Record<string, unknown> | string {
  if (utf8Bytes(text) > CONFIG_CAP) return 'over 16 KiB'
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch (error) {
    return `not JSON: ${errorWords(error)}`
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return 'not a JSON object'
  const fields = body as Record<string, unknown>
  if (!('schema' in fields)) return 'it holds no schema'
  if (fields.schema !== 1) return `its schema is ${JSON.stringify(fields.schema)}, not 1`
  return fields
}

// One file, read whole or not at all: null where it is absent, which is no error; else its values, or why it was not read.
export async function configRead(files: ConfigFiles, root: string, scope: ConfigScope): Promise<ConfigRead | null> {
  const file = CONFIG_FILES[scope]
  const path = `${root.replace(/\\/g, '/')}/${file}`
  const not = (why: string): ConfigRead => ({ scope, file, values: null, why, unread: [] })
  let text: string
  try {
    if (!(await files.exists(path))) return null
    text = await files.read(path)
  } catch (error) {
    return not(errorWords(error))
  }
  const fields = configBody(text)
  if (typeof fields === 'string') return not(fields)
  const values: ConfigValues = {}
  const unread: { key: string; why: string }[] = []
  for (const [key, value] of Object.entries(fields)) {
    // `schema` is checked above; `$schema` names the hover help's schema, and is neither a setting nor named.
    if (key === 'schema' || key === '$schema') continue
    // This machine's effort and notification level (Phase 20, slice B): read by `machineRead`, from this machine's file
    // alone, so one in the project's file is named as not read.
    const machine = MACHINE_KEYS.find(each => each === key)
    if (machine !== undefined) {
      if (scope === 'shared') unread.push({ key, why: `kept per machine only, in ${CONFIG_FILES.local}` })
      else if (machineValue(machine, value) === null) unread.push({ key, why: 'not a value it takes' })
      continue
    }
    const setting = SETTING_KEYS.find(each => each === key)
    if (setting === undefined) {
      unread.push({ key, why: 'no setting' })
      continue
    }
    const read = value === 'auto' && AUTO.includes(setting) ? 'auto' : settingValue(setting, value)
    if (read === null) unread.push({ key, why: 'not a value it takes' })
    else values[setting] = typeof read === 'number' && MINUTES.includes(setting) ? Math.round(read) : read
  }
  return { scope, file, values, unread }
}

// This machine's effort and notification level (Phase 20, slice B; DECISIONS 874 (4), (5)), from `.ate/config.local.json`
// read whole: each that the file holds as a value it takes; none where the file is absent or not read.
export async function machineRead(files: ConfigFiles, root: string): Promise<Partial<Record<MachineKey, string>>> {
  const path = `${root.replace(/\\/g, '/')}/${CONFIG_FILES.local}`
  let fields: Record<string, unknown> | string
  try {
    if (!(await files.exists(path))) return {}
    fields = configBody(await files.read(path))
  } catch {
    return {}
  }
  const values: Partial<Record<MachineKey, string>> = {}
  for (const key of MACHINE_KEYS) {
    const value = typeof fields === 'string' ? null : machineValue(key, fields[key])
    if (value !== null) values[key] = value
  }
  return values
}

// The arm's read of both files: `.ate/config.local.json`'s keys over `.ate/config.json`'s, key by key, a local `auto`
// included; `auto` gives none, so the arm takes its own default; a number outside its ends (`settingEnds`, no restarts
// used, the session's window where one was read, and Max restarts' `cap`: its default by the plan's rows, L3-3b) runs at
// the nearer end.
export async function configTaken(files: ConfigFiles, root: string, window?: unknown, cap = 0): Promise<ConfigTaken> {
  // The two files are read together (Phase 22, V2-D: Settings' draw reads them).
  const [shared, local] = await Promise.all([configRead(files, root, 'shared'), configRead(files, root, 'local')])
  const taken: ConfigTaken = { seen: { shared: shared?.values ?? null, local: local?.values ?? null }, notices: [], from: {} }
  for (const read of [shared, local]) if (read !== null && (read.why !== undefined || read.unread.length > 0)) taken.notices.push(read)
  for (const key of SETTING_KEYS) {
    const read = [local, shared].find(each => each?.values?.[key] !== undefined)
    const value = read?.values?.[key]
    if (read === undefined || read === null || value === undefined || value === 'auto') continue
    taken.from[key] = read.file
    if (key === 'checker_model') {
      taken.validatorModel = String(value)
      continue
    }
    const [lo, hi] = settingEnds(key, 0, window, cap)
    const n = Math.min(Math.max(Number(value), lo), hi)
    if (key === 'compact_at') taken.budget = n
    else if (key === 'max_restarts') taken.cap = n
    else if (key === 'wake_if_idle_for') taken.stallMinutes = n
    else taken.timerMinutes = n
  }
  return taken
}

// A read's notice, its event line and its toast: a file not read, with its reason; or its keys not read, each with its
// reason in the toast, `, ` between them and ` and ` before the last.
export function configLine(read: ConfigRead): Record<string, unknown> {
  return read.why !== undefined
    ? { event: 'config-unread', file: read.file, why: read.why }
    : { event: 'config-unread', file: read.file, keys: read.unread.map(each => each.key) }
}
export function configToast(read: ConfigRead): string {
  return read.why !== undefined ? `ATE: ${configWords(read)}, so this run takes no setting from it.` : `ATE: ${configWords(read)}.`
}
// A notice's words (S13e-6), the toast's and Settings' line's, so the two cannot differ: `<file> was not read (<why>)`, or
// `in <file>, not read: <key> (<why>)`, several keys joined as the toast joins them; `not read` comes first, so a line
// cut at a word keeps it (S13f, V13-278).
export function configWords(notice: { file: string; why?: string; unread?: { key: string; why: string }[] }): string {
  if (notice.why !== undefined) return `${notice.file} was not read (${notice.why})`
  const named = (notice.unread ?? []).map(each => `${each.key} (${each.why})`)
  const list = named.length === 1 ? named[0] : `${named.slice(0, -1).join(', ')} and ${named[named.length - 1]}`
  return `in ${notice.file}, not read: ${list}`
}

// The default text, as the first arm writes it where none is: `$schema` first, naming the hover help's schema beside it
// (never read); each key at the code's own default, `auto` for the two the arm computes and for the timer (the office
// hours', else 60), the stall's minutes as the caller holds them (`STALL_MINUTES`), and the checker's registered model.
const SCHEMA_NEAR = `./${CONFIG_SCHEMA.slice('.ate/'.length)}`
export function configDefault(stallMinutes: number): string {
  const text = { $schema: SCHEMA_NEAR, schema: 1, compact_at: 'auto', max_restarts: 'auto', wake_if_idle_for: stallMinutes, auto_answer_after: 'auto', checker_model: 'opus' }
  return `${JSON.stringify(text, null, 2)}\n`
}

// Each setting's hover help: its name in Settings and its help words there, then what it does and the forms it takes.
const SETTING_HELP: Record<SettingKey, string> = {
  compact_at: 'Compact at: compacts past this. The context, in tokens, past which ATE has the session wrap up the step in hand and then compacts it: a count from 50,000 to the session\'s window ("250k" is 250,000), or "auto": 60% of the window, at most 300,000.',
  max_restarts: 'Max restarts: stops a looping run. How many times ATE may restart the session\'s work in this run before it stops: a whole count up to the larger of 300 and three per row of the plan, or "auto": the larger of 30 and three per row of the plan.',
  wake_if_idle_for: 'Wake if idle for: wakes a stalled run. The minutes a run may sit with nothing happening before ATE wakes it, from 5 to 240 ("1 h" is 60).',
  auto_answer_after: 'Auto-answer after: takes Claude\'s pick. The minutes a question waits for your answer before ATE takes Claude\'s pick, from 30 to 480 ("4 h" is 240), or "auto": your office hours\' timer, else 60.',
  checker_model: "The checker's model: checks each phase's end. The model of the fresh session that checks each phase's end before the next phase starts: \"haiku\", \"sonnet\" or \"opus\".",
}

// This machine's effort and notification level (Phase 20, slice B), as the hover help names them.
const MACHINE_HELP: Record<MachineKey, string> = {
  effort: "Main effort: a run's main turns. How hard the main session thinks on a run's own turns while a run is armed here: \"low\", \"medium\", \"high\", \"xhigh\" or \"max\", or \"default\" (or none) for the session's own; subagents and the checker keep theirs. In .ate/config.local.json only.",
  notify: "Notifications: ATE's own notices. Which of ATE's notices reach you: \"all\", \"gates\" (only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet) or \"none\"; a reply to what you ask or press always comes. In .ate/config.local.json only.",
}

// The hover help's schema text (JSON Schema draft-07, which VS Code-based editors read): each setting's description, its
// forms (a string passes whatever it holds: ATE judges it, and names one it does not take), its ends (`settingEnds` with
// no restarts used; Compact at's top is the window's and Max restarts' the plan's, so none) and its default (the default
// text's); `schema` required,
// `$schema` admitted (the default text's first key, never read), and no other key.
export function configSchema(stallMinutes: number): string {
  const defaults = JSON.parse(configDefault(stallMinutes)) as Record<string, unknown>
  const properties: Record<string, unknown> = {
    $schema: { type: 'string', description: 'Where your editor finds these descriptions. ATE does not read it.' },
    schema: { const: 1, description: "The file's format. ATE reads a file of schema 1 only." },
  }
  for (const key of SETTING_KEYS) {
    const [lo, hi] = settingEnds(key, 0)
    const number = { type: MINUTES.includes(key) ? 'number' : 'integer', minimum: lo, ...(key === 'compact_at' || key === 'max_restarts' ? {} : { maximum: hi }) }
    const form = key === 'checker_model' ? { enum: [...CHECKER_MODELS] } : { anyOf: [number, { type: 'string' }] }
    properties[key] = { description: SETTING_HELP[key], default: defaults[key], ...form }
  }
  for (const key of MACHINE_KEYS) properties[key] = { description: MACHINE_HELP[key], default: MACHINE_STEPS[key][0], enum: [...MACHINE_STEPS[key]] }
  const schema = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    title: "ATE's settings",
    description: "ATE's settings: .ate/config.json for the project, in git, and .ate/config.local.json for this machine, which wins key by key. A word given to /ate run wins over both, for that run. ATE writes these descriptions to .ate/config.schema.json at each arm and at each Settings press or set; an edit of that file is taken back then.",
    type: 'object', properties, required: ['schema'], additionalProperties: false,
  }
  return `${JSON.stringify(schema, null, 2)}\n`
}

// The schema file's writer, at each arm and at each Settings press or set (configKept with a mark): where it does not
// stand, or its text is not the add-on's, the add-on's text is written whole and read back (`configWrite`); one that
// stands with it is left. A read that fails or is refused goes to `noted`, and nothing is written; a write that fails
// goes there too. The answer is whether a write held.
export async function configSchemaWrite(files: ConfigFiles, root: string, stallMinutes: number, noted: (error: unknown) => void): Promise<boolean> {
  const path = `${root.replace(/\\/g, '/')}/${CONFIG_SCHEMA}`
  const text = configSchema(stallMinutes)
  try {
    if ((await files.exists(path)) && (await files.read(path)) === text) return false
  } catch (error) {
    noted(error)
    return false
  }
  return configWrite(files, path, text, noted)
}

// The writer: a file's whole text, read back and compared. A throw, or a text read back that differs, goes to `noted` and
// stops nothing; the answer is whether the write held.
export async function configWrite(files: ConfigFiles, path: string, text: string, noted: (error: unknown) => void): Promise<boolean> {
  try {
    await files.write(path, text)
    if ((await files.read(path)) === text) return true
    noted(new Error('the text read back differs from the text written'))
  } catch (error) {
    noted(error)
  }
  return false
}

// One key's write (S13e; docs/SPEC.md L-226): whether it held, with why where it did not; the file's values as read back
// after it; the key's raw value before (absent where it was not there, or the file not read); whether the file was made
// where none stood (`created`), and whether a text not read was first kept in CONFIG_BAD (`keptBad`).
export type ConfigSet = { held: boolean; why?: string; values: ConfigValues | null; before?: unknown; created: boolean; keptBad: boolean }
// One key set in one settings file, `value` a number, `auto` or a model's word, or undefined to take the key out; every
// other key kept as it stands, in its place, unknown keys and `$schema` among them, a new key at the end; written whole
// and read back (`configWrite`). A file that stands but is not read is first kept whole in CONFIG_BAD, and written new
// only where that copy held, so its text is never lost; a file that cannot be read is not written. A new file holds
// `$schema`, `schema` and the key, the project's file the default text (`configDefault`) with the key set.
export async function configSet(files: ConfigFiles, root: string, scope: ConfigScope, key: SettingKey | MachineKey, value: unknown, stallMinutes: number,
  noted: (error: unknown) => void): Promise<ConfigSet> {
  const base = root.replace(/\\/g, '/')
  const path = `${base}/${CONFIG_FILES[scope]}`
  let why: string | undefined
  const failed = (error: unknown) => {
    why = errorWords(error)
    noted(error)
  }
  let text: string | null
  try {
    text = (await files.exists(path)) ? await files.read(path) : null
  } catch (error) {
    return { held: false, why: errorWords(error), values: null, created: false, keptBad: false }
  }
  // A key taken out of a file that does not stand leaves nothing to write.
  if (text === null && value === undefined) return { held: true, values: null, created: false, keptBad: false }
  let fields = text === null ? null : configBody(text)
  const answer: ConfigSet = { held: false, values: null, created: text === null, keptBad: false }
  if (typeof fields === 'string') {
    if (!(await configWrite(files, `${base}/${CONFIG_BAD}`, text ?? '', failed))) return { ...answer, why: `its text could not be kept in ${CONFIG_BAD}: ${why ?? ''}` }
    answer.keptBad = true
    fields = null
  }
  const body: Record<string, unknown> = fields ?? (text === null && scope === 'shared' ? JSON.parse(configDefault(stallMinutes)) as Record<string, unknown> : { $schema: SCHEMA_NEAR, schema: 1 })
  if (fields !== null && key in fields) answer.before = fields[key]
  if (value === undefined) delete body[key]
  else body[key] = typeof value === 'number' && MINUTES.includes(key) ? Math.round(value) : value
  answer.held = await configWrite(files, path, `${JSON.stringify(body, null, 2)}\n`, failed)
  if (!answer.held) return { ...answer, why: why ?? 'the write did not hold' }
  answer.values = (await configRead(files, root, scope))?.values ?? null
  return answer
}

// The line of an ignore file's `text` that keeps `name`, in that file's own folder, out of git, by git's rules for a
// name there (docs/SPEC.md L-225): the last line that matches it, as `{ n, line }` (`n` from 1; `line` as written, less
// its trailing spaces), where that line is not a negation; else null. Lines split at `\n`, a trailing `\r` dropped; a
// blank line or one that starts with `#` matches nothing; a leading `!` negates; a trailing `/` matches a folder only
// (`folder`); a leading `/`, then a leading `**/`, is taken off, and a pattern that still holds a `/` matches no name
// here; `\` takes the next character as written (so `\#` and `\!` too); `*` (and `**`) is any run of characters, `?`
// one, and `[…]` one of its set (`[!…]` or `[^…]` one not in it), over the whole name.
export function ignoredBy(text: string, name: string, folder: boolean): { n: number; line: string } | null {
  let last: { n: number; line: string; negated: boolean } | null = null
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.replace(/\r$/, '').replace(/ +$/, '')
    if (line === '' || line.startsWith('#')) continue
    const negated = line.startsWith('!')
    let glob = negated ? line.slice(1) : line
    if (glob.endsWith('/')) {
      if (!folder) continue
      glob = glob.slice(0, -1)
    }
    if (glob.startsWith('/')) glob = glob.slice(1)
    if (glob.startsWith('**/')) glob = glob.slice(3)
    if (glob.includes('/') || !(globWhole(glob)?.test(name) ?? false)) continue
    last = { n: index + 1, line, negated }
  }
  return last === null || last.negated ? null : { n: last.n, line: last.line }
}

// A glob as a RegExp over a whole name (`ignoredBy`'s): `\` and the next character as written; `*` any run, `?` one;
// `[` to its `]` a class, a first `!` or `^` negating it, the search for `]` starting after the set's first character;
// any other character as written. null where its set is no class a RegExp takes (`[z-a]`), so its line matches nothing.
function globWhole(glob: string): RegExp | null {
  const written = (char: string) => char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  let source = ''
  for (let at = 0; at < glob.length; at += 1) {
    const char = glob.charAt(at)
    if (char === '\\' && at + 1 < glob.length) {
      at += 1
      source += written(glob.charAt(at))
    } else if (char === '*') source += '.*'
    else if (char === '?') source += '.'
    else if (char === '[') {
      const first = glob[at + 1] === '!' || glob[at + 1] === '^' ? at + 2 : at + 1
      const end = glob.indexOf(']', first + 1)
      if (end === -1) source += '\\['
      else {
        source += `[${first === at + 2 ? '^' : ''}${glob.slice(first, end).replace(/[\\\]]/g, '\\$&')}]`
        at = end
      }
    } else source += written(char)
  }
  try {
    return new RegExp(`^${source}$`)
  } catch {
    return null
  }
}
