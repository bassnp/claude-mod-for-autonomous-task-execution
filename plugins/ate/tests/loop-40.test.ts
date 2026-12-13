// Phase 21, slice C (DECISIONS 885 (6)): the final re-check before done. At the last phase's PASS, where the run has a
// checker and a plan, ATE spawns one fresh agent of its own (`ate:recheck`, registered like the checker but at high
// effort, on the checker's model, never offered to the session) in place of the completion; its brief lists each
// distinct command of the phases' Executable assertions once, with the phases that name it, and each assertion with no
// command as text, never a live probe. Its PASS completes the run by today's exits; its FAIL reopens the phases it names
// as new attempts, kicked with its answer file as their reasons, and the re-check runs again once they pass; a reply with
// no verdict (or naming no phase the run has) gets one more, and a second in a row halts. The tag in the names,
// `(recheck)`, picks these tests for each planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, L, filesB, block, ateA, endsA, linesA, loopB, rowB, turn, bandC, bandRows, tabC, RECORD_B, RUN_DIR, raiseA, callAA, actE, recordA, phaseA, EVENTS, beforeAA } from './kit'
import type { ClassicHooks } from './kit'
import * as LOOK from '../hooks/look'

type World = ReturnType<typeof world>
const CLAIM_C = 'Phase done.\n🟡 COMPACTION STOP'
const PASS_C = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'
const RECHECK_C = 'ate:recheck'
const NO_VERDICT_C = 'the final re-check gave no verdict twice'
const COMPLETE_C = 'The run is complete: say what was built, then ask the operator what next, offering first a finishing pass that cleans, hardens and deletes what the work does not need; end your turn with 🟢 COMPLETION STOP'
const fileC = (round: number) => `todo-ops/RUN/evidence/recheck-${round}.md`
const oneC = () => filesB([block(0, 'none', 'none')])
const twoC = () => filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')])
const armC = async ($: Engine, w: World, words = '') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md validate${words}`)
  await w.clock.settle()
}
// An agent's reply: its turn's end, then the loop's beats (a spawn or a kick 500 ms on).
const replyC = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await w.clock.advance(1000)
  await w.clock.settle()
}
// The kit's spawn mints no agent id (loop-2's note at Claude Code 2.1.326), so a test holds every spawn (`spawnGate`) and
// writes the agent it asked for out by hand as a spawn that took, as loop-3's `claimW` writes a checker: `v<k>` by the
// spawns asked so far, with its round where it is the re-check, the due flag gone as a spawn's end takes it.
const holdC = (w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
}
const tookC = (w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  // Nothing due (the run completed or halted at the pass) fails here, plainly, not as a later read of a row.
  if (due !== true) throw new Error(`no agent due to take out: baseline ${String(run.baseline)}, halted ${String(run.halted)}`)
  const id = `v${w.seen.spawns.length}`
  const recheck = run.recheck ?? null
  const pending = { agentId: id, index: run.baseline, model: 'haiku', at: Number(w.clock.now()),
    ...(recheck === null ? { attempt: rowB(w, run.baseline).attempts } : { recheck: recheck.round }) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  return id
}
// The phase in hand claimed with 🟡, its checker out, then that checker's reply.
const checkedC = async ($: Engine, w: World, reply = PASS_C) => {
  await endsA($, w, CLAIM_C)
  await replyC($, w, tookC(w), reply)
}
// The re-check made due, out, then its reply.
const recheckedC = async ($: Engine, w: World, reply: string) => replyC($, w, tookC(w), reply)
const outC = (w: World) => String(loopB(w).pending?.agentId)
const kicksC = (w: World) => [...w.seen.skills, ...w.seen.submits]
const verdictsC = (w: World) => linesA(w, 'recheck-verdict').map(l => [l.agentId, l.round, l.verdict, l.phases])
const haltsC = (w: World) => linesA(w, 'decision').filter(l => l.kind === 'halt').map(l => l.reason)
const roundsC = (w: World) => (JSON.parse(String(w.files[RECORD_B])) as { rechecks?: number }).rechecks ?? null
const typedC = async ($: Engine, w: World, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}

test('PUB P21: C (recheck) the last phase\'s PASS makes the final re-check due on the checker\'s model, and does not complete', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w, ' validator=claude-x9')
  await checkedC($, w)
  const run = loopB(w)
  expect([w.seen.spawns, w.seen.models, run.armed, run.baseline, run.checkerDue, run.pending, run.recheck, roundsC(w), rowB(w, 0).status,
    linesA(w, 'complete').length, linesA(w, 'end-kick').length, linesA(w, 'complete-held').length, linesA(w, 'passed').map(l => [l.phase, l.next, l.checker])])
    .toEqual([['ate:validator', RECHECK_C], ['claude-x9', 'claude-x9'], true, 0, true, null, { round: 1, blanks: 0 }, 1, 'done', 0, 0, 0, [[0, null, 'v1']]])
})

test('PUB P21: C (recheck) with a plan-page mark the last PASS makes the re-check due, not the done page\'s hold; the re-check\'s PASS then holds as the pass did', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await endsA($, w, CLAIM_C)
  const v1 = tookC(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pageMark: { plan: null, checked: true, seq: 1 } }))
  await replyC($, w, v1, PASS_C)
  const held = (w2: World) => kicksC(w2).filter(k => k.includes("The run's completion is held: "))
  const atPass = [loopB(w).armed, loopB(w).waiting ?? null, linesA(w, 'complete-held').length, w.seen.spawns.at(-1), held(w).length, loopB(w).recheck]
  await recheckedC($, w, PASS_C)
  const line = linesA(w, 'complete-held').at(-1) ?? {}
  expect([atPass, loopB(w).armed, String(loopB(w).waiting).startsWith('every phase done; the run completes once the done page is on record: '), [line.why],
    linesA(w, 'complete').length, held(w).filter(k => k.includes('The last phase passed.')).length, linesA(w, 'end-kick').length])
    .toEqual([[true, null, 0, RECHECK_C, 0, { round: 1, blanks: 0 }], true, true, ['done-page'], 0, 1, 0])
})

test('PUB P21: C (recheck) the re-check agent is registered like the checker at high, with its own words, never offered, and no count of the session\'s', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  on('agent.offer', () => ({ isOffered: true }))
  holdC(w)
  await armC($, w)
  const checker = w.seen.registered.find(r => r.name === 'validator') ?? {}
  const recheck = w.seen.registered.find(r => r.name === 'recheck') ?? {}
  expect([recheck.tools, recheck.model, recheck.effort, recheck.prompt, String(recheck.description).startsWith('ate-recheck: '), recheck.description === checker.description])
    .toEqual([checker.tools, 'opus', 'high', L.RECHECK_PROMPT, true, false])
  await endsA($, w, CLAIM_C)
  const v1 = tookC(w)
  // Its spawn is ATE's, as the checker's is, never a helper of the session's in the status line's count: here it goes
  // through the spawn hook (the kit's answers with no agent id, so it is refused and the run halts).
  w.ctl.spawnGate = null
  await replyC($, w, v1, PASS_C)
  expect([w.seen.spawns.at(-1), linesA(w, 'recheck-spawn-refused').length, String(w.seen.status.at(-1)).includes(' · 0 agents · ')]).toEqual([RECHECK_C, 1, true])
  // The spawn hook itself, as loop-4's S10j drives it: a spawn of the re-check's type is never a helper of the session's;
  // another type is.
  const spawnOf = (subagentType: string) => $.agent.spawn({ subagentType, prompt: 'x', description: 'x', tool_use_id: '', provider: { plugin: 'engine', tier: 'core' }, parentModel: '', background: false, fork: false })
  await spawnOf(RECHECK_C)
  const uncounted = String(w.seen.status.at(-1)).includes(' · 0 agents · ')
  await spawnOf('general-purpose')
  expect([uncounted, String(w.seen.status.at(-1)).includes(' · 1 agent · ')]).toEqual([true, true])
  // Its end's notification is ATE's, consumed as the checker's is, by its description.
  const dropped = await $.prompt.submit({ text: `Agent "${String(recheck.description)}" completed`, origin: { kind: 'task-notification' }, wait: false })
  expect(String(dropped.drop)).toMatch(/consumed/)
  // Never offered to the session, as the checker is not; another type still is (the world beneath offers each).
  const offered = async (agent: string) =>
    ((await ($ as any).agent.offer({ agent, description: 'x', source: 'plugin', provider: { plugin: 'ate', tier: 'user' } })) as { isOffered: boolean }).isOffered
  expect([await offered(RECHECK_C), await offered('ate:validator'), await offered('Explore')]).toEqual([false, false, true])
})

// Phase 1's and phase 3's blocks: one command named by both, one by each alone, an assertion with no command, a probe
// with a command, and the other fields.
const BLOCKS_C = [
  { n: 1, block: ['### Phase 1: One', '- Slice type: vertical', '- Executable assertions: `npm test` exits 0, and `node check.mjs 1` prints ok.',
    '  - the README names the flag `--fast`.', '- Live behavioral probe: open the page and run `npm start now`.', '- Runner tier: ate:opus-high', '- HITL flags: none'].join('\n') },
  { n: 3, block: ['### Phase 3: Three', '- Scope: the third step.', '- Executable assertions:', '  - `npm test` passes 12 tests', '  - `npm run lint` exits 0',
    '- Live behavioral probe: run `npm run serve` and look.', '- Needs: phase 1'].join('\n') },
]

test('PUB P21: C (recheck) the brief lists a command two phases name once, with both phases and what each says, and no probe and no other field', { timeoutMs: 30_000 }, async ($, on) => {
  const checks = L.recheckChecks?.(BLOCKS_C)
  expect(checks?.commands).toEqual([
    { command: 'npm test', phases: [1, 3], says: [{ phase: 1, text: '`npm test` exits 0, and `node check.mjs 1` prints ok.' }, { phase: 3, text: '`npm test` passes 12 tests' }] },
    { command: 'node check.mjs 1', phases: [1], says: [{ phase: 1, text: '`npm test` exits 0, and `node check.mjs 1` prints ok.' }] },
    { command: 'npm run lint', phases: [3], says: [{ phase: 3, text: '`npm run lint` exits 0' }] },
  ])
  const brief = String(L.recheckBrief?.({ root: ROOT, plan: 'TODO_RUN.md', round: 2, phases: BLOCKS_C }))
  const listed = brief.split('\n').filter(line => line.startsWith('Command '))
  expect([listed.length, listed.filter(line => line.includes('`npm test`')), brief.includes('round 2'), brief.startsWith(`Project root: ${ROOT}\n`)])
    .toEqual([3, ['Command 1: `npm test` (phases 1, 3)'], true, true])
  for (const not of ['Live behavioral probe:', 'open the page', 'npm start now', 'npm run serve', 'Runner tier', 'Slice type', 'Scope:', 'the third step', 'Needs:', 'HITL']) {
    expect([not, brief.includes(not)]).toEqual([not, false])
  }
  expect(brief.split('\n').at(-1)).toBe('End with exactly one line: VERDICT: PASS, or VERDICT: FAIL phases <n>, <n> naming every phase with a failing check.')
  // The guard and the report line, and nothing more: three lines before the list, its fence, four after.
  expect([brief.includes('\nNever run a Live behavioral probe, and never create, edit or delete a file.\n'),
    brief.includes('\nReport one line per check: PASS or FAIL, the check, its phases, and for a FAIL the reason.\n'), brief.split('\n').length]).toEqual([true, true, 17])
  // The spawned brief is the rule's, from the plan as it is at the spawn.
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  expect(w.seen.briefs.at(-1)).toBe(L.recheckBrief?.({ root: ROOT, plan: 'TODO_RUN.md', round: 1, phases: [{ n: 0, block: block(0, 'none', 'none').trim() }] }))
})

test('PUB P21: C (recheck) an assertion with no command is kept whole as text under its phase, a span with no space included', () => {
  const blocks = [{ n: 2, block: ['### Phase 2: Two', '- Executable assertions: the README names the flag.', '  - the file `a.md` holds the line', '    and its title.', '- Live behavioral probe: none here.'].join('\n') }]
  expect(L.recheckChecks?.(blocks)).toEqual({ commands: [], texts: [{ phase: 2, text: 'the README names the flag.' }, { phase: 2, text: 'the file `a.md` holds the line and its title.' }] })
  const brief = String(L.recheckBrief?.({ root: ROOT, plan: 'TODO_RUN.md', round: 1, phases: blocks }))
  expect([brief.includes('No command, phase 2: the README names the flag.'), brief.includes('No command, phase 2: the file `a.md` holds the line and its title.')]).toEqual([true, true])
  // A phase with no block, or no assertions line, adds nothing.
  expect(L.recheckChecks?.([{ n: 4, block: null }, { n: 5, block: '### Phase 5: Five\n- Scope: x' }])).toEqual({ commands: [], texts: [] })
})

test('PUB P21: C (recheck) the re-check\'s PASS completes the run by today\'s exit: finish, the complete line and the end kick', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'PASS `node check.mjs 0` (phase 0)\nVERDICT: PASS')
  const answer = String(w.files[`${ROOT}/${fileC(1)}`])
  expect([loopB(w).armed, loopB(w).baseline, linesA(w, 'complete').map(l => [l.phase, l.validatedBy]), linesA(w, 'end-kick').length, kicksC(w).at(-1)?.includes(COMPLETE_C),
    verdictsC(w), answer.includes('- Verdict: PASS'), answer.includes('PASS `node check.mjs 0` (phase 0)'), rowB(w, 0).verdicts.length, linesA(w, 'validator-verdict').length])
    .toEqual([false, 'COMPLETE', [[0, 'v2']], 1, true, [['v2', 1, 'PASS', []]], true, true, 1, 1])
})

test('PUB P21: C (recheck) a FAIL naming a phase reopens it as a new attempt with the answer file as its reasons, and the run completes only after a later re-check PASS', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, twoC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await checkedC($, w)
  const kicks = kicksC(w).length
  await recheckedC($, w, 'FAIL `node check.mjs 0` (phase 0): exit 1\nPASS `node check.mjs 1` (phase 1)\nVERDICT: FAIL phases 0')
  const kick = kicksC(w).slice(kicks)
  expect([rowB(w, 0).status, rowB(w, 0).attempts, rowB(w, 0).fails, rowB(w, 0).doneAt, rowB(w, 0).verdicts.at(-1)?.evidence, rowB(w, 1).status, loopB(w).baseline,
    loopB(w).recheck ?? null, loopB(w).armed, linesA(w, 'complete').length, verdictsC(w), linesA(w, 'recheck-reopened').map(l => [l.phase, l.attempt, l.fails])])
    .toEqual(['in-progress', 2, 1, null, fileC(1), 'done', 0, null, true, 0, [['v3', 1, 'FAIL', [0]]], [[0, 2, 1]]])
  expect([kick.length, kick[0]?.includes(`The checker's reasons: ${fileC(1)}.`), kick[0]?.includes('Phase 0 of TODO_RUN.md, attempt 2 of 5')]).toEqual([1, true, true])
  // The reopened phase is checked by its own fresh checker, from its block as the plan has it.
  await endsA($, w, CLAIM_C)
  expect([w.seen.spawns.at(-1), w.seen.briefs.at(-1)?.includes('- Executable assertions: `node check.mjs 0` exits 0.'), w.seen.briefs.at(-1)?.includes('No plan file is known')])
    .toEqual(['ate:validator', true, false])
  await replyC($, w, tookC(w), PASS_C)
  const again = [w.seen.spawns.at(-1), loopB(w).recheck, roundsC(w), loopB(w).armed, linesA(w, 'complete').length]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([again, loopB(w).armed, loopB(w).baseline, linesA(w, 'complete').length, verdictsC(w).map(v => [v[1], v[2]])])
    .toEqual([[RECHECK_C, { round: 2, blanks: 0 }, 2, true, 0], false, 'COMPLETE', 1, [[1, 'FAIL'], [2, 'PASS']]])
})

test('PUB P21: C (recheck) a reopened phase at its fifth fail blocks and halts the run as the fifth FAIL does', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w, ' cap=20')
  for (let k = 0; k < 4; k++) await checkedC($, w, 'Check 1 FAIL\nVERDICT: FAIL')
  await checkedC($, w)
  const kicks = kicksC(w).length
  await recheckedC($, w, 'VERDICT: FAIL phase 0')
  const reason = String(loopB(w).halted)
  expect([rowB(w, 0).status, rowB(w, 0).fails, reason.startsWith('blocked: phase 0 failed its checker five times; its reasons are in '), reason.endsWith(fileC(1)),
    linesA(w, 'decision').filter(l => l.kind === 'halt').map(l => l.banner), kicksC(w).length - kicks, linesA(w, 'complete').length, loopB(w).armed,
    linesA(w, 'recheck-reopened').map(l => [l.phase, l.status])])
    .toEqual(['blocked', 5, true, true, ['🛑 BLOCKED STOP'], 0, 0, true, [[0, 'blocked']]])
})

test('PUB P21: C (recheck) a reply with no verdict gets one more re-check, and a second in a row halts with its reason', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'I ran out of time.')
  const once = [w.seen.spawns.slice(1), loopB(w).checkerDue, loopB(w).recheck, roundsC(w), loopB(w).halted, rowB(w, 0).status]
  const kicks = kicksC(w).length
  await recheckedC($, w, 'Still nothing to say.')
  expect([once, loopB(w).halted, loopB(w).armed, rowB(w, 0).status, verdictsC(w), linesA(w, 'complete').length, kicksC(w).length - kicks, haltsC(w)])
    .toEqual([[[RECHECK_C, RECHECK_C], true, { round: 2, blanks: 1 }, 2, null, 'done'], NO_VERDICT_C, true, 'done',
      [['v2', 1, null, []], ['v3', 2, null, []]], 0, 0, [NO_VERDICT_C]])
})

test('PUB P21: C (recheck) a FAIL naming no phase the run has counts as no verdict', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'VERDICT: FAIL phases 7, 9')
  const once = [rowB(w, 0).status, rowB(w, 0).fails, loopB(w).recheck, w.seen.spawns.at(-1), linesA(w, 'recheck-reopened').length]
  await recheckedC($, w, 'VERDICT: FAIL')
  expect([once, loopB(w).halted, rowB(w, 0).status, verdictsC(w)])
    .toEqual([['done', 0, { round: 2, blanks: 1 }, RECHECK_C, 0], NO_VERDICT_C, 'done', [['v2', 1, 'FAIL', [7, 9]], ['v3', 2, 'FAIL', []]]])
  expect(L.recheckVerdictOf?.('x\n**VERDICT: FAIL phases 1, 3 and 4**')).toEqual({ verdict: 'FAIL', phases: [1, 3, 4] })
  expect([L.recheckVerdictOf?.('VERDICT: PASS.'), L.recheckVerdictOf?.('VERDICT: FAIL phase 2'), L.recheckVerdictOf?.('VERDICT: PASS\nmore'), L.recheckVerdictOf?.('VERDICT: maybe')])
    .toEqual([{ verdict: 'PASS' }, { verdict: 'FAIL', phases: [2] }, null, null])
})

// The run held by a process that left (F8's `leftF8`): the session's minute takes it over.
const leftC = (w: World) => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'sess-old', mark: 'old-process', beat: 0 }))

test('PUB P21: C (recheck) a restored run whose re-check was out spawns it again in place of a kick', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  tookC(w)
  leftC(w)
  const [spawns, kicks] = [w.seen.spawns.length, kicksC(w).length]
  await w.clock.advance(15_000)
  expect([w.seen.spawns.slice(spawns), kicksC(w).length - kicks, linesA(w, 'resume-after-restart').length, loopB(w).owner, loopB(w).checkerDue, loopB(w).recheck, w.seen.briefs.at(-1)?.startsWith('Project root: ')])
    .toEqual([[RECHECK_C], 0, 1, 'sess-1', true, { round: 1, blanks: 0 }, true])
})

test('PUB P21: C (recheck) a restored run whose re-check was due and not yet out spawns it, and kicks nothing', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  const due = [loopB(w).checkerDue ?? null, loopB(w).pending ?? null, loopB(w).recheck]
  leftC(w)
  const [spawns, kicks] = [w.seen.spawns.length, kicksC(w).length]
  await w.clock.advance(15_000)
  expect([due, w.seen.spawns.slice(spawns), kicksC(w).length - kicks, linesA(w, 'resume-after-restart').length, loopB(w).checkerDue ?? null, linesA(w, 'complete').length])
    .toEqual([[true, null, { round: 1, blanks: 0 }], [RECHECK_C], 0, 1, true, 0])
})

test('PUB P21: C (recheck) the re-check\'s end is never a phase\'s verdict, and a phase checker\'s late end changes nothing of the re-check', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  const v2 = tookC(w)
  // The phase's own checker (v1) ends again, late, with a FAIL: not the run's agent out.
  await replyC($, w, 'v1', 'VERDICT: FAIL')
  const late = [outC(w), rowB(w, 0).status, rowB(w, 0).verdicts.length, linesA(w, 'failed').length, linesA(w, 'validator-verdict').length]
  await replyC($, w, v2, 'VERDICT: PASS')
  expect([late, linesA(w, 'validator-verdict').map(l => l.agentId), rowB(w, 0).verdicts.map((v: Record<string, unknown>) => [v.agentId, v.verdict]), linesA(w, 'passed').length,
    linesA(w, 'complete').length])
    .toEqual([['v2', 'done', 1, 0, 1], ['v1'], [['v1', 'PASS']], 1, 1])
})

test('PUB P21: C (recheck) an overdue re-check counts as a reply with no verdict', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  tookC(w)
  await w.clock.advance(61 * 60_000)
  await w.clock.settle()
  expect([linesA(w, 'checker-overdue').length, loopB(w).recheck, w.seen.spawns.at(-1), rowB(w, 0).verdicts.length, rowB(w, 0).status, verdictsC(w).map(v => [v[1], v[2]])])
    .toEqual([1, { round: 2, blanks: 1 }, RECHECK_C, 1, 'done', [[1, null]]])
})

test('PUB P21: C (recheck) a refused re-check spawn halts, and the resume of a halt at the re-check runs it again, a new round, in place of the completion', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await endsA($, w, CLAIM_C)
  const v1 = tookC(w)
  // The re-check's own spawn answers with no agent id, as the kit's does once nothing holds it.
  w.ctl.spawnGate = null
  await replyC($, w, v1, PASS_C)
  const refused = [loopB(w).halted, linesA(w, 'recheck-spawn-refused').map(l => [l.round, l.reason]), loopB(w).recheck, linesA(w, 'complete').length]
  holdC(w)
  await typedC($, w, 'resume')
  const resumed = [loopB(w).halted, loopB(w).armed, loopB(w).baseline, loopB(w).checkerDue, loopB(w).recheck, roundsC(w), w.seen.spawns.slice(1), linesA(w, 'complete').length]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([refused, resumed, loopB(w).armed, linesA(w, 'complete').length])
    .toEqual([['final re-check spawn refused: no agent id', [[1, 'no agent id']], { round: 1, blanks: 0 }, 0],
      [null, true, 0, true, { round: 2, blanks: 0 }, 2, [RECHECK_C, RECHECK_C], 0], false, 1])
})

test('PUB P21: C (recheck) the resume of the no-verdict halt runs the re-check again from no blanks', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'no verdict')
  await recheckedC($, w, 'no verdict again')
  const halted = loopB(w).halted
  await typedC($, w, 'resume')
  expect([halted, loopB(w).halted, loopB(w).armed, loopB(w).recheck, w.seen.spawns.at(-1), linesA(w, 'complete').length])
    .toEqual([NO_VERDICT_C, null, true, { round: 3, blanks: 0 }, RECHECK_C, 0])
})

test('PUB P21: C (recheck) the band and the status line say a final re-check runs where they say a checker runs', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  const ui = await bandC($, 20)
  const rows = bandRows(await ui.drawn()).map(row => row.trimEnd())
  await ui.press({ key: 'tab:agents' })
  const agents = (await tabC(ui)).map(row => row.replace(/\s+/g, ' ').trim())
  await ui.unmount()
  // Out, it runs (the stored run drawn again by a reload, as loop-2's S10q reads a checker out).
  tookC(w)
  await $.session.start(START)
  const out = await bandC($, 20)
  await out.press({ key: 'tab:focus' })
  const running = bandRows(await out.drawn()).map(row => row.trimEnd()).filter(row => row.startsWith('⏳ Checking'))
  await out.unmount()
  expect(running).toEqual(['⏳ Checking: the final re-check runs'])
  expect([rows.filter(row => row.startsWith('⏳ Checking')), String(w.seen.status.at(-1)).startsWith('⏳ Checking · Final re-check · '), rows.some(row => row.includes('the checker')),
    agents.filter(row => row.startsWith('▶'))])
    .toEqual([['⏳ Checking: the final re-check starts'], true, false, ["▶ Re-check runs every phase's assertions opus"]])
  // The spinner's word too.
  const view = { armed: true, halted: null, waiting: null, moment: null, index: '0', attempt: 1, checking: true } as unknown as Parameters<typeof LOOK.spinnerWord>[0]
  expect([LOOK.spinnerWord({ ...view, recheck: true }), LOOK.spinnerWord(view)]).toEqual(['Final re-check · checking', 'Phase 0 · try 1 · checking'])
})

test('PUB P21: C (recheck) the answer file is ATE\'s own: it stands uncommitted and the reopened phase\'s claim is still taken', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'VERDICT: FAIL phases 0')
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = {}
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: `${fileC(1)}\0` }
  const spawns = w.seen.spawns.length
  await endsA($, w, CLAIM_C)
  expect([typeof w.files[`${ROOT}/${fileC(1)}`], w.seen.spawns.slice(spawns), loopB(w).checkerDue ?? null, loopB(w).claimUncommitted ?? null])
    .toEqual(['string', ['ate:validator'], true, null])
})

test('PUB P21: C (recheck) a run with no checker completes at the last phase as before, with no re-check', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await endsA($, w, CLAIM_C)
  expect([w.seen.spawns, loopB(w).armed, linesA(w, 'complete').length, loopB(w).recheck ?? null]).toEqual([[], false, 1, null])
})

// ---- Phase 21, slice C2 (DECISIONS 888 (5)): every completion goes through the final re-check ----
// (a) Each path that completes a run with a checker and a plan (an answer that ends the last wait, the operator's resume
// at the done page's hold, a clear that finds every row done) makes the re-check due where no PASS stands on the run's
// record, and completes directly where one does: the mark, the round whose PASS it was, standing while no later round was
// asked and every row is done, dropped by any phase started or reopened. (b) The arm, and `/ate run`, of an all-done run
// whose record asked a re-check and holds no PASS since arms it with the re-check due; any other all-done plan is refused.
const DONE_C2 = 'every phase done; the run completes once the done page is on record: '
const RESUME_C2 = '; type resume to complete it as it stands'
const RESUMED_C2 = "ATE: the operator's resume goes on: every phase is done, and ATE's final re-check of every phase's assertions runs before the run completes; end your turn with ⏳ HANDS OFF STOP."
const REFUSED_C2 = (verb: string, tail: string) => `every phase of TODO_RUN.md is done; nothing to run. ${tail}`
const PAGE_C2 = `${RUN_DIR}/plan.html`
const pagedC2 = () => ({ ...oneC(), [PAGE_C2]: '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n' })
const markC2 = (w: World) => {
  const record = JSON.parse(String(w.files[RECORD_B])) as { rechecks?: number; recheckPassed?: number }
  return [record.rechecks ?? null, record.recheckPassed ?? null]
}
const bypassC2 = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
// The run an arm left armed; none (the arm refused) fails here, plainly, with the arm's reply.
const armedC2 = (w: World, said: string) => {
  if (w.store.get(`loop:${ROOT}`) === undefined) throw new Error(`no run armed: ${said}`)
  return loopB(w)
}
const minuteC2 = async (w: World) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
// A run with a checker whose last phase passed with the QA sign-off (BL-1) open: it waits on the operator.
const qaC2 = async ($: Engine, w: World, words = '') => {
  holdC(w)
  await armC($, w, words)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await checkedC($, w)
}
// BL-1 answered through ATE's tool in the operator's words, its footer's minute passed.
const answerC2 = async ($: Engine, w: World) => {
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  await minuteC2(w)
}
const resumeC2 = async ($: Engine, w: World) => {
  const typed = await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' } as never, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
  return String((typed as { text?: string }).text)
}
// A halt the operator clears (as loop-3 stores one).
const haltC2 = (w: World) => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: 'handoff: the operator must act', lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g-c2' }))

test('PUB P21: C2 (recheck) an answer that ends the last wait makes the final re-check due in place of the completion, the wait ended, and its PASS completes', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await qaC2($, w)
  const waiting = loopB(w).waiting
  await answerC2($, w)
  const due = [loopB(w).armed, loopB(w).waiting ?? null, loopB(w).checkerDue, loopB(w).recheck, roundsC(w), w.seen.spawns.at(-1), linesA(w, 'complete').length]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([waiting, due, loopB(w).armed, linesA(w, 'complete').map(l => [l.phase, l.validatedBy ?? null]), kicksC(w).at(-1)?.includes(COMPLETE_C), markC2(w)])
    .toEqual(['every phase done; 1 item waits on you (BL-1)', [true, null, true, { round: 1, blanks: 0 }, 1, RECHECK_C, 0], false, [[0, 'v2']], true, [1, 1]])
})

// Restated by Phase 21 slice D (DECISIONS 889 (4) (iii)): the operator's resume counts for the page too, so the re-check's
// PASS completes the run with no done page and no second hold (it held again here before, for a second resume).
test('PUB P21: C2 (recheck) the typed resume at a done-page hold with no re-check passed makes it due; its PASS completes with no done page, no second hold and no second round', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  // The hold as a release before the final re-check left it: every row done, the done page's hold, no re-check asked.
  const { checkerDue: _due, recheck: _recheck, ...run } = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, waiting: `${DONE_C2}the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed${RESUME_C2}`, doneSeq: 1, doneBy: 'pass', pageMark: { plan: null, checked: true, seq: 1 } }))
  const spawns = w.seen.spawns.length
  const first = await resumeC2($, w)
  const resumed = [loopB(w).armed, loopB(w).waiting ?? null, loopB(w).checkerDue, loopB(w).recheck, w.seen.spawns.slice(spawns), linesA(w, 'complete').length,
    first.endsWith(`\n\n${RESUMED_C2}`), first.includes(COMPLETE_C)]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([resumed, loopB(w).armed, loopB(w).waiting ?? null, loopB(w).recheck ?? null, markC2(w), linesA(w, 'complete').map(l => l.by), linesA(w, 'complete-held').length,
    w.seen.spawns.length - spawns, kicksC(w).at(-1)?.includes(COMPLETE_C)])
    .toEqual([[true, null, true, { round: 2, blanks: 0 }, [RECHECK_C], 0, true, false], false, null, null, [2, 2], ['resume'], 0, 1, true])
})

test("PUB P21: C2 (recheck) ATE's tool's resume at a done-page hold with no re-check passed makes it due and says so, never that the run is complete", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  const { checkerDue: _due, recheck: _recheck, ...run } = loopB(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, waiting: `${DONE_C2}the plan page, todo-ops/RUN/plan.html, is not redrawn marked done since the last phase passed${RESUME_C2}`, doneSeq: 1, doneBy: 'pass', pageMark: { plan: null, checked: true, seq: 1 } }))
  const said = await callAA($, { action: 'resume', words: 'Complete it as it stands.' })
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([said, loopB(w).armed, loopB(w).checkerDue, w.seen.spawns.at(-1), linesA(w, 'complete').length])
    .toEqual(["resumed: every phase is done, and ATE's final re-check of every phase's assertions runs before the run completes; end your turn with ⏳ HANDS OFF STOP", true, true, RECHECK_C, 0])
})

test('PUB P21: C2 (recheck) a clear that finds every row done (a halt in the last wait, its item answered there) makes the re-check due in place of the completion', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await qaC2($, w)
  haltC2(w)
  await answerC2($, w)
  const halted = [loopB(w).halted, linesA(w, 'complete').length]
  await typedC($, w, 'resume')
  const cleared = [loopB(w).halted, loopB(w).armed, loopB(w).baseline, loopB(w).checkerDue, loopB(w).recheck, roundsC(w), w.seen.spawns.at(-1), linesA(w, 'complete').length]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([halted, cleared, loopB(w).armed, linesA(w, 'complete').length])
    .toEqual([['handoff: the operator must act', 0], [null, true, 0, true, { round: 1, blanks: 0 }, 1, RECHECK_C, 0], false, 1])
})

test('PUB P21: C2 (recheck) a re-check FAIL reached from an answered wait reopens the phase as slice C does, and the run completes after the next round\'s PASS', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await qaC2($, w)
  await answerC2($, w)
  const kicks = kicksC(w).length
  await recheckedC($, w, 'FAIL `node check.mjs 0` (phase 0): exit 1\nVERDICT: FAIL phases 0')
  const reopened = [rowB(w, 0).status, rowB(w, 0).attempts, rowB(w, 0).fails, loopB(w).baseline, loopB(w).waiting ?? null, loopB(w).recheck ?? null,
    kicksC(w).length - kicks, kicksC(w).at(-1)?.includes(`The checker's reasons: ${fileC(1)}.`)]
  await checkedC($, w)
  const again = [w.seen.spawns.at(-1), loopB(w).recheck, roundsC(w), loopB(w).armed]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([reopened, again, loopB(w).armed, linesA(w, 'complete').length, verdictsC(w).map(v => [v[1], v[2]])])
    .toEqual([['in-progress', 2, 1, 0, null, null, 1, true], [RECHECK_C, { round: 2, blanks: 0 }, 2, true], false, 1, [[1, 'FAIL'], [2, 'PASS']]])
})

test('PUB P21: C2 (recheck) the done page\'s hold after a re-check PASS completes at the sweep once the page is on record, with no second round, and the PASS takes the re-check off', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, pagedC2())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'VERDICT: PASS')
  const held = [loopB(w).armed, String(loopB(w).waiting).startsWith(DONE_C2), loopB(w).recheck ?? null, loopB(w).checkerDue ?? null, markC2(w)]
  // The page redrawn marked done and checked since the pass (its write count moved on, its check standing).
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pageMark: { ...loopB(w).pageMark, seq: Number(loopB(w).pageMark.seq) + 1 } }))
  const spawns = w.seen.spawns.length
  await minuteC2(w)
  expect([held, loopB(w).armed, linesA(w, 'complete').map(l => l.by), w.seen.spawns.length - spawns])
    .toEqual([[true, true, null, null, [1, 1]], false, ['pass'], 0])
})

test('PUB P21: C2 (recheck) a run with no checker: an answer that ends the last wait completes as before',{ timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, CLAIM_C)
  const waiting = loopB(w).waiting
  await answerC2($, w)
  expect([waiting, w.seen.spawns, loopB(w).armed, linesA(w, 'complete').map(l => l.by)]).toEqual(['every phase done; 1 item waits on you (BL-1)', [], false, ['answer']])
})

test('PUB P21: C2 (recheck) a run with no checker: a clear that finds every row done completes as before', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await endsA($, w, CLAIM_C)
  haltC2(w)
  await answerC2($, w)
  await typedC($, w, 'resume')
  expect([w.seen.spawns, loopB(w).armed, linesA(w, 'complete').map(l => l.by)]).toEqual([[], false, ['clear']])
})

test('PUB P21: C2 (recheck) /ate run of a run stopped while its re-check was due brings it back with the re-check due and spawns it', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await actE($, 'disarm')
  const stopped = [w.store.get(`loop:${ROOT}`) ?? null, w.store.get(`disarmed:${ROOT}`) !== undefined, roundsC(w)]
  await bypassC2($)
  const [spawns, kicks] = [w.seen.spawns.length, kicksC(w).length]
  const said = String((await ateA($, 'run RUN')).text)
  await w.clock.advance(5000)
  await w.clock.settle()
  const back = [said.includes('the run RUN is back as it was at its disarm (phase 0 of 1); nothing was kicked.'), armedC2(w, said).armed, loopB(w).baseline, loopB(w).checkerDue,
    loopB(w).recheck, roundsC(w), w.seen.spawns.slice(spawns), kicksC(w).length - kicks]
  await recheckedC($, w, 'VERDICT: PASS')
  expect([stopped, back, loopB(w).armed, linesA(w, 'complete').length])
    .toEqual([[null, true, 1], [true, true, 0, true, { round: 1, blanks: 0 }, 1, [RECHECK_C], 0], false, 1])
})

test('PUB P21: C2 (recheck) a plain arm with a checker of an all-done plan whose re-check was asked and never passed arms a new round, due and spawned', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await actE($, 'disarm')
  const [spawns, kicks] = [w.seen.spawns.length, kicksC(w).length]
  const said = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')).text)
  await w.clock.advance(5000)
  await w.clock.settle()
  expect([said.includes('every phase of TODO_RUN.md is done and its final re-check has not passed, so the re-check runs now; nothing was kicked.'), armedC2(w, said).armed,
    loopB(w).baseline, loopB(w).checkerDue, loopB(w).recheck, roundsC(w), w.seen.spawns.slice(spawns), kicksC(w).length - kicks])
    .toEqual([true, true, 0, true, { round: 2, blanks: 0 }, 2, [RECHECK_C], 0])
})

test('PUB P21: C2 (recheck) the mark survives a disarm at the hold after the PASS: /ate run of that run, and a plain arm of a completed run, are refused in today\'s words', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, pagedC2())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'VERDICT: PASS')
  await actE($, 'disarm')
  const stopped = [w.store.get(`disarmed:${ROOT}`) !== undefined, markC2(w)]
  await bypassC2($)
  const spawns = w.seen.spawns.length
  const ran = String((await ateA($, 'run RUN')).text)
  const armed = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')).text)
  await w.clock.advance(5000)
  await w.clock.settle()
  expect([stopped, ran.includes(REFUSED_C2('run', 'Nothing changed.')), armed.includes(REFUSED_C2('arm', 'Nothing was armed.')), w.seen.spawns.length - spawns, markC2(w)])
    .toEqual([[true, [1, 1]], true, true, 0, [1, 1]])
})

test('PUB P21: C2 (recheck) an all-done plan with no re-check asked (a run with no checker completed) is refused in today\'s words', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await endsA($, w, CLAIM_C)
  const none = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')).text)
  await w.clock.advance(5000)
  await w.clock.settle()
  expect([none.includes(REFUSED_C2('arm', 'Nothing was armed.')), w.seen.spawns, loopB(w).armed]).toEqual([true, [], false])
})

test('PUB P21: C2 (recheck) an all-done plan whose re-check was asked and never passed, armed with no checker, is refused in today\'s words', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await actE($, 'disarm')
  const spawns = w.seen.spawns.length
  const unchecked = String((await ateA($, 'arm todo-ops/RUN/LEDGER.md')).text)
  await w.clock.advance(5000)
  await w.clock.settle()
  expect([unchecked.includes(REFUSED_C2('arm', 'Nothing was armed.')), w.seen.spawns.length - spawns, w.store.get(`loop:${ROOT}`) ?? null]).toEqual([true, 0, null])
})

test('PUB P21: C2 (recheck) the mark stands while it is the last round asked and every row is done; a phase started or reopened drops it', () => {
  const marked = { ...recordA([phaseA(0, 'done', []), phaseA(1, 'done', [])]), rechecks: 2, recheckPassed: 2 }
  const notDone = { ...marked, phases: [phaseA(0, 'done', []), phaseA(1, 'failed', [])] }
  expect([L.recheckStands?.(marked), L.recheckStands?.({ ...marked, rechecks: 3 }), L.recheckStands?.(notDone), L.recheckStands?.({ ...marked, recheckPassed: undefined })])
    .toEqual([true, false, false, false])
  const failed = { attempt: 1, agentId: 'r1', model: null, verdict: 'FAIL', at: '2026-12-10T00:00:00.000Z', evidence: 'todo-ops/RUN/evidence/recheck-3.md', excerpt: '' }
  const started = L.startPhase(marked, 1, '2026-12-10T00:00:00.000Z', null)
  const reopened = L.reopenPhase(marked, 1, failed, 'the final re-check failed it (round 3)')
  expect([started.recheckPassed, started.rechecks, reopened.recheckPassed, L.recheckStands?.(L.passPhase(started, 1, '2026-12-10T00:01:00.000Z', null))])
    .toEqual([undefined, 2, undefined, false])
})

test('PUB P21: C2 (recheck) the mark survives a restart at the hold, whose resume completes with no second round',{ timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, pagedC2())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  await recheckedC($, w, 'VERDICT: PASS')
  leftC(w)
  await w.clock.advance(15_000)
  await w.clock.settle()
  const taken = [loopB(w).owner, String(loopB(w).waiting).startsWith(DONE_C2), markC2(w)]
  const spawns = w.seen.spawns.length
  await resumeC2($, w)
  expect([taken, loopB(w).armed, linesA(w, 'complete').map(l => l.by), w.seen.spawns.length - spawns]).toEqual([['sess-1', true, [1, 1]], false, ['resume'], 0])
})

// A run held at its done page after its PASS, halted there, and the plan given a phase 1: the resume takes it in and
// starts it, and it passes with the QA sign-off open, so every row is done again; the answer finds no mark standing.
test('PUB P21: C2 (recheck) a phase started after the mark voids it: the answer that then ends the last wait makes a new round due', { timeoutMs: 30_000 }, async ($, on) => {
  const v = world(on, pagedC2())
  holdC(v)
  await armC($, v)
  await checkedC($, v)
  await recheckedC($, v, 'VERDICT: PASS')
  const marked = markC2(v)
  haltC2(v)
  // The page's own gate on a changed plan (its redraw owed before a claim) is not this test's: its mark is taken off.
  v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), pageMark: null }))
  v.files[`${ROOT}/TODO_RUN.md`] = `${String(v.files[`${ROOT}/TODO_RUN.md`])}\n${block(1, 'phase 0', 'none')}`
  await typedC($, v, 'resume')
  const started = [loopB(v).baseline, rowB(v, 1)?.status ?? null, markC2(v)]
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await checkedC($, v)
  const waiting = loopB(v).waiting
  await answerC2($, v)
  expect([marked, started, waiting, loopB(v).checkerDue, loopB(v).recheck, roundsC(v), linesA(v, 'complete').length])
    .toEqual([[1, 1], [1, 'in-progress', [1, null]], 'every phase done; 1 item waits on you (BL-1)', true, { round: 2, blanks: 0 }, 2, 0])
})

// Restated for Phase 21 slice F (DECISIONS 891 (4) (a)): that PASS finds the page on record and completes the run at
// once, with no hold; a count taken at the re-check's PASS would hold it for a redraw already made.
test('PUB P21: C2 (recheck) the done count is the last phase\'s pass\'s: an answered wait\'s re-check PASS keeps it, so a page redrawn in the wait is on record and that PASS completes the run',{ timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, pagedC2())
  await qaC2($, w)
  const counted = loopB(w).doneSeq
  // The page redrawn marked done and checked while the run waited on the operator.
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pageMark: { ...loopB(w).pageMark, seq: Number(loopB(w).pageMark.seq) + 1 } }))
  await answerC2($, w)
  await recheckedC($, w, 'VERDICT: PASS')
  expect([counted, loopB(w).doneSeq, loopB(w).armed, linesA(w, 'complete-held').filter(l => l.why === 'done-page').length, linesA(w, 'complete').map(l => l.by ?? null)])
    .toEqual([0, 0, false, 0, [null]])
})

// An older count on the run (an earlier last pass's) is replaced at this last pass by the page's count then.
test('PUB P21: C2 (recheck) the done count is set afresh at the last pass', { timeoutMs: 30_000 }, async ($, on) => {
  const v = world(on, pagedC2())
  holdC(v)
  await armC($, v)
  v.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(v), doneSeq: 0, pageMark: { ...loopB(v).pageMark, seq: 2 } }))
  await checkedC($, v)
  expect([loopB(v).doneSeq, loopB(v).recheck]).toEqual([2, { round: 1, blanks: 0 }])
})

// The held go's wait end on its own arming alone (S10al-3; docs/SPEC.md L-219), where it makes the re-check due: the run
// armed anew at the re-check's write (the first read of the run after the wait end's reads of the record and the backlog),
// so the go writes nothing, says one `start-dropped` line, `another-arming`, and leaves the new arming as it was laid (its
// heartbeat aside).
test('PUB P21: C2 (recheck) the held go makes the re-check due on its own arming alone: armed anew before the write, it is dropped with nothing written', { timeoutMs: 30_000 }, async ($, on) => {
  const seen = { on: false, reads: [] as string[], laid: '' }
  const w = world(beforeAA(on, 'fs.read', e => {
    const path = String(e.path)
    if (seen.on && path.endsWith('RUN.json')) seen.reads.push(path.includes('backlog') ? 'backlog' : 'record')
  }), oneC())
  await qaC2($, w)
  await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran the QA. Done.' })
  const lines = String(w.files[EVENTS] ?? '').split('\n').filter(line => line !== '').length
  w.ctl.storeDown = key => {
    if (!seen.on || key !== `loop:${ROOT}` || seen.reads.slice(-2).join(' ') !== 'record backlog') return false
    seen.on = false
    const { moment: _moment, checkerDue: _due, goOwed: _owed, ...stored } = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...stored, owner: w.ctl.session, pending: null, epoch: 4242 }))
    seen.laid = JSON.stringify(loopB(w))
    return false
  }
  seen.on = true
  await minuteC2(w)
  const since = String(w.files[EVENTS] ?? '').split('\n').filter(line => line !== '').slice(lines).map(line => JSON.parse(line) as Record<string, unknown>)
  const { heldStart: _step, beat: _beat, ...now } = loopB(w)
  const { heldStart: _laid, beat: _beaten, ...laid } = JSON.parse(seen.laid || 'null') ?? {}
  expect([since.map(line => [line.event, line.why ?? null]), now, roundsC(w), w.seen.spawns.includes(RECHECK_C)])
    .toEqual([[['start-dropped', 'another-arming']], laid, null, false])
})

// A halt at COMPLETE: the re-check's PASS completes the run, but the completion's write of the record is refused, so the
// run halts at COMPLETE with the mark unwritten (`unwritten`). The clear's reopen finds every row done and no PASS
// standing: the re-check is made due again, at the last phase, never at COMPLETE.
test('PUB P21: C2 (recheck) a clear of a halt at COMPLETE (the PASS\'s completion unwritten) makes the re-check due at the last phase', { timeoutMs: 30_000 }, async ($, on) => {
  const refuse = { on: false }
  const w = world(beforeAA(on, 'fs.write', e => {
    const path = String(e.path)
    if (refuse.on && path.endsWith('RUN.json') && !path.includes('backlog')) throw new Error('EIO: this write is refused for this test')
  }), oneC())
  holdC(w)
  await armC($, w)
  await checkedC($, w)
  refuse.on = true
  await recheckedC($, w, 'VERDICT: PASS')
  refuse.on = false
  const halted = [typeof loopB(w).halted, loopB(w).baseline, markC2(w), linesA(w, 'complete').length]
  await typedC($, w, 'resume')
  expect([halted, loopB(w).halted, loopB(w).baseline, loopB(w).checkerDue, loopB(w).recheck, roundsC(w)])
    .toEqual([['string', 'COMPLETE', [1, null], 0], null, 0, true, { round: 2, blanks: 0 }, 2])
})

// A run with a checker and no plan (none beside its ledger, so its record holds none): there is no plan for a re-check to
// read, so its answered last wait completes as before (`recheckOwed`'s plan half).
test('PUB P21: C2 (recheck) a run with a checker and no plan: an answer that ends the last wait completes as before', { timeoutMs: 30_000 }, async ($, on) => {
  const { [`${ROOT}/TODO_RUN.md`]: _plan, ...files } = oneC()
  const w = world(on, files)
  await qaC2($, w)
  const plan = (JSON.parse(String(w.files[RECORD_B])) as { plan: string | null }).plan
  const waiting = loopB(w).waiting
  await answerC2($, w)
  expect([plan, waiting, loopB(w).armed, loopB(w).recheck ?? null, roundsC(w), linesA(w, 'complete').map(line => line.by)])
    .toEqual([null, 'every phase done; 1 item waits on you (BL-1)', false, null, null, ['answer']])
})
