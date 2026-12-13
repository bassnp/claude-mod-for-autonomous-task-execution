// Phase 18, fix turn R (DECISIONS 846): the round's last leads, from fix turn Q's handoff (its Undone and its Issues found).
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, filesB, block, armA, endsA, linesA, rowB, loopB, turn } from './kit'

const twoR = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const kicksR = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits]
// git in the project's root: a repository with the tracked changes given and nothing untracked (loop-28's `gitQ`).
const gitR = (w: ReturnType<typeof world>, tracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
}

// ---- 1. Lead 749 (C) (1): a 🟡 the session ends on is gated as the tool's claim is (DECISIONS 846 (D), 748 (D) (4)) ----

const NOT_COMMITTED_R = "ATE took nothing: the phase's work is not committed (src/x.mjs); commit it by path, then claim again."
test("PUB P18: r a 🟡 the session ends on with changes it did not commit is refused as the tool's claim is, in its words, and the attempt's next 🟡 is taken", async ($, on) => {
  const w = world(on, twoR())
  await armA($, w)
  gitR(w, ['src/x.mjs'])
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const first = [rowB(w, 0).status, kicksR(w).filter(text => text.includes(NOT_COMMITTED_R)).length, linesA(w, 'item-refused').filter(line => String(line.why).includes("the phase's work is not committed (src/x.mjs)")).length]
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([...first, rowB(w, 0).status]).toEqual(['in-progress', 1, 1, 'done'])
})

test("PUB P18: r a 🟡 the session ends on with nothing uncommitted is taken at once", async ($, on) => {
  const w = world(on, twoR())
  await armA($, w)
  gitR(w, [])
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([rowB(w, 0).status, linesA(w, 'item-refused').length]).toEqual(['done', 0])
})

// ---- 2. Lead 755 (C) (3): a commit between turns on a detached HEAD is no branch switch (KNOWN_LIMITS 332) ----

// HEAD detached at `aaa1111` at the arm; between the 🟡's end and its kick HEAD moves to `bbb2222`, whose line holds
// `aaa1111` where `ancestor` (git's `merge-base --is-ancestor`), as loop-3's C50 tests switch a branch.
const detachedR = async ($: Engine, w: ReturnType<typeof world>, ancestor: boolean) => {
  w.ctl.git['symbolic-ref --quiet --short HEAD'] = { exitCode: 1 }
  w.ctl.git['rev-parse --short HEAD'] = { stdout: 'aaa1111\n' }
  await armA($, w)
  const armed = loopB(w).branch
  const skills = w.seen.skills.length
  await $.turn.complete(turn('Phase 0 done.\n🟡 COMPACTION STOP'))
  w.ctl.git['rev-parse --short HEAD'] = { stdout: 'bbb2222\n' }
  if (ancestor) w.ctl.git['merge-base --is-ancestor aaa1111 HEAD'] = { exitCode: 0 }
  await w.clock.advance(5000)
  await w.clock.settle()
  return { armed, kicked: w.seen.skills.length - skills }
}
test('PUB P18: r on a detached HEAD a commit made between the run\'s turns is followed, not halted as a branch switch', async ($, on) => {
  const w = world(on, twoR())
  const { armed, kicked } = await detachedR($, w, true)
  expect([armed, loopB(w).halted, linesA(w, 'branch-changed').length, loopB(w).branch, loopB(w).baseline, kicked])
    .toEqual(['detached aaa1111', null, 0, 'detached bbb2222', 1, 1])
})

test('PUB P18: r on a detached HEAD a checkout of a commit off its line between the run\'s turns still halts', async ($, on) => {
  const w = world(on, twoR())
  const { kicked } = await detachedR($, w, false)
  expect([loopB(w).halted, linesA(w, 'branch-changed').length, kicked])
    .toEqual(['the branch changed: detached aaa1111 to detached bbb2222; switch back to detached aaa1111 and resume, or resume to go on with detached bbb2222', 1, 0])
})

// ---- 3. Lead 736 (F): a resume takes the plan's title and `Needs:` of a row not started yet (DECISIONS 732 (B) (1)) ----

const PLAN_R = `${ROOT}/TODO_RUN.md`
test("PUB P18: r a resume takes the plan's new title and Needs line for a row not started yet; a started row's title stays", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Phase 0 stuck.\n🛑 BLOCKED STOP')
  const halted = loopB(w).halted
  w.files[PLAN_R] = String(w.files[PLAN_R]).replace('### Phase 2: Step 2', '### Phase 2: Step two, renamed').replace('### Phase 0: Step 0', '### Phase 0: Step zero, renamed')
    .replace(/(### Phase 2:[\s\S]*?- Needs: )none/, '$1phase 1')
  await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' }, wait: false })
  await w.clock.settle()
  expect([halted, loopB(w).halted, rowB(w, 2).title, rowB(w, 2).needs, rowB(w, 0).title, rowB(w, 1).needs]).toEqual(['blocked', null, 'Step two, renamed', [1], 'Step 0', []])
})
