// Phase 17, fix turn T5 (DECISIONS 796 (B), 378 (6)): a paused run's resume after the operator's reply typed in a session
// of the project that does not hold the run (validator 96's DEFECT: a new process after the launcher's crash restart or
// the restart line, or a second window), and the plan page's gate's small gaps (validator 96's lines 26 and 30).
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import * as loopT5 from '../hooks/loop'
import { test, world, ROOT, RUN_DIR, filesA, filesB, block, armA, callAA, linesA, loopB, HALTED_B } from './kit'

// ---- 1. The operator's reply at a pause, in a session that does not hold the run (validator 96's probes A and B) ----

const PLAN_T5 = `${ROOT}/TODO_RUN.md`
const KEY_T5 = `loop:${ROOT}`
const MESSAGES_T5 = `${ROOT}/.ate/OPERATOR_MESSAGES.md`
const RESUMED_T5 = 'resumed: the halt is lifted, and the run goes on'
// The refusal's start; its whole words are pinned by loop-14's `CHANGED_T`.
const CHANGED_T5 = "**ATE · change refused**\n\nthe plan changed after the operator's last message: "
const typedT5 = ($: Engine, text: string, kind = 'composer') => $.prompt.submit({ text, origin: { kind } as never, wait: false })
const replyT5 = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await typedT5($, text)
  await w.clock.settle()
}
const pausedT5 = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await replyT5($, w, 'I also want a --lines option; plan it.')
  expect((await callAA($, { action: 'pause', words: 'I also want a --lines option; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  return w
}
const changePlanT5 = (w: ReturnType<typeof world>) => { w.files[PLAN_T5] = `${String(w.files[PLAN_T5])}\n### Phase 2: Lines\n- Slice type: vertical\n` }
// This session made one that does not hold the run: the stored run as another session holds it, under another process's
// mark. `live`: a second window, its beat the holder's last; else a process that has ended (validator 96's
// `heldByEnded`), its beat long lapsed. It answers the step that hands the run back to this session as its holder, the
// mark a reply moved kept.
const elsewhereT5 = (w: ReturnType<typeof world>, live: boolean) => {
  const held = loopB(w)
  const other = live ? { owner: 'second-window', mark: 'second-process', beat: held.beat } : { owner: 'ended-session', mark: 'ended-process', beat: 1 }
  w.store.set(KEY_T5, JSON.stringify({ ...held, ...other }))
  return () => { w.store.set(KEY_T5, JSON.stringify({ ...loopB(w), owner: held.owner, mark: held.mark, beat: held.beat })) }
}

test("PUB P17: T5 the operator's reply in a session of another process, the paused run's holder gone, moves the plan's mark: the resume there is taken", async ($, on) => {
  const w = await pausedT5($, on)
  changePlanT5(w)
  elsewhereT5(w, false)
  const mark = loopB(w).planMark
  await replyT5($, w, 'Yes, the updated plan is right: go on.')
  const moved = loopB(w).planMark !== mark
  expect([moved, await callAA($, { action: 'resume', words: 'Yes, the updated plan is right: go on.' })]).toEqual([true, RESUMED_T5])
})

test("PUB P17: T5 the operator's reply in a second window while the holder lives moves the plan's mark, never into the holder's messages file: the holder's resume is taken", async ($, on) => {
  const w = await pausedT5($, on)
  changePlanT5(w)
  const back = elsewhereT5(w, true)
  await replyT5($, w, 'From my second window: yes, the updated plan is right.')
  back()
  const taken = await callAA($, { action: 'resume', words: 'From my second window: yes, the updated plan is right.' })
  const kept = String(w.files[MESSAGES_T5] ?? '')
  expect([kept.includes('plan it.'), kept.includes('From my second window'), taken]).toEqual([true, false, RESUMED_T5])
})

test("PUB P17: T5 a message before the plan's last change, in a session of another process or in a second window, refuses the resume", async ($, on) => {
  const w = await pausedT5($, on)
  const ended = elsewhereT5(w, false)
  await replyT5($, w, 'A new phase of its own, after phase 1.')
  changePlanT5(w)
  const there = await callAA($, { action: 'resume', words: 'A new phase of its own, after phase 1.' })
  ended()
  const back = elsewhereT5(w, true)
  await replyT5($, w, 'From my second window: and a --words option too.')
  changePlanT5(w)
  back()
  const holder = await callAA($, { action: 'resume', words: 'From my second window: and a --words option too.' })
  expect([there.startsWith(CHANGED_T5), holder.startsWith(CHANGED_T5), loopB(w).halted !== null]).toEqual([true, true, true])
})

test("PUB P17: T5 in a session that does not hold the paused run, ATE's own kick, a task notification and an agent's text are no reply", async ($, on) => {
  const w = await pausedT5($, on)
  changePlanT5(w)
  elsewhereT5(w, false)
  const mark = loopB(w).planMark
  await typedT5($, '/ate:ate-phase Sent by ATE: the run goes on', 'plugin')
  await typedT5($, 'A background task finished.', 'task-notification')
  await typedT5($, 'The helper says: done, go on.', 'peer-send-message')
  await typedT5($, 'The coordinator says: go on.', 'coordinator')
  await w.clock.settle()
  const said = await callAA($, { action: 'resume', words: 'Go on.' })
  expect([loopB(w).planMark === mark, said.startsWith(CHANGED_T5)]).toEqual([true, true])
})

test('PUB P17: T5 a message in a session that does not hold the run writes nothing while the run is not paused: running, or halted by another halt', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  elsewhereT5(w, true)
  const running = String(w.store.get(KEY_T5))
  await replyT5($, w, 'How is it going?')
  const afterRunning = String(w.store.get(KEY_T5))
  w.store.set(KEY_T5, JSON.stringify({ ...loopB(w), halted: HALTED_B }))
  const halted = String(w.store.get(KEY_T5))
  await replyT5($, w, 'I see the halt.')
  expect([afterRunning === running, String(w.store.get(KEY_T5)) === halted, loopB(w).planMark]).toEqual([true, true, undefined])
})

// The arming is read at the message and again in its queue step: the kit cannot place a re-arm between the two, so the
// rule is held where both paths decide it (`pauseStands`).
test('PUB P17: T5 a reply marks only the pause of the arming it read: another arming, a run not paused or no run is none', () => {
  const stands = (loopT5 as unknown as { pauseStands?: (now: unknown, read: unknown) => boolean }).pauseStands
  const read = { armed: true, epoch: 3, halted: "paused through ATE's tool", haltBy: 'pause' }
  const nows = [read, { ...read, epoch: 4 }, { ...read, halted: HALTED_B, haltBy: undefined }, { ...read, halted: null, haltBy: undefined }, null]
  expect(nows.map(now => stands?.(now, read) ?? 'no rule')).toEqual([true, false, false, false, false])
})

// The controller's ruling on a security review (DECISIONS 797 (1)): a second session's SDK host is not the operator's
// reply, as `operatorAct` counts no SDK host's act in a session that does not hold the run (DECISIONS 557, 617 (1)).
test("PUB P17: T5 an SDK host's message in a session that does not hold the paused run moves no mark: the resume stays refused", async ($, on) => {
  const w = await pausedT5($, on)
  changePlanT5(w)
  elsewhereT5(w, false)
  const mark = loopB(w).planMark
  await typedT5($, 'Yes, the updated plan is right: go on.', 'sdk')
  await w.clock.settle()
  const said = await callAA($, { action: 'resume', words: 'Yes, the updated plan is right: go on.' })
  expect([loopB(w).planMark === mark, said.startsWith(CHANGED_T5)]).toEqual([true, true])
})

// ---- 2. The plan page's gate (validator 96's lines 26 and 30) ----

const PAGE_T5 = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T5 = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const OTHER_T5 = `${ROOT}/notes/other.html`
const URL_T5 = 'https://claude.ai/artifact/x'
const LOOK_T5 = 'ate: todo-ops/RUN/plan.html has no look at its final file on record'
const publishT5 = async ($: Engine, input: Record<string, unknown>) => {
  const out = (await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', ...input } as never)) as { result?: unknown; deny?: unknown }
  return out.deny === undefined ? `taken: ${String(out.result)}` : String(out.deny)
}
const readT5 = ($: Engine, input: Record<string, unknown>) => $.tool.call({ tool: 'Read', tool_use_id: 'look', ...input } as never)
const shortT5 = (text: string) => (text.startsWith('taken') ? 'taken' : text.startsWith(LOOK_T5) ? 'refused' : text)

// 2.1: an `{ artifact, path }` source copies another artifact's published file, which is no local one.
test("PUB P17: T5 another artifact's file named in files is no local source, in a list or as a map's value; a local source beside it is still gated", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_T5]: PAGE_TEXT_T5, [OTHER_T5]: '<p>other</p>\n' })
  await armA($, w)
  const theirs = { artifact: URL_T5, path: 'todo-ops/RUN/plan.html' }
  const inputs: Record<string, unknown>[] = [
    { file_path: OTHER_T5, files: [theirs] },
    { file_path: OTHER_T5, files: { 'p.html': theirs } },
    { file_path: OTHER_T5, files: [theirs, { path: 'todo-ops/RUN/plan.html' }] },
    { file_path: OTHER_T5, files: { 'p.html': theirs, 'q.html': PAGE_T5 } },
    { file_path: PAGE_T5, files: [theirs] },
  ]
  const said: string[] = []
  for (const input of inputs) said.push(shortT5(await publishT5($, input)))
  expect([said, linesA(w, 'publish-refused').length]).toEqual([['taken', 'taken', 'refused', 'refused', 'refused'], 3])
})

// The controller's ruling on a security review (DECISIONS 797 (2)): only an `artifact` that is a non-empty string, as
// the tool's schema has it, makes an entry another artifact's file; any other entry's `path` or `from` is a local source.
test("PUB P17: T5 a files entry whose artifact is no non-empty string is a local source: an empty or blank one, a null, a number and false are each gated", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_T5]: PAGE_TEXT_T5, [OTHER_T5]: '<p>other</p>\n' })
  await armA($, w)
  const inputs: Record<string, unknown>[] = [
    { file_path: OTHER_T5, files: [{ artifact: '', path: 'todo-ops/RUN/plan.html' }] },
    { file_path: OTHER_T5, files: [{ artifact: '  ', path: 'todo-ops/RUN/plan.html' }] },
    { file_path: OTHER_T5, files: [{ artifact: null, path: 'todo-ops/RUN/plan.html' }] },
    { file_path: OTHER_T5, files: { 'p.html': { artifact: 0, from: 'todo-ops/RUN/plan.html' } } },
    { file_path: OTHER_T5, files: { 'p.html': { artifact: false, from: 'todo-ops/RUN/plan.html' } } },
  ]
  const said: string[] = []
  for (const input of inputs) said.push(shortT5(await publishT5($, input)))
  expect([said, linesA(w, 'publish-refused').length]).toEqual([inputs.map(() => 'refused'), inputs.length])
})

// 2.2: a page of 2400 lines, past the Read tool's own reach of 2000 where no `limit` is given.
const LONG_T5 = ['<html><body>', ...Array.from({ length: 2398 }, (_, k) => `<p>line ${k + 2}</p>`), '</body></html>', ''].join('\n')
const LONG_REFUSED_T5 = "ate: todo-ops/RUN/plan.html has no look at its final file on record (no whole Read of it is kept): read the whole file, in one Read " +
  'or in parts that together reach every line (a Read the host cuts short at its token cap counts for the lines it shows), or have the ' +
  'pictures checker look at it, then publish again; the file has 2400 lines, more than the Read tool reads with no `limit` (2000), so its whole Read ' +
  "gives a `limit` of 2400 or more, from line 1; ATE's own status-block write changes the file too, so a look after it is needed. This refusal is " +
  "ATE's, not the host's: publish again once the look is made."

test("PUB P17: T5 a plan page past the Read tool's own reach is refused in words that name its lines and the limit its whole Read needs; a Read with that limit makes the look", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_T5]: LONG_T5 })
  await armA($, w)
  await readT5($, { file_path: PAGE_T5 })
  const unlimited = await publishT5($, { file_path: PAGE_T5 })
  await readT5($, { file_path: PAGE_T5, limit: 2400 })
  const looked = await publishT5($, { file_path: PAGE_T5, url: URL_T5 })
  expect([unlimited, shortT5(looked)]).toEqual([LONG_REFUSED_T5, 'taken'])
})
