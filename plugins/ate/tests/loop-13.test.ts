// Phase 17, fix turn Q (DECISIONS 747 (B), 748 (D), 749 (C)): what the fourth attempt's live probe found. A claim through
// ATE's tool in a git project whose phase work stands uncommitted is refused once in its attempt, naming the paths; ATE's
// own writes never hold it, and with no git it is taken as before. The end's line says the done page is committed with the
// plan's files, and the run's complete line names uncommitted changes. A shell line that joins a plan checker run to
// anything else is refused in words that name the checker's one-line rule.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, filesB, block, armA, endsA, raiseA, callAA, linesA, loopB, beforeAA, ateA } from './kit'

const claimQ = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
// git in the project's root as the kit answers it: a repository at the root whose tree holds the tracked changes and the
// untracked files given, in git's order, each list NUL-separated as ATE reads it (fix turn T; DECISIONS 762 (A)).
const gitQ = (w: ReturnType<typeof world>, tracked: string[], untracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: untracked.map(path => `${path}\0`).join('') }
}
const passQ = (w: ReturnType<typeof world>, $: Engine, n: number) => endsA($, w, `Phase ${n} done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase ${n}`)
const kicksQ = (w: ReturnType<typeof world>, words: string) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(words))
const TAKEN_Q = 'ATE took the claim on phase '
const COMPLETE_Q = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
// A run with no plan page (Phase 22, polish 74): the plan's files alone.
const COMMIT_Q = "The last phase passed. Commit the plan's files, by path."

// ---- 1. The claim's gate (DECISIONS 747 (B) (4), 748 (D) (4), 749 (C) (1), (2), (4)) ----

test("PUB P17: Q a claim with the phase's work uncommitted in a git project is refused once in its attempt, naming the paths; a second claim is taken with the paths in its record", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const tracked = ['src/count.mjs', 'README.md']
  const untracked = ['src/count.test.mjs', 'todo-ops/RUN/evidence/phase-0.md', 'todo-ops/RUN/handoff/phase-0.md', 'notes/a.md', 'notes/b.md']
  gitQ(w, tracked, untracked)
  const first = await claimQ($, 'q1')
  const held = [loopB(w).claimed ?? null, loopB(w).claimUncommitted ?? null]
  const second = await claimQ($, 'q2')
  await passQ(w, $, 0)
  // The next phase's first claim is read afresh: the mark was phase 0's attempt's.
  gitQ(w, [], ['src/lines.mjs'])
  const next = await claimQ($, 'q3')
  expect([first, held, second.startsWith(`${TAKEN_Q}0`), linesA(w, 'claim-taken').map(line => line.uncommitted), next]).toEqual([
    "ATE took nothing: the phase's work is not committed (src/count.mjs, README.md, src/count.test.mjs, todo-ops/RUN/evidence/phase-0.md, todo-ops/RUN/handoff/phase-0.md and 2 more); commit it by path, then claim again.",
    [null, { phase: 0, attempt: 1 }], true, [[...tracked, ...untracked]],
    "ATE took nothing: the phase's work is not committed (src/lines.mjs); commit it by path, then claim again.",
  ])
})

test('PUB P17: Q a claim where the project is no git repository, or git cannot run, is taken as before', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await armA($, w)
  const said: string[] = []
  // Phase 0: no git repository at the root.
  w.ctl.git['rev-parse --show-toplevel'] = { exitCode: 128, stderr: 'fatal: not a git repository (or any of the parent directories): .git' }
  said.push(await claimQ($, 'q1'))
  await passQ(w, $, 0)
  // Phase 1: git not found (a git that cannot start answers as `gitAt` makes it).
  w.ctl.git['rev-parse --show-toplevel'] = { exitCode: 127, stderr: 'git: not found' }
  said.push(await claimQ($, 'q2'))
  await passQ(w, $, 1)
  // Phase 2: a repository whose untracked listing fails, with tracked changes standing.
  gitQ(w, ['src/count.mjs'], [])
  w.ctl.git['ls-files -z --others --exclude-standard'] = { exitCode: 128, stderr: 'fatal: unable to read index' }
  said.push(await claimQ($, 'q3'))
  expect([said.map(text => text.startsWith(TAKEN_Q)), linesA(w, 'claim-taken').map(line => [line.phase, 'uncommitted' in line]), linesA(w, 'item-refused')])
    .toEqual([[true, true, true], [[0, false], [1, false], [2, false]], []])
})

test("PUB P17: Q ATE's own writes in the project never hold a claim", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  const before = { ...w.files }
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  // Every file this run's ATE wrote under the root, as git lists it (changed, or new), and the ones its other writes reach.
  const rel = (path: string) => path.slice(ROOT.length + 1)
  const written = Object.keys(w.files).filter(path => path.startsWith(`${ROOT}/`) && w.files[path] !== before[path])
  const reached = [
    'todo-ops/RUN/plan.html', 'todo-ops/RUN/DECISIONS.md', 'todo-ops/RUN/evidence/phase-0.checker-1.md', 'ate.events.1.jsonl', '.claude/settings.local.json',
    '.pre-ate-archive/2026-11-27T00-00-00Z/MANIFEST.json', '.ate/off',
  ].filter(path => !written.map(rel).includes(path))
  gitQ(w, written.filter(path => path in before).map(rel), [...written.filter(path => !(path in before)).map(rel), ...reached])
  const said = await claimQ($, 'q1')
  expect([
    ['todo-ops/RUN/BACKLOG.md', 'ate.events.sess-1.jsonl'].every(path => written.map(rel).includes(path)),
    written.some(path => rel(path).startsWith('.ate/')), said.startsWith(`${TAKEN_Q}0`), linesA(w, 'claim-taken').map(line => 'uncommitted' in line),
  ]).toEqual([true, true, true, [false]])
})

// ---- 2. The end's lines (DECISIONS 748 (D) (4)) ----

for (const held of [true, false]) {
  test(`PUB P17: Q the end's line says the plan's files are committed, the run having no page (${held ? 'an item holding the end' : 'the run complete'})`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    if (held) await raiseA($, { kind: 'qa', text: 'look at the page' })
    await claimQ($, 'q1')
    await passQ(w, $, 0)
    await claimQ($, 'q2')
    await passQ(w, $, 1)
    const line = held ? `${COMMIT_Q} The run then waits on the operator for BL-1: once the plan's files are committed, end your turn with 🔵 HANDOFF STOP; past ATE's context budget before then, end it with ⏳ HANDS OFF STOP for a context refresh, and ATE then sends this again, or, once the operator has answered, what comes next.` : `${COMMIT_Q} ${COMPLETE_Q}.`
    const ends = kicksQ(w, 'The last phase passed.')
    expect([ends.length, ends.every(text => text.includes(line))]).toEqual([1, true])
  })
}

for (const road of ['the end', "the sign-off's answer"]) {
  test(`PUB P17: Q the run's complete line names uncommitted changes to commit before what next (${road})`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    if (road !== 'the end') await raiseA($, { kind: 'qa', text: 'look at the page' })
    await claimQ($, 'q1')
    await passQ(w, $, 0)
    await claimQ($, 'q2')
    // The changes stand once the last claim is taken: the done page's draw and a file the wrap-up wrote.
    gitQ(w, ['todo-ops/RUN/plan.html', 'src/count.mjs'], ['todo-ops/RUN/handoff/phase-1.md'])
    await passQ(w, $, 1)
    if (road !== 'the end') {
      await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran both QA steps. Done.' })
      await w.clock.advance(70_000)
      await w.clock.settle()
    }
    // Rebased for Phase 17 fix turn T9 (DECISIONS 808 (A) (2)): ATE's own write, the page, is named too, and said to be.
    const standing = "Uncommitted changes stand (todo-ops/RUN/plan.html, src/count.mjs, todo-ops/RUN/handoff/phase-1.md), ATE's own writes among them: commit them by path before you ask what next. "
    const sent = kicksQ(w, 'The run is complete')
    expect([sent.length, sent.every(text => text.includes(`${standing}${COMPLETE_Q}.`)), loopB(w).baseline]).toEqual([1, true, 'COMPLETE'])
  })
}

// ---- 3. A joined plan checker line (DECISIONS 747 (B) (3), 748 (D) (3), 749 (C) (3)) ----

// The add-on's own folder as the engine names it in a kit run, as `loop-2.test.ts`'s P5 tests read it.
const ADDON_Q = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const CHECKER_Q = `${ADDON_Q}/skills/ate-plan/check-plan.mjs`
const ALONE_Q = "ate: the plan checker runs alone on its own line: node, the checker's path and one plan file, with nothing joined before or after it (the plan skill's §6). Run each check as its own command."
const saidQ = async ($: Engine, tool: string, command: string) => {
  const answer = (await $.tool.check({ tool, input: { command }, tool_use_id: 's' })) as { decision?: string; reason?: string }
  return answer.decision === 'deny' ? answer.reason : 'ran'
}

for (const yolo of [false, true]) {
  test(`PUB P17: Q a shell line that joins a plan checker run to anything else is refused with words that name the checker's one-line rule, in every mode (yolo ${yolo ? 'on' : 'off'})`, { options: { yolo } }, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    on('tool.check', () => ({ decision: 'ask' as const, reason: 'the verdict beneath' }))
    // An armed run, so the guard's lines go to the events file.
    await armA($, w)
    const joined = [`node "${CHECKER_Q}" TODO_RUN.md && node "${CHECKER_Q}" TODO_OTHER.md`, `node "${CHECKER_Q}" TODO_RUN.md; echo checked`]
    const said: (string | undefined)[] = []
    for (const tool of ['Bash', 'PowerShell']) for (const command of joined) said.push(await saidQ($, tool, command))
    // A lone run still passes, with its line.
    const alone = await saidQ($, 'Bash', `node "${CHECKER_Q}" TODO_RUN.md`)
    await w.clock.settle()
    expect([said, alone, linesA(w, 'guard-deny').map(line => line.why), linesA(w, 'checker-run').map(line => line.plan)]).toEqual([
      Array(4).fill(ALONE_Q), 'ran', Array(4).fill(yolo ? 'locked' : 'governance'), ['TODO_RUN.md'],
    ])
  })
}

// ---- 4. Turn R2: the tool's reply to an answer that completes the run (DECISIONS 751 (C) (1)) ----

// The tool's answer to a plan's last item, its one phase done, where the held start's own read of the run's record fails
// once, so no wait's end is held and the answer completes the run at once (as loop-9's `PUB P17: C` test plays it). A plan
// whose phases are all done is never armed again, so the clean project's reply is a second plan's, ALT, armed in the same
// world once the first is complete, with git's answers cleared before its arm.
test("PUB P17: R2 the tool's reply to an answer that completes the run names the uncommitted changes to commit before what next", async ($, on) => {
  const f = { run: '', reads: 0 }
  const w = world(beforeAA(on, 'fs.read', e => {
    if (f.run === '' || String(e.path).replace(/\\/g, '/') !== `${ROOT}/.ate/run/${f.run}.json`) return
    // The record's reads once the item is answered: the first is the answer's own unpark check; the second, the held start's.
    const items = (JSON.parse(String(w.files[`${ROOT}/.ate/backlog/${f.run}.json`])) as { items: { status: string }[] }).items
    if (items.some(item => item.status === 'open')) return
    f.reads += 1
    if (f.reads < 2) return
    f.run = ''
    throw new Error('EIO: the record read is refused once for this test')
  }), {
    ...filesB([block(0, 'none', 'none')]),
    ...Object.fromEntries(Object.entries(filesB([block(0, 'none', 'none')])).map(([path, text]) => [path.replace('RUN', 'ALT'), text.replace(/RUN/g, 'ALT')])),
  })
  // A plan armed: its goal raised, its one phase done, git as given, then the goal answered through the tool.
  const answered = async (run: string, tracked: string[], untracked: string[]) => {
    await raiseA($, { kind: 'goal', text: 'which colour' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    gitQ(w, tracked, untracked)
    f.run = run
    f.reads = 0
    const said = await callAA($, { action: 'answer', id: 'BL-1', words: 'deep blue' })
    await w.clock.settle()
    return [said, f.run, linesA(w, 'complete').length, linesA(w, 'start-held').length]
  }
  await armA($, w)
  const dirty = await answered('RUN', ['src/count.mjs'], ['todo-ops/RUN/handoff/phase-0.md'])
  Object.keys(w.ctl.git).forEach(key => delete w.ctl.git[key])
  await ateA($, 'arm todo-ops/ALT/LEDGER.md')
  await w.clock.settle()
  const clean = await answered('ALT', [], [])
  expect([dirty, clean]).toEqual([
    ["**ATE · BL-1 answered \"deep blue\"**\n\nThe run is complete. Uncommitted changes stand (src/count.mjs, todo-ops/RUN/handoff/phase-0.md): commit them by path before you ask what next.", '', 1, 0],
    ["**ATE · BL-1 answered \"deep blue\"**\n\nThe run is complete.", '', 2, 0],
  ])
})
