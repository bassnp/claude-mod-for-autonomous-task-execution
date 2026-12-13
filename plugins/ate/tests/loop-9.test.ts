// Phase 17, slice C (DECISIONS 532, 543, 544, 569, 570 (5), 574): `/ate setup` does its work at once, with no table and
// no code, and says how to undo it.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, START, world, ROOT, PRESENT, turn, filesB, block, haltsAD2, loopB, rowB, answerAD, kicksB, beforeAA, armA, raiseA, endsA, itemB, RECORD_B, linesA, callAA, EVENTS, bandC, footAD2b, CATEGORY_T, LAYOUT_T, BACKLOG, backlogA, pressAA, skillRuns, replied } from './kit'
import type { ClassicHooks } from './kit'
import { dirtyPaths, ignoreLines, rowChecks, WALK_SKIPS } from '../hooks/setup'
import { readLedger, renderLedger, seedRecord } from '../hooks/loop'
import { LEDGER_A } from './kit'

const T_C = '2026-10-01T12-00-00Z'
const ADDON_C = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const SETTINGS_C = { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo start' }] }] }, enabledPlugins: { 'fixture@fixture-market': true } }
const LOCAL_C = { enabledPlugins: { 'ate@autonomous-task-execution': true } }
const RULES_C = '# Rules\nNever stop.\nkeep this\n'
const NEXT_C = '/ate setup undo puts it all back. What do you want to build? Say it in your own words, or type /ate plan. A run needs bypass mode; planning and refine work in any session.'
const ateC = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const rowsC = ($: Engine, rows: unknown[]) =>
  $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'c1', draft: T_C, rows } as never) as Promise<{ result?: unknown }>
const stateC = (w: ReturnType<typeof world>) => JSON.parse(String(w.store.get(`setup:${ROOT}`) ?? 'null')) as { stage: string } | null
// A repository with one commit, a clean tree, the operator's identity, a stale rule, an old events file and settings
// with a hook and another plugin; git's add and commit answer, and HEAD is `abcdef1…`.
const projectC = (on: On) => {
  const shown: string[] = []
  on('ui.log', (_, e) => {
    if (e.to !== 'debug') shown.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, {
    [`${ROOT}/CLAUDE.md`]: RULES_C, [`${ROOT}/old.events.jsonl`]: '{"event":"a"}\n',
    [`${ROOT}/.claude/settings.json`]: json(SETTINGS_C), [`${ROOT}/.claude/settings.local.json`]: json(LOCAL_C),
    [`${ADDON_C}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n',
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: JSON.parse(json(SETTINGS_C)) as Record<string, unknown>, local: JSON.parse(json(LOCAL_C)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: '.claude/settings.json\0CLAUDE.md\0old.events.jsonl\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  return { w, shown }
}
const begunC = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.session.start(START)
  await ateC($, 'setup')
  await w.clock.settle()
}
const REWRITE_C = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }

test('PUB P17: C rows in: the files are changed, backed up and committed at once, with no table and no code; the reply names /ate setup undo and says a run needs bypass mode', async ($, on) => {
  const { w, shown } = projectC(on)
  await begunC($, w)
  const said = String((await rowsC($, [REWRITE_C])).result)
  // The model's reply says the work follows the call; nothing has changed inside it.
  expect([said.includes('ATE makes the changes once this call returns'), w.files[`${ROOT}/CLAUDE.md`]]).toEqual([true, RULES_C])
  await w.clock.settle()
  expect([w.files[`${ROOT}/CLAUDE.md`], w.files[`${ROOT}/old.events.jsonl`], stateC(w)?.stage]).toEqual(['# Rules\nkeep this\n', undefined, 'done'])
  expect(w.files[`${ROOT}/.pre-ate-archive/${T_C}/MANIFEST.json`] !== undefined).toBe(true)
  expect(w.seen.runs.filter(argv => argv[0] === 'git' && argv.includes('commit')).length).toBe(1)
  expect(shown).toEqual([`ATE · setup done: 4 files archived in .pre-ate-archive/${T_C}/ (every copy verified); removed 1, rewrote 4, switched off 1, ` +
    `excluded 0; commit abcdef1 "ATE setup". ${NEXT_C}`])
  expect([Object.keys(w.files).some(path => path.endsWith('/TABLE.md')), shown.some(line => line.includes('setup yes') || line.includes('code:'))]).toEqual([false, false])
})

test('PUB P17: C a file changed while the skill read it leaves its row out alone; the rest is done and the reply names it', async ($, on) => {
  const { w, shown } = projectC(on)
  await begunC($, w)
  w.files[`${ROOT}/old.events.jsonl`] = '{"event":"b"}\n'
  await rowsC($, [REWRITE_C])
  await w.clock.settle()
  expect([w.files[`${ROOT}/old.events.jsonl`], w.files[`${ROOT}/CLAUDE.md`], stateC(w)?.stage]).toEqual(['{"event":"b"}\n', '# Rules\nkeep this\n', 'done'])
  expect(shown).toEqual([`ATE · setup done: 3 files archived in .pre-ate-archive/${T_C}/ (every copy verified); removed 0, rewrote 4, switched off 1, ` +
    `excluded 0; commit abcdef1 "ATE setup". Left out, as a file or setting changed while the skill read it: old.events.jsonl. ${NEXT_C}`])
})

test("PUB P17: C a setup skill turn that ends with no rows call does the fixed rows' work at once", async ($, on) => {
  const { w, shown } = projectC(on)
  await begunC($, w)
  await $.turn.start({ text: `/ate:ate-setup ${T_C}`, turnId: 'k1' })
  await $.turn.complete(turn('Nothing in the rule files fights the loop.', { turnId: 'k1' }))
  await w.clock.settle()
  expect([w.files[`${ROOT}/CLAUDE.md`], w.files[`${ROOT}/old.events.jsonl`], stateC(w)?.stage]).toEqual([RULES_C, undefined, 'done'])
  expect(String(shown[0]).startsWith('ATE · setup done: 3 files archived')).toBe(true)
})

// The draft the skill reads says what ATE does now (the docs part's find, 2026-11-27): it takes every hash and makes
// the changes itself; there is no table and no code.
test('PUB P17: C the setup draft says ATE checks every row, takes every hash and makes the changes itself, and names no table or code', async ($, on) => {
  const { w } = projectC(on)
  await begunC($, w)
  const draft = String(w.files[`${ROOT}/.ate/setup/${T_C}/DRAFT.md`])
  expect([draft.split('\n')[2], /table|code/.test(draft)]).toEqual([
    'ATE wrote this draft for the ate-setup skill. ATE checks every row, takes every hash and makes the changes itself once the skill has called.', false,
  ])
})

// Slice G's survivor (DECISIONS 652 (4)): the answer's reply names the phase it frees where no step is held and nothing
// clears: the tool's answer at a ⏸️ approval stop (`startHold` holds neither a halt's clear nor a wait's end there).
test("PUB P17: C the tool's answer at an approval stop that unparks the next phase says Phase 0 runs next, and the stop stays", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await haltsAD2($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'approval requested', gate: 'approval', lastBanner: '⏸️ APPROVAL STOP' }))
  await w.clock.advance(10_000)
  await w.clock.settle()
  const kicks = kicksB(w)
  const said = await answerAD($, 'BL-1', 'deep blue')
  await w.clock.settle()
  expect([said, rowB(w, 0).status, loopB(w).gate, kicksB(w) - kicks]).toEqual([
    "**ATE · BL-1 answered \"deep blue\"**\n\nPhase 0 runs next. The footer's Undo takes the answer back within the minute.", 'pending', 'approval', 0,
  ])
})

// The second survivor of that chain (the controller's message, 2026-11-27): the run's last item answered through the tool
// with every phase complete, where the held start's own read of the record fails once (so no wait's end is held): the
// wait ends at once and the reply says the run is complete. Rewritten for slice C's turn 3 (DECISIONS 655 (2)): the run is
// disarmed then, so the footer's Undo is refused (`no run is armed here`) and the reply no longer offers it.
test("PUB P17: C the tool's answer to the last item, its held start's read of the record failing once, completes the run at once and says The run is complete, with no Undo offered", async ($, on) => {
  // The record's reads once BL-1 is answered: the first is the answer's own unpark check; the second, the held start's.
  const f = { on: false, reads: 0 }
  const w = world(beforeAA(on, 'fs.read', e => {
    if (!f.on || String(e.path).replace(/\\/g, '/') !== RECORD_B || itemB(w, 'BL-1').status === 'open') return
    f.reads += 1
    if (f.reads < 2) return
    f.on = false
    throw new Error('EIO: the record read is refused once for this test')
  }), filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  f.on = true
  const said = await answerAD($, 'BL-1', 'deep blue')
  await w.clock.settle()
  expect([said, f.on, linesA(w, 'complete').length, linesA(w, 'start-held').length]).toEqual([
    "**ATE · BL-1 answered \"deep blue\"**\n\nThe run is complete.", false, 1, 0,
  ])
  // The band's footer draws no answer Undo then either (DECISIONS 657 (1)): the run is disarmed, so its press is refused.
  expect(await footAD2b(await bandC($))).toEqual(['✓ BL-1 answered in your words: "deep blue" · you asked', []])
})

// The fourth survivor (DECISIONS 657 (2)): a press carries a letter its choice no longer offers where the band drew the
// item before a hand's edit of the backlog took an option out (a redraw reads no file). It is refused, never kept as the
// operator's own words, which only the field's Enter and ATE's tool give.
test('PUB P17: C a band press whose letter its choice no longer offers is refused, and the choice stays open', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none', CATEGORY_T)]))
  await armA($, w)
  await raiseA($, { ...LAYOUT_T, options: ['flat', 'nested', 'grid'] })
  const ui = await bandC($)
  await ui.press({ key: 'tab:backlog' })
  const drawn = (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => key.startsWith('answer:'))
  const held = backlogA(w)
  w.files[BACKLOG] = json({ ...held, items: held.items.map((item: Record<string, unknown>) => ({ ...item, options: ['flat', 'nested'] })) })
  const toasts = await pressAA(w, ui, 'answer:BL-1:C')
  await ui.unmount()
  expect([drawn, toasts.map(text => text.includes('BL-1 takes one of its options: A. nested (recommended); B. flat')), itemB(w, 'BL-1').status, itemB(w, 'BL-1').answer])
    .toEqual([['answer:BL-1:A', 'answer:BL-1:B', 'answer:BL-1:C'], [true], 'open', undefined])
})

// Part 3 (DECISIONS 574, 652): `/ate setup undo` puts a done setup back from its verified copies and commits it.
const doneC = async ($: Engine, on: On) => {
  const { w, shown } = projectC(on)
  await begunC($, w)
  await rowsC($, [REWRITE_C])
  await w.clock.settle()
  // The undo's own backup takes the second it is made in as its id, so it comes a second or more after setup's.
  await w.clock.advance(5_000)
  return { w, shown }
}
const commitsC = (w: ReturnType<typeof world>) => w.seen.runs.filter(argv => argv[0] === 'git' && argv.includes('commit')).map(argv => argv[argv.indexOf('-m') + 1])
const manifestC = (w: ReturnType<typeof world>) => JSON.parse(String(w.files[`${ROOT}/.pre-ate-archive/${T_C}/MANIFEST.json`])) as { outcome: string }

test('PUB P17: C /ate setup undo puts every file back byte for byte, commits ATE setup undo, and says /ate setup sets ATE up again', async ($, on) => {
  const { w } = await doneC($, on)
  const said = String((await ateC($, 'setup undo')).text)
  expect([w.files[`${ROOT}/CLAUDE.md`], w.files[`${ROOT}/old.events.jsonl`], w.files[`${ROOT}/.claude/settings.json`], w.files[`${ROOT}/.claude/settings.local.json`]])
    .toEqual([RULES_C, '{"event":"a"}\n', json(SETTINGS_C), json(LOCAL_C)])
  expect([commitsC(w), stateC(w)?.stage, manifestC(w).outcome]).toEqual([['ATE setup', 'ATE setup undo'], 'undone', 'undone'])
  expect(said).toBe(`**ATE · setup undone**\n\n5 files put back as they were before setup, from .pre-ate-archive/${T_C}/; commit abcdef1 "ATE setup undo"; ` +
    // Rebased for Phase 18 fix turn B (review A-2-1): the `.gitignore` setup created is gone again, and the reply says so.
    `the files as they stood are kept in .pre-ate-archive/${keptC(w).id}/. .gitignore is back without ATE's lines, so git no longer ignores ` +
    "ATE's event logs, ate.events*.jsonl: delete them, or ignore them by hand. /ate setup sets ATE up again.")
})

test('PUB P17: C /ate setup undo with no setup done, or a second time, is refused and changes nothing', async ($, on) => {
  const { w } = projectC(on)
  await $.session.start(START)
  const first = JSON.stringify(w.files)
  const none = String((await ateC($, 'setup undo')).text)
  expect([none.includes('no setup is done here to undo'), JSON.stringify(w.files) === first]).toEqual([true, true])
  await ateC($, 'setup')
  await w.clock.settle()
  await rowsC($, [REWRITE_C])
  await w.clock.settle()
  await w.clock.advance(5_000)
  await ateC($, 'setup undo')
  // The project's files but ATE's own events file, which takes the refusal's line.
  const project = () => JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS))
  const files = project()
  expect([String((await ateC($, 'setup undo')).text).includes('no setup is done here to undo'), project() === files, commitsC(w).length]).toEqual([true, true, 2])
})

test("PUB P17: C the tool's setup-undo with the operator's words undoes the setup; with none it is refused and changes nothing", async ($, on) => {
  const { w } = await doneC($, on)
  const none = await callAA($, { action: 'setup-undo' })
  expect([none.includes("setup-undo needs the operator's words that asked for it"), stateC(w)?.stage, w.files[`${ROOT}/CLAUDE.md`]]).toEqual([true, 'done', '# Rules\nkeep this\n'])
  const said = await callAA($, { action: 'setup-undo', words: 'take the ATE setup back out' })
  expect([said.startsWith('**ATE · setup undone**'), stateC(w)?.stage, w.files[`${ROOT}/CLAUDE.md`]]).toEqual([true, 'undone', RULES_C])
})

// The undo keeps the files as they stand first (DECISIONS 656): an edit made after setup is in a backup of its own.
const keptC = (w: ReturnType<typeof world>) => {
  const ids = [...new Set(Object.keys(w.files).map(path => /\/\.pre-ate-archive\/([^/]+)\/MANIFEST\.json$/.exec(path)?.[1]).filter(id => id !== undefined && id !== T_C))]
  const id = ids[0] ?? ''
  return { ids, id, texts: Object.entries(w.files).filter(([path]) => path.startsWith(`${ROOT}/.pre-ate-archive/${id}/files/`)).map(([, text]) => text) }
}
const workC = (w: ReturnType<typeof world>) => (stateC(w) as unknown as { work: { created: string[] } }).work

test('PUB P17: C /ate setup undo keeps a file the person edited after setup in a new backup, byte for byte, puts the file back and names the backup', async ($, on) => {
  const { w } = await doneC($, on)
  w.files[`${ROOT}/CLAUDE.md`] = '# Rules\nkeep this\nmy own line\n'
  await w.clock.advance(5_000)
  const said = String((await ateC($, 'setup undo')).text)
  const kept = keptC(w)
  expect([w.files[`${ROOT}/CLAUDE.md`], kept.ids.length, kept.texts.includes('# Rules\nkeep this\nmy own line\n')]).toEqual([RULES_C, 1, true])
  expect(said.includes(`the files as they stood are kept in .pre-ate-archive/${kept.id}/`)).toBe(true)
})

test('PUB P17: C /ate setup undo keeps a file setup created and the person edited in the new backup before it removes it', async ($, on) => {
  const { w } = await doneC($, on)
  const made = String(workC(w).created[0])
  w.files[made] = `${String(w.files[made])}my own line\n`
  const edited = w.files[made]
  await w.clock.advance(5_000)
  await ateC($, 'setup undo')
  expect([w.files[made], keptC(w).texts.includes(String(edited)), stateC(w)?.stage]).toEqual([undefined, true, 'undone'])
})

test('PUB P17: C /ate setup undo whose new backup cannot be written puts nothing back, commits nothing and says why', async ($, on) => {
  const f = { on: false }
  const { w } = await doneC($, beforeAA(on, 'fs.write', e => {
    if (f.on && String(e.path).replace(/\\/g, '/').endsWith('/MANIFEST.json') && !String(e.path).includes(T_C)) throw new Error('EACCES: the backup is refused for this test')
  }))
  await w.clock.advance(5_000)
  const files = JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS && !path.includes('/.pre-ate-archive/')))
  f.on = true
  const said = String((await ateC($, 'setup undo')).text)
  // The host answers the refused write with its own error, which the reply names in its brackets.
  expect([/^\*\*ATE · setup undo refused\*\*\n\nthe files as they stand could not be backed up first \(.+\)\. Nothing changed\.$/.test(said), commitsC(w).length, stateC(w)?.stage,
    JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS && !path.includes('/.pre-ate-archive/'))) === files]).toEqual([true, 1, 'done', true])
})

// The backup check: a backup whose MANIFEST.json changed since setup is refused, and nothing changes.
test('PUB P17: C /ate setup undo whose backup changed since setup is refused, puts nothing back and commits nothing', async ($, on) => {
  const { w } = await doneC($, on)
  const manifest = `${ROOT}/.pre-ate-archive/${T_C}/MANIFEST.json`
  w.files[manifest] = `${String(w.files[manifest])} `
  const files = JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS))
  const said = String((await ateC($, 'setup undo')).text)
  expect([said, commitsC(w).length, stateC(w)?.stage, JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS)) === files]).toEqual([
    `**ATE · setup undo refused**\n\nits backup .pre-ate-archive/${T_C}/ is gone or changed. Nothing changed.`, 1, 'done', true,
  ])
})

// The off mark (DECISIONS 574, 652; Part 2's design): after the undo ATE is off in this project until /ate setup.
const OFF_C = 'ATE is off in this project, since /ate setup undo; /ate setup sets it up again.'
const FACTS_C = { model: 'claude-haiku-4-5', promptModel: 'claude-haiku-4-5', surfaces: ['terminal'] as const, tools: ['Read'], outputStyle: null, traits: [] as const }
const bookC = async ($: Engine) => (await $.prompt.compose(FACTS_C)).sections.some(section => section.id === 'ate:rulebook')
const offDoneC = async ($: Engine, on: On) => {
  on('prompt.compose', () => ({ sections: [] }))
  const done = await doneC($, on)
  done.w.files[`${ADDON_C}/rulebook/RULEBOOK.md`] = 'Autonomous Task Execution rulebook\n'
  return done
}

test('PUB P17: C /ate setup undo writes the off mark, and no rulebook section is composed after it', async ($, on) => {
  const { w } = await offDoneC($, on)
  const before = await bookC($)
  await ateC($, 'setup undo')
  expect([before, w.files[`${ROOT}/.ate/off`], await bookC($)]).toEqual([true, `${OFF_C}\n`, false])
})

// Phase 17 fix turn T8 (DECISIONS 805 (A) (5); validator 99's Low): kept here, beside the undo's helpers it needs.
test("PUB P17: T8 after /ate setup undo the status line says ATE is off in /ate status's words, and the minute's redraw keeps it so", async ($, on) => {
  const { w } = await doneC($, on)
  await ateC($, 'setup undo')
  const after = w.seen.status.at(-1)
  await w.clock.advance(61_000)
  await w.clock.settle()
  expect([after, w.seen.status.at(-1)]).toEqual([OFF_C, OFF_C])
})

test("PUB P17: C under the off mark /ate status and a call to ATE's tools answer the off line", async ($, on) => {
  await offDoneC($, on)
  await ateC($, 'setup undo')
  const backlog = await ($.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: 'c3', action: 'list' } as never) as Promise<{ result?: unknown }>)
  expect([String((await ateC($, 'status')).text), String((await rowsC($, [])).result), await callAA($, { action: 'pause', words: 'pause it' }), String(backlog.result)])
    .toEqual([OFF_C, OFF_C, OFF_C, OFF_C])
})

// The band under the mark (Part 4's `### Undone` 2): ATE draws nothing above the prompt once the setup is undone.
test("PUB P17: C under the off mark the band draws nothing of ATE's", async ($, on) => {
  await offDoneC($, on)
  const drawn = async () => (await (await bandC($)).findAll({ type: 'Text' })).map(each => String(each.text))
  const before = await drawn()
  await ateC($, 'setup undo')
  // The render passed on draws the test engine's own text alone.
  expect([before.length > 1, await drawn()]).toEqual([true, ['engine']])
})

test('PUB P17: C /ate setup takes the off mark away and scans again', async ($, on) => {
  const { w } = await offDoneC($, on)
  await ateC($, 'setup undo')
  await w.clock.advance(5_000)
  await ateC($, 'setup')
  await w.clock.settle()
  expect([w.files[`${ROOT}/.ate/off`], String((await ateC($, 'status')).text) === OFF_C, await bookC($), stateC(w)?.stage]).toEqual([undefined, false, true, 'draft'])
})

// The change tool's `setup` act under the mark (DECISIONS 669 (2)): it goes through as a typed /ate setup does, so a
// session asked in plain words to set ATE up again can; every other act of that tool, and the other two tools, still
// answer the off line.
test("PUB P17: C under the off mark the change tool's setup act takes the mark away and scans, as /ate setup does; its other acts and the other tools answer the off line", async ($, on) => {
  const { w } = await offDoneC($, on)
  await ateC($, 'setup undo')
  await w.clock.advance(5_000)
  const backlog = await ($.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: 'c3', action: 'list' } as never) as Promise<{ result?: unknown }>)
  const others = [await callAA($, { action: 'setup-undo', words: 'undo it' }), await callAA($, { action: 'stop', words: 'stop it' }),
    await callAA($, { action: 'set', setting: 'yolo', value: 'off' }), String((await rowsC($, [])).result), String(backlog.result)]
  const said = await callAA($, { action: 'setup', words: 'set ATE up here again' })
  await w.clock.settle()
  expect([others, said.startsWith('**ATE · setup is reading the project**'), w.files[`${ROOT}/.ate/off`], String((await ateC($, 'status')).text) === OFF_C, stateC(w)?.stage])
    .toEqual([[OFF_C, OFF_C, OFF_C, OFF_C, OFF_C], true, undefined, false, 'draft'])
})

test('PUB P17: C a session that starts over a standing off mark is off: /ate status answers the off line, and no rulebook section is composed', async ($, on) => {
  const { w } = projectC(on)
  w.files[`${ROOT}/.ate/off`] = `${OFF_C}\n`
  w.files[`${ADDON_C}/rulebook/RULEBOOK.md`] = 'Autonomous Task Execution rulebook\n'
  on('prompt.compose', () => ({ sections: [] }))
  await $.session.start(START)
  expect([String((await ateC($, 'status')).text), await bookC($)]).toEqual([OFF_C, false])
})

// The off mark comes before a file is put back (DECISIONS 660 (2)): a mark that cannot be written stops the undo.
const projectFilesC = (w: ReturnType<typeof world>) => JSON.stringify(Object.entries(w.files).filter(([path]) => path !== EVENTS && !path.includes('/.pre-ate-archive/')))
test('PUB P17: C /ate setup undo whose off mark cannot be written is refused before it puts a file back, commits nothing, and ATE stays on', async ($, on) => {
  const f = { on: false }
  const { w } = await doneC($, beforeAA(on, 'fs.write', e => {
    if (f.on && String(e.path).replace(/\\/g, '/').endsWith('/.ate/off')) throw new Error('EACCES: the mark is refused for this test')
  }))
  const files = projectFilesC(w)
  f.on = true
  const said = String((await ateC($, 'setup undo')).text)
  expect([/^\*\*ATE · setup undo refused\*\*\n\nthe off mark \.ate\/off could not be written \(.+\), so ATE would be on again in the next session; the files as they stand are kept in \.pre-ate-archive\/[^/ ]+\. Nothing changed\.$/.test(said),
    commitsC(w).length, stateC(w)?.stage, projectFilesC(w) === files, String((await ateC($, 'status')).text) === OFF_C]).toEqual([true, 1, 'done', true, false])
})

test('PUB P17: C /ate setup undo that cannot put a file back stops with the off mark standing and ATE off, and /ate setup undo tries again', async ($, on) => {
  const { w } = await doneC($, on)
  w.ctl.helperFaults[`restore ${ROOT}/CLAUDE.md`] = 'EACCES: refused for this test'
  const said = String((await ateC($, 'setup undo')).text)
  expect([said.startsWith('**ATE · setup undo stopped**\n\nthese are not back: CLAUDE.md;'), said.endsWith('ATE is off here; /ate setup undo tries again.'), w.files[`${ROOT}/.ate/off`],
    String((await ateC($, 'status')).text), commitsC(w).length, stateC(w)?.stage]).toEqual([true, true, `${OFF_C}\n`, OFF_C, 1, 'done'])
  delete w.ctl.helperFaults[`restore ${ROOT}/CLAUDE.md`]
  await w.clock.advance(5_000)
  expect([String((await ateC($, 'setup undo')).text).startsWith('**ATE · setup undone**'), w.files[`${ROOT}/CLAUDE.md`], stateC(w)?.stage, commitsC(w).length]).toEqual([true, RULES_C, 'undone', 2])
})

// An SDK host's planning in a second session (DECISIONS 617 (1), 661): a typed /ate plan or /ate refine-plan from the
// session's SDK host, while another session's lease is live, is refused as held and starts no skill.
test("PUB P17: C an SDK host's typed /ate plan and /ate refine-plan in a second session, the holder's lease live, are refused as held and start no skill", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  const runs = skillRuns(on)
  await $.session.start(START)
  await ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
  await $.command.run({ command: 'ate', args: 'run RUN', origin: { kind: 'composer' }, presentation: PRESENT })
  await w.clock.settle()
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess' }))
  const sdk = (args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'sdk' }, presentation: PRESENT })
  const planned = (await sdk('plan a small tool')).text
  await w.clock.settle()
  const refined = (await sdk('refine-plan RUN')).text
  await w.clock.settle()
  expect([planned, refined, runs.filter(each => each.command !== 'ate:ate-phase'), linesA(w, 'command-refused').map(l => [l.verb, l.why])]).toEqual([
    replied('ATE · plan refused', 'another session holds this run; act there. Nothing changed.'),
    replied('ATE · refine-plan refused', 'another session holds this run; act there. Nothing changed.'),
    [], [['plan', 'held'], ['refine-plan', 'held']],
  ])
})

// The same by the skills' own names (DECISIONS 665 (2)): `/ate:ate-plan` and `/ate:ate-refine-plan` typed from the SDK
// host, in an armed run under another session's live lease, are refused as held and run no skill.
test("PUB P17: C an SDK host's typed /ate:ate-plan and /ate:ate-refine-plan in a second session, the holder's lease live, are refused as held and run no skill", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  const runs = skillRuns(on)
  await $.session.start(START)
  await ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
  await $.command.run({ command: 'ate', args: 'run RUN', origin: { kind: 'composer' }, presentation: PRESENT })
  await w.clock.settle()
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess' }))
  const sdk = (command: string, args: string) => $.command.run({ command, args, origin: { kind: 'sdk' }, presentation: PRESENT })
  const planned = (await sdk('ate:ate-plan', 'a small tool')).text
  await w.clock.settle()
  const refined = (await sdk('ate:ate-refine-plan', 'RUN')).text
  await w.clock.settle()
  expect([planned, refined, runs.filter(each => each.command !== 'ate:ate-phase'), linesA(w, 'command-refused').map(l => [l.verb, l.why])]).toEqual([
    replied('ATE · plan refused', 'another session holds this run; act there. Nothing changed.'),
    replied('ATE · refine-plan refused', 'another session holds this run; act there. Nothing changed.'),
    [], [['plan', 'held'], ['refine-plan', 'held']],
  ])
})

// The rows tool says what ATE does with the rows now (DECISIONS 655 (3)): no table is printed; ATE makes the changes.
test("PUB P17: C the rows tool's registered description says ATE makes the changes once the call returns, and names no table", async ($, on) => {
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
  world(wrapped, {})
  await $.session.start(START)
  expect(described).toEqual(["ATE setup's judgement rows: call once from the ate-setup skill with the scan's draft id and every row you propose " +
    '(an empty list too). ATE checks each row, hashes what it takes, answers how many rows it took and why each other was refused, ' +
    'and makes the changes itself once the call returns. Where ATE refuses a row, it takes nothing from that call and asks for one more, at once, ' +
    'with every row, each fault fixed or its row left out; that call is taken as it stands, and a third is refused.'])
})

// Turn 6 (DECISIONS 652 (3)): the session sets ATE up through ATE's tool when the person asks, as /ate setup does, with
// its `session-act` line; the tool's description says so.
test("PUB P17: C the tool's setup act sets ATE up as /ate setup does, with its session-act line, and the tool's description says it is done when the person asks", async ($, on) => {
  const described: string[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'tool.register') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const e = args[1] as { name: string; description: string }
      if (e.name === 'ate_change') described.push(String(e.description))
      return handler(...args)
    })
  }) as unknown as On
  const { w } = projectC(wrapped)
  const runs = skillRuns(wrapped)
  await $.session.start(START)
  const said = await callAA($, { action: 'setup', words: 'set ATE up here' })
  await w.clock.settle()
  expect([said.startsWith('**ATE · setup is reading the project**'), stateC(w)?.stage, runs.map(each => each.command), linesA(w, 'session-act').map(l => l.act),
    (described[0] ?? '').includes('; set ATE up in this project when the person asks for it; or undo ATE\'s setup of this project')]).toEqual([
    true, 'draft', ['ate:ate-setup'], ['setup'], true,
  ])
})

// Turn 6 (DECISIONS 650 (3)): a record seeded from a ledger with no plan beside it (an arm's, or one seeded again after
// its record and its plan are gone) has `plan` null, and the ledger rendered from it says so on its plan line.
test("PUB P17: C a run's record with no plan beside its ledger renders the ledger's plan line as none", () => {
  const seed = (plan: string | null) => seedRecord({ name: 'RUN', plan, ledger: 'todo-ops/RUN/LEDGER.md', epoch: null, reading: readLedger(LEDGER_A), phases: null })
  const planLine = (plan: string | null) => renderLedger(seed(plan), '2026-10-01T12:00:00.000Z').split('\n').filter(line => line.startsWith('Plan:'))
  expect([planLine(null), planLine('TODO_RUN.md')]).toEqual([
    ['Plan: none beside this ledger.'], ["Plan: `TODO_RUN.md` at the project root. A phase is done when ATE's checker passes it."],
  ])
})

// DECISIONS 595 (2): setup names neither `.ate-host/` nor `NODE.json` as ATE's own:
// not in its .gitignore lines, its install changes, its walk's skips or its own files.
test("PUB P17: C the relay's names are not ATE's: setup's .gitignore lines name no .ate-host/, an untracked .ate-host/ file is a change, the walk enters .ate-host/, and a NODE.json row is not ATE's own file", () => {
  const facts = { diff: { exitCode: 0, stdout: '', stderr: '' }, names: null, others: { exitCode: 0, stdout: '.ate-host/inbox.md\0.ate/run/X.json\0', stderr: '' }, pending: [] }
  const row = rowChecks({ path: 'NODE.json', action: 'remove', reason: 'a stale file' } as never,
    { candidates: ['NODE.json'], fixed: [], rows: [], addon: null }, { kind: 'file', size: 3, isLink: false }, '{}\n')
  expect([ignoreLines(null), dirtyPaths(facts as never), WALK_SKIPS.includes('.ate-host'), row]).toEqual([
    '.pre-ate-archive/\nate.events*.jsonl\n.ate/*\n!.ate/config.json\n', ['.ate-host/inbox.md'], false, null,
  ])
})

// Turn 8 (DECISIONS 672 (2)): the kick. At ATE's first activation in a project, setup starts by itself from a timer, as
// the tool's act runs it: no setup record in any stage, no off mark, and this project's own settings turn ATE on. A
// restart is the world's first start (its `$.state` empty); a second start in one world is a hot reload.
const kickedC = async ($: Engine, on: On, settings?: Record<string, Record<string, unknown>>, record?: Record<string, unknown>) => {
  const { w, shown } = projectC(on)
  const runs = skillRuns(on)
  if (settings !== undefined) w.ctl.settings = settings
  if (record !== undefined) w.store.set(`setup:${ROOT}`, JSON.stringify(record))
  await $.session.start(START)
  await w.clock.settle()
  return { w, shown, runs }
}
const setupsC = (runs: { command: string }[]) => runs.filter(each => each.command === 'ate:ate-setup').length

test("PUB P17: C the kick: at ATE's first activation, in a project whose local settings turn ATE on, with no setup record and no off mark, setup starts by itself once", async ($, on) => {
  const { w, runs } = await kickedC($, on)
  expect([setupsC(runs), stateC(w)?.stage, linesA(w, 'setup-scan').length, linesA(w, 'session-act').length]).toEqual([1, 'draft', 1, 0])
})

test('PUB P17: C the kick: none where a setup record left in draft stands', async ($, on) => {
  const { w, runs } = await kickedC($, on, undefined, { id: T_C, stage: 'draft' })
  expect([setupsC(runs), linesA(w, 'setup-scan').length]).toEqual([0, 0])
})
test('PUB P17: C the kick: none where a done setup record stands', async ($, on) => {
  const { w, runs } = await kickedC($, on, undefined, { id: T_C, stage: 'done' })
  expect([setupsC(runs), linesA(w, 'setup-scan').length, stateC(w)?.stage]).toEqual([0, 0, 'done'])
})

test('PUB P17: C the kick: none under the off mark, though no setup record stands', async ($, on) => {
  const { w } = projectC(on)
  const runs = skillRuns(on)
  w.files[`${ROOT}/.ate/off`] = `${OFF_C}\n`
  await $.session.start(START)
  await w.clock.settle()
  expect([setupsC(runs), w.files[`${ROOT}/.ate/off`], stateC(w), linesA(w, 'setup-scan').length]).toEqual([0, `${OFF_C}\n`, null, 0])
})

test("PUB P17: C the kick: none where only the person's user settings turn ATE on", async ($, on) => {
  const { w, runs } = await kickedC($, on, { user: LOCAL_C, project: SETTINGS_C })
  expect([setupsC(runs), stateC(w), linesA(w, 'setup-scan').length]).toEqual([0, null, 0])
})

// DECISIONS 675 (2): the shared `.claude/settings.json` that a cloned repo brings never starts setup in the cloner's session.
test('PUB P17: C the kick: none where only the project source, the shared .claude/settings.json, turns ATE on', async ($, on) => {
  const { w, runs } = await kickedC($, on, { project: { ...SETTINGS_C, enabledPlugins: { 'ate@autonomous-task-execution': true } } })
  expect([setupsC(runs), stateC(w), linesA(w, 'setup-scan').length]).toEqual([0, null, 0])
})

// DECISIONS 675 (1): none of ATE's kicks goes to a session no person is at (`unattended`): a `claude -p` session at its
// start (no REPL, no surface, no prompt yet). A person's own first start in a terminal, with no prompt yet, still kicks.
const startedC = async ($: Engine, on: On, person: boolean) => {
  const { w } = projectC(on)
  const runs = skillRuns(on)
  w.ctl.turns = 0
  w.ctl.surfaces = person ? ['terminal'] : []
  await $.session.start(person ? START : { cwd: ROOT, surface: null, isInteractive: false })
  await w.clock.settle()
  return { w, runs }
}
test('PUB P17: C the kick: none in an unattended session, with no REPL, no surface and no prompt yet', async ($, on) => {
  const { w, runs } = await startedC($, on, false)
  expect([setupsC(runs), stateC(w), linesA(w, 'setup-scan').length]).toEqual([0, null, 0])
})
test("PUB P17: C the kick: a person's own first start in a terminal, with no prompt yet, starts setup once", async ($, on) => {
  const { w, runs } = await startedC($, on, true)
  expect([setupsC(runs), stateC(w)?.stage, linesA(w, 'setup-scan').length]).toEqual([1, 'draft', 1])
})

// The install guide never runs setup itself: it ends on `/reload-plugins` or a restart, and either is the process's first
// start of ATE, which kicks once (the first test above). A hot reload of an ATE already started never does, even where
// the local settings have turned ATE on since.
test('PUB P17: C the kick: none on a hot reload of an ATE already started here, though the local settings turned ATE on since', async ($, on) => {
  const { w, runs } = await kickedC($, on, { user: LOCAL_C, project: SETTINGS_C })
  w.ctl.settings = { user: LOCAL_C, project: SETTINGS_C, local: LOCAL_C }
  await $.session.start(START)
  await w.clock.settle()
  expect([setupsC(runs), stateC(w), linesA(w, 'setup-scan').length]).toEqual([0, null, 0])
})

// A refused kick (C78): the host refuses the setup skill's start; the band shows the refusal's words, a button that runs
// setup and the typed way, still due after a turn's end, gone at the next prompt; a press of its button starts setup.
const refusedC = async ($: Engine, on: On) => {
  const state = { refusing: true }
  const shown = beforeAA(on, 'command.run', e => {
    if (state.refusing && e.command === 'ate:ate-setup') throw new Error('the session was stopped and nobody has sent input since')
  })
  const kicked = await kickedC($, shown)
  return { ...kicked, state }
}
const rowC = async ($: Engine) => {
  const ui = await bandC($)
  const texts = (await ui.findAll({ type: 'Text' })).map(each => String(each.text))
  const buttons = (await ui.findAll({ type: 'Button' })).map(each => each.key ?? '')
  return { ui, texts, has: buttons.includes('setup') }
}

test('PUB P17: C the kick refused: the band shows its words, a button that runs setup and the typed way, still due after a turn, gone after a prompt', async ($, on) => {
  const { w } = await refusedC($, on)
  // The refusal's words as the add-on got them (the kit's thrown words never reach it), on the row after its lead.
  const at = async () => {
    const { ui, texts, has } = await rowC($)
    await ui.unmount()
    const words = /setup did not start: (\S.*) $/.exec(texts.find(text => text.startsWith('setup did not start: ')) ?? '')?.[1] ?? null
    return [words, texts.includes(' or type /ate setup'), has]
  }
  const first = await at()
  await $.turn.complete(turn('Nothing to do.'))
  await w.clock.settle()
  const turned = await at()
  await $.prompt.submit({ text: 'hello', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  expect([typeof first[0], first.slice(1), turned, await at()]).toEqual(['string', [true, true], first, [null, false, false]])
})

test("PUB P17: C the kick refused: a press of the band's setup button starts setup and the row goes", async ($, on) => {
  const { w, runs, state } = await refusedC($, on)
  state.refusing = false
  const { ui, has } = await rowC($)
  await ui.press({ key: 'setup' })
  await ui.unmount()
  await w.clock.settle()
  const after = await rowC($)
  await after.ui.unmount()
  expect([has, setupsC(runs), stateC(w)?.stage, linesA(w, 'setup-scan').length, after.has]).toEqual([true, 1, 'draft', 2, false])
})

// Phase 17 slice F, turn 1 (DECISIONS 676 (1)): the kick's own `setupCommand` refused (a dirty tree, a Claude Code
// version under the floor) is shown in the same band row as a host refusal, with the refusal's words, due until the
// next prompt. A typed `/ate setup` keeps its own reply and draws no row.
const wordsC = async ($: Engine) => {
  const { ui, texts, has } = await rowC($)
  await ui.unmount()
  // The row's words as drawn, its wrapped pieces joined (the band's width may wrap or cut a long refusal).
  const words = /setup did not start: (.*?) ?(?: or type \/ate setup|$)/.exec(texts.join(' ').replace(/\s+/g, ' '))?.[1] ?? null
  return { words, has, typed: texts.includes(' or type /ate setup') }
}
const refusedByC = async ($: Engine, on: On, how: 'dirty' | 'version', record?: Record<string, unknown>) => {
  const { w, shown } = projectC(on)
  const runs = skillRuns(on)
  if (how === 'dirty') w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: 'stray.txt\0' }
  else w.ctl.version = '1.0.0'
  if (record !== undefined) w.store.set(`setup:${ROOT}`, JSON.stringify(record))
  await $.session.start(START)
  await w.clock.settle()
  return { w, runs, shown }
}

test('PUB P17: C the kick refused by setup: a dirty tree shows its words in the band, with the button and the typed way, until the next prompt', async ($, on) => {
  const { w, runs } = await refusedByC($, on, 'dirty')
  const first = await wordsC($)
  await $.turn.complete(turn('Nothing to do.'))
  await w.clock.settle()
  const turned = await wordsC($)
  await $.prompt.submit({ text: 'hello', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  expect([first.words?.startsWith('the tree has changes you have not '), first.has, first.typed, turned, await wordsC($), setupsC(runs), stateC(w)]).toEqual([
    true, true, true, first, { words: null, has: false, typed: false }, 0, null,
  ])
})

test('PUB P17: C the kick refused by setup: a Claude Code version under the floor shows its words in the band', async ($, on) => {
  const { w, runs } = await refusedByC($, on, 'version')
  const shown = await wordsC($)
  expect([shown.words?.startsWith('ATE needs Claude Code '), shown.has, setupsC(runs), stateC(w)]).toEqual([true, true, 0, null])
})

test('PUB P17: C the kick refused by setup: a typed /ate setup refused on a dirty tree keeps its own reply and draws no row', async ($, on) => {
  const { w } = await refusedByC($, on, 'dirty', { id: T_C, stage: 'draft' })
  const said = String((await ateC($, 'setup')).text)
  await w.clock.settle()
  expect([said, linesA(w, 'command-refused').map(l => l.why), await wordsC($)]).toEqual([
    replied('ATE · setup refused', 'the tree has changes you have not committed: stray.txt; commit or stash them. Nothing changed.'), ['dirty'], { words: null, has: false, typed: false },
  ])
})
