// Phase 22, slice K (validator 3's observation O-2 in attempt 4, evidence/phase-22.validator-3-a4.md; DECISIONS 932): at a
// halt that a message would clear (not a pause, not an approval stop), a typed message that asks to stop the run
// (`stopAsked`: a stop verb with the run as its object, or the bare word `stop`) lifts nothing and kicks nothing. It goes on
// to the session as typed, with ATE's line for Claude saying the run stays halted and to stop it with ATE's tool's stop.
// Every other message clears the halt as before; a pause's and an approval stop's messages are unchanged. Each test's name
// carries `V3a4-O2` after `PUB P22:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { stopAsked } from '../hooks/loop'
import { test, world, ROOT, START, filesB, block, ateA, endsA, linesA, loopB, raiseA, itemB, callAA, HALTED_B } from './kit'

type World = ReturnType<typeof world>
const BLOCKED_K = 'Something broke.\n🛑 BLOCKED STOP'
const APPROVAL_K = 'I need your YES to deploy.\n⏸️ APPROVAL STOP'
const STOP_K = "ATE: the run stays halted, and nothing was lifted or kicked: the operator's message asks to stop the run. " +
  "Stop it with ate_change's stop, their words with it, and build nothing else."
const settleK = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// The run armed with phase 0 kicked, then the session's turn ended on `banner`.
const haltedK = async ($: Engine, on: Parameters<typeof world>[0], banner: string) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await endsA($, w, banner)
  return w
}
const typedK = ($: Engine, text: string, kind: 'composer' | 'sdk' = 'composer') => $.prompt.submit({ text, origin: { kind }, wait: false })
// The run's halt as stored, and what the message did: its `operator` and `clear-kick` lines and the skill kicks sent.
const haltK = (w: World) => [loopB(w).halted, loopB(w).gate ?? null, loopB(w).haltBy ?? null]
const actedK = (w: World) => [linesA(w, 'operator').length, linesA(w, 'clear-kick').length, w.seen.skills.length] as const

test('PUB P22: V3a4-O2 the stop request matcher reads a stop verb with the run as its object, or the bare word stop, and nothing negated or longer', () => {
  const yes = ['stop the run', 'Stop the run.', '  STOP THE RUN!  ', 'stop', 'Stop.', 'STOP', 'stop!', 'stop run', 'stop the loop', 'stop ate',
    'end the run', 'cancel the run', 'abort the run', 'quit the run', 'please stop the run', 'stop the run now', 'stop the run please', 'stop the ate run',
    'stop\nthe run']
  const no = ["don't stop the run", 'do not stop', 'never stop', 'do not stop the run', "please don't stop", 'stop the run and fix the test first',
    'resume', 'go on', 'pause the run', 'halt the run', 'stop the test', 'stopping', 'nonstop', '/ate stop', 'the run should stop', 'not stop', '']
  expect([yes.filter(text => !stopAsked(text)), no.filter(text => stopAsked(text))]).toEqual([[], []])
})

test('PUB P22: V3a4-O2 stop the run typed at a blocked halt lifts nothing and kicks nothing; the message goes on to the session as typed with the line for Claude', async ($, on) => {
  const w = await haltedK($, on, BLOCKED_K)
  const before = haltK(w)
  const acted = actedK(w)
  const reply = await typedK($, 'stop the run')
  await settleK(w)
  expect([before[0] === null, reply.text ?? null, reply.drop ?? null, haltK(w), actedK(w), w.seen.submits.at(-1) ?? null])
    .toEqual([false, `stop the run\n\n${STOP_K}`, null, before, acted, `stop the run\n\n${STOP_K}`])
  // The session's own turn then stops the run through ATE's tool, the operator's words with it.
  await callAA($, { action: 'stop', words: 'stop the run' })
  await settleK(w)
  expect([linesA(w, 'disarm').length, actedK(w)]).toEqual([1, acted])
})

test('PUB P22: V3a4-O2 the bare word stop typed at a blocked halt, any case, end punctuation allowed, lifts nothing and kicks nothing', async ($, on) => {
  const w = await haltedK($, on, BLOCKED_K)
  const before = haltK(w)
  const acted = actedK(w)
  const replies: unknown[] = []
  for (const text of ['stop', 'Stop.', ' STOP! ']) replies.push((await typedK($, text)).text ?? null)
  await settleK(w)
  expect([replies, haltK(w), actedK(w)]).toEqual([['stop', 'Stop.', ' STOP! '].map(text => `${text}\n\n${STOP_K}`), before, acted])
})

test('PUB P22: V3a4-O2 a negated stop request typed at a blocked halt still clears the halt and kicks, its words the note', async ($, on) => {
  const w = await haltedK($, on, BLOCKED_K)
  const acted = actedK(w)
  const reply = await typedK($, "don't stop the run")
  await settleK(w)
  expect([reply.text ?? null, loopB(w).halted, linesA(w, 'operator').length - acted[0], linesA(w, 'clear-kick').length - acted[1],
    w.seen.skills.length - acted[2], String(w.seen.skills.at(-1) ?? '').endsWith("Note from the operator: don't stop the run")])
    .toEqual([null, null, 1, 1, 1, true])
})

test('PUB P22: V3a4-O2 an ordinary message typed at a blocked halt still clears the halt and kicks, its words the note', async ($, on) => {
  const w = await haltedK($, on, BLOCKED_K)
  const acted = actedK(w)
  const reply = await typedK($, 'the key is in place now')
  await settleK(w)
  expect([reply.text ?? null, loopB(w).halted, linesA(w, 'operator').length - acted[0], linesA(w, 'clear-kick').length - acted[1],
    w.seen.skills.length - acted[2], String(w.seen.skills.at(-1) ?? '').endsWith('Note from the operator: the key is in place now')])
    .toEqual([null, null, 1, 1, 1, true])
})

// A 🔵 halt with one goal open, as loop-4's S10aj-2 SDK test stores it: there a message that answers the goal clears the
// halt. A stop request, from the SDK host or typed in the terminal, answers no item, clears nothing and kicks nothing.
for (const kind of ['sdk', 'composer'] as const) {
  test(`PUB P22: V3a4-O2 stop the run from the ${kind === 'sdk' ? 'SDK host' : 'terminal'} at a handoff halt with one goal open answers nothing, lifts nothing and kicks nothing; the line for Claude goes with it`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
    await $.session.start(START)
    await ateA($, 'arm todo-ops/RUN/LEDGER.md')
    await w.clock.settle()
    await raiseA($, { kind: 'goal', text: 'which colour' })
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
    await settleK(w)
    const acted = actedK(w)
    const reply = await typedK($, 'Stop the run.', kind)
    await settleK(w)
    expect([reply.text ?? null, reply.drop ?? null, loopB(w).halted, itemB(w, 'BL-1').status, actedK(w)])
      .toEqual([`Stop the run.\n\n${STOP_K}`, null, HALTED_B, 'open', acted])
  })
}

test('PUB P22: V3a4-O2 stop the run typed at a pause goes on as typed with no line, and the pause stands', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await callAA($, { action: 'pause', words: 'hold on, the plan changes' })
  await settleK(w)
  const before = haltK(w)
  const acted = actedK(w)
  const reply = await typedK($, 'stop the run')
  await settleK(w)
  expect([before[2], reply.text ?? null, haltK(w), actedK(w)]).toEqual(['pause', 'stop the run', before, acted])
})

test('PUB P22: V3a4-O2 stop the run typed at an approval stop goes on as typed with no line, and the gate stands', async ($, on) => {
  const w = await haltedK($, on, APPROVAL_K)
  const before = haltK(w)
  const acted = actedK(w)
  const reply = await typedK($, 'stop the run')
  await settleK(w)
  expect([before[1], reply.text ?? null, haltK(w), actedK(w)]).toEqual(['approval', 'stop the run', before, acted])
})
