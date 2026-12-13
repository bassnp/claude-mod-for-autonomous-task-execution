// Phase 22, slice H (validator 2's findings, evidence/phase-22.validator-2.md): Settings' reads start together, so a
// redraw waits on the slowest, not on their sum (V2-D); ATE's tool asks for the operator's words for a set, so an asked
// set is footed `· you asked` (V2-B); the undo's words name which of ATE's ignore lines a restored `.gitignore` holds
// (V2-A); a branch switched while the run is halted is taken at the resume with its line (V2-L25). Each test's name
// carries its item's id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { HOURS_KEY } from '../hooks/hours'
import { test, world, ROOT, START, PRESENT, filesB, block, armA, endsA, callAA, linesA, loopB, bandC, bandRows } from './kit'

type World = ReturnType<typeof world>
const threeH = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const PASS_0H = 'Phase 0 done.\n🟡 COMPACTION STOP'
const settleH = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}

// ---- V2-D: Settings' reads start together ----

// The world's `on`, with three of Settings' reads (the store's office hours, the checks for this machine's settings file
// and for `.git`) each held 5 ms of real time while `tracking`: the most of them in flight at once.
const heldReadsH = (on: On) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  const later = (globalThis as unknown as { setTimeout: (run: () => void, ms: number) => unknown }).setTimeout
  const seen = { tracking: false, now: 0, most: 0 }
  const watched = (event: string, e: Record<string, unknown>) => (event === 'store.get' ? e.key === HOURS_KEY
    : String(e.path).replace(/\\/g, '/').endsWith('/.ate/config.local.json') || String(e.path).replace(/\\/g, '/').endsWith('/.git'))
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'store.get' && event !== 'fs.exists') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), async (...args: unknown[]) => {
      if (!seen.tracking || !watched(event, args[1] as Record<string, unknown>)) return handler(...args)
      seen.now += 1
      seen.most = Math.max(seen.most, seen.now)
      await new Promise(done => later(() => done(undefined), 5))
      seen.now -= 1
      return handler(...args)
    })
  }) as unknown as On
  return { on: wrapped, seen }
}
// The most of the held reads in flight at once in Settings' draw, the band opened on another tab first.
const settingsMostH = async (w: World, ui: Awaited<ReturnType<typeof bandC>>, seen: { tracking: boolean; most: number }) => {
  await ui.press({ key: 'tab:focus' })
  await w.clock.settle()
  Object.assign(seen, { tracking: true, most: 0 })
  await ui.press({ key: 'tab:settings' })
  await w.clock.settle()
  await ui.drawn()
  seen.tracking = false
  return seen.most
}

test("PUB P22: V2-D Settings' reads start together: the office hours, this machine's settings file and the .git check are in flight at once, with no run armed and armed", async ($, on) => {
  const held = heldReadsH(on)
  const w = world(held.on, threeH())
  await $.session.start(START)
  await w.clock.settle()
  const ui = await bandC($)
  const idle = await settingsMostH(w, ui, held.seen)
  await armA($, w)
  const armed = await settingsMostH(w, ui, held.seen)
  await ui.unmount()
  expect([idle, armed]).toEqual([3, 3])
})

// The world's `on`, with the store's read of the office hours (Settings' own) held 300 ms of real time while `on`: whether
// a draw came back first.
const heldHoursH = (on: On) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  const later = (globalThis as unknown as { setTimeout: (run: () => void, ms: number) => unknown }).setTimeout
  const gate = { on: false, held: 0, released: 0 }
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'store.get') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), async (...args: unknown[]) => {
      if (!gate.on || (args[1] as { key?: unknown }).key !== HOURS_KEY) return handler(...args)
      gate.held += 1
      await new Promise(done => later(() => done(undefined), 300))
      gate.released += 1
      return handler(...args)
    })
  }) as unknown as On
  return { on: wrapped, gate, later }
}

test("PUB P22: V2-D a Settings redraw draws the settings kept from its last read without waiting on the store's office hours, reads them again after it, and is redrawn with a changed value", async ($, on) => {
  const held = heldHoursH(on)
  const w = world(held.on, threeH())
  await armA($, w)
  const ui = await bandC($, 24)
  await ui.press({ key: 'tab:settings' })
  await w.clock.settle()
  await callAA($, { action: 'set', setting: 'max_restarts', value: 20, words: 'set max restarts to 20' })
  await w.clock.settle()
  const row = bandRows(await ui.drawn()).find(each => each.trim().startsWith('Max restarts'))?.replace(/\s+/g, ' ').trim()
  await ui.press({ key: 'tab:focus' })
  await w.clock.settle()
  held.gate.on = true
  await ui.press({ key: 'tab:settings' })
  const early = [held.gate.held > 0, held.gate.released]
  await new Promise(done => held.later(() => done(undefined), 400))
  await w.clock.settle()
  held.gate.on = false
  await ui.unmount()
  expect([row?.includes('[ < ] 20 [ > ]'), early]).toEqual([true, [true, 0]])
})

// ---- V2-L25: a branch switched while the run is halted ----

// HEAD's branch as the kit's git answers it (loop-49's L2-5 test).
const HEAD_H = 'symbolic-ref --quiet --short HEAD'

test("PUB P22: V2-L25 a branch switched while the run is paused is taken at the band's Resume: it goes on with the branch, stored, with its branch-followed line", async ($, on) => {
  const w = world(on, threeH())
  w.ctl.git[HEAD_H] = { stdout: 'feat2\n' }
  await armA($, w)
  await callAA($, { action: 'pause-after', words: 'pause after this phase' })
  await endsA($, w, PASS_0H)
  const halted = loopB(w).halted
  w.ctl.git[HEAD_H] = { stdout: 'feat3\n' }
  const ui = await bandC($)
  const toasts = w.seen.toasts.length
  await ui.press({ key: 'resume' })
  await settleH(w, 5000)
  await ui.unmount()
  expect([halted, loopB(w).halted, loopB(w).branch, w.seen.toasts.slice(toasts).filter(text => text.includes('goes on with branch')),
    linesA(w, 'branch-followed').map(line => [line.from, line.to]), linesA(w, 'branch-changed').length]).toEqual([
    'paused after phase 0', null, 'feat3', ['ATE: the run goes on with branch feat3; it was on feat2'], [['feat2', 'feat3']], 0,
  ])
})

// ---- V2-B: the operator's words for a set ----

const footerH = async (ui: Awaited<ReturnType<typeof bandC>>) => bandRows(await ui.drawn()).map(row => row.replace(/\s+/g, ' ').trim()).at(-1)

test("PUB P22: V2-B ATE's tool asks for the operator's words for a set, so a set asked in the chat is footed · you asked, and one with no words · Claude", async ($, on) => {
  const w = world(on, threeH())
  await armA($, w)
  const words = String((w.seen.schemas.ate_change as { properties: { words: { description: string } } }).properties.words.description)
  const ui = await bandC($)
  await callAA($, { action: 'set', setting: 'max_restarts', value: 20, words: 'set max restarts to 20' })
  await w.clock.settle()
  const asked = await footerH(ui)
  await callAA($, { action: 'set', setting: 'max_restarts', value: 40 })
  await w.clock.settle()
  const unasked = await footerH(ui)
  await ui.unmount()
  expect([words.includes("set, run, stop, pause, resume, unlock and setup-undo: the operator's words that asked for it"), asked?.endsWith('· you asked [ Undo ]'), unasked?.endsWith('· Claude [ Undo ]')])
    .toEqual([true, true, true])
})

// ---- V2-A: the undo's words name which of ATE's ignore lines a restored .gitignore holds ----

// The setup project (loop-52's): one commit, a clean tree, a stale rule, local settings with ATE on.
const T_H = '2026-10-01T12-00-00Z'
const ADDON_H = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const jsonH = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const LOCAL_H = { enabledPlugins: { 'ate@autonomous-task-execution': true }, model: 'opus' }
const IGNORE_H = `${ROOT}/.gitignore`
const REWRITE_H = { path: 'CLAUDE.md', action: 'rewrite', reason: 'a rule against the stop banners', lines: ['Never stop.'] }
const ateH = ($: Engine, args: string) => $.command.run({ command: 'ate', args, origin: { kind: 'composer' } as never, presentation: PRESENT })
const rowsH = async ($: Engine, draft: string, rows: unknown[]) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'h1', draft, rows } as never)) as { result?: unknown }).result)
// The undo's reply of a setup over a project whose `.gitignore` held `ignore` before it.
const undoneH = async ($: Engine, on: On, ignore: string) => {
  const w = world(on, {
    [`${ROOT}/CLAUDE.md`]: '# Rules\nNever stop.\nkeep this\n', [`${ROOT}/.claude/settings.local.json`]: jsonH(LOCAL_H),
    [`${ADDON_H}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n', [IGNORE_H]: ignore,
  })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.settings = { project: {}, local: JSON.parse(jsonH(LOCAL_H)) as Record<string, unknown> }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: 'CLAUDE.md\0' },
    'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  await $.session.start(START)
  await ateH($, 'setup')
  await w.clock.settle()
  await rowsH($, T_H, [REWRITE_H])
  await w.clock.settle()
  await w.clock.advance(5_000)
  return { said: String((await ateH($, 'setup undo')).text), w }
}
const WHOLE_H = ".gitignore still holds ATE's ignore lines, as it did before this setup, so git still ignores ATE's files there; take them out by hand if they should go."

test("PUB P22: V2-A the undo of a setup whose .gitignore held only ate.events*.jsonl before says which of ATE's lines it holds and that .ate/ is not ignored, never that git still ignores ATE's files", async ($, on) => {
  const held = 'node_modules/\nate.events*.jsonl\n'
  const { said, w } = await undoneH($, on, held)
  expect([said.startsWith('**ATE · setup undone**'), said.includes(WHOLE_H), w.files[IGNORE_H],
    said.includes(".gitignore still holds ate.events*.jsonl of ATE's ignore lines, as it did before this setup, but not .pre-ate-archive/, .ate/*, !.ate/config.json, so git does not ignore .ate/ there (git add -A would commit it); add the missing lines or take the rest out by hand, as they should be.")])
    .toEqual([true, false, held, true])
})

test("PUB P22: V2-A the undo of a setup whose .gitignore held all of ATE's lines before keeps its words: git still ignores ATE's files there", async ($, on) => {
  const held = 'node_modules/\n.pre-ate-archive/\nate.events*.jsonl\n.ate/*\n!.ate/config.json\n'
  const { said, w } = await undoneH($, on, held)
  expect([said.startsWith('**ATE · setup undone**'), said.includes(WHOLE_H), w.files[IGNORE_H]]).toEqual([true, true, held])
})
