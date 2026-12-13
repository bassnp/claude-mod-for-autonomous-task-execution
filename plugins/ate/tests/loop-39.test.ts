// Phase 21, slice B (DECISIONS 885 (2)): the compaction-cycle guard. Per phase, ATE keeps a print of the project outside
// the plan's records folder and ATE's own places (HEAD's tree and every changed or untracked file's content, read through
// git), taken at the phase's first kick and compared at each context refresh: progress sets the count to 0, none adds 1.
// The 2nd refresh in a row with none kicks with the hand-off sentence; the 3rd halts. Any clear of a halt starts every
// count again. Outside a git repository nothing counts. The tag in the names, `(guard)`, picks these tests for each
// planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, L, LEDGER, ledgerAt, armed, filesB, block, ateA, callAA, linesA, loopB, rowB, kicksB, turn, RECORD_B } from './kit'

type World = ReturnType<typeof world>
const HANDOFF_B = (n: number, type: string) =>
  `This phase has refreshed its context twice in a row with no progress outside its records (ATE's compaction-cycle guard): ` +
  `hand the rest of phase ${n} to a fresh builder, the Agent tool with subagent_type ${type}, passing it the latest handoff by its path, ` +
  'and do not build the phase yourself.'
const HALT_B = (n: number) => `Phase ${n}: 3 refreshes with no progress (a compaction cycle)`
const GUARD_WORD = "ATE's compaction-cycle guard"
const LOCK_B = '--no-optional-locks'
const threeB = (tier = 'ate:opus-high') =>
  filesB([block(0, 'none', 'none').replace('- Runner tier: ate:opus-high', `- Runner tier: ${tier}`), block(1, 'phase 0', 'none'), block(2, 'phase 1', 'none')])

// The project as git reads it: HEAD's tree (path to blob id), the changed files (path to the worktree's blob id, null for
// a deletion) and the untracked ones (path to blob id).
type GitB = { tree: Record<string, string>; changed?: Record<string, string | null>; untracked?: Record<string, string> }
const BASE_B: Record<string, string> = {
  'README.md': 'r1', 'src/a.txt': 'a1', 'todo-ops/RUN/LEDGER.md': 'l1', 'todo-ops/RUN/handoff/phase-0.md': 'h1', 'todo-ops/OTHER/notes.md': 'o1',
  '.pre-ate-archive/old.md': 'p1', '.ate/run/RUN.json': 'j1',
}
// The plan's records folder and ATE's own places, which the guard leaves out (the hash's list is git's order less these).
const ownB = (path: string) => /^todo-ops\/run(\/|$)/i.test(path) || /^\.ate\//i.test(path) || /^\.pre-ate-archive\//i.test(path) || /^ate\.events[^/]*\.jsonl$/i.test(path)
// git scripted as the guard reads it: each folder of HEAD's tree by `ls-tree --full-tree -z HEAD:./<dir>` (a folder's id a
// print of all under it), the changed files, the untracked ones, and the content of those it hashes; the repository's own
// check, and the claim's uncommitted check clean.
const scriptB = (w: World, g: GitB) => {
  const git = w.ctl.git
  for (const key of Object.keys(git)) if (key.startsWith(`${LOCK_B} `)) delete git[key]
  git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  git['diff --quiet --ignore-submodules=none HEAD --'] = {}
  git['ls-files -z --others --exclude-standard'] = {}
  const idOf = (dir: string) => String(L.printOf(Object.entries(g.tree).filter(([path]) => path.startsWith(`${dir}/`)).sort().join(';')))
  const dirs = new Map<string, Map<string, string>>()
  for (const path of Object.keys(g.tree).sort()) {
    const parts = path.split('/')
    parts.forEach((name, at) => {
      const dir = parts.slice(0, at).join('/')
      const line = at === parts.length - 1 ? `100644 blob ${g.tree[path]}\t${name}` : `040000 tree ${idOf(parts.slice(0, at + 1).join('/'))}\t${name}`
      if (!dirs.has(dir)) dirs.set(dir, new Map())
      dirs.get(dir)?.set(name, line)
    })
  }
  for (const [dir, entries] of dirs) git[`${LOCK_B} ls-tree --full-tree -z HEAD:./${dir}`] = { stdout: [...entries.values()].map(line => `${line}\0`).join('') }
  const changed = Object.entries(g.changed ?? {})
  git[`${LOCK_B} diff --name-status -z --no-renames --relative --ignore-submodules=none HEAD --`] = { stdout: changed.map(([path, id]) => `${id === null ? 'D' : 'M'}\0${path}\0`).join('') }
  const untracked = Object.entries(g.untracked ?? {})
  git[`${LOCK_B} ls-files -z --others --exclude-standard`] = { stdout: untracked.map(([path]) => `${path}\0`).join('') }
  const hashed = [...changed.filter(([, id]) => id !== null), ...untracked].filter(([path]) => !ownB(path))
  if (hashed.length > 0) git[`${LOCK_B} hash-object --no-filters -- ${hashed.map(([path]) => path).join(' ')}`] = { stdout: hashed.map(([, id]) => `${id}\n`).join('') }
}

const armB = async ($: Engine, w: World, words = ' budget=300000') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md${words}`)
  await w.clock.settle()
}
// The kick in hand's turn starts, then ends ⏳ past the budget: a context refresh is decided.
const refreshB = async ($: Engine, w: World, id: string, tokens = 310_000) => {
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: id })
  w.ctl.contextTokens = tokens
  await $.turn.complete(turn('Slice wrapped up; handoff written.\n⏳ HANDS OFF STOP', { turnId: id }))
  await w.clock.advance(1000)
  await w.clock.settle()
}
const stallsB = (w: World, n = 0) => (rowB(w, n).cycle as { stalls?: number } | undefined)?.stalls ?? null
// The checker out on the phase in hand (the kit mints none: written as a spawn that took), then its reply.
const verdictB = async ($: Engine, w: World, verdict: 'PASS' | 'FAIL') => {
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pending: { agentId: 'v1', index: loopB(w).baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: ['v1'] }))
  await $.turn.complete(turn(`Check 1 ${verdict}\nVERDICT: ${verdict}`, { agentId: 'v1' }))
  await w.clock.advance(1000)
  await w.clock.settle()
}
const typedB = async ($: Engine, w: World, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}

test('PUB P21: B (guard) the 1st refresh with no progress counts 1 and kicks as before; the 2nd kicks with the hand-off sentence and one cycle-handoff line', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  const taken = rowB(w, 0).cycle
  await refreshB($, w, 'k1')
  const first = [stallsB(w), w.seen.skills.at(-1)?.includes(GUARD_WORD), linesA(w, 'cycle-handoff').length, loopB(w).rekicks]
  await refreshB($, w, 'k2')
  const args = w.seen.skills.at(-1) ?? ''
  expect([taken, first]).toEqual([{ print: expect.any(String), stalls: 0 }, [1, false, 0, 1]])
  expect([stallsB(w), args.split(HANDOFF_B(0, 'ate:opus-high')).length - 1, args.startsWith('Sent by ate'), loopB(w).halted, loopB(w).rekicks,
    linesA(w, 'cycle-handoff').map(l => [l.phase, l.count])]).toEqual([2, 1, true, null, 2, [[0, 2]]])
})

test('PUB P21: B (guard) the 3rd refresh in a row with no progress halts with its reason, as the re-kick cap\'s halt is made, and sends no kick', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  await refreshB($, w, 'k2')
  const [kicks, compacts, rekicks] = [kicksB(w), w.seen.compacts.length, linesA(w, 'rekick').length]
  await refreshB($, w, 'k3')
  await w.clock.advance(5000)
  await w.clock.settle()
  const halts = linesA(w, 'decision').filter(l => l.kind === 'halt')
  expect([loopB(w).halted, loopB(w).gate, stallsB(w), kicksB(w) - kicks, w.seen.compacts.length - compacts, linesA(w, 'rekick').length - rekicks,
    halts.map(l => [l.reason, l.banner]), linesA(w, 'cycle-handoff').length, loopB(w).rekicks])
    .toEqual([HALT_B(0), null, 3, 0, 0, 0, [[HALT_B(0), '⏳ HANDS OFF STOP']], 1, 2])
})

test('PUB P21: B (guard) progress resets the count: a code commit, an uncommitted code change, its content changed again, a new untracked file, another plan\'s folder, a deletion', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  const seen: (number | null)[] = []
  const round = async (id: string, g?: GitB) => {
    if (g !== undefined) scriptB(w, g)
    await refreshB($, w, id)
    seen.push(stallsB(w))
  }
  // Each kind of progress follows a refresh with none, so each is seen against a count of 1.
  const committed = { ...BASE_B, 'src/a.txt': 'a2' }
  const other = { ...committed, 'todo-ops/OTHER/notes.md': 'o2' }
  await round('k1')
  await round('k2', { tree: committed })
  await round('k3')
  await round('k4', { tree: committed, changed: { 'src/a.txt': 'w1' } })
  await round('k5')
  await round('k6', { tree: committed, changed: { 'src/a.txt': 'w2' } })
  await round('k7')
  await round('k8', { tree: committed, changed: { 'src/a.txt': 'w2' }, untracked: { 'src/new.txt': 'n1' } })
  await round('k9')
  await round('k10', { tree: other, changed: { 'src/a.txt': 'w2' }, untracked: { 'src/new.txt': 'n1' } })
  await round('k11')
  await round('k12', { tree: other, changed: { 'src/a.txt': null }, untracked: { 'src/new.txt': 'n1' } })
  expect([seen, loopB(w).halted, linesA(w, 'cycle-handoff').length]).toEqual([[1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], null, 0])
})

test('PUB P21: B (guard) a commit or change to the records folder alone, or to ATE\'s own places alone, is not progress', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  scriptB(w, {
    tree: { ...BASE_B, 'todo-ops/RUN/handoff/phase-0.md': 'h2', 'todo-ops/RUN/evidence/phase-0.md': 'e1' },
    changed: { 'todo-ops/RUN/LEDGER.md': 'l2' }, untracked: { 'todo-ops/RUN/handoff/phase-0b.md': 'x1' },
  })
  await refreshB($, w, 'k2')
  const records = stallsB(w)
  scriptB(w, {
    tree: { ...BASE_B, 'todo-ops/RUN/handoff/phase-0.md': 'h2', 'todo-ops/RUN/evidence/phase-0.md': 'e1', '.pre-ate-archive/old.md': 'p2', 'ate.events.old.jsonl': 'v0' },
    changed: { 'todo-ops/RUN/LEDGER.md': 'l2', '.ate/run/RUN.json': 'j2' }, untracked: { 'todo-ops/RUN/handoff/phase-0b.md': 'x1', 'ate.events.sess-1.jsonl': 'v1', '.ate/config.json': 'c1' },
  })
  await refreshB($, w, 'k3')
  expect([records, loopB(w).halted]).toEqual([2, HALT_B(0)])
})

test('PUB P21: B (guard) a PASS\'s and a FAIL\'s compaction neither count nor reset', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  const print = rowB(w, 0).cycle?.print
  await refreshB($, w, 'k0', 1000)
  await verdictB($, w, 'FAIL')
  const failed = [rowB(w, 0).status, rowB(w, 0).attempts, stallsB(w), rowB(w, 0).cycle?.print === print]
  await refreshB($, w, 'k2')
  const after = [stallsB(w), (w.seen.skills.at(-1) ?? '').includes(HANDOFF_B(0, 'ate:opus-high'))]
  await refreshB($, w, 'k3', 1000)
  await verdictB($, w, 'PASS')
  const passed = [rowB(w, 0).status, rowB(w, 0).cycle ?? null, loopB(w).baseline, stallsB(w, 1)]
  await refreshB($, w, 'k4')
  expect([failed, after, passed, stallsB(w, 1), loopB(w).halted]).toEqual([['in-progress', 2, 1, true], [2, true], ['done', null, 1, 0], 1, null])
})

test('PUB P21: B (guard) an inline phase\'s hand-off names ate:opus-high; another tier names its own', async ($, on) => {
  expect([L.cycleHandoffLine?.(3, 'inline'), L.cycleHandoffLine?.(3, null), L.cycleHandoffLine?.(3, 'ate:opus-xhigh')])
    .toEqual([HANDOFF_B(3, 'ate:opus-high'), HANDOFF_B(3, 'ate:opus-high'), HANDOFF_B(3, 'ate:opus-xhigh')])
  const w = world(on, threeB('inline'))
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  await refreshB($, w, 'k2')
  const inline = w.seen.skills.at(-1) ?? ''
  expect([inline.includes(HANDOFF_B(0, 'ate:opus-high')), inline.includes('subagent_type inline')]).toEqual([true, false])
})

test('PUB P21: B (guard) another tier\'s hand-off names that tier', async ($, on) => {
  const w = world(on, threeB('ate:opus-xhigh'))
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  await refreshB($, w, 'k2')
  expect((w.seen.skills.at(-1) ?? '').includes(HANDOFF_B(0, 'ate:opus-xhigh'))).toBe(true)
})

test('PUB P21: B (guard) a typed resume and the tool\'s resume start every count again from 0, with a fresh print taken then', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  for (const id of ['k1', 'k2', 'k3']) await refreshB($, w, id)
  const halted = loopB(w).halted
  // Progress made while the run is halted: the clear takes the print then, so it is not seen again at the next refresh.
  const moved = { tree: { ...BASE_B, 'src/a.txt': 'a2' } }
  scriptB(w, moved)
  await typedB($, w, 'resume')
  const cleared = [loopB(w).halted, stallsB(w)]
  await refreshB($, w, 'k4')
  const once = stallsB(w)
  await refreshB($, w, 'k5')
  const twice = [stallsB(w), (w.seen.skills.at(-1) ?? '').includes(HANDOFF_B(0, 'ate:opus-high'))]
  await refreshB($, w, 'k6')
  const again = loopB(w).halted
  await callAA($, { action: 'resume', words: 'go on' })
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([halted, cleared, once, twice, again, [loopB(w).halted, stallsB(w)]])
    .toEqual([HALT_B(0), [null, 0], 1, [2, true], HALT_B(0), [null, 0]])
})

test('PUB P21: B (guard) outside a git repository nothing counts and nothing halts', async ($, on) => {
  const w = world(on, threeB())
  await armB($, w)
  for (const id of ['k1', 'k2', 'k3', 'k4']) await refreshB($, w, id)
  expect([loopB(w).halted, rowB(w, 0).cycle ?? null, linesA(w, 'cycle-handoff').length, loopB(w).rekicks]).toEqual([null, null, 0, 4])
})

test('PUB P21: B (guard) where a git read fails in a repository, nothing counts and nothing halts', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  delete w.ctl.git[`${LOCK_B} ls-tree --full-tree -z HEAD:./`]
  await armB($, w)
  for (const id of ['k1', 'k2', 'k3', 'k4']) await refreshB($, w, id)
  expect([loopB(w).halted, rowB(w, 0).cycle ?? null, linesA(w, 'cycle-handoff').length, (w.seen.skills.at(-1) ?? '').includes(GUARD_WORD), loopB(w).rekicks])
    .toEqual([null, null, 0, false, 4])
})

test('PUB P21: B (guard) Compact at is unchanged: a ⏳ under the budget (budgetFor\'s budget by default) waits and counts nothing, and at it refreshes and counts', async ($, on) => {
  expect([L.budgetFor(200_000), L.budgetFor(1_000_000), L.capFor(3), L.capFor(20)]).toEqual([120_000, 300_000, 30, 60])
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k0', 299_000)
  const under = [loopB(w).rekicks, stallsB(w), w.seen.compacts.length]
  await refreshB($, w, 'k1', 300_000)
  expect([under, [loopB(w).rekicks, stallsB(w), w.seen.compacts.length]]).toEqual([[0, 0, 0], [1, 1, 1]])
})

test('PUB P21: B (guard) the run-wide cap is unchanged: at the cap it halts first, with its own reason', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w, ' budget=300000 cap=2')
  for (const id of ['k1', 'k2', 'k3']) await refreshB($, w, id)
  expect([loopB(w).halted, stallsB(w), loopB(w).rekicks]).toEqual(['re-kick cap 2 reached', 2, 2])
})

test('PUB P21: B (guard) the count lives on the phase\'s record, through a disarm and its restore, and a done row drops it', async ($, on) => {
  const record = { schema: 1, name: 'RUN', plan: 'TODO_RUN.md', ledger: 'todo-ops/RUN/LEDGER.md', epoch: 1, phases: [
    { n: 0, title: 'a', status: 'done', attempts: 1, fails: 0, needs: null, snapshot: { print: 'p', at: 't' }, brief: null, verdicts: [], startedAt: null, doneAt: null, cycle: { print: 'x', stalls: 1 } },
    { n: 1, title: 'b', status: 'in-progress', attempts: 1, fails: 0, needs: null, snapshot: null, brief: null, verdicts: [], startedAt: null, doneAt: null, cycle: { print: 'y', stalls: 2 } },
  ] }
  const slim = L.slimmed(record) as typeof record
  expect([slim.phases[0]?.cycle ?? null, slim.phases[1]?.cycle]).toEqual([null, { print: 'y', stalls: 2 }])
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await refreshB($, w, 'k1')
  const kept = (JSON.parse(String(w.files[RECORD_B])) as { phases: { cycle?: unknown }[] }).phases[0]?.cycle
  await callAA($, { action: 'stop', words: 'stop the run' })
  await ateA($, 'run RUN')
  await w.clock.advance(5000)
  await w.clock.settle()
  const restored = stallsB(w)
  await refreshB($, w, 'k2')
  expect([kept, restored, stallsB(w), (w.seen.skills.at(-1) ?? '').includes(HANDOFF_B(0, 'ate:opus-high'))])
    .toEqual([{ print: expect.any(String), stalls: 1 }, 1, 2, true])
})

test('PUB P21: B (guard) the held wait\'s refresh counts, kicks with the hand-off at the 2nd and halts at the 3rd', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  const waits = () => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), waiting: 'phase 0 waits on G1' }))
  const ended = async (id: string) => {
    w.ctl.contextTokens = 310_000
    await $.turn.complete(turn('Waiting on the operator.\n⏳ HANDS OFF STOP', { turnId: id }))
    await w.clock.advance(1000)
    await w.clock.settle()
  }
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k0' })
  waits()
  await ended('k0')
  const first = [stallsB(w), w.seen.submits.at(-1)?.includes(GUARD_WORD) ?? false]
  await $.turn.start({ text: w.seen.submits.at(-1) ?? '', turnId: 'k1' })
  await ended('k1')
  const second = [stallsB(w), w.seen.submits.at(-1)?.includes(HANDOFF_B(0, 'ate:opus-high')) ?? false]
  const kicks = kicksB(w)
  await $.turn.start({ text: w.seen.submits.at(-1) ?? '', turnId: 'k2' })
  await ended('k2')
  expect([first, second, loopB(w).halted, kicksB(w) - kicks, stallsB(w)]).toEqual([[1, false], [2, true], HALT_B(0), 0, 3])
})

test('PUB P21: B (guard) the API error end\'s refresh counts too', async ($, on) => {
  const w = world(on, threeB())
  scriptB(w, { tree: BASE_B })
  await armB($, w)
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'k1' })
  w.ctl.contextTokens = 310_000
  await $.turn.complete(turn('', { reason: 'error', turnId: 'k1' }))
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([stallsB(w), loopB(w).rekicks, loopB(w).limitRefreshed ?? null]).toEqual([1, 1, true])
})

test('PUB P21: B (guard) the prompt form carries the hand-off sentence where the run has no plan', async ($, on) => {
  const w = world(on, { [LEDGER]: ledgerAt(1, 0) })
  scriptB(w, { tree: { 'LEDGER.md': 'l1', 'src/a.txt': 'a1' } })
  await armed($, 1, ' budget=300000')
  await w.clock.settle()
  const ended = async (id: string) => {
    await $.turn.start({ text: w.seen.submits.at(-1) ?? '', turnId: id })
    w.ctl.contextTokens = 310_000
    await $.turn.complete(turn('Slice wrapped up; handoff written.\n⏳ HANDS OFF STOP', { turnId: id }))
    await w.clock.advance(1000)
    await w.clock.settle()
  }
  await ended('k1')
  const first = w.seen.submits.at(-1)?.includes(GUARD_WORD) ?? false
  // The ledger at the root is the run's records alone: its change is no progress.
  scriptB(w, { tree: { 'LEDGER.md': 'l2', 'src/a.txt': 'a1' } })
  await ended('k2')
  const kick = w.seen.submits.at(-1) ?? ''
  expect([first, kick.startsWith('ATE loop: your context was refreshed'), kick.includes(HANDOFF_B(1, 'ate:opus-high'))]).toEqual([false, true, true])
})
