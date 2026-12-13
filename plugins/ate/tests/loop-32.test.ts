// Phase 18, fix turn V (DECISIONS 486, 852): validator 108's findings on setup: a rows call with a refused row takes
// nothing the first time and asks for one more; the undo's words on `.gitignore` follow the file it leaves; setup's
// closing line in the transcript is plain text, its counts in the singular for one.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, START, world, ROOT, PRESENT, turn } from './kit'

const T_V = '2026-10-01T12-00-00Z'
const ADDON_V = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const jsonV = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const SETTINGS_V = { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo start' }] }] }, enabledPlugins: { 'fixture@fixture-market': true } }
const LOCAL_V = { enabledPlugins: { 'ate@autonomous-task-execution': true } }
const RULES_V = '# Rules\nNever stop.\nkeep this\n'
const CLAUDE_V = `${ROOT}/CLAUDE.md`
const IGNORE_V = `${ROOT}/.gitignore`
const NEXT_V = '/ate setup undo puts it all back. What do you want to build? Say it in your own words, or type /ate plan. A run needs bypass mode; planning and refine work in any session.'
const ateV = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const stateV = (w: ReturnType<typeof world>) => JSON.parse(String(w.store.get(`setup:${ROOT}`) ?? 'null')) as { id: string; stage: string } | null
const rowsV = async ($: Engine, draft: string, rows: unknown[]) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'v1', draft, rows } as never)) as { result?: unknown }).result)
// loop-9's project (slice C): one commit, a clean tree, the operator's identity, a stale rule, settings with a hook and
// another plugin, no `.gitignore` (unless `more` gives one); git's add and commit answer. `shown` holds the transcript lines.
const projectV = (on: On, more: Record<string, string> = {}, settings = true) => {
  const shown: string[] = []
  on('ui.log', (_, e) => {
    if (e.to !== 'debug') shown.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, {
    [CLAUDE_V]: RULES_V, [`${ROOT}/.claude/settings.local.json`]: jsonV(LOCAL_V),
    ...(settings ? { [`${ROOT}/.claude/settings.json`]: jsonV(SETTINGS_V) } : {}),
    [`${ADDON_V}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n', ...more,
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: settings ? JSON.parse(jsonV(SETTINGS_V)) as Record<string, unknown> : {}, local: JSON.parse(jsonV(LOCAL_V)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: '.claude/settings.json\0CLAUDE.md\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  return { w, shown }
}
const begunV = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.session.start(START)
  await ateV($, 'setup')
  await w.clock.settle()
}
const REWRITE_V = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }
const NO_LINES_V = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners' }
const AGAIN_V = (list: string) => `ATE took no rows yet (${list}). Call mcp__ate__ate_setup_rows once more, now, with every row again, each fault fixed or its row left out: ` +
  'ATE takes that call as it stands, a row it refuses stays out, and a third call is refused.'

// ---- Validator 108's finding 1: a refused row does not spend the one call ----

test('PUB P18: v a setup rows call with a refused row takes nothing the first time and asks for one more call; the second is taken as it stands, its refused rows out, and a third is refused', async ($, on) => {
  const { w } = projectV(on)
  await begunV($, w)
  const first = await rowsV($, T_V, [NO_LINES_V])
  await w.clock.settle()
  const held = [stateV(w)?.stage, w.files[CLAUDE_V]]
  const second = await rowsV($, T_V, [REWRITE_V, { path: 'NOTES.md', action: 'remove', reason: 'another loop' }])
  await w.clock.settle()
  const third = await rowsV($, T_V, [REWRITE_V])
  expect([first, held, second.startsWith('ATE took 1 rows (1 refused: NOTES.md: not a candidate of this scan (the draft lists them)); ATE makes the changes once this call returns'),
    stateV(w)?.stage, w.files[CLAUDE_V], third]).toEqual([
    AGAIN_V('1 refused: CLAUDE.md: a rewrite names no line'), ['draft', RULES_V], true,
    'done', '# Rules\nkeep this\n', 'ATE took no rows: the rows of this scan are taken already; end your turn with one line.'])
})

test('PUB P18: v a setup turn that ends after a rows call with a refused row, with no second call, does the fixed rows alone', async ($, on) => {
  const { w } = projectV(on)
  await begunV($, w)
  await $.turn.start({ text: `/ate:ate-setup ${T_V}`, turnId: 'v1' })
  const first = await rowsV($, T_V, [NO_LINES_V])
  await $.turn.complete(turn('ATE took no rows yet.', { turnId: 'v1' }))
  await w.clock.settle()
  expect([first.startsWith('ATE took no rows yet (1 refused: '), stateV(w)?.stage, w.files[CLAUDE_V], w.files[IGNORE_V] !== undefined]).toEqual([true, 'done', RULES_V, true])
})

test("PUB P18: v the rows tool's registered description and the setup draft's call line say a refused row asks for one more call", async ($, on) => {
  const described: string[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'tool.register') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const e = args[1] as { name?: unknown; description?: unknown }
      if (e.name === 'ate_setup_rows') described.push(String(e.description))
      return handler(...args)
    })
  }) as unknown as On
  const { w } = projectV(wrapped)
  await begunV($, w)
  const draft = String(w.files[`${ROOT}/.ate/setup/${T_V}/DRAFT.md`]).split('\n')
  expect([described.map(text => text.includes(' Where ATE refuses a row, it takes nothing from that call and asks for one more, at once, with every row, each fault fixed or its row left out; that call is taken as it stands, and a third is refused.')),
    draft[draft.indexOf('## The call') + 1]]).toEqual([[true],
    `mcp__ate__ate_setup_rows, with every row (even none): {"draft": "${T_V}", "rows": [{"path": "...", "action": "remove", "reason": "..."}]}. Where ATE refuses a row, it takes nothing from that call and asks for one more, at once, with every row, each fault fixed or its row left out; that call is taken as it stands, and a third is refused.`])
})

// ---- Validator 108's finding 2: the undo's words on .gitignore follow the file as it stands ----

const EVENTS_UNIGNORED_V = ".gitignore is back without ATE's lines, so git no longer ignores ATE's event logs, ate.events*.jsonl: delete them, or ignore them by hand."
// Phase 22, V2-A: a .gitignore holding one of ATE's lines is said to hold that one, and that .ate/ is not ignored.
const STILL_IGNORED_V = ".gitignore still holds ate.events*.jsonl of ATE's ignore lines, as it did before this setup, but not .pre-ate-archive/, .ate/*, !.ate/config.json, so git does not ignore .ate/ there (git add -A would commit it); add the missing lines or take the rest out by hand, as they should be."

// Rebased for Phase 18 fix turn Z (review QA-1): after two setups the undo now goes back to before the first, so the
// `.gitignore` put back still holding ATE's lines is one that held them before the setup (an earlier setup's, committed).
test("PUB P18: v the undo puts back a .gitignore that held ATE's lines before setup, and its reply says git still ignores ATE's files instead of saying the lines are gone", async ($, on) => {
  const held = 'node_modules/\nate.events*.jsonl\n'
  const { w } = projectV(on, { [IGNORE_V]: held })
  await begunV($, w)
  await rowsV($, T_V, [REWRITE_V])
  await w.clock.settle()
  const setUp = String(w.files[IGNORE_V])
  await w.clock.advance(5_000)
  const said = String((await ateV($, 'setup undo')).text)
  expect([setUp !== held, said.startsWith('**ATE · setup undone**'), said.includes(EVENTS_UNIGNORED_V), said.includes(STILL_IGNORED_V), w.files[IGNORE_V]])
    .toEqual([true, true, false, true, held])
})

// ---- Validator 107's and 108's Low (DECISIONS 852 (B)): setup's closing line, plain ----

test("PUB P18: v setup's closing line in the transcript is plain text on one line, its header joined by a colon with no bold marks, and one file archived is said as 1 file", async ($, on) => {
  const { w, shown } = projectV(on, {}, false)
  await begunV($, w)
  await rowsV($, T_V, [])
  await w.clock.settle()
  expect(shown).toEqual([`ATE · setup done: 1 file archived in .pre-ate-archive/${T_V}/ (every copy verified); removed 0, rewrote 1, switched off 0, excluded 0; ` +
    `commit abcdef1 "ATE setup". ${NEXT_V}`])
})
