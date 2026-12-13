// Phase 18, fix turn D (DECISIONS 486): the review's remaining findings in ATE's hooks (`evidence/phase-18-review.md`),
// each by the lens's id: B-3-2, a plan page's look past the Read tool's token cap, and Reads in parts.
import { expect } from 'claude-code/testing'
import type { HookFailure, On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import * as fail from '../hooks/fail'
import { detectBanner } from '../hooks/banner'
import { test, world, ROOT, START, PRESENT, RUN_DIR, filesA, filesB, block, armA, callAA, linesA, loopB } from './kit'

// ---- B-3-2: a Read the host cuts short at its token cap is no whole look; Reads in parts that cover every line are ----

const PAGE_D = `${RUN_DIR}/plan.html`
const BIG_D = ['<html><body>', ...Array.from({ length: 997 }, (_, k) => `<p>line ${k + 2}</p>`), '</body></html>', ''].join('\n')
const LOOK_D = 'ate: todo-ops/RUN/plan.html has no look at its final file on record'
// The host's note on a Read it cut short, in the words lens 2's own Read was given (`evidence/phase-18.lens-2.md`, B-3-2).
const PARTIAL_D = '[PARTIAL view: showing lines 1-337 of 999 total (63009 tokens, cap 25000). Read the rest with offset and limit.]'
const pageWorldD = (on: Parameters<typeof world>[0], answers: string[]) => {
  on('tool.call', { tool: 'Read' }, (async () => ({ result: answers.shift() ?? 'the lines' })) as never)
  return world(on, { ...filesA(), [PAGE_D]: BIG_D })
}
const readD = ($: Engine, input: Record<string, unknown>) => $.tool.call({ tool: 'Read', tool_use_id: 'look', file_path: PAGE_D, ...input } as never)
const publishD = async ($: Engine) => {
  const out = (await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', file_path: PAGE_D, url: 'https://claude.ai/artifact/x' } as never)) as { deny?: unknown }
  return out.deny === undefined ? 'taken' : String(out.deny).startsWith(LOOK_D) ? 'refused' : String(out.deny)
}

test("PUB P18: d a whole Read the host cut short at its token cap is no look, the refusal names reading in parts, and a Read of the lines it did not show makes the look", async ($, on) => {
  const w = pageWorldD(on, [PARTIAL_D])
  await armA($, w)
  await readD($, {})
  const cut = await publishD($)
  const words = String(((await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', file_path: PAGE_D } as never)) as { deny?: unknown }).deny)
  await readD($, { offset: 338, limit: 700 })
  const rest = await publishD($)
  expect([cut, words.includes('in parts that together reach every line'), words.includes('counts for the lines it shows'), rest, linesA(w, 'publish-refused').length])
    .toEqual(['refused', true, true, 'taken', 2])
})

test('PUB P18: d Reads in parts of the unchanged page that together cover every line make the look; a part read before a change of the file does not count after it', async ($, on) => {
  const w = pageWorldD(on, [])
  await armA($, w)
  await readD($, { offset: 1, limit: 400 })
  const first = await publishD($)
  await readD($, { offset: 401, limit: 600 })
  const both = await publishD($)
  w.files[PAGE_D] = String(w.files[PAGE_D]).replace('<p>line 2</p>', '<p>line two</p>')
  await readD($, { offset: 1, limit: 400 })
  const changed = await publishD($)
  await readD($, { offset: 401, limit: 600 })
  const again = await publishD($)
  expect([first, both, changed, again]).toEqual(['refused', 'taken', 'refused', 'taken'])
})

// ---- C-3-1: the rows tool's answer, which the model surely reads, names setup's question and the plan skill ----

const T_D = '2026-10-01T12-00-00Z'
const ADDON_D = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
// A repository with one commit and a clean tree, as slice C's setup tests have it (`loop-9.test.ts`, `projectC`).
const projectD = (on: On) => {
  const w = world(on, { [`${ROOT}/CLAUDE.md`]: '# Rules\nNever stop.\nkeep this\n', [`${ADDON_D}/.claude-plugin/plugin.json`]: '{ "name": "ate", "version": "9.9.9" }\n' })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` }, 'diff --quiet --ignore-submodules=none HEAD --': {},
    'ls-files -z --others --exclude-standard': {}, 'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'ls-files -z -- *': { stdout: 'CLAUDE.md\0' }, 'add -A -- *': {}, '-c commit.gpgsign=false commit *': {}, 'rev-parse HEAD': { stdout: `abcdef1${'0'.repeat(33)}\n` },
  }
  return w
}

test("PUB P18: d the setup rows tool's answer names setup's question and says a goal given in answer is planned with the ate:ate-plan skill, never built at once", async ($, on) => {
  const w = projectD(on)
  await $.session.start(START)
  await $.command.run({ command: 'ate', args: 'setup', origin: { kind: 'composer' } as never, presentation: PRESENT })
  await w.clock.settle()
  const said = String(((await $.tool.call({ tool: 'mcp__ate__ate_setup_rows', tool_use_id: 'd1', draft: T_D, rows: [] } as never)) as { result?: unknown }).result)
  expect([said.startsWith('ATE took 0 rows (0 refused); '), said.includes('What do you want to build?'), said.includes('ate:ate-plan'), said.includes('never built at once'),
    said.endsWith('End your turn with one line.')]).toEqual([true, true, true, true, true])
})

// ---- A-2-4: a throw in one of the tool's writing acts past its first read says the change may have been made ----

const MAY_D = '; the change may have been made: look at the band before calling again'
test("PUB P18: d a pause through ATE's tool that throws after the halt is written says the change may have been made; each writing act's failure says so, the setup acts with RESTORE.md's pointer", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  w.ctl.storeDown = key => key.startsWith('loop:') && loopB(w).halted !== null
  const said = await callAA($, { action: 'pause', words: 'a test fault' })
  w.ctl.storeDown = false
  const fault: HookFailure = { kind: 'throw', message: 'EIO: a test fault', budget: 1000 }
  const next = Object.assign((_e?: unknown) => ({ result: 'ran' }), { called: false, error: fault }) as never
  const failed = (action: string) => String((fail.changeFailed(() => undefined, { action }, next, true) as { deny?: unknown }).deny)
  const acts = ['run', 'stop', 'pause', 'resume', 'unlock', 'setup', 'setup-undo']
  expect([typeof loopB(w).halted, said.includes(MAY_D), said.includes('so nothing changed'), acts.filter(action => !failed(action).includes(MAY_D)),
    acts.filter(action => failed(action).includes('RESTORE.md')), failed('status').endsWith(', so nothing changed.')])
    .toEqual(['string', true, false, [], ['setup', 'setup-undo'], true])
})

// ---- banner.ts: a final banner behind a list or quote marker leads its line; T8's rule stands ----

test('PUB P18: d a banner behind a list or quote marker leads its line, so the last such line wins over an earlier led one; a name later in a led line still changes nothing', async () => {
  const early = '🔵 HANDOFF STOP — the operator must act\n\nThen the phase was proven.\n'
  expect([detectBanner(`${early}- 🟡 COMPACTION STOP — phase 2 proven`), detectBanner(`${early}> ⏸️ APPROVAL STOP — say yes`), detectBanner(`${early}1. 🛑 BLOCKED STOP — the build fails`),
    detectBanner('🟡 COMPACTION STOP — phase 2 proven, not 🔵 HANDOFF STOP'), detectBanner(`${early}(ending on 🟡 COMPACTION STOP would be wrong here)`)])
    .toEqual(['🟡 COMPACTION STOP', '⏸️ APPROVAL STOP', '🛑 BLOCKED STOP', '🟡 COMPACTION STOP', '🔵 HANDOFF STOP'])
})

