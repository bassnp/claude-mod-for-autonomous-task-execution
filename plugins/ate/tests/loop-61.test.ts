// Phase 25, slice E (the slice list's Slice E; the phase's rule 4): a phase on the Sonnet builder whose check FAILs twice is
// built by Opus from its next try. One function says who builds the current try (`phaseBuilder`); the phase's record keeps
// the move (`movedUp`, the try from which `ate:opus-high` builds) through further FAILs, the operator's clear, a refresh
// and a re-arm, with one `builder-moved-up` line when it moves; the kick line names the try's builder where it is not the
// block's; the Agent call of `ate:sonnet-builder` is refused where the function does not answer it; the checker stays on
// Opus. Each test's name carries `E` after `PUB P25:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { kickArgs, SONNET_BUILDER } from '../hooks/loop'
import { test, world, ROOT, START, L, filesB, block, ateA, callAA, endsA, linesA, loopB, rowB, turn } from './kit'
import type { ClassicHooks } from './kit'

type World = ReturnType<typeof world>
// The function of decision 1, read through the kit's table of the loop's exports (so this file loads before it exists).
const phaseBuilder = (phase: unknown, sonnet: boolean) => (L as Record<string, ((...args: unknown[]) => unknown) | undefined>).phaseBuilder?.(phase, sonnet)
const OPUS_E = 'ate:opus-high'
// A phase of the kit's plan on the Sonnet builder, or on another tier.
const tierE = (n: number, tier: string, needs = 'none') => block(n, needs, 'none').replace('- Runner tier: ate:opus-high', `- Runner tier: ${tier}`)
const sonnetE = (n: number, needs = 'none') => tierE(n, SONNET_BUILDER, needs)
const BUILDER_E = (type: string) => `This try's builder is ${type}, in place of the block's Runner tier: start it with the Agent tool's subagent_type ${type}.`
const REFUSED_E = (n: number, type: string) => `ate: phase ${n} is built by ${type} this try, not ${SONNET_BUILDER}: call the Agent tool again with subagent_type ${type}`
const CLAIM_E = 'Phase done.\n🟡 COMPACTION STOP'
const FAIL_E = 'Check 1 FAIL: the command exited 1\nVERDICT: FAIL'
const PASS_E = 'Check 1 PASS: the command exited 0\nVERDICT: PASS'

const armE = async ($: Engine, w: World, words = ' sonnet=on') => {
  await $.session.start(START)
  await ateA($, `arm todo-ops/RUN/LEDGER.md validate cap=20${words}`)
  await w.clock.settle()
}
// An agent's reply: its turn's end, then the loop's beats (a spawn or a kick 500 ms on).
const replyE = async ($: Engine, w: World, id: string, text: string) => {
  await $.turn.complete(turn(text, { agentId: id, turnId: `${id}t` }))
  await w.clock.advance(1000)
  await w.clock.settle()
}
// The kit's spawn mints no agent id: every spawn is held, and the agent asked for is written out by hand as a spawn that
// took (loop-40's `tookC`), the checker of the phase in hand or the final re-check.
const holdE = (w: World) => {
  w.ctl.spawnGate = new Promise<void>(() => {})
}
const tookE = (w: World) => {
  const { checkerDue: due, ...run } = loopB(w)
  if (due !== true) throw new Error(`no agent due to take out: baseline ${String(run.baseline)}, halted ${String(run.halted)}`)
  const id = `v${w.seen.spawns.length}`
  const recheck = run.recheck ?? null
  const pending = { agentId: id, index: run.baseline, model: 'opus', at: Number(w.clock.now()),
    ...(recheck === null ? { attempt: rowB(w, run.baseline).attempts } : { recheck: recheck.round }) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending, validators: [...run.validators, id] }))
  return id
}
// The phase in hand claimed, its checker out, then that checker's reply.
const checkedE = async ($: Engine, w: World, reply = FAIL_E) => {
  await endsA($, w, CLAIM_E)
  await replyE($, w, tookE(w), reply)
}
const typedE = async ($: Engine, w: World, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}
const agentE = async ($: Engine, id: string, input: Record<string, unknown>) =>
  (await $.tool.call({ tool: 'Agent', tool_use_id: id, prompt: 'build the phase', description: 'phase work', ...input } as never)) as { result?: unknown; deny?: unknown }
const movedE = (w: World) => linesA(w, 'builder-moved-up').map(l => [l.phase, l.attempt, l.from, l.to])
const lastKickE = (w: World) => w.seen.skills.at(-1) ?? ''
const markE = (w: World, n = 0) => rowB(w, n).movedUp ?? null

// ---- decision 1: the one function ----

test('PUB P25: E the builder function phaseBuilder answers ate:sonnet-builder only with the switch on, the block on it and no moved-up mark; a moved-up Sonnet phase, or one with the switch off, gets ate:opus-high; every other tier is its own', () => {
  const row = (tier: string | null, movedUp?: number) => ({
    n: 1, title: 'Step 1', status: 'in-progress', attempts: 1, fails: 0, needs: null, brief: null, verdicts: [], startedAt: null, doneAt: null,
    snapshot: tier === null ? null : { block: `### Phase 1: Step 1\n- Runner tier: ${tier}\n- Needs: none`, print: 'p', at: 't' },
    ...(movedUp === undefined ? {} : { movedUp }),
  })
  expect([
    phaseBuilder(row(SONNET_BUILDER), true), phaseBuilder(row(SONNET_BUILDER, 3), true), phaseBuilder(row(SONNET_BUILDER), false),
    phaseBuilder(row('ate:opus-xhigh'), true), phaseBuilder(row('ate:opus-xhigh', 3), true), phaseBuilder(row('inline'), true), phaseBuilder(row(null), true),
  ]).toEqual([SONNET_BUILDER, OPUS_E, OPUS_E, 'ate:opus-xhigh', 'ate:opus-xhigh', 'inline', null])
})

// ---- decision 2: the record, through the FAILs (edge case 1) ----

test('PUB P25: E the first FAIL keeps a Sonnet phase on the Sonnet builder: no moved-up mark, no builder-moved-up line, and its kick names no builder', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  expect([rowB(w, 0).fails, markE(w), movedE(w), lastKickE(w).includes('attempt 2 of 5'), lastKickE(w).includes("This try's builder")])
    .toEqual([1, null, [], true, false])
})

test('PUB P25: E the second FAIL moves a Sonnet phase up: the moved-up mark is the third try, one builder-moved-up line with the phase, the try, from and to, and the next kick names ate:opus-high', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  await checkedE($, w)
  const kick = lastKickE(w)
  expect([rowB(w, 0).fails, markE(w), movedE(w), kick.includes('attempt 3 of 5'), kick.split(BUILDER_E(OPUS_E)).length - 1])
    .toEqual([2, 3, [[0, 3, SONNET_BUILDER, OPUS_E]], true, 1])
})

test('PUB P25: E a third and fourth FAIL keep the phase on Opus with no second builder-moved-up line, and the fifth blocks it as today', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  for (let k = 0; k < 4; k++) await checkedE($, w)
  const fourth = [rowB(w, 0).fails, markE(w), movedE(w).length, lastKickE(w).includes('attempt 5 of 5'), lastKickE(w).includes(BUILDER_E(OPUS_E))]
  await checkedE($, w)
  expect([fourth, rowB(w, 0).status, rowB(w, 0).fails, markE(w), movedE(w).length, String(loopB(w).halted).startsWith('blocked: phase 0 failed its checker five times')])
    .toEqual([[4, 3, 1, true, true], 'blocked', 5, 3, 1, true])
})

test('PUB P25: E the second FAIL at the re-kick cap halts the run with the move kept: the moved-up mark and one builder-moved-up line', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate cap=5 sonnet=on')
  await w.clock.settle()
  await checkedE($, w)
  // The run's re-kicks brought to its cap before the second FAIL.
  await endsA($, w, CLAIM_E)
  const id = tookE(w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), rekicks: 5 }))
  await replyE($, w, id, FAIL_E)
  expect([loopB(w).halted, rowB(w, 0).fails, markE(w), movedE(w)]).toEqual(['re-kick cap 5 reached', 2, 3, [[0, 3, SONNET_BUILDER, OPUS_E]]])
})

test("PUB P25: E the operator's clear at a blocked Sonnet phase resets fails and keeps it moved up: its kick names ate:opus-high, and the guard refuses the Sonnet builder", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  for (let k = 0; k < 5; k++) await checkedE($, w)
  await typedE($, w, 'resume')
  const kick = lastKickE(w)
  const refused = await agentE($, 'a1', { subagent_type: SONNET_BUILDER })
  expect([loopB(w).halted, rowB(w, 0).status, rowB(w, 0).fails, markE(w), kick.includes('attempt 6 of 5'), kick.includes(BUILDER_E(OPUS_E)), refused.deny, movedE(w).length])
    .toEqual([null, 'in-progress', 0, 3, true, true, REFUSED_E(0, OPUS_E), 1])
})

test('PUB P25: E a context refresh between the second FAIL and the third try keeps the moved-up mark: the refresh kick names ate:opus-high', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w, ' sonnet=on budget=300000')
  await checkedE($, w)
  await checkedE($, w)
  const kicks = w.seen.skills.length
  w.ctl.contextTokens = 310_000
  await endsA($, w, 'Slice wrapped up; handoff written.\n⏳ HANDS OFF STOP')
  const kick = lastKickE(w)
  expect([w.seen.skills.length - kicks, kick.includes('context refresh'), kick.includes(BUILDER_E(OPUS_E)), markE(w), movedE(w).length]).toEqual([1, true, true, 3, 1])
})

// The plan with the operator's line under its Constraints, run by `/ate run` (which keeps the run's record across its
// armings; the kit-only `/ate arm` seeds a fresh one).
const PLAN_E = `${ROOT}/TODO_RUN.md`
const switchedE = (blocks: string[]) => {
  const files = filesB(blocks)
  return { ...files, [PLAN_E]: String(files[PLAN_E]).replace('# TODO_RUN\n', "# TODO_RUN\n\n## Constraints\n- Sonnet builder: on (from: the operator's answer 5)\n\n## Phases\n") }
}
const runE = async ($: Engine, w: World) => {
  const said = String((await ateA($, 'run RUN')).text)
  await w.clock.advance(1000)
  await w.clock.settle()
  return said
}

test('PUB P25: E a run stopped and armed again keeps the moved-up mark: /ate run again kicks naming ate:opus-high, with no second builder-moved-up line', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, switchedE([sonnetE(0)]))
  holdE(w)
  await $.session.start(START)
  await ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
  await runE($, w)
  const first = [loopB(w).sonnet ?? null, lastKickE(w).includes("This try's builder")]
  await checkedE($, w)
  await checkedE($, w)
  await callAA($, { action: 'stop', words: 'stop the run for now' })
  await w.clock.settle()
  const held = w.store.get(`loop:${ROOT}`)
  const stopped = held === undefined ? false : JSON.parse(String(held)).armed === true
  const kicks = w.seen.skills.length
  await runE($, w)
  expect([first, stopped, loopB(w).armed, w.seen.skills.length - kicks, lastKickE(w).includes(BUILDER_E(OPUS_E)), markE(w), movedE(w).length])
    .toEqual([[true, false], false, true, 1, true, 3, 1])
})

test('PUB P25: E an Opus phase that FAILs twice moves nowhere: no moved-up mark, no builder-moved-up line, and its kick names no builder', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  await checkedE($, w)
  await checkedE($, w)
  expect([rowB(w, 0).fails, markE(w), movedE(w), lastKickE(w).includes("This try's builder")]).toEqual([3, null, [], false])
})

test('PUB P25: E with the switch off a Sonnet phase that FAILs twice moves nowhere: it was never on the Sonnet builder; its kick names ate:opus-high from the first', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w, '')
  const first = lastKickE(w).includes(BUILDER_E(OPUS_E))
  await checkedE($, w)
  await checkedE($, w)
  expect([first, rowB(w, 0).fails, markE(w), movedE(w), lastKickE(w).includes(BUILDER_E(OPUS_E))]).toEqual([true, 2, null, [], true])
})

// ---- edge case 2: the final re-check's FAIL (the runner's choice: counted) ----

test("PUB P25: E the final re-check's FAIL counts toward the two: a Sonnet phase that passed, sent back by the re-check, then FAILed by its checker, moves up", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w, PASS_E)
  await replyE($, w, tookE(w), 'FAIL `node check.mjs 0` (phase 0): exit 1\nVERDICT: FAIL phases 0')
  const reopened = [rowB(w, 0).status, rowB(w, 0).fails, markE(w), movedE(w).length, lastKickE(w).includes("This try's builder")]
  await checkedE($, w)
  expect([reopened, rowB(w, 0).fails, markE(w), movedE(w), lastKickE(w).includes(BUILDER_E(OPUS_E))])
    .toEqual([['in-progress', 1, null, 0, false], 2, 3, [[0, 3, SONNET_BUILDER, OPUS_E]], true])
})

// ---- decision 3: the instruction ----

test("PUB P25: E kickArgs puts the try's builder sentence beside the hand-off sentence, and none where no builder is given", () => {
  const base = { cause: 'Sent by ate.', n: 2, plan: 'TODO_RUN.md', attempt: 3, heading: 'Step two', failed: 'e.md' }
  expect([kickArgs({ ...base, builder: OPUS_E, handoff: 'HAND.', answer: 'ANSWER.' } as never), kickArgs(base)]).toEqual([
    `Sent by ate. Phase 2 of TODO_RUN.md, attempt 3 of 5: Step two. The checker's reasons: e.md. ${BUILDER_E(OPUS_E)} HAND. ANSWER.`,
    "Sent by ate. Phase 2 of TODO_RUN.md, attempt 3 of 5: Step two. The checker's reasons: e.md.",
  ])
})

// ---- decision 4: the guard ----

test('PUB P25: E the guard refuses ate:sonnet-builder on a moved-up phase, with one line naming ate:opus-high and one guard-deny line, and notes no spawn', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  await checkedE($, w)
  const refused = await agentE($, 'a1', { subagent_type: SONNET_BUILDER })
  expect([refused.deny, refused.result ?? null, linesA(w, 'guard-deny').map(l => [l.tool, l.target, l.why]), linesA(w, 'builder-spawn').length])
    .toEqual([REFUSED_E(0, OPUS_E), null, [['Agent', SONNET_BUILDER, 'builder']], 0])
})

test('PUB P25: E the guard refuses ate:sonnet-builder in a run with the switch off, naming ate:opus-high', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  await armE($, w, '')
  const off = await agentE($, 'a1', { subagent_type: SONNET_BUILDER })
  expect([off.deny, linesA(w, 'guard-deny').length]).toEqual([REFUSED_E(0, OPUS_E), 1])
})

test('PUB P25: E the guard refuses ate:sonnet-builder on a phase on an Opus tier, with the switch on, naming that tier', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([tierE(0, 'ate:opus-xhigh')]))
  await armE($, w)
  const opus = await agentE($, 'a1', { subagent_type: SONNET_BUILDER })
  expect([opus.deny, linesA(w, 'guard-deny').length]).toEqual([REFUSED_E(0, 'ate:opus-xhigh'), 1])
})

test('PUB P25: E the guard lets through another type, any call with no run armed, and the Sonnet builder on a Sonnet phase not moved up with the switch on', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  await $.session.start(START)
  const unarmed = await agentE($, 'a0', { subagent_type: SONNET_BUILDER })
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate cap=20 sonnet=on')
  await w.clock.settle()
  const sonnet = await agentE($, 'a1', { subagent_type: SONNET_BUILDER })
  const other = await agentE($, 'a2', { subagent_type: 'Explore' })
  const opus = await agentE($, 'a3', { subagent_type: OPUS_E })
  expect([unarmed.deny ?? null, sonnet.deny ?? null, other.deny ?? null, opus.deny ?? null, linesA(w, 'guard-deny').length, linesA(w, 'builder-spawn').map(l => l.type)])
    .toEqual([null, null, null, null, 0, [SONNET_BUILDER, 'Explore', OPUS_E]])
})

// Edge case 9 (the runner's choice): a model override is left to the phase skill's words; the record keeps it.
test('PUB P25: E a model override typed on the Agent call is kept on the record and not refused by the guard', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armE($, w)
  const call = await agentE($, 'a1', { subagent_type: OPUS_E, model: 'sonnet' })
  expect([call.deny ?? null, linesA(w, 'builder-spawn').map(l => [l.type, l.model])]).toEqual([null, [[OPUS_E, 'sonnet']]])
})

// ---- decisions 5 and 6: the checker stays on Opus, and its brief names the try's builder ----

// The checker is the add-on's own agent, registered on opus at xhigh; a spawn with no model of its own runs on it.
test("PUB P25: E the checker stays on Opus: a moved-up Sonnet phase's checker spawns as every checker of the run did, on the checker agent registered on opus, with no model of its own", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  await checkedE($, w)
  await endsA($, w, CLAIM_E)
  expect([markE(w), w.seen.spawns, w.seen.models, w.seen.registered.filter(r => r.name === 'validator').map(r => [r.model, r.effort])])
    .toEqual([3, ['ate:validator', 'ate:validator', 'ate:validator'], [undefined, undefined, undefined], [['opus', 'xhigh']]])
})

test("PUB P25: E the checker's brief on a moved-up phase's try names the Opus builder's spawn, or says none was seen", { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  holdE(w)
  await armE($, w)
  await checkedE($, w)
  await checkedE($, w)
  await agentE($, 'a1', { subagent_type: OPUS_E })
  await checkedE($, w)
  const opus = w.seen.briefs.at(-1) ?? ''
  await endsA($, w, CLAIM_E)
  const none = w.seen.briefs.at(-1) ?? ''
  expect([opus.includes('\nThe builder: 1 spawn on ate:opus-high this attempt'), none.includes('\nThe builder: none seen this attempt')]).toEqual([true, true])
})

// ---- the hand-off after refreshes with no progress (`cycleHandoffLine`) ----

// git scripted as the compaction-cycle guard reads it (loop-39's `scriptB`, cut to a tree with no change): the same print
// at every refresh, so each counts.
const LOCK_E = '--no-optional-locks'
const scriptE = (w: World) => {
  const git = w.ctl.git
  git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  git['diff --quiet --ignore-submodules=none HEAD --'] = {}
  git['ls-files -z --others --exclude-standard'] = {}
  git[`${LOCK_E} ls-tree --full-tree -z HEAD:./`] = { stdout: '100644 blob r1\tREADME.md\0' }
  git[`${LOCK_E} diff --name-status -z --no-renames --relative --ignore-submodules=none HEAD --`] = { stdout: '' }
  git[`${LOCK_E} ls-files -z --others --exclude-standard`] = { stdout: '' }
}
const refreshE = async ($: Engine, w: World, id: string) => {
  await $.turn.start({ text: `/ate:ate-phase ${lastKickE(w)}`, turnId: id })
  w.ctl.contextTokens = 310_000
  await $.turn.complete(turn('Slice wrapped up; handoff written.\n⏳ HANDS OFF STOP', { turnId: id }))
  w.ctl.contextTokens = 1000
  await w.clock.advance(1000)
  await w.clock.settle()
}

test('PUB P25: E the hand-off sentence after two refreshes with no progress names the try builder, ate:opus-high, on a moved-up Sonnet phase', { timeoutMs: 30_000 }, async ($, on) => {
  const w = world(on, filesB([sonnetE(0)]))
  scriptE(w)
  holdE(w)
  await armE($, w, ' sonnet=on budget=300000')
  await checkedE($, w)
  await checkedE($, w)
  await refreshE($, w, 'k1')
  await refreshE($, w, 'k2')
  const kick = lastKickE(w)
  expect([linesA(w, 'cycle-handoff').length, kick.includes('hand the rest of phase 0 to a fresh builder, the Agent tool with subagent_type ate:opus-high,'),
    kick.includes(`subagent_type ${SONNET_BUILDER},`)]).toEqual([1, true, false])
})
