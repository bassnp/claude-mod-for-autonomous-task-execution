// Phase 18, fix turn B (DECISIONS 486, 378): the review's findings in ATE's hooks (`evidence/phase-18-review.md`), each
// by the lens's id: C-3-6, the pause's mark at a full messages file; C-3-2, the planning skills started by the Skill tool.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, PRESENT, turn, filesB, block, armA, ateA, callAA, loopB, linesA, bandC, bandRows } from './kit'

const PLAN_B = `${ROOT}/TODO_RUN.md`
const MESSAGES_B = `${ROOT}/.ate/OPERATOR_MESSAGES.md`
const RESUMED_B = 'resumed: the halt is lifted, and the run goes on'
const replyB = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })
  await w.clock.settle()
}
const pausedB = async ($: Engine, on: Parameters<typeof world>[0], more: Record<string, string> = {}) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), ...more })
  await armA($, w)
  await replyB($, w, 'I also want a --lines option; plan it.')
  expect((await callAA($, { action: 'pause', words: 'I also want a --lines option; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  return w
}
const changePlanB = (w: ReturnType<typeof world>) => { w.files[PLAN_B] = `${String(w.files[PLAN_B])}\n### Phase 2: Lines\n- Slice type: vertical\n` }

// ---- C-3-6: the operator's reply at a pause is the mark, whether or not the messages file takes it ----

test("PUB P18: b the operator's yes at a pause moves the plan's mark though the messages file is at its cap, the box says once that messages are no longer saved, and the resume is taken", async ($, on) => {
  const w = await pausedB($, on)
  w.files[MESSAGES_B] = `${String(w.files[MESSAGES_B])}${'x'.repeat(512_000)}`
  const full = String(w.files[MESSAGES_B])
  changePlanB(w)
  const ui = await bandC($, 30)
  const mark = loopB(w).planMark
  await replyB($, w, 'Yes, the updated plan is right: go on.')
  const said = bandRows(await ui.drawn()).filter(row => row.includes('no longer saved')).length
  const moved = loopB(w).planMark !== mark
  await w.clock.advance(61_000)
  await replyB($, w, 'And keep the old flag working.')
  const again = bandRows(await ui.drawn()).filter(row => row.includes('no longer saved')).length
  const taken = await callAA($, { action: 'resume', words: 'Yes, the updated plan is right: go on.' })
  expect([said, moved, again, w.files[MESSAGES_B] === full, taken]).toEqual([1, true, 0, true, RESUMED_B])
})

// ---- C-3-2: a planning or refine skill started by the Skill tool while a run goes here ----

const SKILL_REFUSED_B = (verb: 'plan' | 'refine-plan') =>
  `**ATE · ${verb} refused**\n\na run is going here, and a ${verb === 'plan' ? 'planning' : 'refining'} turn ends without a banner, which would halt it. ` +
  `Pause the run first, then ${verb === 'plan' ? 'plan' : 'refine'}: the operator asks the session to pause it, or the session pauses it with ATE's tool's ` +
  'pause where the change is too large to make while the run goes; planning and refine work while the run is paused. Nothing changed.'
const skillB = async ($: Engine, skill: string) =>
  (await $.tool.call({ tool: 'Skill', tool_use_id: 'sk1', skill } as never)) as { result?: unknown; deny?: unknown }

test('PUB P18: b a Skill-tool start of the planning or the refine skill while a run is armed and going here is refused in the typed command\'s words, and the run goes on', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const plan = await skillB($, 'ate:ate-plan')
  const refine = await skillB($, 'ate:ate-refine-plan')
  const typed = (await ateA($, 'plan a --lines option')).text
  const other = await skillB($, 'ate:ate-phase')
  expect([plan.deny, refine.deny, typed, other.deny, loopB(w).armed, loopB(w).halted]).toEqual(
    [SKILL_REFUSED_B('plan'), SKILL_REFUSED_B('refine-plan'), SKILL_REFUSED_B('plan'), undefined, true, null])
})

test('PUB P18: b while the run is paused, planning and refine go on: the typed /ate plan and /ate refine-plan start their skills, and a Skill-tool start of either is not refused', async ($, on) => {
  const w = await pausedB($, on)
  const plan = await skillB($, 'ate:ate-plan')
  const refine = await skillB($, 'ate:ate-refine-plan')
  const typed = String((await ateA($, 'plan a --lines option')).text)
  const typedRefine = String((await ateA($, 'refine-plan RUN')).text)
  expect([plan.deny, refine.deny, typed.startsWith('**ATE · plan started**'), typedRefine.startsWith('**ATE · refine started**'), loopB(w).haltBy]).toEqual(
    [undefined, undefined, true, true, 'pause'])
})

// ---- A-2-1 and A-2-2: setup's backup stays out of git after an undo; a refused setup leaves ATE off ----

// loop-9's project (slice C): one commit, a clean tree, the operator's identity, a stale rule, settings with a hook and
// another plugin, no `.gitignore`; git's add and commit answer.
const T_B = '2026-10-01T12-00-00Z'
const ADDON_B = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const jsonB = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const SETTINGS_B = { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo start' }] }] }, enabledPlugins: { 'fixture@fixture-market': true } }
const LOCAL_B = { enabledPlugins: { 'ate@autonomous-task-execution': true } }
const ARCHIVE_IGNORE_B = `${ROOT}/.pre-ate-archive/.gitignore`
const OFF_B = `${ROOT}/.ate/off`
const ateB = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const setupDoneB = async ($: Engine, on: On) => {
  on('ui.log', () => ({ value: undefined }))
  const w = world(on, {
    [`${ROOT}/CLAUDE.md`]: '# Rules\nNever stop.\nkeep this\n', [`${ROOT}/.claude/settings.json`]: jsonB(SETTINGS_B), [`${ROOT}/.claude/settings.local.json`]: jsonB(LOCAL_B),
    [`${ADDON_B}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n',
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: JSON.parse(jsonB(SETTINGS_B)) as Record<string, unknown>, local: JSON.parse(jsonB(LOCAL_B)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: '.claude/settings.json\0CLAUDE.md\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  await $.session.start(START)
  await ateB($, 'setup')
  await w.clock.settle()
  await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'c1', draft: T_B, rows: [{ path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }] } as never)
  await w.clock.settle()
  // The undo's own backup takes the second it is made in as its id, so it comes a second or more after setup's.
  await w.clock.advance(5_000)
  return w
}
const EVENTS_UNIGNORED_B = ".gitignore is back without ATE's lines, so git no longer ignores ATE's event logs, ate.events*.jsonl: delete them, or ignore them by hand."

test("PUB P18: b setup's backup folder keeps itself out of git with its own .gitignore, written at setup and at an undo where it is missing, and the undo's reply says git no longer ignores the event log", async ($, on) => {
  const w = await setupDoneB($, on)
  const atSetup = w.files[ARCHIVE_IGNORE_B]
  // A setup made before this rule has none: the undo writes it.
  delete w.files[ARCHIVE_IGNORE_B]
  const said = String((await ateB($, 'setup undo')).text)
  expect([atSetup, w.files[ARCHIVE_IGNORE_B], w.files[`${ROOT}/.gitignore`], said.startsWith('**ATE · setup undone**'), said.includes(EVENTS_UNIGNORED_B)])
    .toEqual(['*\n', '*\n', undefined, true, true])
})

test('PUB P18: b a /ate setup refused after an undo leaves the off mark standing: ATE stays off, as its "Nothing changed." says', async ($, on) => {
  const w = await setupDoneB($, on)
  await ateB($, 'setup undo')
  w.ctl.git['config user.email'] = { exitCode: 1 }
  const said = String((await ateB($, 'setup')).text)
  const status = String((await ateB($, 'status')).text)
  expect([said, w.files[OFF_B] !== undefined, status]).toEqual([
    '**ATE · setup refused**\n\ngit has no user.name or user.email here; set them, then /ate setup. Nothing changed.', true,
    'ATE is off in this project, since /ate setup undo; /ate setup sets it up again.'])
})

// ---- A-2-3: the plan page's status block says where the run stands, at a pause, a halt, a clear and a stop ----

const PAGE_B = `${ROOT}/todo-ops/RUN/plan.html`
const PAGE_TEXT_B = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const headB = (w: ReturnType<typeof world>) => /As of <span class="date">[^<]*<\/span>: ([^<]*)<\/p>/.exec(String(w.files[PAGE_B]))?.[1] ?? 'no block'

test("PUB P18: b the plan page's status block leads with the run's own state: paused, halted and waiting, going again after a clear, and stopped", async ($, on) => {
  const w = await pausedB($, on, { [PAGE_B]: PAGE_TEXT_B })
  const paused = headB(w)
  await callAA($, { action: 'resume', words: 'I also want a --lines option; plan it.' })
  await w.clock.settle()
  const going = headB(w)
  await $.turn.complete(turn('Working on it.'))
  await w.clock.settle()
  const halted = headB(w)
  await callAA($, { action: 'stop', words: 'Stop the run.' })
  await w.clock.settle()
  expect([paused, going, halted, headB(w), linesA(w, 'page-skipped').length]).toEqual([
    'The run is paused. 0 of 2 phases done. Phase 0 is in hand.', '0 of 2 phases done. Phase 0 is in hand.',
    'The run is halted and waits for you. 0 of 2 phases done. Phase 0 is in hand.', 'The run is stopped. 0 of 2 phases done. Phase 0 is in hand.', 0])
})

// ---- B-3-1: `page: stale` only where the block's rows changed, not its "As of" minute alone ----

test("PUB P18: b a builder's spawn a minute after the block's last write, no mark changed, leaves the plan page as it was, so nothing marks it stale", async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_B]: PAGE_TEXT_B })
  await armA($, w)
  const page = String(w.files[PAGE_B])
  await w.clock.advance(61_000)
  await $.tool.call({ tool: 'Agent', tool_use_id: 'ag1', subagent_type: 'general-purpose', prompt: 'Build phase 0.' } as never)
  await w.clock.settle()
  expect([headB(w), w.files[PAGE_B] === page, linesA(w, 'builder-spawn').length]).toEqual(['0 of 2 phases done. Phase 0 is in hand.', true, 1])
})
