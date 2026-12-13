// Phase 24, slice B (DECISIONS 934; the slice list's Slice B): a message that asks to stop the run (`stopAsked`).
// VK-1: arriving while the run waits on the operator with no halt, from the SDK host or typed in the terminal, it answers
// no item, ends no wait and kicks nothing: it goes on to the session as typed with ATE's line for Claude worded for a wait.
// An ordinary message there is still the open item's answer. A pause's and an approval stop's messages are unchanged.
// VK-2: the matcher takes a message made only of stop words (an optional please, one verb, an optional object from a
// closed list, an optional now, an optional please), any case, end punctuation and a comma between words dropped; a bare
// end or kill, halt, pause, a negation or any other word is no stop request. Each test's name carries `VK-1` or `VK-2`
// after `PUB P24:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { stopAsked } from '../hooks/loop'
import { test, world, ROOT, START, filesB, block, ateA, armA, endsA, linesA, loopB, raiseA, itemB, callAA, HALTED_B } from './kit'

type World = ReturnType<typeof world>
type On = Parameters<typeof world>[0]
type Kind = 'sdk' | 'composer'
const KINDS: Kind[] = ['sdk', 'composer']
const NAMED_V: Record<Kind, string> = { sdk: 'SDK host', composer: 'terminal' }
const BLOCKED_V = 'Something broke.\n🛑 BLOCKED STOP'
const APPROVAL_V = 'I need your YES to deploy.\n⏸️ APPROVAL STOP'
const HALT_LINE_V = "ATE: the run stays halted, and nothing was lifted or kicked: the operator's message asks to stop the run. " +
  "Stop it with ate_change's stop, their words with it, and build nothing else."
const WAIT_LINE_V = "ATE: the run still waits, and nothing was answered or kicked: the operator's message asks to stop the run. " +
  "Stop it with ate_change's stop, their words with it, and build nothing else."
const ENDED_V = 'ATE: the wait is over; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
// Inventory 1 (each taken as a stop request) and inventory 2 (none is), with a few more of each kind.
const TAKEN_V = ['stop the run', 'Stop.', 'stop', 'please stop', 'stop please', 'stop now', 'stop it', 'stop everything', 'kill the run', 'cancel',
  'stop the run !', 'stop !', 'STOP THE RUN', 'stop the run, please', 'stop the run?']
const NEW_V = ['please stop', 'stop please', 'stop now', 'stop it', 'stop everything', 'kill the run', 'cancel', 'stop the run !', 'stop the run, please']
const NEVER_V = ["don't stop the run", 'do not stop', 'never stop the run', 'no need to stop', 'stop the music', 'what does stop the run do?',
  'stop after this phase', 'end', 'kill', 'halt', 'pause', 'halt the run', 'resume', '/ate stop', '']

const settleV = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
const sendV = ($: Engine, text: string, kind: Kind) => $.prompt.submit({ text, origin: { kind }, wait: false })
// A run that waits on the operator with no halt: the items `raised` raised in phase 0, its turn ended 🔵 so phase 0
// parks on them, then phase 1 done, so the run waits on them (as the kit's `waitsAD2`).
const waitingV = async ($: Engine, on: On, raised: Record<string, unknown>[]) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  for (const item of raised) await raiseA($, item)
  await endsA($, w, `This needs your answer (${raised.map((_, n) => `BL-${n + 1}`).join(', ')}).\n🔵 HANDOFF STOP`)
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  await settleV(w, 10_000)
  return w
}
// The run armed with phase 0 kicked, then the session's turn ended on `banner` (a halt).
const haltedV = async ($: Engine, on: On, banner: string) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await endsA($, w, banner)
  return w
}
// A 🔵 halt with one goal open, as loop-56's handoff test stores it.
const handoffV = async ($: Engine, on: On) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await raiseA($, { kind: 'goal', text: 'which colour' })
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
  await settleV(w)
  return w
}
// The wait as stored: the named items' statuses, whether the run still waits, its halt, and the skill kicks sent.
const waitV = (w: World, ids: string[]) => [...ids.map(id => itemB(w, id).status), typeof loopB(w).waiting === 'string', loopB(w).halted ?? null, w.seen.skills.length]
const haltV = (w: World) => [loopB(w).halted, loopB(w).gate ?? null, loopB(w).haltBy ?? null, linesA(w, 'operator').length, linesA(w, 'clear-kick').length, w.seen.skills.length]
// What a message did: its reply's text and drop.
const replyV = (reply: { text?: unknown; drop?: unknown }) => [reply.text ?? null, reply.drop ?? null]

// ---- VK-2: the matcher ----

test('PUB P24: VK-2 the stop request matcher takes every plain stop wording: the bare verbs, please and now, the object list, kill, the comma, a space before the end punctuation', () => {
  const more = ['abort', 'quit', 'stop this', 'end the run', 'end it', 'kill it', 'kill ate', 'kill the loop', 'please stop now', 'stop now please',
    'stop , please', 'Please, stop.', 'cancel everything', '  Stop it now!  ', 'stop the ate run', 'quit ate', 'stop\nthe run']
  expect([...TAKEN_V, ...more].filter(text => !stopAsked(text))).toEqual([])
})

test('PUB P24: VK-2 the stop request matcher takes no negation, no other word, no bare end or kill, and no halt or pause', () => {
  const more = ['end now', 'please end', 'please kill', 'kill now', 'stop stop', 'stop it all', 'stop the', 'stop the test', 'stop the run, and fix it',
    'the run should stop', 'not stop', 'stopping', 'nonstop', 'pause the run', 'stop the run now and then', '!']
  expect([...NEVER_V, ...more].filter(text => stopAsked(text))).toEqual([])
})

for (const kind of KINDS) {
  test(`PUB P24: VK-2 the plain stop wordings from the ${NAMED_V[kind]} at a blocked halt lift nothing and kick nothing; each goes on with the line for Claude`, async ($, on) => {
    const w = await haltedV($, on, BLOCKED_V)
    const before = haltV(w)
    const replies: unknown[] = []
    for (const text of NEW_V) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([before[0] === null, replies, haltV(w)]).toEqual([false, NEW_V.map(text => [`${text}\n\n${HALT_LINE_V}`, null]), before])
  })

  test(`PUB P24: VK-2 the plain stop wordings from the ${NAMED_V[kind]} at a handoff halt with one goal open answer nothing, lift nothing and kick nothing`, async ($, on) => {
    const w = await handoffV($, on)
    const before = haltV(w)
    const replies: unknown[] = []
    for (const text of NEW_V) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([replies, haltV(w), itemB(w, 'BL-1').status]).toEqual([NEW_V.map(text => [`${text}\n\n${HALT_LINE_V}`, null]), before, 'open'])
  })

  // A bare end or kill, or a stop with other words, is no stop request: it answers the goal and clears the halt, as before
  // (phase 0's kick is still pending here, so no kick goes and the message goes on as typed, with no line).
  for (const text of ['stop after this phase', 'end', 'kill']) {
    test(`PUB P24: VK-2 ${text} from the ${NAMED_V[kind]} at a handoff halt with one goal open is no stop request: it answers the goal and clears the halt`, async ($, on) => {
      const w = await handoffV($, on)
      const reply = await sendV($, text, kind)
      await settleV(w)
      expect([replyV(reply), itemB(w, 'BL-1').status, String(itemB(w, 'BL-1').answer ?? ''), loopB(w).halted]).toEqual([[text, null], 'answered', text, null])
    })
  }
}

// ---- VK-1: a stop request at a wait ----

for (const kind of KINDS) {
  test(`PUB P24: VK-1 stop the run from the ${NAMED_V[kind]} at a wait with one goal open answers nothing, ends no wait and kicks nothing; the line for Claude goes with it`, async ($, on) => {
    const w = await waitingV($, on, [{ kind: 'goal', text: 'which colour' }])
    const before = waitV(w, ['BL-1'])
    const reply = await sendV($, 'stop the run', kind)
    await settleV(w)
    expect([before.slice(0, 3), replyV(reply), waitV(w, ['BL-1']), itemB(w, 'BL-1').answer ?? null])
      .toEqual([['open', true, null], [`stop the run\n\n${WAIT_LINE_V}`, null], before, null])
    // The session's own turn then stops the run through ATE's tool, the operator's words with it.
    await callAA($, { action: 'stop', words: 'stop the run' })
    await settleV(w)
    expect([linesA(w, 'disarm').length, w.seen.skills.length]).toEqual([1, before[3]])
  })

  test(`PUB P24: VK-1 each stop wording from the ${NAMED_V[kind]} at a wait with one goal open answers nothing, ends no wait and kicks nothing`, async ($, on) => {
    const w = await waitingV($, on, [{ kind: 'goal', text: 'which colour' }])
    const before = waitV(w, ['BL-1'])
    const replies: unknown[] = []
    for (const text of TAKEN_V) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([replies, waitV(w, ['BL-1'])]).toEqual([TAKEN_V.map(text => [`${text}\n\n${WAIT_LINE_V}`, null]), before])
  })

  test(`PUB P24: VK-1 an ordinary message from the ${NAMED_V[kind]} at a wait with one goal open is still the goal's answer: the wait ends and the phase is kicked`, async ($, on) => {
    const w = await waitingV($, on, [{ kind: 'goal', text: 'which colour' }])
    const before = waitV(w, ['BL-1'])
    const reply = await sendV($, 'use the blue theme', kind)
    await settleV(w)
    expect([replyV(reply), waitV(w, ['BL-1']).slice(0, 3), w.seen.skills.length - Number(before[3]), String(itemB(w, 'BL-1').answer ?? '').includes('use the blue theme')])
      .toEqual([[null, ENDED_V], ['answered', false, null], 1, true])
  })

  // A credential and the QA sign-off take only done or skip: a stop request stops, and done and skip answer as before.
  for (const item of ['credential', 'qa'] as const) {
    for (const word of ['done', 'skip']) {
      test(`PUB P24: VK-1 at a wait on a ${item} item a stop request from the ${NAMED_V[kind]} carries the line for Claude and answers nothing; ${word} then answers it as before`, async ($, on) => {
        const w = await waitingV($, on, [{ kind: item, text: item === 'qa' ? 'look at the page' : 'the API key for the store' }])
        const before = waitV(w, ['BL-1'])
        const stopped = replyV(await sendV($, 'please stop', kind))
        await settleV(w)
        const held = waitV(w, ['BL-1'])
        const reply = await sendV($, word, kind)
        await settleV(w)
        expect([stopped, held, replyV(reply), waitV(w, ['BL-1']).slice(1, 3), w.seen.skills.length - Number(before[3]), itemB(w, 'BL-1').status !== 'open'])
          .toEqual([[`please stop\n\n${WAIT_LINE_V}`, null], before, [null, ENDED_V], [false, null], 1, true])
      })
    }
  }

  test(`PUB P24: VK-1 at a wait with two goals open a stop request from the ${NAMED_V[kind]} carries the line for Claude; an ordinary message answers nothing and names the open items, as before`, async ($, on) => {
    const w = await waitingV($, on, [{ kind: 'goal', text: 'which colour' }, { kind: 'goal', text: 'which font' }])
    const before = waitV(w, ['BL-1', 'BL-2'])
    const stopped = replyV(await sendV($, 'kill the run', kind))
    await settleV(w)
    const plain = await sendV($, 'use the blue theme', kind)
    await settleV(w)
    expect([before.slice(0, 4), stopped, String(plain.text ?? '').startsWith('use the blue theme\n\nATE: ATE reads a message as an answer only'), String(plain.text ?? '').includes(WAIT_LINE_V), waitV(w, ['BL-1', 'BL-2'])])
      .toEqual([['open', 'open', true, null], [`kill the run\n\n${WAIT_LINE_V}`, null], true, false, before])
  })

  // Unchanged: a pause, an approval stop (inventory row 8, pinned as it is), no run armed, the run held in another window.
  test(`PUB P24: VK-1 the plain stop wordings from the ${NAMED_V[kind]} at a pause go on as typed with no line, and the pause stands`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
    await $.session.start(START)
    await ateA($, 'arm todo-ops/RUN/LEDGER.md')
    await w.clock.settle()
    await callAA($, { action: 'pause', words: 'hold on, the plan changes' })
    await settleV(w)
    const before = haltV(w)
    const replies: unknown[] = []
    for (const text of ['please stop', 'kill the run', 'cancel']) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([before[2], replies, haltV(w)]).toEqual(['pause', [['please stop', null], ['kill the run', null], ['cancel', null]], before])
  })

  test(`PUB P24: VK-1 the plain stop wordings from the ${NAMED_V[kind]} at an approval stop go on as typed with no line, and the gate stands`, async ($, on) => {
    const w = await haltedV($, on, APPROVAL_V)
    const before = haltV(w)
    const replies: unknown[] = []
    for (const text of ['please stop', 'kill the run', 'cancel']) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([before[1], replies, haltV(w)]).toEqual(['approval', [['please stop', null], ['kill the run', null], ['cancel', null]], before])
  })

  test(`PUB P24: VK-1 a stop request from the ${NAMED_V[kind]} with no run armed goes on as typed with no line`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await $.session.start(START)
    const replies: unknown[] = []
    for (const text of ['stop the run', 'please stop']) replies.push(replyV(await sendV($, text, kind)))
    await settleV(w)
    expect([replies, w.seen.skills.length]).toEqual([[['stop the run', null], ['please stop', null]], 0])
  })

  test(`PUB P24: VK-1 a stop request from the ${NAMED_V[kind]} at a wait while another window holds the run carries no line for a wait, and the wait stands`, async ($, on) => {
    const w = await waitingV($, on, [{ kind: 'goal', text: 'which colour' }])
    const held = loopB(w)
    w.store.set(`loop:${ROOT}`, JSON.stringify({ ...held, owner: 'second-window', mark: 'second-process', beat: held.beat }))
    const before = waitV(w, ['BL-1'])
    const reply = await sendV($, 'stop the run', kind)
    await settleV(w)
    expect([String(reply.text ?? '').startsWith('stop the run'), String(reply.text ?? '').includes(WAIT_LINE_V), reply.drop ?? null, waitV(w, ['BL-1'])])
      .toEqual([true, false, null, before])
  })
}
