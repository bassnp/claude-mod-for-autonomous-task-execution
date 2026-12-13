// `/ate setup` (docs/SPEC.md L-150 to L-153): its six refusals, the fixed rows the
// add-on fills from the settings and the folders, the checks of each judgement row the setup skill proposes, and the
// rows' order and their re-hash. Pure: no `$`. What is read, run and written, and when, is `register.tsx`'s.
import type { ArchiveEntry, SetupRow, SetupState } from '../types'
import { redact } from './redact'
import { sha256Text } from './sha256'

type Obj = Record<string, unknown>
export const objectOf = (value: unknown): Obj => (value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Obj : {})
const linesOf = (text: string) => text.split('\n').map(line => line.replace(/\r$/, '').trim()).filter(line => line !== '')

// ---- B. The refusals ----

// What git answered, whatever its exit; `cut` where its output passed the engine's cap and was cut.
export type GitOut = { exitCode: number; stdout: string; stderr: string; cut?: true }
// What the six refusals are decided on: the stored loop, the repository, git's answers in the project root (its
// tracked changes named only when `TRACKED_ANY` says there are some, by `TRACKED_NAMES`; its untracked files by
// `UNTRACKED_NAMES`), and whether Node was found.
export type SetupFacts = {
  armed: boolean; repo: boolean; toplevel: GitOut; head: GitOut; diff: GitOut; names: GitOut | null; others: GitOut
  userName: GitOut; userEmail: GitOut; node: boolean
  // The paths a setup's clean changed whose commit failed (section G): ATE's own until its retry lands.
  pending: string[]
}
export type Refusal = { why: string; text: string }

// ATE's own install changes (amendment 7), never a dirty tree: the backup folder, the local settings file, the events
// files (`ate.events*.jsonl`: each window's and its older file, C-3-5, and an older install's, L3-2), and `.ate/`.
const OWN_INSTALL = [/^\.pre-ate-archive\//i, /^\.claude\/settings\.local\.json$/i, /^ate\.events[^/]*\.jsonl$/i, /^\.ate\//i]
export const isOwnInstall = (path: string) => OWN_INSTALL.some(rule => rule.test(path))

// Up to three paths, and how many more there are.
export const named = (paths: string[]) => `${paths.slice(0, 3).join(', ')}${paths.length > 3 ? ` and ${paths.length - 3} more` : ''}`

// git's path lists in the project's root (Phase 17 fix turn T; DECISIONS 762 (A)), read so no name is ever quoted: `-z`
// separates the paths by NUL and prints each as it is, every byte (git's default `core.quotePath` quotes and
// octal-escapes a line's path with a byte past ASCII, which no one can stage). Each is named from the project's root by
// git itself: `ls-files` lists the root's own untracked files from there, and `diff --relative` names the tracked
// changes from there and leaves out a change outside the root, which is not this project's. `--no-renames` lists a
// rename as its two paths, the old one and the new. `--ignore-submodules=none` (fix turn T3; validator 90's finding B)
// counts a submodule with untracked work inside it as changed, named by the submodule's path, as git counts one with a
// changed file or a new commit inside it: by default git's diff leaves a submodule's untracked content out, and
// `ls-files` never lists inside a submodule. `TRACKED_ANY` asks whether there is any tracked change at all.
export const TRACKED_ANY = ['diff', '--quiet', '--ignore-submodules=none', 'HEAD', '--']
export const TRACKED_NAMES = ['diff', '--name-only', '-z', '--no-renames', '--relative', '--ignore-submodules=none', 'HEAD', '--']
export const UNTRACKED_NAMES = ['ls-files', '-z', '--others', '--exclude-standard']
// The paths of a `-z` list, never trimmed: a name may begin or end with a space.
const pathsOf = (text: string) => text.split('\0').filter(path => path !== '')

// A dirty tree's paths from the project root, ATE's own install changes dropped: git's tracked changes and its untracked
// files, each as `TRACKED_NAMES` and `UNTRACKED_NAMES` name it.
export function dirtyPaths(facts: Pick<SetupFacts, 'diff' | 'names' | 'others' | 'pending'>): string[] {
  const tracked = facts.diff.exitCode === 0 ? [] : pathsOf(facts.names?.stdout ?? '')
  const pending = facts.pending.map(path => path.toLowerCase())
  return [...tracked, ...pathsOf(facts.others.stdout)].filter(path => !isOwnInstall(path)).filter(path => !pending.includes(path.toLowerCase()))
}

// The first of the six refusals that holds, in the note's order, or null. A git that cannot list the tree's changes
// counts as a dirty tree (closed, not open).
export function setupRefusals(facts: SetupFacts): Refusal | null {
  if (facts.armed) return { why: 'armed', text: 'a run is armed here; ask the session to stop the run first' }
  if (!facts.repo || facts.toplevel.exitCode !== 0) return { why: 'git', text: 'this folder is not inside a git repository' }
  if (facts.head.exitCode !== 0) return { why: 'commits', text: 'the repository has no commit yet; commit once, then /ate setup' }
  const dirty = dirtyPaths(facts)
  const unread = facts.diff.exitCode > 1 ? facts.diff : facts.names !== null && facts.names.exitCode !== 0 ? facts.names : facts.others.exitCode !== 0 ? facts.others : null
  if (dirty.length > 0 || unread !== null) {
    // A list the engine cut is said to be (Phase 22, polish 51).
    const cut = facts.names?.cut === true || facts.others.cut === true
    const what = dirty.length > 0 ? `${named(dirty)}${cut ? ' (the list is cut)' : ''}` : `git could not list them (${linesOf(unread?.stderr ?? '')[0] ?? `exit ${unread?.exitCode ?? '?'}`})`
    return { why: 'dirty', text: `the tree has changes you have not committed: ${what}; commit or stash them` }
  }
  if (facts.userName.stdout.trim() === '' || facts.userEmail.stdout.trim() === '') {
    return { why: 'identity', text: 'git has no user.name or user.email here; set them, then /ate setup' }
  }
  if (!facts.node) return { why: 'node', text: 'Node was not found on PATH; install Node.js 22 or newer' }
  return null
}

// ---- C. The fixed rows ----

// The hook events that fight the loop; the rule files' names; the folders the walk for nested rule files never enters
// (git's, the packages', ATE's own and the project's `.claude/`), and its cap; the ignore lines; the local settings file.
export const HOOK_EVENTS = ['Stop', 'SubagentStop', 'SessionStart', 'UserPromptSubmit', 'PreCompact']
export const RULE_NAMES = ['CLAUDE.md', 'AGENTS.md', 'CLAUDE.local.md']
export const WALK_SKIPS = ['.git', 'node_modules', '.pre-ate-archive', '.ate', '.claude']
export const NESTED_CAP = 2000
export const IGNORE_LINES = ['.pre-ate-archive/', 'ate.events*.jsonl', '.ate/*', '!.ate/config.json']
// Which of ATE's ignore lines a `.gitignore`'s text (null: absent) still holds (the undo's words, validator 108's finding 2;
// Phase 22, V2-A).
export const ignoreLinesIn = (text: string | null) => (text === null ? [] : IGNORE_LINES.filter(line => linesOf(text).includes(line)))
export const LOCAL_FILE = '.claude/settings.local.json'
const SOURCE_FILES = { project: '.claude/settings.json', local: LOCAL_FILE } as const

// The add-on's own words for each fixed row's reason.
const REASON = {
  hook: (event: string) => `a ${event} hook here acts on the turns ATE drives; the key is dropped from this file`,
  outputStyle: 'an output style here reshapes the answers ATE reads; the key is dropped from this file',
  agent: 'a main-session agent here replaces the prompt the loop runs on; the key is dropped from this file',
  plugin: (now: 'loaded' | 'on' | 'off') => `another plugin's hooks and text load beside ATE's; switched off for this project only${now === 'loaded' ? ' (loaded; off after /reload-plugins)' : now === 'on' ? ' (off after /reload-plugins)' : ''}`,
  exclude: "a nested rule file loads beside the project's own; kept from loading here, the file untouched",
  log: "another loop's event log; removed, its copy kept in setup's backup",
  gitignore: (adds: string[]) => (adds.length === 0 ? "keeps ATE's own files out of git, but its shared settings; its lines are there already" : `keeps ATE's own files out of git, but its shared settings: adds ${adds.join(', ')}`),
  local: (gains: string[]) => (gains.length === 0 ? "ATE's local settings; nothing to add, every key kept" : `ATE's local settings: gains ${gains.join(', ')}; every other key kept`),
}

export type SetupSettings = { user: Obj; project: Obj; local: Obj; policy: Obj; merged: Obj }
// What the add-on read of the project for the fixed rows and the report: the user's config folder as a row names it
// (`~/.claude`, or CLAUDE_CONFIG_DIR's folder), the user's own rule file where there is one, the nested rule files from
// the root and how many folders the walk left unread at its cap, the root's file names, `.mcp.json`'s servers, the counts
// of `.claude/`'s folders, the backup folders the registry does not know, `.gitignore`'s text (null where absent), and
// whether the local settings file is there.
export type SetupListing = {
  config: string; userRuleFile: string | null; nested: string[]; cut: number | null; rootFiles: string[]; mcpServers: string[]
  counts: [string, number][]; unregistered: string[]; gitignore: string | null; local: boolean
}
export type SetupAncestor = { dir: string; name: string; parts: readonly { path: string }[] }

const isAte = (name: string) => name === 'ate' || name.startsWith('ate@')
// This project's local settings turn ATE on (Phase 17, slice C; DECISIONS 672 (2), 675 (2)): the `local` source's
// `enabledPlugins` holds ATE's own entry set to true, ATE's entry told apart as `fixedRows` tells it. ATE installs at
// local scope. The user settings never count, since a profile-wide install must never set up every project opened; nor
// does the `project` source, `.claude/settings.json`, which a cloned repo brings with it.
export const ateOnHere = (local: Obj) => Object.entries(objectOf(local.enabledPlugins)).some(([name, value]) => value === true && isAte(name))
const slashed = (path: string) => path.replace(/\\/g, '/').replace(/\/$/, '')
const sameDir = (a: string, b: string) => slashed(a).toLowerCase() === slashed(b).toLowerCase()
// A path from the root, or null where it is not below the root.
export function relativeTo(root: string, path: string): string | null {
  const [base, normal] = [slashed(root), slashed(path)]
  return normal.toLowerCase().startsWith(`${base.toLowerCase()}/`) ? normal.slice(base.length + 1) : null
}

// The root's old event logs: every `*.events.jsonl` but ATE's own.
export const oldLogs = (rootFiles: string[]) => rootFiles.filter(name => /\.events\.jsonl$/i.test(name) && name.toLowerCase() !== 'ate.events.jsonl')
// A name holding a control character (U+0000-U+001F, U+007F) or a bidi format character (U+202A-U+202E, U+2066-U+2069)
// never becomes a row: it would split the helper's input lines and RESTORE.md's, or reach the terminal.
export const CONTROL_NAME = /[\u0000-\u001f\u007f\u{202a}-\u{202e}\u{2066}-\u{2069}]/u
// The nested rule files and the old event logs the fixed rows name, from the root: those with such a name are left out,
// and `left` counts them.
export function namedFiles(listing: SetupListing): { nested: string[]; logs: string[]; left: number } {
  const named = (paths: string[]) => paths.filter(path => !CONTROL_NAME.test(path))
  const [allLogs, nested] = [oldLogs(listing.rootFiles), named(listing.nested)]
  const logs = named(allLogs)
  return { nested, logs, left: listing.nested.length + allLogs.length - nested.length - logs.length }
}
// The files whose bytes the helper hashes for the fixed rows, from the root.
export function fixedFiles(listing: SetupListing): string[] {
  const { nested, logs } = namedFiles(listing)
  return [...nested, ...logs, ...(listing.gitignore === null ? [] : ['.gitignore']), ...(listing.local ? [LOCAL_FILE] : [])]
}

// A value as JSON with every object's keys sorted, so a hash of it is the same however the file orders them.
export function sortedJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(sortedJson).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key => `${JSON.stringify(key)}:${sortedJson((value as Obj)[key])}`).join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}
// A settings row's hash: its source, file, key and value, so it changes when the value does; the value is never shown.
export const settingHash = (source: string, file: string, key: string, value: unknown) => sha256Text(`${source}:${file}:${key}=${sortedJson(value)}`)

// The fixed rows in the rows' order (settings keys, plugins, nested files, old logs, then `.gitignore` and the local
// settings), and what is seen and left alone. `hashes` holds the helper's SHA-256 of each file `fixedFiles` names.
export function fixedRows(
  settings: SetupSettings, listing: SetupListing, ancestors: readonly SetupAncestor[], commands: readonly { plugin?: string }[],
  hashes: Record<string, string>, root: string,
): { rows: SetupRow[]; seen: string[] } {
  const rows: SetupRow[] = []
  const keyRow = (kind: 'key' | 'plugin', source: 'user' | 'project' | 'local', file: string, key: string, value: unknown, action: 'rewrite' | 'off', reason: string): SetupRow =>
    ({ kind, what: `${file}: ${key}`, action, reason, sha256: settingHash(source, file, key, value), source, file, key })
  for (const source of ['project', 'local'] as const) {
    const [file, held] = [SOURCE_FILES[source], settings[source]]
    const hooks = objectOf(held.hooks)
    for (const event of HOOK_EVENTS) if (event in hooks) rows.push(keyRow('key', source, file, `hooks.${event}`, hooks[event], 'rewrite', REASON.hook(event)))
    for (const key of ['outputStyle', 'agent'] as const) if (key in held) rows.push(keyRow('key', source, file, key, held[key], 'rewrite', REASON[key]))
  }
  // Every plugin on at a source but ATE, switched off in the local file; loaded now only where a command is its (the merge
  // alone having it on says only that the reload switches it off).
  const merged = objectOf(settings.merged.enabledPlugins)
  const off: string[] = []
  for (const source of ['user', 'project', 'local'] as const) {
    const file = source === 'user' ? `${listing.config}/settings.json` : SOURCE_FILES[source]
    for (const [name, value] of Object.entries(objectOf(settings[source].enabledPlugins))) {
      if (value !== true || isAte(name)) continue
      const loaded = commands.some(command => command.plugin !== undefined && (command.plugin === name || command.plugin === name.split('@')[0]))
      rows.push(keyRow('plugin', source, file, `enabledPlugins.${name}`, value, 'off', REASON.plugin(loaded ? 'loaded' : merged[name] === true ? 'on' : 'off')))
      if (!off.includes(name)) off.push(name)
    }
  }
  const { nested, logs, left } = namedFiles(listing)
  for (const path of nested) rows.push({ kind: 'file', what: path, action: 'exclude', reason: REASON.exclude, sha256: hashes[path] ?? '', path })
  for (const path of logs) rows.push({ kind: 'file', what: path, action: 'remove', reason: REASON.log, sha256: hashes[path] ?? '', path })
  // The two rows always there: each file's bytes, or the empty text where it is absent.
  const adds = IGNORE_LINES.filter(line => !linesOf(listing.gitignore ?? '').includes(line))
  rows.push({
    kind: 'gitignore', what: '.gitignore', action: listing.gitignore === null ? '(created)' : 'rewrite', reason: REASON.gitignore(adds),
    sha256: listing.gitignore === null ? sha256Text('') : hashes['.gitignore'] ?? '', path: '.gitignore', adds,
  })
  const gains = [...off.map(name => `enabledPlugins.${name}=false`), ...(nested.length > 0 ? ['claudeMdExcludes'] : [])]
  rows.push({
    kind: 'local', what: LOCAL_FILE, action: listing.local ? 'rewrite' : '(created)', reason: REASON.local(gains),
    sha256: listing.local ? hashes[LOCAL_FILE] ?? '' : sha256Text(''), path: LOCAL_FILE, adds: gains,
  })
  return { rows, seen: seenOf(settings, listing, ancestors, root, left) }
}

// What setup reports and leaves alone, by name only: the user's hooks and style, the policy's keys, the user's own rule
// file, the rule files of the folders above the root, `.mcp.json`'s servers, `.claude/`'s folders, the backup folders
// setup did not make, a walk stopped at its cap, and, by count only, the files `left` out for a control character.
function seenOf(settings: SetupSettings, listing: SetupListing, ancestors: readonly SetupAncestor[], root: string, left: number): string[] {
  const seen: string[] = []
  const userHooks = Object.keys(objectOf(settings.user.hooks))
  const user = [...(userHooks.length > 0 ? [`hooks ${userHooks.join(', ')}`] : []), ...('outputStyle' in settings.user ? ['outputStyle'] : [])]
  if (user.length > 0) seen.push(`${listing.config}/settings.json (user): ${user.join('; ')}`)
  const policy = Object.keys(settings.policy)
  if (policy.length > 0) seen.push(`managed policy: ${policy.join(', ')}`)
  if (listing.userRuleFile !== null) seen.push(`${listing.userRuleFile} (the user's own rule file)`)
  for (const found of ancestors) {
    if (sameDir(found.dir, root) || relativeTo(root, found.dir) !== null) continue
    seen.push(`${slashed(found.dir)}/${found.name} (a parent folder's rule file)`)
  }
  if (listing.mcpServers.length > 0) seen.push(`.mcp.json servers: ${listing.mcpServers.join(', ')} (a project's own tools stay on)`)
  for (const [dir, count] of listing.counts) if (count > 0) seen.push(`${dir}: ${count} ${count === 1 ? 'entry' : 'entries'}`)
  for (const name of listing.unregistered) seen.push(`.pre-ate-archive/${name}/ (a backup folder setup did not make)`)
  if (listing.cut !== null) seen.push(`nested rule files: the walk stopped at its cap of ${NESTED_CAP} entries; ${listing.cut} folders were not read`)
  if (left > 0) seen.push(left === 1 ? '1 file whose name holds a control character (left alone)' : `${left} files whose names hold a control character (left alone)`)
  return seen
}

// `.mcp.json`'s server names, or none where it cannot be read.
export function serversOf(text: string): string[] {
  try {
    return Object.keys(objectOf(objectOf(JSON.parse(text)).mcpServers))
  } catch {
    return []
  }
}

// ---- D. The judgement rows ----

// The only paths a judgement row may name, from the root: the root's rule files and what their `@` imports bring (in
// load order, below the root), `.claude/CLAUDE.md`, `.claude/rules/*.md`, `.claude/*.local.md`, and the root's
// `COMPACT_PROMPT.md`, `RESUME*.md` and `PLANNING.md`.
export function candidatesOf(ancestors: readonly SetupAncestor[], root: string, listing: { claude: string[]; rules: string[]; rootFiles: string[] }): string[] {
  const out: string[] = []
  const add = (path: string | null) => {
    if (path !== null && !out.includes(path)) out.push(path)
  }
  for (const found of ancestors) if (sameDir(found.dir, root)) for (const part of found.parts) add(relativeTo(root, part.path))
  for (const name of listing.claude) if (/^CLAUDE\.md$/i.test(name)) add(`.claude/${name}`)
  for (const name of listing.rules) if (/\.md$/i.test(name)) add(`.claude/rules/${name}`)
  for (const name of listing.claude) if (/\.local\.md$/i.test(name)) add(`.claude/${name}`)
  for (const name of listing.rootFiles) if (/^(COMPACT_PROMPT|PLANNING)\.md$/i.test(name) || /^RESUME.*\.md$/i.test(name)) add(name)
  return out
}

// The draft the skill reads (`.ate/setup/<id>/DRAFT.md`): the fixed rows by name and action, the candidates, the three
// actions, the reason's form and the call.
export function draftText(state: SetupState, root: string): string {
  const candidates = state.candidates.map(path => `- ${root}/${path}`)
  return [
    `# ATE setup draft ${state.id}`,
    '',
    "ATE wrote this draft for the ate-setup skill. ATE checks every row, takes every hash and makes the changes itself once the skill has called.",
    '',
    "## Fixed rows (ATE's own, from the settings and the folders)",
    ...state.fixed.map(row => `- ${row.what}: ${row.action}`),
    '',
    '## Candidates (the only files a row may name)',
    ...(candidates.length > 0 ? candidates : ['- none']),
    '',
    '## Actions',
    "- remove: the file is copied into setup's backup, then deleted.",
    '- rewrite: the file is copied, then written again without the lines the row names in `lines`, each exactly as it stands in the file.',
    '- exclude: the file is kept from loading in this project (a local `claudeMdExcludes` entry); the file itself is untouched.',
    '',
    '## Reason',
    "One plain sentence per row, at most 200 characters: how the file's text fights the loop. Quote no value or secret.",
    '',
    '## The call',
    `mcp__ate__ate_setup_rows, with every row (even none): {"draft": "${state.id}", "rows": [{"path": "...", "action": "remove", "reason": "..."}]}. ` +
      'Where ATE refuses a row, it takes nothing from that call and asks for one more, at once, with every row, each fault fixed or its row left out; that call is taken as it stands, and a third is refused.',
    '',
  ].join('\n')
}

// The judgement rows' limits: rows per scan, a reason's length, a file's size.
export const ROWS_CAP = 40
export const REASON_CAP = 200
export const READ_CAP = 4 * 1024 * 1024

// A proposed row as the tool's call gave it, its path from the root.
export type Proposed = { path: string; action: unknown; reason: unknown; lines: unknown }
export function proposalOf(root: string, raw: unknown): Proposed {
  const row = objectOf(raw)
  const path = typeof row.path === 'string' ? row.path.trim().replace(/\\/g, '/') : ''
  return { path: relativeTo(root, path) ?? path.replace(/^\.\//, ''), action: row.action, reason: row.reason, lines: row.lines }
}

// Why a rows call is refused whole, or null: no scan open, another draft, another session, the rows taken already, no list.
export function callRefusal(state: SetupState | null, input: Obj, session: string): string | null {
  if (state === null) return 'no setup scan is open; type /ate setup'
  if (input.draft !== state.id) return `the draft "${String(input.draft ?? '').slice(0, 80)}" is not the scan open here; use the id ATE gave the skill`
  if (state.session !== session) return 'this scan was opened in another session; nothing was taken'
  if (state.stage !== 'draft') return 'the rows of this scan are taken already; end your turn with one line'
  if (!Array.isArray(input.rows)) return 'rows must be a list, even an empty one'
  return null
}

// ATE's own files, never a row: its events files (`ate.events*.jsonl`), its folders and the add-on's own folder (`addon`,
// from the root, where the add-on sits below it).
const ATE_OWN = [/^ate\.events[^/]*\.jsonl$/i, /^\.ate\//i, /^\.pre-ate-archive\//i]
const isAteOwn = (path: string, addon: string | null) => ATE_OWN.some(rule => rule.test(path)) || (addon !== null && (path === addon || path.startsWith(`${addon}/`)))
// What the compaction-cycle guard leaves out of its print (DECISIONS 885 (2)), by a path from the root: ATE's own places
// (`ATE_OWN`) and the plan's records folder, `records` from the root (the folder and all in it), or, where the ledger's
// folder is the root or outside it (`records` null), the ledger file alone (`ledger`, null where outside the root).
export function outsideRecords(path: string, records: string | null, ledger: string | null): boolean {
  const lower = path.toLowerCase()
  const folder = records?.toLowerCase() ?? null
  if (ATE_OWN.some(rule => rule.test(path))) return false
  if (folder !== null && (lower === folder || lower.startsWith(`${folder}/`))) return false
  return ledger === null || lower !== ledger.toLowerCase()
}
const isSettingsFile = (path: string) => /^\.claude\/settings[^/]*\.json$/i.test(path)
// A file's lines as the rewrite names them: no byte-order mark, no line end.
const fileLines = (text: string) => text.replace(/^﻿/, '').split('\n').map(line => line.replace(/\r$/, ''))

// Why one proposed row is refused, or null where it is taken: in the note's order, the path (no control character, a
// candidate, there, a regular file under 4 MiB that reads, not ATE's own, not a settings file, not a row already), the
// action, the reason, a rewrite's lines (each found verbatim, none of a secret's shape), and the cap. `draft.rows` is what
// is taken so far.
export function rowChecks(
  row: Proposed, draft: { candidates: string[]; fixed: SetupRow[]; rows: SetupRow[]; addon: string | null },
  stat: { kind: string; size: number; isLink: boolean } | null, text: string | null,
): string | null {
  if (CONTROL_NAME.test(row.path)) return 'a path with a control character'
  if (!draft.candidates.includes(row.path)) return 'not a candidate of this scan (the draft lists them)'
  if (stat === null) return 'not there'
  if (stat.isLink) return 'a link (a row names a regular file)'
  if (stat.kind !== 'file') return 'not a regular file'
  if (stat.size > READ_CAP) return 'over 4 MiB'
  if (text === null) return 'could not be read'
  if (isAteOwn(row.path, draft.addon)) return "ATE's own file"
  if (isSettingsFile(row.path)) return "a settings file (its rows are ATE's, by key)"
  if ([...draft.fixed, ...draft.rows].some(taken => taken.path === row.path)) return 'already a row'
  if (row.action !== 'remove' && row.action !== 'rewrite' && row.action !== 'exclude') return 'the action must be remove, rewrite or exclude'
  const reason = typeof row.reason === 'string' ? row.reason.trim() : ''
  if (reason === '') return 'no reason'
  if (reason.length > REASON_CAP) return `a reason over ${REASON_CAP} characters`
  if (row.action === 'rewrite') {
    const lines: unknown[] = Array.isArray(row.lines) ? row.lines : []
    if (lines.length === 0) return 'a rewrite names no line'
    if (lines.some(line => typeof line !== 'string')) return 'a rewrite names its lines as text'
    const have = fileLines(text)
    const missing = (lines as string[]).find(line => !have.includes(line))
    if (missing !== undefined) return `a line not in the file verbatim: ${missing.slice(0, 80)}`
    if ((lines as string[]).some(line => redact(line) !== line)) return "a line that holds a secret's shape (name it by a remove instead)"
  }
  if (draft.rows.length >= ROWS_CAP) return `over the ${ROWS_CAP} rows one scan takes`
  return null
}

// A taken row, as the stored setup record holds it: the reason on one line and redacted; a rewrite's lines; its hash the helper's.
export function judgedRow(row: Proposed, sha256: string): SetupRow {
  const reason = redact(String(row.reason).trim().replace(/\s+/g, ' '))
  const action = row.action === 'rewrite' ? 'rewrite' : row.action === 'exclude' ? 'exclude' : 'remove'
  return { kind: 'judgement', what: row.path, action, reason, sha256, path: row.path, ...(action === 'rewrite' ? { lines: [...(row.lines as string[])] } : {}) }
}

// ---- E. The rows' order ----

// The rows in their order: the fixed rows but the two always-present ones, the judgement rows, then those two.
export function orderedRows(fixed: SetupRow[], judged: SetupRow[]): SetupRow[] {
  const always = (row: SetupRow) => row.kind === 'gitignore' || row.kind === 'local'
  return [...fixed.filter(row => !always(row)), ...judged, ...fixed.filter(always)]
}
// A scan's id: its UTC time to the second, colons made dashes (a Windows-safe folder name).
export const scanId = (now: number) => new Date(now).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:/g, '-')

// ---- F. The re-hash before the work ----

// The value a settings row names in one source as read: a top key, or `hooks.<Event>` and `enabledPlugins.<name>` (the
// name may hold dots: only the first one splits).
export function valueOf(held: Obj, key: string): unknown {
  const dot = key.indexOf('.')
  return dot < 0 ? held[key] : objectOf(held[key.slice(0, dot)])[key.slice(dot + 1)]
}

const always = (row: SetupRow) => row.kind === 'gitignore' || row.kind === 'local'
const fileRow = (row: SetupRow) => row.kind === 'file' || row.kind === 'judgement'
// The project's files the work copies before it changes anything, from the root, each once, in the rows' order: each
// file a remove or rewrite row names, each settings file a key row drops a key from, and `.gitignore` and the local
// settings where they are there.
export function copiedPaths(rows: SetupRow[]): string[] {
  const out: string[] = []
  for (const row of rows) {
    const path = fileRow(row) && (row.action === 'remove' || row.action === 'rewrite') ? row.path
      : row.kind === 'key' ? row.file : always(row) && row.action === 'rewrite' ? row.path : undefined
    if (path !== undefined && !out.includes(path)) out.push(path)
  }
  return out
}
// What the re-hash before the work reads by the helper: every file row and every copied file, and the two always-present files
// (an absent one answers missing).
export function hashedFiles(rows: SetupRow[]): string[] {
  const out = copiedPaths(rows)
  for (const row of rows) if ((fileRow(row) || always(row)) && row.path !== undefined && !out.includes(row.path)) out.push(row.path)
  return out
}
// Each row's hash taken again, in the rows' order: a settings row from the settings as read now; a file row from the
// helper's answer; a row whose file the work would create, the empty text's while its file is still not there.
export function rehashOf(rows: SetupRow[], settings: SetupSettings, hashed: Record<string, { sha256?: string; error?: string }>): string[] {
  return rows.map(row => {
    if (row.kind === 'key' || row.kind === 'plugin') return settingHash(row.source ?? '', row.file ?? '', row.key ?? '', valueOf(objectOf(settings[row.source ?? 'project']), row.key ?? ''))
    const now = hashed[row.path ?? '']
    if (row.action === '(created)') return now?.error === 'missing' ? sha256Text('') : `there now: ${now?.sha256 ?? now?.error ?? '?'}`
    return now?.sha256 ?? `unhashed: ${now?.error ?? 'no answer'}`
  })
}

// The rows the work keeps after the re-hash (Phase 17 slice C): each whose hash still holds. A row that changed is left
// out alone, except the local settings': the rows that write that file (a plugin's off, an exclude, a key dropped from
// it) leave with it, since the work would change a file it had not copied. `left` names every row left out, in order.
export function unchangedRows(rows: SetupRow[], again: string[]): { kept: SetupRow[]; left: string[] } {
  const changed = rows.filter((row, at) => again[at] !== row.sha256)
  const local = changed.some(row => row.kind === 'local')
  const writesLocal = (row: SetupRow) => row.kind === 'plugin' || (fileRow(row) && row.action === 'exclude') || (row.kind === 'key' && row.file === LOCAL_FILE)
  const out = (row: SetupRow) => changed.includes(row) || (local && writesLocal(row))
  return { kept: rows.filter(row => !out(row)), left: rows.filter(out).map(row => row.what) }
}

// ---- G. The work ----

// A settings file's text after the clean: its JSON (or `{}` where it is absent or empty) without the dropped keys, each
// named plugin set false, each exclude added once; every other key kept as it was, written 2-space with LF and a final
// newline. Text that is not a JSON object throws: the clean then changes nothing.
export function cleanedSettings(text: string | null, change: { drop?: string[]; off?: string[]; excludes?: string[] }): string {
  const raw = text === null || text.trim() === '' ? {} : JSON.parse(text.replace(/^﻿/, '')) as unknown
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('its text is not a JSON object')
  const held = raw as Obj
  for (const key of change.drop ?? []) {
    const dot = key.indexOf('.')
    if (dot < 0) delete held[key]
    else if (held[key.slice(0, dot)] !== null && typeof held[key.slice(0, dot)] === 'object') delete (held[key.slice(0, dot)] as Obj)[key.slice(dot + 1)]
  }
  if ((change.off ?? []).length > 0) {
    const plugins = objectOf(held.enabledPlugins)
    for (const name of change.off ?? []) plugins[name] = false
    held.enabledPlugins = plugins
  }
  if ((change.excludes ?? []).length > 0) {
    const excludes = Array.isArray(held.claudeMdExcludes) ? [...held.claudeMdExcludes as unknown[]] : []
    for (const path of change.excludes ?? []) if (!excludes.includes(path)) excludes.push(path)
    held.claudeMdExcludes = excludes
  }
  return `${JSON.stringify(held, null, 2)}\n`
}

// A rule file's text without the named lines, every line that is one of them (compared without its line end and the
// byte-order mark), each other line kept with its own line end, the mark kept where the file had one.
export function rewritten(text: string, lines: string[]): string {
  const mark = text.startsWith('﻿') ? '﻿' : ''
  const kept = text.slice(mark.length).split(/(?<=\n)/).filter(piece => !lines.includes(piece.replace(/\r?\n$/, '')))
  return `${mark}${kept.join('')}`
}

// `.gitignore` after the clean: the ignore lines it lacks appended, in its own line ends; null where it lacks none.
export function ignoreLines(text: string | null): string | null {
  const adds = IGNORE_LINES.filter(line => !linesOf(text ?? '').includes(line))
  if (adds.length === 0) return null
  const end = (text ?? '').includes('\r\n') ? '\r\n' : '\n'
  const before = text === null || text === '' ? '' : text.endsWith('\n') ? text : `${text}${end}`
  return `${before}${adds.map(line => `${line}${end}`).join('')}`
}

// The clean, in the note's order: (a) the local file, (b) each settings file a key row drops keys from, (c) each
// rewrite, (d) each removal, (e) `.gitignore`. `texts` holds each file's text as read before the clean (null: absent).
export type CleanStep = { step: 'local' | 'settings' | 'rewrite' | 'remove' | 'gitignore'; path: string; text?: string; created: boolean }
export function cleanPlan(rows: SetupRow[], texts: Record<string, string | null>, root: string): CleanStep[] {
  const plan: CleanStep[] = []
  const drops = (file: string) => rows.filter(row => row.kind === 'key' && row.file === file).map(row => row.key ?? '')
  const off = rows.filter(row => row.kind === 'plugin').map(row => (row.key ?? '').slice('enabledPlugins.'.length))
  const excludes = rows.filter(row => fileRow(row) && row.action === 'exclude').map(row => `${root}/${row.path ?? ''}`)
  const local = texts[LOCAL_FILE] ?? null
  if (off.length > 0 || excludes.length > 0 || drops(LOCAL_FILE).length > 0) {
    plan.push({ step: 'local', path: LOCAL_FILE, text: settingsText(LOCAL_FILE, local, { drop: drops(LOCAL_FILE), off, excludes }), created: local === null })
  }
  for (const file of [...new Set(rows.filter(row => row.kind === 'key' && row.file !== LOCAL_FILE).map(row => row.file ?? ''))]) {
    plan.push({ step: 'settings', path: file, text: settingsText(file, texts[file] ?? null, { drop: drops(file) }), created: false })
  }
  for (const row of rows) {
    if (fileRow(row) && row.action === 'rewrite') plan.push({ step: 'rewrite', path: row.path ?? '', text: rewritten(texts[row.path ?? ''] ?? '', row.lines ?? []), created: false })
  }
  for (const row of rows) if (fileRow(row) && row.action === 'remove') plan.push({ step: 'remove', path: row.path ?? '', created: false })
  // `.gitignore` only under its row: a row the re-hash left out leaves the file as it stands (`unchangedRows`).
  const ignore = rows.some(row => row.kind === 'gitignore') ? ignoreLines(texts['.gitignore'] ?? null) : null
  if (ignore !== null) plan.push({ step: 'gitignore', path: '.gitignore', text: ignore, created: (texts['.gitignore'] ?? null) === null })
  return plan
}
function settingsText(file: string, text: string | null, change: { drop?: string[]; off?: string[]; excludes?: string[] }): string {
  try {
    return cleanedSettings(text, change)
  } catch (error) {
    throw new Error(`${file}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// The commit's message lines after "ATE setup": one per row, its action and what it names, then the backup's folder.
export const commitBody = (rows: SetupRow[], id: string) => [...rows.map(row => `${row.action} ${row.what}`), `backup: .pre-ate-archive/${id}/`]

// `RESTORE.md` (A7): for the operator's own terminal, from the project root, one line per file for Windows PowerShell and
// one for a POSIX shell: each copy back in place, or a file setup created removed; then where the commit is named.
// `entries` are the files the clean changes, each with its copy's name in `files/`, or null where setup creates it.
export function restoreText(id: string, entries: { path: string; file: string | null }[]): string {
  // PowerShell ends a single-quoted text at any of five quote marks, ' and U+2018 to U+201B: each is doubled by itself.
  const ps = (text: string) => `'${text.replace(/['\u{2018}\u{2019}\u{201a}\u{201b}]/gu, quote => `${quote}${quote}`)}'`
  const sh = (text: string) => `'${text.replace(/'/g, "'\\''")}'`
  const copy = (file: string) => `.pre-ate-archive/${id}/files/${file}`
  return [
    `# Restoring what ATE setup changed (backup ${id})`,
    '',
    'ATE setup copied every file below before it changed it, and checked each copy byte for byte. To put them back, run',
    'these lines from the project root, in your own terminal; each line puts one file back as it was, or removes one setup made.',
    '',
    '## Windows PowerShell',
    '',
    ...entries.map(({ path, file }) => (file === null ? `Remove-Item -LiteralPath ${ps(path)} -Force` : `Copy-Item -LiteralPath ${ps(copy(file))} -Destination ${ps(path)} -Force`)),
    '',
    '## A POSIX shell',
    '',
    ...entries.map(({ path, file }) => (file === null ? `rm -f ${sh(path)}` : `cp ${sh(copy(file))} ${sh(path)}`)),
    '',
    '## The commit',
    '',
    'The setup commit is named in MANIFEST.json (its "commit"); `git revert <that sha>` takes it back for the tracked files.',
    'The plugins setup switched off and the rule files it excluded come back with .claude/settings.local.json above.',
    '',
  ].join('\n')
}

// One `MANIFEST.json` entry per row: where it is, what it is and does, its size and the hash setup took of it, its copy's
// name in the backup (a row that changes a file), the HEAD and pre-install copies, the keys and lines it names, its reason.
export type ManifestEntry = {
  path: string; kind: string; action: string; size: number | null; sha256: string; file: string | null; head: string | null
  preInstall: string | null; keys: string[] | null; lines: string[] | null; reason: string
}
export function manifestEntries(
  rows: SetupRow[], copies: Record<string, { size: number; sha256: string }>, heads: Record<string, string>, pre: Record<string, string>,
): ManifestEntry[] {
  return rows.map(row => {
    const path = row.path ?? row.file ?? row.what
    const changes = row.kind === 'key' || ((fileRow(row) || always(row)) && row.action !== 'exclude')
    const copy = changes ? copies[path] : undefined
    const stored = (sha: string | undefined) => (sha === undefined ? null : `files/${sha}`)
    return {
      path, kind: row.kind, action: row.action, size: copy?.size ?? null, sha256: row.sha256, file: stored(copy?.sha256),
      head: changes ? stored(heads[path]) : null, preInstall: changes ? stored(pre[path]) : null,
      keys: row.key !== undefined ? [row.key] : row.kind === 'local' ? row.adds ?? [] : null,
      lines: row.kind === 'gitignore' ? row.adds ?? [] : row.lines ?? null, reason: row.reason,
    }
  })
}
// The manifest's text, as written and hashed.
export const manifestOf = (manifest: Record<string, unknown>) => `${JSON.stringify({ schema: 1, ...manifest }, null, 2)}\n`

// ---- H. Expiry ----

// A backup is kept 30 days from its registration (C16), and its id is a scan id, one name with no separator in it.
export const ARCHIVE_DAYS = 30
export const ARCHIVE_ID = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z$/
// The registry's entries whose 30 days are up at `now` (clock ms): `createdAt + 30 days <= now`.
export function expired(registry: ArchiveEntry[], now: number): ArchiveEntry[] {
  return registry.filter(entry => entry.createdAt + ARCHIVE_DAYS * 24 * 60 * 60 * 1000 <= now)
}
