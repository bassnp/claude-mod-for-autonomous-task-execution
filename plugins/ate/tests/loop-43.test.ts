// Phase 21, slice G (DECISIONS 892 (6) (a); 885 (7)): the plan page's publish prompt at a main turn's end where a prompt
// of ATE's has just gone. A plan page written and not published is owed one prompt at a main turn's end with no run armed
// (`pageOwedTold`); that end may already have sent a prompt of ATE's owed to it (`sendOwedSent`, `clearOwedSent`), which
// stands pending until a turn takes it. Where one is pending, the page's prompt stays owed and untold, so no two prompts
// of ATE's go at one end; a later main turn's end with none pending sends it once, as before. The tag in the names,
// `(fix2)`, picks these tests for each planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, ateA, endsA, linesA, loopB, turn, callAA, raiseA, RECORD_B, RUN_DIR } from './kit'

type World = ReturnType<typeof world>
const COMPLETE_G = 'ATE: the done page is on record, so the run is complete. The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP.'
const OWED_G = 'ATE: the plan page, todo-ops/RUN/plan.html, was written and is not published. Publish it now as a private page, without asking the operator first'
const CLAIM_G = 'Phase done.\n🟡 COMPACTION STOP'
const PASS_G = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
const PAGE_G = `${RUN_DIR}/plan.html`
const PAGE_TEXT_G = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_G = decodeURIComponent((import.meta as unknown as { url: string }).url).replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
// A plan of one phase with its page (as loop-42's `pageWorldF`): the plan checker's run on the page passes.
const pageWorldG = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [PAGE_G]: PAGE_TEXT_G })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const settleG = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// The agent ATE asked for, written out by hand as a spawn that took (as loop-42's `tookF`).
const tookG = (w: World) => {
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
const replyG = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await settleG(w)
}
// The page written marked done, its check passing and committed, with no main turn around the write: no main turn's end
// with the run armed has dropped its owed mark since (slice F's F2, first form).
const pageOutsideG = async ($: Engine, w: World) => {
  const content = String(w.files[PAGE_G]).replace(/<p>The plan[^<]*<\/p>/, '<p>The plan, done.</p>')
  w.files[PAGE_G] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_G, content } as never)
  await $.tool.call({ tool: 'Bash', tool_use_id: 'd1', command: `node "${ADDON_G}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: '' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: content }
  await settleG(w)
}
// A run with the page and a checker: its one phase passed with the QA sign-off (BL-1) open, the page written as above,
// BL-1 answered and the footer's minute passed, and the final re-check's PASS landing while main turn `m1` runs, so the
// run completes and its complete line is owed to `m1`'s end. Returns the prompts' mark taken just before the PASS.
const completedInTurnG = async ($: Engine, w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, CLAIM_G)
  await replyG($, w, tookG(w), PASS_G)
  await pageOutsideG($, w)
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  await settleG(w, 70_000)
  const id = tookG(w)
  await $.turn.start({ text: 'Is the run done?', turnId: 'm1' })
  const at = markG(w)
  await replyG($, w, id, 'VERDICT: PASS')
  return at
}
const markG = (w: World) => [w.seen.skills.length, w.seen.submits.length] as const
const sinceG = (w: World, at: readonly [number, number]) => [...w.seen.skills.slice(at[0]), ...w.seen.submits.slice(at[1])]
const owedG = (w: World) => w.seen.submits.filter(text => text.startsWith(OWED_G)).length
// The complete line's own turn, which takes its pending mark, ended on 🟢.
const completeTurnG = async ($: Engine, w: World) => {
  await $.turn.start({ text: COMPLETE_G, turnId: 'c1' })
  await $.turn.complete(turn('Built the one phase.\n🟢 COMPLETION STOP', { turnId: 'c1' }))
  await settleG(w)
}

test("PUB P21: G (fix2) a run completing while a main turn runs, its plan page written and not published: that turn's end sends the complete line alone; the page's prompt goes once at the next main turn's end", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldG(on)
  const at = await completedInTurnG($, w)
  const during = [loopB(w).armed, loopB(w).baseline, sinceG(w, at)]
  await $.turn.complete(turn('It is.', { turnId: 'm1' }))
  await settleG(w)
  const atEnd = [sinceG(w, at), linesA(w, 'publish-owed').length]
  await completeTurnG($, w)
  const later = [sinceG(w, at).slice(1).map(text => text.startsWith(OWED_G)), linesA(w, 'publish-owed').map(l => l.path)]
  await endsA($, w, 'Nothing more to do.')
  expect([during, atEnd, later, owedG(w), linesA(w, 'publish-owed').length])
    .toEqual([[false, 'COMPLETE', []], [[COMPLETE_G], 0], [[true], ['todo-ops/RUN/plan.html']], 1, 1])
})

test("PUB P21: G (fix2) with no run and nothing of ATE's pending, the main turn that wrote the plan page sends its prompt at its own end, once: the ending turn holds nothing", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldG(on)
  await $.session.start(START)
  await $.turn.start({ text: 'Draw the plan page.', turnId: 'm1' })
  const content = PAGE_TEXT_G.replace('<p>The plan.</p>', '<p>The plan, drawn.</p>')
  w.files[PAGE_G] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-drawn', file_path: PAGE_G, content } as never)
  await $.turn.complete(turn('The page is drawn.', { turnId: 'm1' }))
  await settleG(w)
  const atEnd = [owedG(w), w.seen.submits.length, linesA(w, 'publish-owed').map(l => l.path)]
  await endsA($, w, 'Waiting for your word.')
  expect([atEnd, owedG(w), linesA(w, 'publish-owed').length]).toEqual([[1, 1, ['todo-ops/RUN/plan.html']], 1, 1])
})

test("PUB P21: G (fix2) the page held at that end and published before the next main turn's end gets no prompt there, and its mark is cleared", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldG(on)
  await completedInTurnG($, w)
  await $.turn.complete(turn('It is.', { turnId: 'm1' }))
  await settleG(w)
  await $.turn.start({ text: COMPLETE_G, turnId: 'c1' })
  await $.tool.call({ tool: 'Read', tool_use_id: 'look', file_path: PAGE_G } as never)
  const published = (await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', file_path: PAGE_G } as never)) as { deny?: unknown }
  await $.turn.complete(turn('Built the one phase; the page is published.\n🟢 COMPLETION STOP', { turnId: 'c1' }))
  await settleG(w)
  await endsA($, w, 'Nothing more to do.')
  expect([published.deny ?? null, owedG(w), linesA(w, 'publish-owed').length]).toEqual([null, 0, 0])
})

test("PUB P21: G (fix2) the page held at that end, with a run armed before the next main turn's end, gets no prompt there, and its mark is dropped", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldG(on)
  await completedInTurnG($, w)
  await $.turn.complete(turn('It is.', { turnId: 'm1' }))
  await settleG(w)
  // A phase added to the completed plan, so an arm has something to run.
  w.files[`${ROOT}/TODO_RUN.md`] = `${String(w.files[`${ROOT}/TODO_RUN.md`])}\n${block(1, 'none', 'none')}`
  const armed = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text)
  await w.clock.settle()
  await completeTurnG($, w)
  expect([armed.includes(`ATE armed on ${ROOT}/todo-ops/RUN/LEDGER.md at phase 1`), loopB(w).armed, owedG(w), linesA(w, 'publish-owed').length]).toEqual([true, true, 0, 0])
})
