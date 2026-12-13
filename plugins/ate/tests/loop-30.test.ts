// Phase 18, fix turn T (DECISIONS 847 (D), (E)): a banner's claim passes the tool's claim's gates, the plan page's redraw
// and, while the run waits on the operator after a 🔵, the commit too; and the re-kick cap's line while the run waits.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_DIR, filesB, block, armA, endsA, linesA, rowB, loopB } from './kit'

const twoT = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const kicksT = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits]
// git in the project's root: a repository with the tracked changes given and nothing untracked (loop-29's `gitR`).
const gitT = (w: ReturnType<typeof world>, tracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
}

// ---- 1. A 🟡 the session ends on passes the plan page's redraw gate, as the tool's claim does (847 (D)) ----

const PAGE_T = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const PLAN_T = `${ROOT}/TODO_RUN.md`
// The tool's refusal while the plan changed after its page was last redrawn and checked (loop-16's `REDRAW_T6`).
const REDRAW_T = "ATE took nothing: the plan changed after its page, todo-ops/RUN/plan.html, was last redrawn and checked; redraw the page by the " +
  "plan skill's §7 and §8 whole (its check, its four checkers, its last look and its commit), then claim again."
const pageArmedT = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, { ...twoT(), [PAGE_T]: PAGE_TEXT_T })
  await armA($, w)
  gitT(w, [])
  return w
}

test("PUB P18: t a 🟡 the session ends on with the plan page not redrawn after the plan's change is refused as the tool's claim is, in its words, every time, each on the re-kick cap", async ($, on) => {
  const w = await pageArmedT($, on)
  w.files[PLAN_T] = String(w.files[PLAN_T]).replace('`node check.mjs 1` exits 0.', '`node check.mjs 1` exits 0 and prints 13.')
  const rekicks = loopB(w).rekicks as number
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const first = [rowB(w, 0).status, kicksT(w).filter(text => text.includes(REDRAW_T)).length, loopB(w).rekicks - rekicks]
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([...first, rowB(w, 0).status, kicksT(w).filter(text => text.includes(REDRAW_T)).length, loopB(w).rekicks - rekicks,
    linesA(w, 'item-refused').map(line => line.why)])
    .toEqual(['in-progress', 1, 1, 'in-progress', 2, 2, [REDRAW_T.slice('ATE took nothing: '.length, -1), REDRAW_T.slice('ATE took nothing: '.length, -1)]])
})

test('PUB P18: t a 🟡 the session ends on with the plan page as it was checked at the arm is taken at once', async ($, on) => {
  const w = await pageArmedT($, on)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([rowB(w, 0).status, linesA(w, 'item-refused').length]).toEqual(['done', 0])
})

// ---- 2. A 🟡 while the run waits on the operator after a 🔵 passes the same gates (847 (D)) ----

const NOT_COMMITTED_T = "ATE took nothing: the phase's work is not committed (src/x.mjs); commit it by path, then claim again."
// Phase 1 needs phase 0, so a 🔵 on phase 0 parks it and the run waits on the operator.
const waitingT = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  await endsA($, w, 'Which colour, blue or red?\n🔵 HANDOFF STOP')
  return w
}

test("PUB P18: t a 🟡 the session ends on while the run waits after a 🔵, with changes it did not commit, is refused as the tool's claim is, and the attempt's next 🟡 is taken", async ($, on) => {
  const w = await waitingT($, on)
  const waited = [rowB(w, 0).status, typeof loopB(w).waiting]
  gitT(w, ['src/x.mjs'])
  await endsA($, w, 'Blue: phase 0 done.\n🟡 COMPACTION STOP')
  const first = [rowB(w, 0).status, loopB(w).waiting ?? null, kicksT(w).filter(text => text.includes(NOT_COMMITTED_T)).length,
    linesA(w, 'item-refused').filter(line => String(line.why).includes("the phase's work is not committed (src/x.mjs)")).length]
  await endsA($, w, 'Blue: phase 0 done.\n🟡 COMPACTION STOP')
  expect([...waited, ...first, rowB(w, 0).status]).toEqual(['parked', 'string', 'in-progress', null, 1, 1, 'done'])
})

// ---- 3. The re-kick cap's line while the run waits names the cap it stopped at (fix turn R's item 8) ----

test("PUB P18: t a 🟡 while the run waits after a 🔵, at the re-kick cap, is logged turn-while-waiting naming the cap", async ($, on) => {
  const w = await waitingT($, on)
  const cap = (loopB(w).cap ?? 12) as number
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), rekicks: cap }))
  await endsA($, w, 'Blue: phase 0 done.\n🟡 COMPACTION STOP')
  expect([rowB(w, 0).status, linesA(w, 'turn-while-waiting').map(line => [line.banner, line.cap])]).toEqual(['parked', [['🟡 COMPACTION STOP', cap]]])
})
