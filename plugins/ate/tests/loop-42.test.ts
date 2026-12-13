// Phase 21, slice F (DECISIONS 891 (4) (a)): the completion at a final re-check's PASS whose done page is on record
// already. A run with a plan page completes only once the done page is on record (`doneOwed`); a PASS reached from an
// answered wait can find it there, redrawn, checked and committed while the run waited on the operator. Nothing is owed
// then, so that PASS completes the run at once: no hold, no kick asking for a page that is there, the complete line
// with its checker, and one prompt in the sweep's words for a page on record, through the no-stacking bar. A record
// that cannot be read still holds; a git read that fails is said as an answer's completion says it; and the last
// phase's own pass, where the page cannot yet be on record, holds as before. The tag in the names, `(fix)`, picks these
// tests for each planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, ateA, endsA, linesA, loopB, turn, callAA, raiseA, beforeAA, RECORD_B, RUN_DIR } from './kit'

type World = ReturnType<typeof world>
const COMPLETE_F = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
const ON_RECORD_F = 'ATE: the done page is on record, so the run is complete. '
const DONE_F = 'every phase done; the run completes once the done page is on record: '
const RESUME_F = '; type resume to complete it as it stands'
const UNDRAWN_F = 'the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed'
const CLAIM_F = 'Phase done.\n🟡 COMPACTION STOP'
const PASS_F = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
const PAGE_F = `${RUN_DIR}/plan.html`
const PAGE_TEXT_F = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_F = decodeURIComponent((import.meta as unknown as { url: string }).url).replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
// A plan of one phase with its page (as loop-41's `pageWorldD`): the plan checker's run on the page passes.
const pageWorldF = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [PAGE_F]: PAGE_TEXT_F })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const settleF = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
const armF = async ($: Engine, w: World, words = ' validate') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md${words}`)
  await w.clock.settle()
}
// The agent ATE asked for, written out by hand as a spawn that took (as loop-40's `tookC`; the kit's held spawn mints no id).
const tookF = (w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no agent due to take out: baseline ${String(run.baseline)}, halted ${String(run.halted)}, waiting ${String(run.waiting)}`)
  const id = `v${w.seen.spawns.length}`
  const recheck = run.recheck ?? null
  const rows = (JSON.parse(String(w.files[RECORD_B])) as { phases: { n: number; attempts: number }[] }).phases
  const pending = { agentId: id, index: run.baseline, model: 'haiku', at: Number(w.clock.now()),
    ...(recheck === null ? { attempt: rows.find(r => r.n === run.baseline)?.attempts ?? 1 } : { recheck: recheck.round }) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  return id
}
const replyF = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await settleF(w)
}
// A run with a plan page and a checker whose one phase passed with the QA sign-off (BL-1) open: it waits on the operator.
const waitsF = async ($: Engine, w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
  await armF($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, CLAIM_F)
  await replyF($, w, tookF(w), PASS_F)
}
// The done page made while the run waits, in the turn of the end's kick, as that kick asks: written marked done, the plan
// checker's passing run on it, git with nothing uncommitted and the page at HEAD as it is on the disk, and the turn ended
// on 🔵 for the item the run waits on.
const pageDoneF = async ($: Engine, w: World) => {
  await $.turn.start({ text: `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`, turnId: 'p1' })
  const content = String(w.files[PAGE_F]).replace(/<p>The plan[^<]*<\/p>/, '<p>The plan, done.</p>')
  w.files[PAGE_F] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_F, content } as never)
  await $.tool.call({ tool: 'Bash', tool_use_id: 'd1', command: `node "${ADDON_F}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: '' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: content }
  await $.turn.complete(turn('The page is redrawn marked done and committed.\n🔵 HANDOFF STOP — your QA sign-off (BL-1)', { turnId: 'p1' }))
  await settleF(w)
}
// BL-1 answered through ATE's tool in the operator's words, its footer's minute passed: the final re-check is due.
const answeredF = async ($: Engine, w: World) => {
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  await settleF(w, 70_000)
}
// Every prompt ATE sent since a mark: the phase skill's runs, then the plain prompts.
const markF = (w: World) => [w.seen.skills.length, w.seen.submits.length] as const
const sinceF = (w: World, at: readonly [number, number]) => [...w.seen.skills.slice(at[0]), ...w.seen.submits.slice(at[1])]
// What each done-page hold's `complete-held` line owed, and each done-page kick.
const heldF = (w: World) => linesA(w, 'complete-held').filter(l => l.why === 'done-page').map(l => l.owed)
const kickedF = (w: World) => linesA(w, 'done-kick').map(l => l.owed)

test("PUB P21: F (fix) a final re-check PASS reached from an answered wait, the done page on record already, completes the run at once: no hold, no done-page kick, the complete line with its checker, and one prompt in the sweep's words", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on)
  await waitsF($, w)
  await pageDoneF($, w)
  const waited = [loopB(w).halted, loopB(w).waiting]
  await answeredF($, w)
  const due = [loopB(w).armed, loopB(w).recheck, loopB(w).waiting ?? null]
  const at = markF(w)
  const endKicks = linesA(w, 'end-kick').length
  const id = tookF(w)
  await replyF($, w, id, 'VERDICT: PASS')
  const atPass = [loopB(w).armed, loopB(w).baseline, loopB(w).waiting ?? null, heldF(w), kickedF(w), linesA(w, 'end-kick').length - endKicks,
    linesA(w, 'complete').map(l => [l.phase, l.by ?? null, l.validatedBy]), sinceF(w, at)]
  // The minute's sweep finds a run complete: nothing more is said, and no second complete line is written.
  await settleF(w, 70_000)
  expect([waited, due, atPass, sinceF(w, at).length, linesA(w, 'complete').length])
    .toEqual([[null, 'every phase done; 1 item waits on you (BL-1)'], [true, { round: 1, blanks: 0 }, null],
      [false, 'COMPLETE', null, [], [], 0, [[0, null, id]], [`${ON_RECORD_F}${COMPLETE_F}.`]], 1, 1])
})

test("PUB P21: F (fix) that PASS while a main turn runs completes the run at once, and its one prompt is owed to that turn's end and sent there once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on)
  await waitsF($, w)
  await pageDoneF($, w)
  await answeredF($, w)
  const id = tookF(w)
  await $.turn.start({ text: 'Is the run done?', turnId: 'm1' })
  const at = markF(w)
  const owed = linesA(w, 'send-owed').length
  await replyF($, w, id, 'VERDICT: PASS')
  const during = [loopB(w).armed, heldF(w), sinceF(w, at), linesA(w, 'send-owed').slice(owed).map(l => [l.why, l.barred])]
  await $.turn.complete(turn('It is.', { turnId: 'm1' }))
  await settleF(w)
  await settleF(w, 70_000)
  expect([during, sinceF(w, at), linesA(w, 'send-owed-sent').map(l => l.why)])
    .toEqual([[false, [], [], [['complete-line', 'turn-running']]], [`${ON_RECORD_F}${COMPLETE_F}.`], ['complete-line']])
})

// The page's read fails at the PASS (a failing disk's), so what the done page owes cannot be read: the completion is held
// on that, never taken as a page on record. The kit's engine skips a test's hook that throws and answers the read with
// its own words, as loop-3's `NOTICE_Z` holds them.
test("PUB P21: F (fix) a done page whose record cannot be read at that PASS still holds the completion, in the unread words, with the hold's one kick", { timeoutMs: 30_000 }, async ($, on) => {
  const fail = { on: false }
  const w = pageWorldF(beforeAA(on, 'fs.read', e => {
    if (fail.on && String(e.path).replace(/\\/g, '/').endsWith('/plan.html')) throw new Error('EIO: the page could not be read')
  }))
  await waitsF($, w)
  await pageDoneF($, w)
  await answeredF($, w)
  const id = tookF(w)
  fail.on = true
  await replyF($, w, id, 'VERDICT: PASS')
  fail.on = false
  const owed = "the done page's record could not be read (no implementation for fs.read)"
  expect([loopB(w).armed, loopB(w).baseline, loopB(w).waiting, heldF(w), kickedF(w), linesA(w, 'complete').length])
    .toEqual([true, 0, `${DONE_F}${owed}${RESUME_F}`, [owed], [owed], 0])
})

test("PUB P21: F (fix) a git read that fails in the repository at that PASS is said once, as an answer's completion says it, and the run completes at once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on)
  await waitsF($, w)
  await pageDoneF($, w)
  await answeredF($, w)
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 128, stderr: 'fatal: index file corrupt' }
  const why = 'git diff failed: fatal: index file corrupt'
  const at = markF(w)
  const toasts = w.seen.toasts.length
  await replyF($, w, tookF(w), 'VERDICT: PASS')
  expect([loopB(w).armed, loopB(w).baseline, heldF(w), linesA(w, 'claim-unchecked').map(l => l.why),
    w.seen.toasts.slice(toasts).filter(text => text.includes('could not read git')), sinceF(w, at)])
    .toEqual([false, 'COMPLETE', [], [why], [`ATE: the check for uncommitted changes could not read git (${why}), so the claim was taken as it is.`],
      [`${ON_RECORD_F}The changes left uncommitted could not be read (${why}): commit the plan's files by path before you ask what next. ${COMPLETE_F}.`]])
})

// The completion's write of the record is refused (as loop-40's halt at COMPLETE): the run halts, and nothing says it is
// complete.
test('PUB P21: F (fix) a completion at that PASS whose record cannot be written halts the run and tells the session nothing of a completion', { timeoutMs: 30_000 }, async ($, on) => {
  const refuse = { on: false }
  const w = pageWorldF(beforeAA(on, 'fs.write', e => {
    const path = String(e.path)
    if (refuse.on && path.endsWith('RUN.json') && !path.includes('backlog')) throw new Error('EIO: this write is refused for this test')
  }))
  await waitsF($, w)
  await pageDoneF($, w)
  await answeredF($, w)
  const id = tookF(w)
  const at = markF(w)
  refuse.on = true
  await replyF($, w, id, 'VERDICT: PASS')
  refuse.on = false
  expect([typeof loopB(w).halted, loopB(w).armed, loopB(w).baseline, heldF(w), linesA(w, 'complete').length, sinceF(w, at).filter(text => text.includes('the run is complete')).length])
    .toEqual(['string', true, 'COMPLETE', [], 0, 0])
})

// ---- Unchanged: the page not on record holds the completion, in `doneOwed`'s own words ----

test("PUB P21: F (fix) that PASS with the page not redrawn in the wait still holds for the done page, in doneOwed's words, with the hold's one kick led by the pass", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on)
  await waitsF($, w)
  await answeredF($, w)
  const at = markF(w)
  await replyF($, w, tookF(w), 'VERDICT: PASS')
  const kicks = sinceF(w, at)
  expect([loopB(w).armed, loopB(w).baseline, loopB(w).waiting, heldF(w), kickedF(w), kicks.length, kicks[0]?.includes(`The last phase passed. Read RUN_LIFE.md in this skill's folder first. The run's completion is held: ${UNDRAWN_F}.`), linesA(w, 'complete').length])
    .toEqual([true, 0, `${DONE_F}${UNDRAWN_F}${RESUME_F}`, [UNDRAWN_F], [UNDRAWN_F], 1, true, 0])
})

test("PUB P21: F (fix) the last phase's own pass is unchanged: with a plan page and no checker it holds for the done page, one complete-held line and the hold's kick, and no end kick", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldF(on)
  await armF($, w, '')
  const at = markF(w)
  await endsA($, w, CLAIM_F)
  const kicks = sinceF(w, at)
  expect([loopB(w).armed, loopB(w).baseline, loopB(w).waiting, heldF(w), kickedF(w), kicks.length, kicks[0]?.includes(`The last phase passed. Read RUN_LIFE.md in this skill's folder first. The run's completion is held: ${UNDRAWN_F}.`),
    linesA(w, 'complete').length, linesA(w, 'end-kick').length])
    .toEqual([true, 0, `${DONE_F}${UNDRAWN_F}${RESUME_F}`, [UNDRAWN_F], [UNDRAWN_F], 1, true, 0, 0])
})
