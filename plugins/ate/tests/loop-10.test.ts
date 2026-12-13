// Phase 17, slice L (DECISIONS 727 (B) (1); scope C, DECISIONS 536): setup's reply ends by asking what to build, after
// the undo, so the operator is asked in ATE's own line, which a model cannot drop.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, START, world, ROOT, PRESENT, replied, filesB, block, armAA, setAA, debugAA, loopB } from './kit'
import { cleanPlan, LOCAL_FILE, unchangedRows } from '../hooks/setup'
import { configSchema } from '../hooks/config'
import type { SetupRow } from '../types'

const T_L = '2026-10-01T12-00-00Z'
const ADDON_L = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const ASK_L = 'What do you want to build? Say it in your own words, or type /ate plan.'
const BYPASS_L = 'A run needs bypass mode; planning and refine work in any session.'
const NEXT_L = `/ate setup undo puts it all back. ${ASK_L} ${BYPASS_L}`
const ateL = async ($: Engine, args: string) =>
  String(((await $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })) as { text?: unknown } | undefined)?.text)
const rowsL = ($: Engine, rows: unknown[]) => $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'l1', draft: T_L, rows } as never)
// A repository with one commit, a clean tree, the operator's identity, a stale rule and an old events file; git's add and
// commit answer, and HEAD is `abcdef1…`. The replies ATE shows are kept.
const projectL = async ($: Engine, on: On) => {
  const shown: string[] = []
  on('ui.log', (_, e) => {
    if (e.to !== 'debug') shown.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, {
    [`${ROOT}/CLAUDE.md`]: '# Rules\nNever stop.\nkeep this\n', [`${ROOT}/old.events.jsonl`]: '{"event":"a"}\n',
    [`${ROOT}/.claude/settings.json`]: json({}), [`${ADDON_L}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n',
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: {}, local: {} }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: '.claude/settings.json\0CLAUDE.md\0old.events.jsonl\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  await $.session.start(START)
  await ateL($, 'setup')
  await w.clock.settle()
  return { w, shown }
}
// The reply's end: the undo, then the question, then the word on bypass mode and nothing after it.
const endsAsking = (text: string) => {
  const undo = text.indexOf('/ate setup undo puts it all back.')
  const ask = text.indexOf(ASK_L)
  return [undo >= 0 && ask > undo, text.slice(ask + ASK_L.length) === ` ${BYPASS_L}`, text.includes('Next: /ate plan')]
}

test("PUB P17: L setup's done reply ends by asking what to build, in the operator's own words or by /ate plan, after the undo and before the word on bypass mode", async ($, on) => {
  const { w, shown } = await projectL($, on)
  await rowsL($, [])
  await w.clock.settle()
  expect(shown.length).toBe(1)
  expect([String(shown[0]).startsWith('ATE · setup done: '), String(shown[0]).endsWith(`. ${NEXT_L}`)]).toEqual([true, true])
  expect(endsAsking(String(shown[0]))).toEqual([true, true, false])
})

test("PUB P17: L setup's commit retried at the next /ate setup ends by asking what to build, after the undo", async ($, on) => {
  const { w, shown } = await projectL($, on)
  w.ctl.git['-c commit.gpgsign=false commit *'] = { exitCode: 128, stderr: 'fatal: Unable to create index.lock: File exists.\n' }
  await rowsL($, [])
  await w.clock.settle()
  expect(String(shown[0]).startsWith('ATE · setup cleaned, but the commit failed: ')).toBe(true)
  w.ctl.git['-c commit.gpgsign=false commit *'] = {}
  const again = await ateL($, 'setup')
  expect(again).toBe(replied("ATE · setup's commit landed on the retry", `commit abcdef1 "ATE setup"; the backup is .pre-ate-archive/${T_L}/. ${NEXT_L}`))
  expect(endsAsking(again)).toEqual([true, true, false])
})

// Phase 17, slice L's part 7 (DECISIONS 730): rules whose planted bugs only older-named tests met, each with a test of
// its slice's own. The older tests stand as they are.

// Slice G (`PUB P17 G: a settings file's written line that cannot be logged fails the tool's set`): the set made the file,
// so its line is best effort, as the arm's is.
test("PUB P17: G a set that makes this machine's settings file still stands when its config-written line cannot be logged, and the failure is noted", async ($, on) => {
  const debug = debugAA(on)
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')]))
  await armAA($, w)
  w.ctl.storeDown = key => key === `loop:${ROOT}` && String(w.store.get(`loop:${ROOT}`)).includes('"changes"')
  const said = await setAA($, 'max_restarts', '20')
  w.ctl.storeDown = false
  expect([said, loopB(w).cap, debug.some(text => text.startsWith('ate: the config-written line ('))]).toEqual([
    'Max restarts 20; from its next restart; kept in .ate/config.local.json', 20, true,
  ])
})

// Slice C (`PUB P17 C: the local settings' left-out row keeps the rows that write that file`): the work would change a
// file it had not copied.
test("PUB P17: C a changed local settings row takes out with it the rows that write that file, a plugin's off, an exclude and a local key, and the rest are kept", () => {
  const row = (kind: SetupRow['kind'], what: string, action: SetupRow['action'], more: Partial<SetupRow> = {}): SetupRow =>
    ({ kind, what, action, reason: 'a reason', sha256: `sha-${what}`, ...more })
  const rows = [
    row('file', 'CLAUDE.md', 'rewrite', { path: 'CLAUDE.md' }),
    row('plugin', '.claude/settings.json: enabledPlugins.other@market', 'off'),
    row('file', '.claude/rules/old.md', 'exclude', { path: '.claude/rules/old.md' }),
    row('key', `${LOCAL_FILE}: hooks.Stop`, 'rewrite', { file: LOCAL_FILE }),
    row('key', '.claude/settings.json: hooks.Stop', 'rewrite', { file: '.claude/settings.json' }),
    row('local', LOCAL_FILE, '(created)'),
  ]
  const localChanged = rows.map(each => (each.kind === 'local' ? 'changed since the scan' : each.sha256))
  expect(unchangedRows(rows, localChanged)).toEqual({ kept: [rows[0], rows[4]], left: [1, 2, 3, 5].map(at => rows[at]?.what) })
  // With the local row unchanged, a changed rule file leaves alone.
  const fileChanged = rows.map(each => (each.what === 'CLAUDE.md' ? 'changed since the scan' : each.sha256))
  expect(unchangedRows(rows, fileChanged)).toEqual({ kept: rows.slice(1), left: ['CLAUDE.md'] })
})

// Slice C (`PUB P17 C: a left-out .gitignore row still has its file written`).
test('PUB P17: C the clean writes .gitignore only under its row: with its row left out, the file stays as it stands', () => {
  const ignore: SetupRow = { kind: 'gitignore', what: '.gitignore', action: 'rewrite', reason: 'a reason', sha256: 'sha-ignore', path: '.gitignore' }
  const steps = (rows: SetupRow[]) => cleanPlan(rows, { '.gitignore': 'node_modules\n' }, ROOT).filter(step => step.step === 'gitignore').map(step => step.created)
  expect([steps([]), steps([ignore])]).toEqual([[], [false]])
})

// Slice F (`PUB P17 F: the settings' hover help names the typed arm`): the typed arm is gone outside the kit (DECISIONS 710 (D)).
test("PUB P17: F the settings' hover help says a word given to /ate run wins over both files for that run, and names no typed arm", () => {
  const schema = configSchema(15)
  const description = String((JSON.parse(schema) as { description?: unknown }).description)
  expect([description.includes('A word given to /ate run wins over both, for that run.'), schema.includes('/ate arm')]).toEqual([true, false])
})
