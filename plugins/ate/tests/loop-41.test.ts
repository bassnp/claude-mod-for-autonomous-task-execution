// Phase 21, slice D (DECISIONS 885 (7)): no prompt of ATE's waits behind another. Every send of a prompt into the session
// is traced (the evidence's table): each goes through the no-stacking bar (`kickBarred`: none while a kick is pending,
// none while a main turn runs, or owed to that turn's end), or is shown not to need it. The sends the trace found with no
// bar (the run's end and done-page kicks, the complete lines of an answer or the held go, an approve's text, a held
// answer step, the run act's kickoff) are owed to the running turn's end, once. And the three follow-ups slice C2 left on
// the same paths (DECISIONS 889 (4)), tagged `(recheck)`: the held answer's words, the typed answer's line, and one
// `resume` at the done page's hold.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, ateA, armA, endsA, linesA, loopB, turn, bandC, callAA, raiseA, beforeAA, boxE, RECORD_B, RUN_DIR } from './kit'
import type { ClassicHooks } from './kit'
import { heldTail } from '../hooks/look'

type World = ReturnType<typeof world>
const COMPLETE_D = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
const RECHECK_D = "every phase is done, and ATE's final re-check of every phase's assertions runs before the run completes; end your turn with ⏳ HANDS OFF STOP"
const DONE_D = 'every phase done; the run completes once the done page is on record: '
const RESUME_D = '; type resume to complete it as it stands'
const PASS_D = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
const oneD = () => filesB([block(0, 'none', 'none')])
const twoD = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
// Every prompt ATE sent: the phase skill's runs and the plain prompts.
const sentD = (w: World) => [...w.seen.skills, ...w.seen.submits]
const bypassD = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
const settleD = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// A main turn that runs, and its end. By default the turn of ATE's last kick, so the kick's pending mark is taken at its
// start and a bar the test reads is the running turn's alone.
const startD = ($: Engine, id: string, text?: string, w?: World) => $.turn.start({ text: text ?? `/ate:ate-phase ${w?.seen.skills.at(-1) ?? ''}`, turnId: id })
const endD = async ($: Engine, w: World, id: string, answer = "Here it is.\n⏳ HANDS OFF STOP — waiting on ATE") => {
  await $.turn.complete(turn(answer, { turnId: id }))
  await settleD(w)
}
const owedD = (w: World) => linesA(w, 'send-owed').map(l => [l.why, l.barred])
// A run with a checker, its spawns held so the test writes the agent out (as loop-40's `holdC` and `tookC`).
const armCheckedD = async ($: Engine, w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
}
const tookD = (w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no agent due to take out: baseline ${String(run.baseline)}, halted ${String(run.halted)}`)
  const id = `v${w.seen.spawns.length}`
  const recheck = run.recheck ?? null
  const rows = (JSON.parse(String(w.files[RECORD_B])) as { phases: { n: number; attempts: number }[] }).phases
  const pending = { agentId: id, index: run.baseline, model: 'haiku', at: Number(w.clock.now()),
    ...(recheck === null ? { attempt: rows.find(r => r.n === run.baseline)?.attempts ?? 1 } : { recheck: recheck.round }) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  return id
}
const replyD = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await settleD(w)
}
// The last phase claimed, its checker's PASS: the final re-check is due; then it is written out.
const recheckOutD = async ($: Engine, w: World) => {
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  return tookD(w)
}
const typedD = async ($: Engine, w: World, text: string) => {
  const out = await $.prompt.submit({ text, origin: { kind: 'composer' } as never, wait: false })
  await settleD(w)
  return out as { text?: string; drop?: string }
}
// A run with no checker whose one phase passed with the QA sign-off (BL-1) open: it waits on the operator.
const qaWaitD = async ($: Engine, w: World) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
}

// ---- The probe's two cases, and the guarded sends the trace pins here ----

test("PUB P21: D the band's Resume of a halt while a main turn runs sends no prompt until that turn ends, then exactly one", async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Hold on.' })).startsWith('paused: the run is halted')).toBe(true)
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  const ui = await bandC($)
  await ui.press({ key: 'resume' })
  await settleD(w)
  await ui.unmount()
  const during = [loopB(w).halted, sentD(w).length - sent, linesA(w, 'clear-kick-skipped').map(l => [l.barred, l.owed])]
  await endD($, w, 'm1')
  const atEnd = sentD(w).length - sent
  await startD($, 'm2', `/ate:ate-phase ${w.seen.skills.at(-1) ?? ''}`)
  await endD($, w, 'm2', 'Building phase 0.\n⏳ HANDS OFF STOP — awaiting the builder')
  expect([during, atEnd, sentD(w).length - sent]).toEqual([[null, 0, [['turn-running', 'turn-end']]], 1, 1])
})

test('PUB P21: D a typed resume into a running turn is the operator\'s own prompt carrying the kick, and no second ATE prompt follows it at that turn\'s end', async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  expect((await callAA($, { action: 'pause', words: 'Hold on.' })).startsWith('paused: the run is halted')).toBe(true)
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  const typed = await typedD($, w, 'resume')
  const during = [loopB(w).halted, sentD(w).length - sent, typeof typed.drop]
  await endD($, w, 'm1')
  expect([during, sentD(w).length - sent, linesA(w, 'clear-kick').length]).toEqual([[null, 1, 'string'], 1, 1])
})

test("PUB P21: D the final re-check's FAIL that lands while a main turn runs kicks the reopened phase only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  const r = await recheckOutD($, w)
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  await replyD($, w, r, 'Check 1 FAIL: exit 1\nVERDICT: FAIL phase 0')
  await settleD(w, 2000)
  const during = [loopB(w).baseline, sentD(w).length - sent]
  await endD($, w, 'm1')
  await settleD(w, 2000)
  expect([during, sentD(w).length - sent, linesA(w, 'recheck-reopened').length]).toEqual([[0, 0], 1, 1])
})

test('PUB P21: D a typed /ate arm while a run is armed and its kickoff pending is refused, and sends nothing', async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  const sent = sentD(w).length
  const again = (await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text
  await w.clock.settle()
  expect([String(again).includes('a run is armed here (phase 0 of 2)'), sentD(w).length - sent]).toEqual([true, 0])
})

// The done page's hold (as loop-18's T11 tests build it): the page, the plan checker's passing run, and git.
const PAGE_D = `${RUN_DIR}/plan.html`
const PAGE_TEXT_D = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_D = decodeURIComponent((import.meta as unknown as { url: string }).url).replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const pageWorldD = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...twoD(), [PAGE_D]: PAGE_TEXT_D })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const pageDoneD = async ($: Engine, w: World) => {
  const content = String(w.files[PAGE_D]).replace(/<p>The plan[^<]*<\/p>/, '<p>The plan, done.</p>')
  w.files[PAGE_D] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_D, content } as never)
  await $.tool.call({ tool: 'Bash', tool_use_id: 'd1', command: `node "${ADDON_D}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: '' }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: '' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: content }
}

test("PUB P21: D the minute's sweep while a main turn runs completes nothing and sends nothing until that turn has ended, then its complete line once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = pageWorldD(on)
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: 'n1', action: 'claim' } as never)
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  const held = String(loopB(w).waiting).startsWith(DONE_D)
  await pageDoneD($, w)
  await startD($, 'm1', 'Is the page committed?')
  const sent = sentD(w).length
  await settleD(w, 70_000)
  const during = [loopB(w).armed, sentD(w).length - sent]
  await endD($, w, 'm1')
  await settleD(w, 70_000)
  expect([held, during, loopB(w).baseline, sentD(w).slice(sent).filter(t => t.includes('ATE: the done page is on record, so the run is complete.')).length])
    .toEqual([true, [true, 0], 'COMPLETE', 1])
})

// ---- The sends the trace found with no bar, now owed to the running turn's end ----

test("PUB P21: D the run act's held kickoff whose minute meets a main turn still running goes only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await $.session.start(START)
  await bypassD($)
  await startD($, 's1', 'Start the run now.')
  const said = await callAA($, { action: 'run', words: 'start the run now' })
  await w.clock.settle()
  const sent = sentD(w).length
  await settleD(w, 61_000)
  const during = [loopB(w).heldStart ?? null, sentD(w).length - sent]
  await endD($, w, 's1', "The run starts in a minute.\n⏳ HANDS OFF STOP — waiting on ATE's kickoff")
  const atEnd = sentD(w).length - sent
  await settleD(w, 61_000)
  expect([said.includes('The kickoff goes in a minute'), during, atEnd, sentD(w).length - sent, owedD(w)]).toEqual([true, [null, 0], 1, 1, [['kickoff', 'turn-running']]])
})

test("PUB P21: D the run act's kickoff the store refused to hold, inside the session's running turn, goes at that turn's end, once, and the reply says so", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(beforeAA(on, 'store.set', e => {
    if ((e.value as { heldStart?: { kind?: string } } | null)?.heldStart?.kind === 'run') throw new Error('EIO: this set is refused for this test')
  }), twoD())
  await $.session.start(START)
  await bypassD($)
  await startD($, 's1', 'Start the run now.')
  const sent = sentD(w).length
  const said = await callAA($, { action: 'run', words: 'start the run now' })
  await w.clock.settle()
  const during = sentD(w).length - sent
  await endD($, w, 's1', "The run has started.\n⏳ HANDS OFF STOP — waiting on ATE's kickoff")
  expect([said.split('\n\n').at(-1), during, sentD(w).length - sent]).toEqual([
    "Its kickoff goes once this turn ends: the store refused to hold it, so no Undo minute was held; ATE's tool's stop ends the run.", 0, 1,
  ])
})

test('PUB P21: D the end kick of a run the final re-check\'s PASS completes while a main turn runs goes only at that turn\'s end, once', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  const r = await recheckOutD($, w)
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  await replyD($, w, r, PASS_D)
  const during = [loopB(w).armed, sentD(w).length - sent, linesA(w, 'end-kick').length]
  await endD($, w, 'm1', 'Here it is.')
  expect([during, sentD(w).length - sent, sentD(w).at(-1)?.includes(COMPLETE_D), owedD(w)]).toEqual([[false, 0, 0], 1, true, [['end-kick', 'turn-running']]])
})

test("PUB P21: D the done page's hold kick at the final re-check's PASS while a main turn runs goes only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  const v1 = tookD(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pageMark: { plan: null, checked: true, seq: 1 } }))
  await replyD($, w, v1, PASS_D)
  const r = tookD(w)
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  await replyD($, w, r, PASS_D)
  const held = () => sentD(w).slice(sent).filter(t => t.includes("The run's completion is held: ")).length
  const during = [String(loopB(w).waiting).startsWith(DONE_D), held()]
  await endD($, w, 'm1')
  expect([during, held(), sentD(w).length - sent, owedD(w)]).toEqual([[true, 0], 1, 1, [['done-kick', 'turn-running']]])
})

test("PUB P21: D the held go's complete line, whose minute meets a main turn running, goes only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await qaWaitD($, w)
  await startD($, 's1', 'I ran the QA. Done.')
  const said = await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  const sent = sentD(w).length
  await settleD(w, 70_000)
  const during = [loopB(w).armed, sentD(w).length - sent]
  await endD($, w, 's1', 'Answered.')
  expect([said.includes("The run completes after the footer's minute"), during, sentD(w).length - sent, sentD(w).at(-1)?.includes(COMPLETE_D), owedD(w)])
    .toEqual([true, [false, 0], 1, true, [['complete-line', 'turn-running']]])
})

test("PUB P21: D the box's answer that completes the run while a main turn runs sends its complete line only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await qaWaitD($, w)
  await startD($, 'm1', 'Is the page right?')
  const sent = sentD(w).length
  await boxE($, w, 'answer BL-1 done')
  const during = [loopB(w).armed, sentD(w).length - sent]
  await endD($, w, 'm1', 'It is.')
  expect([during, sentD(w).length - sent, sentD(w).at(-1)?.includes(COMPLETE_D), owedD(w)]).toEqual([[false, 0], 1, true, [['complete-line', 'turn-running']]])
})

test("PUB P21: D the band's Approve while a main turn runs sends its text only at that turn's end, once, and nothing else of ATE's goes with it", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  await endsA($, w, 'Need a YES to push.\n⏸️ APPROVAL STOP')
  const gate = loopB(w).gate
  await startD($, 'm1', 'What does the push do?')
  const sent = sentD(w).length
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleD(w)
  await ui.unmount()
  const during = [loopB(w).halted, sentD(w).length - sent]
  await endD($, w, 'm1', 'It pushes the branch.\n⏳ HANDS OFF STOP — waiting on the operator')
  expect([gate, during, sentD(w).length - sent, /^APPROVED by the operator /.test(String(sentD(w).at(-1))), owedD(w)]).toEqual(['approval', [null, 0], 1, true, [['answer', 'turn-running']]])
})

test("PUB P21: D a held answer step (a second session's approve) that the holder's minute meets with a main turn running goes only at that turn's end, once", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  const text = 'APPROVED by the operator (a typed reply in the terminal). Proceed. Continue without asking.'
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), heldStep: { kind: 'answer', text } }))
  await startD($, 'm1', undefined, w)
  const sent = sentD(w).length
  await settleD(w, 61_000)
  const during = [loopB(w).heldStep ?? null, sentD(w).length - sent]
  await endD($, w, 'm1')
  expect([during, sentD(w).length - sent, sentD(w).at(-1), owedD(w)]).toEqual([[null, 0], 1, text, [['answer', 'turn-running']]])
})

test('PUB P21: D an owed send whose turn\'s end kicks the run on itself is dropped there with one line, never stacked on that kick', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoD())
  await armA($, w)
  await endsA($, w, 'Need a YES to push.\n⏸️ APPROVAL STOP')
  await startD($, 'm1', 'What does the push do?')
  const ui = await bandC($)
  await ui.press({ key: 'approve' })
  await settleD(w)
  await ui.unmount()
  const sent = sentD(w).length
  // The turn's end claims the phase: with no checker it passes, and its own compaction and kick follow.
  await endD($, w, 'm1', 'Phase 0 done.\n🟡 COMPACTION STOP')
  await settleD(w, 2000)
  expect([sentD(w).length - sent, linesA(w, 'send-owed-skipped').map(l => [l.why, l.barred ?? l.changed])]).toEqual([1, [['answer', true]]])
})

// ---- The sends that need no guard: the condition that makes each safe ----

test('PUB P21: D /ate plan while a run goes here is refused and starts no skill', async ($, on) => {
  const w = world(on, twoD())
  const runs: string[] = []
  on('command.run', { command: 'ate:ate-plan' }, ($2, e) => {
    runs.push(String(e.args))
    return { text: '' }
  })
  await armA($, w)
  const said = String((await ateA($, 'plan a new goal')).text)
  await settleD(w)
  expect([said.includes('a run is going here'), runs.length]).toEqual([true, 0])
})

// ---- The three follow-ups slice C2 left (DECISIONS 889 (4)) ----

test("PUB P21: D (recheck) an answer in the operator's words that ends the last wait with the re-check owed says, in its reply, the footer and the wait, that the re-check runs after the minute and the run completes on its PASS", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  const ui = await bandC($)
  const said = await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  await w.clock.settle()
  const words = String(loopB(w).waiting)
  await ui.unmount()
  const toasts = w.seen.toasts.join('\n')
  await settleD(w, 70_000)
  expect([said.endsWith("\n\nThe final re-check runs after the footer's minute, and the run completes on its PASS; its Undo takes the answer back until then."),
    words, toasts.includes('the run completes after'), loopB(w).checkerDue, loopB(w).recheck?.round])
    .toEqual([true, "the final re-check runs after the footer's minute, and the run completes on its PASS", false, true, 1])
})

test("PUB P21: D (recheck) the held step's tail, which the footer's toast and the held wait's words read, names the re-check where the go makes it due", () => {
  expect([heldTail(null, true, true), heldTail(null, true), heldTail(2, true, true), heldTail(null, false, true)]).toEqual([
    "; the final re-check runs after the footer's minute, and the run completes on its PASS", "; the run completes after the footer's minute",
    "; phase 2 starts after the footer's minute", "; the run goes on after the footer's minute",
  ])
})

test('PUB P21: D (recheck) a typed answer that ends the last wait and makes the re-check due carries one ATE line saying it runs, and no second prompt', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  const sent = sentD(w).length
  const typed = await typedD($, w, 'deep blue')
  // The one prompt is the operator's own message, the line added to it.
  const line = `deep blue\n\nATE: BL-1 answered by this message. The run goes on: ${RECHECK_D}.`
  expect([typed.text, loopB(w).checkerDue, sentD(w).slice(sent)]).toEqual([line, true, [line]])
})

test("PUB P21: D (recheck) one typed resume at the done page's hold with no PASS standing: the re-check's PASS completes the run with no done page and no second hold", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  const { checkerDue: _due, recheck: _recheck, ...run } = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, waiting: `${DONE_D}the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed${RESUME_D}`, doneSeq: 1, doneBy: 'pass', pageMark: { plan: null, checked: true, seq: 1 } }))
  const first = await typedD($, w, 'resume')
  const spawns = w.seen.spawns.length
  const sent = sentD(w).length
  await replyD($, w, tookD(w), PASS_D)
  const told = sentD(w).slice(sent)
  expect([String(first.text).endsWith(RECHECK_D + '.'), loopB(w).armed, loopB(w).waiting ?? null, linesA(w, 'complete').map(l => l.by), linesA(w, 'complete-held').length,
    w.seen.spawns.length - spawns, told.length, told.at(-1)?.includes("the operator's resume completes the run with no done page"), told.at(-1)?.includes(COMPLETE_D)])
    .toEqual([true, false, null, ['resume'], 0, 0, 1, true, true])
})

test("PUB P21: D (recheck) ATE's tool's resume at the done page's hold counts for the page too: the re-check's PASS completes with no second hold", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  const { checkerDue: _due, recheck: _recheck, ...run } = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, waiting: `${DONE_D}the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed${RESUME_D}`, doneSeq: 1, doneBy: 'pass', pageMark: { plan: null, checked: true, seq: 1 } }))
  await callAA($, { action: 'resume', words: 'Complete it as it stands.' })
  await settleD(w)
  await replyD($, w, tookD(w), PASS_D)
  expect([loopB(w).armed, linesA(w, 'complete').map(l => l.by), linesA(w, 'complete-held').length]).toEqual([false, ['resume'], 0])
})

// The run's later PASS then reads no resume (`completed`), so it holds for the page as any last PASS does.
test("PUB P21: D (recheck) the resume counts for its re-check's round alone: a FAIL that reopens the phase drops it", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneD())
  await armCheckedD($, w)
  await endsA($, w, 'Phase done.\n🟡 COMPACTION STOP')
  await replyD($, w, tookD(w), PASS_D)
  const { checkerDue: _due, recheck: _recheck, ...run } = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, waiting: `${DONE_D}the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed${RESUME_D}`, doneSeq: 1, doneBy: 'pass', pageMark: { plan: null, checked: true, seq: 1 } }))
  await typedD($, w, 'resume')
  await replyD($, w, tookD(w), 'FAIL `node check.mjs 0` (phase 0): exit 1\nVERDICT: FAIL phases 0')
  expect([loopB(w).doneBy ?? null, loopB(w).armed, loopB(w).baseline, linesA(w, 'recheck-reopened').length, linesA(w, 'complete').length]).toEqual([null, true, 0, 1, 0])
})
