// Phase 22, slice Fb (research/carried-items.md rows L2-6, L2-7, L2-8, C6 (F2, F3), C-4, D-3): the words the operator
// reads, part two. The lost-agent wake has its own compact row (L2-6); the spinner and `/ate status` say try, as the band
// does (L2-7); the band's setup-refused row quotes no command in backticks (L2-8); the undo's `.gitignore` words claim no
// earlier setup (F2); `/ate setup` with nothing to change names a backup only while it is registered (F3); the run's and
// the arm's usage lines name the ranges of `stall=` and `timer=` (C-4); an end kick owed to a turn's end writes its
// `end-kick` line only when it is sent (D-3); the tool's refusals take the one `refusedReply` shape (11). Each test's name carries its item's id after `PUB P22:`, which picks it for
// that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import * as LOOK from '../hooks/look'
import { freshState, lostPrompt, statusLine } from '../hooks/loop'
import { test, world, ROOT, START, PRESENT, filesB, block, ateA, endsA, linesA, loopB, turn, bandC, callAA, RECORD_B } from './kit'

type World = ReturnType<typeof world>
const TOOLS = '\u{1F6E0}\u{FE0F}'
const settleFb = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}

// ---- L2-6: the lost-agent wake's compact row ----

test('PUB P22: L2-6 the wake for an agent that ended while ATE was not loaded is drawn as woke the session: an agent ended', () => {
  expect(LOOK.compactRow(lostPrompt('ab12'))).toBe(`▸ ATE ${TOOLS} woke the session: an agent ended`)
})

// ---- L2-7: one word for the attempt's count ----

test('PUB P22: L2-7 the spinner and /ate status say try, as the band does, never attempt', () => {
  const view = { armed: true, halted: null, waiting: null, moment: null, index: '3', attempt: 2, checking: false } as unknown as Parameters<typeof LOOK.spinnerWord>[0]
  const state = { ...freshState('todo-ops/RUN/LEDGER.md', 1, true), armed: true }
  expect([LOOK.spinnerWord(view), LOOK.spinnerWord({ ...view, checking: true }), statusLine(state, 3, 'todo-ops/RUN/LEDGER.md', 2).split('\n').at(-1)?.slice(0, 20)])
    .toEqual(['Phase 3 · try 2 · working', 'Phase 3 · try 2 · checking', 'phase 1 (try 2) of 3'])
})

// ---- The setup project (as loop-34's): one commit, a clean tree, a stale rule, local settings with ATE on ----

const T_FB = '2026-10-01T12-00-00Z'
const ADDON_FB = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const jsonFb = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const LOCAL_FB = { enabledPlugins: { 'ate@autonomous-task-execution': true }, model: 'opus' }
const CLAUDE_FB = `${ROOT}/CLAUDE.md`
const IGNORE_FB = `${ROOT}/.gitignore`
const REWRITE_FB = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }
const ateFb = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const stateFb = (w: World) => JSON.parse(String(w.store.get(`setup:${ROOT}`) ?? 'null')) as { id: string; stage: string } | null
const rowsFb = async ($: Engine, draft: string, rows: unknown[]) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'fb1', draft, rows } as never)) as { result?: unknown }).result)
const projectFb = (on: On, more: Record<string, string> = {}) => {
  const shown: string[] = []
  on('ui.log', (_, e) => {
    if (e.to !== 'debug') shown.push(String(e.text))
    return { value: undefined }
  })
  const w = world(on, {
    [CLAUDE_FB]: '# Rules\nNever stop.\nkeep this\n', [`${ROOT}/.claude/settings.local.json`]: jsonFb(LOCAL_FB),
    [`${ADDON_FB}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n', ...more,
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: {}, local: JSON.parse(jsonFb(LOCAL_FB)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: 'CLAUDE.md\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  return { w, shown }
}

// ---- L2-8: the band's setup-refused row, plain words ----

test('PUB P22: L2-8 the band row of a refused setup start says or type /ate setup in plain words, with no backticks', async ($, on) => {
  const { w } = projectFb(on)
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: 'stray.txt\0' }
  await $.session.start(START)
  await w.clock.settle()
  const ui = await bandC($)
  const texts = (await ui.findAll({ type: 'Text' })).map(each => String(each.text))
  await ui.unmount()
  expect([texts.some(text => text.startsWith('setup did not start: ')), texts.includes(' or type /ate setup'), texts.filter(text => text.includes('`')).length]).toEqual([true, true, 0])
})

// ---- F2: the undo's words on a .gitignore that held ATE's lines before setup ----

test("PUB P22: F2 the undo of a setup whose .gitignore held ATE's lines before says it still holds them as before this setup, never from an earlier setup", async ($, on) => {
  // Phase 22, V2-A: all of ATE's lines, the case these words are for (one of them alone is loop-53's).
  const held = 'node_modules/\n.pre-ate-archive/\nate.events*.jsonl\n.ate/*\n!.ate/config.json\n'
  const { w } = projectFb(on, { [IGNORE_FB]: held })
  await $.session.start(START)
  await ateFb($, 'setup')
  await w.clock.settle()
  await rowsFb($, T_FB, [REWRITE_FB])
  await w.clock.settle()
  await w.clock.advance(5_000)
  const said = String((await ateFb($, 'setup undo')).text)
  expect([said.startsWith('**ATE · setup undone**'), said.includes(".gitignore still holds ATE's ignore lines, as it did before this setup, so git still ignores ATE's files there; take them out by hand if they should go."),
    said.includes('from an earlier setup'), w.files[IGNORE_FB]]).toEqual([true, true, false, held])
})

// ---- F3: setup with nothing to change names a backup only while it is registered ----

// The first setup, done; then, `days` on, the second with no rows, done.
const twiceFb = async ($: Engine, w: World, shown: string[], days: number) => {
  await $.session.start(START)
  await ateFb($, 'setup')
  await w.clock.settle()
  await rowsFb($, T_FB, [REWRITE_FB])
  await w.clock.settle()
  await w.clock.advance(5_000)
  // The first backup's registration moved `days` back, so the second scan finds it as old as that.
  const key = `archives:${ROOT}`
  const entries = JSON.parse(String(w.store.get(key) ?? '[]')) as { createdAt: number }[]
  w.store.set(key, JSON.stringify(entries.map(each => ({ ...each, createdAt: each.createdAt - days * 86_400_000 }))))
  await ateFb($, 'setup')
  await w.clock.settle()
  await rowsFb($, stateFb(w)?.id ?? '', [])
  await w.clock.settle()
  await w.clock.advance(5_000)
  return shown[shown.length - 1] ?? ''
}

test('PUB P22: F3 setup typed again with nothing to change after its backup expired names no backup and says the undo cannot put it back', async ($, on) => {
  const { w, shown } = projectFb(on)
  const said = await twiceFb($, w, shown, 31)
  expect([said.startsWith('ATE · setup done: nothing needed changing'), said.includes('.pre-ate-archive/'), said.includes('/ate setup undo puts it all back'),
    said.includes('its backup expired after 30 days, so /ate setup undo cannot put it back')]).toEqual([true, false, false, true])
})

test('PUB P22: F3 setup typed again with nothing to change while its backup is registered still names it and the undo', async ($, on) => {
  const { w, shown } = projectFb(on)
  const said = await twiceFb($, w, shown, 1)
  expect([said.startsWith('ATE · setup done: nothing needed changing'), said.includes(`its backup .pre-ate-archive/${T_FB}/.`), said.includes('/ate setup undo puts it all back'),
    said.includes('expired')]).toEqual([true, true, true, false])
})

// ---- C-4: the usage lines name the ranges of stall= and timer= ----

test('PUB P22: C-4 /ate run and /ate arm refused for a stall= or timer= out of range answer usage lines that name each range', async ($, on) => {
  world(on, filesB([block(0, 'none', 'none')]))
  await $.session.start(START)
  const run = async (words: string) => String((await ateA($, `run ${words}`)).text)
  const arm = async (words: string) => String((await ateA($, `arm todo-ops/RUN/LEDGER.md ${words}`)).text)
  const said = [await run('RUN stall=0'), await run('RUN timer=0'), await arm('stall=0'), await arm('timer=1441')]
  expect(said.map(text => [text.includes('[stall=<5-240 minutes>]'), text.includes('[timer=<1-1440 minutes>]')])).toEqual([[true, true], [true, true], [true, true], [true, true]])
})

// ---- D-3: an end kick owed to a turn's end writes its end-kick line only when it is sent ----

const PASS_FB = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
// Every prompt ATE sent: the phase skill's runs and the plain prompts.
const sentFb = (w: World) => [...w.seen.skills, ...w.seen.submits]
// The checker due, written out by the test (as loop-41's `tookD`).
const tookFb = (w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no agent due to take out: baseline ${String(run.baseline)}, halted ${String(run.halted)}`)
  const id = `v${w.seen.spawns.length}`
  const recheck = run.recheck ?? null
  const rows = (JSON.parse(String(w.files[RECORD_B])) as { phases: { n: number; attempts: number }[] }).phases
  const pending = { agentId: id, index: run.baseline, model: 'haiku', at: Number(w.clock.now()),
    ...(recheck === null ? { attempt: rows.find(r => r.n === run.baseline)?.attempts ?? 1 } : { recheck: recheck.round }) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  return id
}
const replyFb = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await settleFb(w)
}

test("PUB P22: D-3 an end kick owed to a running main turn's end writes no end-kick line until it is sent, and one when it is", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyFb($, w, tookFb(w), PASS_FB)
  const recheck = tookFb(w)
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'm1' })
  const sent = sentFb(w).length
  await replyFb($, w, recheck, PASS_FB)
  const during = [sentFb(w).length - sent, linesA(w, 'end-kick').length, linesA(w, 'send-owed').map(l => l.why)]
  await $.turn.complete(turn('Here it is.', { turnId: 'm1' }))
  await settleFb(w)
  expect([during, sentFb(w).length - sent, linesA(w, 'end-kick').length]).toEqual([[0, 0, ['end-kick']], 1, 1])
})

// ---- 11: the tool's refusals take the one refusedReply shape ----

test('PUB P22: 11 a change tool call refused answers in the refusedReply shape, change refused, ending Nothing changed', async ($, on) => {
  world(on, filesB([block(0, 'none', 'none')]))
  await $.session.start(START)
  expect(await callAA($, { action: 'offer', setting: 'yolo', value: 'on' })).toBe('**ATE · change refused**\n\naction must be set, undo or answer. Nothing changed.')
})
