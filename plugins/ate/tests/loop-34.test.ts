// Phase 18, fix turn Z (DECISIONS 486; review row QA-1): after any number of setup runs, one `/ate setup undo` puts the
// project back as it was before the earliest setup not yet undone; a setup run with nothing left to change writes no
// backup and leaves the done record on the earlier setup's.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, START, world, ROOT, PRESENT, EVENTS } from './kit'

const T_Z = '2026-10-01T12-00-00Z'
const ADDON_Z = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const jsonZ = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const LOCAL_Z = { enabledPlugins: { 'ate@autonomous-task-execution': true }, model: 'opus' }
const RULES_Z = '# Rules\nNever stop.\nkeep this\n'
const NESTED_Z = 'sub rules\n'
const AGENTS_Z = '# Agents\nNever stop.\nmine\n'
const CLAUDE_Z = `${ROOT}/CLAUDE.md`
const AGENTS_PATH_Z = `${ROOT}/AGENTS.md`
const LOCAL_PATH_Z = `${ROOT}/.claude/settings.local.json`
const IGNORE_Z = `${ROOT}/.gitignore`
const ateZ = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const stateZ = (w: ReturnType<typeof world>) => JSON.parse(String(w.store.get(`setup:${ROOT}`) ?? 'null')) as { id: string; stage: string } | null
const rowsZ = async ($: Engine, draft: string, rows: unknown[]) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'z1', draft, rows } as never)) as { result?: unknown }).result)
const commitsZ = (w: ReturnType<typeof world>) => w.seen.runs.filter(argv => argv[0] === 'git' && argv.includes('commit')).map(argv => argv[argv.indexOf('-m') + 1])
// The backups registered by their MANIFEST.json, oldest first.
const archivesZ = (w: ReturnType<typeof world>) =>
  Object.keys(w.files).map(path => /\/\.pre-ate-archive\/([^/]+)\/MANIFEST\.json$/.exec(path)?.[1]).filter((id): id is string => id !== undefined).sort()
// The project's own files the setups touch, as they stand.
const filesZ = (w: ReturnType<typeof world>) => [w.files[CLAUDE_Z], w.files[`${ROOT}/sub/CLAUDE.md`], w.files[AGENTS_PATH_Z], w.files[LOCAL_PATH_Z], w.files[IGNORE_Z]]
// The QA pass's project: one commit, a clean tree, the operator's identity, a stale rule, a nested rule file, local
// settings with ATE on and one more key, no shared settings and no `.gitignore`; git's add and commit answer.
const projectZ = (on: On) => {
  const shown: string[] = []
  on('ui.log', (_, e) => {
    if (e.to !== 'debug') shown.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, {
    [CLAUDE_Z]: RULES_Z, [`${ROOT}/sub/CLAUDE.md`]: NESTED_Z, [LOCAL_PATH_Z]: jsonZ(LOCAL_Z),
    [`${ADDON_Z}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n',
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: {}, local: JSON.parse(jsonZ(LOCAL_Z)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: 'CLAUDE.md\0sub/CLAUDE.md\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  return { w, shown }
}
const REWRITE_Z = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }
const AGENTS_ROW_Z = { path: 'AGENTS.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }
// The first setup, done; then the second, its rows `rows` (none: the QA pass's), done, and five seconds on.
const twiceZ = async ($: Engine, w: ReturnType<typeof world>, rows: unknown[], between: () => void = () => undefined) => {
  await $.session.start(START)
  await ateZ($, 'setup')
  await w.clock.settle()
  await rowsZ($, T_Z, [REWRITE_Z])
  await w.clock.settle()
  const first = filesZ(w)
  await w.clock.advance(5_000)
  between()
  await ateZ($, 'setup')
  await w.clock.settle()
  const second = stateZ(w)?.id ?? ''
  await rowsZ($, second, rows)
  await w.clock.settle()
  await w.clock.advance(5_000)
  return { first, second }
}

test('PUB P18: z after a done setup a second setup with nothing left to change writes no backup and says so, and one /ate setup undo puts every file back as it was before the first setup and commits ATE setup undo', async ($, on) => {
  const { w, shown } = projectZ(on)
  const before = filesZ(w)
  const { first, second } = await twiceZ($, w, [])
  const after = { archives: archivesZ(w), stage: stateZ(w)?.stage, said: shown[shown.length - 1] ?? '' }
  const said = String((await ateZ($, 'setup undo')).text)
  // The first setup took the rule's line out, kept the nested rule file from loading and wrote the ignore lines.
  expect([first[0], String(first[3]).includes('claudeMdExcludes'), first[4] !== undefined, second !== T_Z]).toEqual(['# Rules\nkeep this\n', true, true, true])
  expect([after.archives, after.stage, after.said.startsWith('ATE · setup done: nothing needed changing'), after.said.includes(`.pre-ate-archive/${T_Z}/`)])
    .toEqual([[T_Z], 'done', true, true])
  expect(filesZ(w)).toEqual(before)
  expect([commitsZ(w), stateZ(w)?.stage]).toEqual([['ATE setup', 'ATE setup undo'], 'undone'])
  expect([said.startsWith('**ATE · setup undone**'), said.includes(`files put back as they were before setup, from .pre-ate-archive/${T_Z}/; commit abcdef1 "ATE setup undo"; `),
    said.includes("git no longer ignores ATE's event logs")]).toEqual([true, true, true])
})

test("PUB P18: z a second setup that changes a rule file found since the first is undone too: one /ate setup undo puts both back, newest first, to before the first, an edit made since kept in the undo's own backup", async ($, on) => {
  const { w } = projectZ(on)
  const before = filesZ(w)
  const { second } = await twiceZ($, w, [AGENTS_ROW_Z], () => { w.files[AGENTS_PATH_Z] = AGENTS_Z })
  const mid = [w.files[AGENTS_PATH_Z], archivesZ(w).length, stateZ(w)?.stage]
  w.files[CLAUDE_Z] = '# Rules\nkeep this\nmy own line\n'
  await w.clock.advance(5_000)
  const said = String((await ateZ($, 'setup undo')).text)
  const kept = archivesZ(w).filter(id => id !== T_Z && id !== second)
  const keptTexts = Object.entries(w.files).filter(([path]) => path.startsWith(`${ROOT}/.pre-ate-archive/${kept[0] ?? ''}/files/`)).map(([, text]) => text)
  expect(mid).toEqual(['# Agents\nmine\n', 2, 'done'])
  expect(filesZ(w)).toEqual([before[0], before[1], AGENTS_Z, before[3], before[4]])
  expect([commitsZ(w).filter(message => message === 'ATE setup undo').length, stateZ(w)?.stage, kept.length, keptTexts.includes('# Rules\nkeep this\nmy own line\n')])
    .toEqual([1, 'undone', 1, true])
  expect([said.startsWith('**ATE · setup undone**'), said.includes(`.pre-ate-archive/${second}/`), said.includes(`.pre-ate-archive/${T_Z}/`), said.includes('commit abcdef1 "ATE setup undo"')])
    .toEqual([true, true, true, true])
})

test('PUB P18: z after two setups an undo whose earlier backup is changed is refused and changes nothing', async ($, on) => {
  const { w } = projectZ(on)
  await twiceZ($, w, [AGENTS_ROW_Z], () => { w.files[AGENTS_PATH_Z] = AGENTS_Z })
  const manifest = `${ROOT}/.pre-ate-archive/${T_Z}/MANIFEST.json`
  w.files[manifest] = `${String(w.files[manifest])} `
  const project = () => JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS))
  const files = project()
  const said = String((await ateZ($, 'setup undo')).text)
  expect([said.includes(`its backup .pre-ate-archive/${T_Z}/ is gone or changed`), project() === files, stateZ(w)?.stage, commitsZ(w).includes('ATE setup undo')])
    .toEqual([true, true, 'done', false])
})
