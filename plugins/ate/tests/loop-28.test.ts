// Phase 18, fix turn Q (DECISIONS 845; fix turn A's items 2, 6, 7, 8, 9 and 10): validator 101's findings 2 to 4 (813
// (B)), validator 100's weaker points (812, 818 (B) (5)) and L-268's end kick words (816 (B)).
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, filesB, block, armA, endsA, raiseA, linesA, loopB, callAA, BACKLOG } from './kit'

const twoQ = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const claimQ = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const endKicksQ = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes('The last phase passed.'))
// git in the project's root: a repository with the tracked changes given and nothing untracked (loop-17's `gitT9`).
const gitQ = (w: ReturnType<typeof world>, tracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
}
// ATE's own writes that stand at the last phase's pass: the ledger, the plan's backlog and a checker's notes.
const OWN_Q = ['todo-ops/RUN/LEDGER.md', 'todo-ops/RUN/BACKLOG.md', 'todo-ops/RUN/evidence/phase-1.checker-1.md']
// A run at its end, waiting on the operator's QA sign-off (BL-1), as loop-17's `qaEndT8` brings it there; `before` runs
// just before the last phase's claim.
const qaEndQ = async ($: Engine, w: ReturnType<typeof world>, before: () => void = () => {}) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  before()
  await claimQ($, 'q1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
}

// ---- 1. Validator 101's finding 3: the end kick names what stands uncommitted (DECISIONS 813 (B) (3), 748 (D) (4)) ----

const STANDING_Q = `Uncommitted changes stand (${OWN_Q.join(', ')}), ATE's own writes among them: commit them by path before you end your turn.`
test("PUB P18: q the end kick held by the QA sign-off names the changes that stand uncommitted, ATE's own writes among them, to commit by path before the turn ends (no page)", async ($, on) => {
  const w = world(on, twoQ())
  await qaEndQ($, w, () => gitQ(w, OWN_Q))
  const sent = endKicksQ(w)
  expect([sent.length, sent.every(text => text.includes(`Commit the plan's files, by path. ${STANDING_Q} The run then waits on the operator for BL-1`))]).toEqual([1, true])
})

test("PUB P18: q the end kick held by the QA sign-off with nothing uncommitted is as before", async ($, on) => {
  const w = world(on, twoQ())
  await qaEndQ($, w, () => gitQ(w, []))
  const sent = endKicksQ(w)
  expect([sent.length, sent.some(text => text.includes('Uncommitted changes stand')), sent.every(text => text.includes("Commit the plan's files, by path. The run then waits on the operator for BL-1"))]).toEqual([1, false, true])
})

// ---- 2. Validator 100's weaker point: the sweep's completion outside a hold (DECISIONS 812, 732 (B) (2)) ----

const COMPLETE_Q = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
test("PUB P18: q the minute's sweep that completes a run waiting on an item answered outside this process tells the session the run is complete", async ($, on) => {
  const w = world(on, twoQ())
  await qaEndQ($, w)
  const held = JSON.parse(String(w.files[BACKLOG])) as { items: Record<string, unknown>[] }
  w.files[BACKLOG] = JSON.stringify({ ...held, items: held.items.map(item => (item.id === 'BL-1' ? { ...item, status: 'answered', answer: 'done', answeredAt: '2026-10-01T12:00:05.000Z', via: 'command' } : item)) })
  await w.clock.advance(70_000)
  await w.clock.settle()
  const told = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(COMPLETE_Q))
  expect([loopB(w).baseline, linesA(w, 'complete').length, told.length]).toEqual(['COMPLETE', 1, 1])
})

// ---- 3. Lead 726 (B): the tool's answer with an id that names no item logs no text the session passed as the id ----

test("PUB P18: q ATE's tool's answer whose id is not an item id is refused, and neither its line nor its reply holds that id; an id-shaped one is named", async ($, on) => {
  const w = world(on, twoQ())
  await qaEndQ($, w)
  const typed = 'sk-live-0123456789abcdef'
  const [odd, shaped] = [await callAA($, { action: 'answer', id: typed, value: 'done', words: 'Done.' }), await callAA($, { action: 'answer', id: 'BL-9', value: 'done', words: 'Done.' })]
  const lines = linesA(w, 'change-refused').map(line => String(line.why))
  expect([odd.includes(typed), lines.some(line => line.includes(typed)), odd.startsWith('**ATE · change refused**\n\nno item'), shaped.includes('no item BL-9 in the backlog'), lines.length]).toEqual([false, false, true, true, 2])
})
