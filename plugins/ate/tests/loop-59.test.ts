// Phase 24, slice C (the slice list's Slice C; carried items K-1 and K-2, and VK-2's comma at the end).
// K-1: a message from an SDK host at a pause lifts nothing. A pause pressed through ATE's tool, at once or after this
// phase, normally reads as no wait on the operator, so the message answers nothing; but the pause after this phase reached
// at a checker's PASS keeps the run's last banner, and where that is a 🔵 (a handoff parked a phase, then a claim through
// ATE's tool in a turn with no banner) the message answers the one open goal. There it is recorded, as a typed message
// is, and the pause stands: the SDK host's branch has the terminal's guard of its own (DECISIONS 547).
// K-2: at the tripwire's halt, the operator's typed message, typed `resume` or the band's Resume lifts it (L-130); a stop
// request lifts nothing (DECISIONS 932); ATE's tool's resume is refused; an SDK host's message lifts a halt only by
// answering an item, so here it lifts nothing.
// VK-2: a comma, semicolon or colon at the end is end punctuation, so `stop,` is a stop request.
// Each test's name carries `K-1`, `K-2` or `VK-2` after `PUB P24:`, with words of its planted bug's label.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { stopAsked } from '../hooks/loop'
import { test, world, ROOT, START, filesB, block, ateA, armA, endsA, linesA, loopB, raiseA, itemB, callAA, turn, answerAD, undoAA, bandC, pressAA, HALTED_B } from './kit'

type World = ReturnType<typeof world>
type On = Parameters<typeof world>[0]
type Kind = 'sdk' | 'composer' | 'bridge'
const NAMED_Z: Record<Kind, string> = { sdk: 'SDK host', composer: 'terminal', bridge: 'phone' }
const HANDOFF_Z = 'This needs your answer (BL-1).\n🔵 HANDOFF STOP'
const OPEN_Z = 'use the blue theme\n\nATE: ATE reads a message as an answer only where it is the answer alone'
// A message that answered nothing with BL-1 alone open, as it reaches the session: its text, then ATE's line naming BL-1.
const noneZ = (text: string) => `${text}\n\nATE: ATE reads a message as an answer only where it is the answer alone (Done or Skip for a qa or a credential item), ` +
  'so it recorded none from this one; open: BL-1 (goal). '
const RESUMED_Z = 'ATE: the halt is cleared; the ate-phase skill goes on with the phase and carries any answer or note you sent.'
const STOP_LINE_Z = "ATE: the run stays halted, and nothing was lifted or kicked: the operator's message asks to stop the run. " +
  "Stop it with ate_change's stop, their words with it, and build nothing else."
const TOOL_REFUSED_Z = "**ATE · change refused**\n\nthe run is halted by ATE's tripwire, which only the operator's own Resume in the box or typed resume lifts. Nothing changed."

const settleZ = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
const sendZ = ($: Engine, text: string, kind: Kind) => $.prompt.submit({ text, origin: { kind }, wait: false })
const replyZ = (reply: { text?: unknown; drop?: unknown }) => [reply.text ?? null, reply.drop ?? null]
// The skill kicks sent (a message passed on is no kick).
const kicksZ = (w: World) => w.seen.skills.length
// The checker's spawn as its own write (the kit's agent start hands ATE no id; loop-55's `tookJ`).
const tookZ = (w: World) => {
  const { checkerDue: _due, ...run } = loopB(w)
  const id = `v${w.seen.spawns.length + 1}`
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...run, pending: { agentId: id, index: run.baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: [...(run.validators ?? []), id] }))
  return id
}
const passZ = async ($: Engine, w: World, id: string) => {
  await $.turn.complete(turn('All checks pass.\nVERDICT: PASS', { agentId: id, turnId: `${id}t` }))
  await settleZ(w)
}
// The stored run's halt and wait: its reason, its maker, its last banner, its wait.
const heldZ = (w: World) => [loopB(w).halted ?? null, loopB(w).haltBy ?? null, loopB(w).lastBanner ?? null, loopB(w).waiting ?? null]
// What a message did: its reply, the goal's status, the run's halt and wait, the kicks it sent.
const sentZ = async ($: Engine, w: World, text: string, kind: Kind) => {
  const kicks = kicksZ(w)
  const reply = await sendZ($, text, kind)
  await settleZ(w)
  return [replyZ(reply), itemB(w, 'BL-1')?.status ?? null, heldZ(w), kicksZ(w) - kicks]
}
const PAUSED_Z = "paused through ATE's tool: \"hold on\""
// An SDK host's ordinary message at a pause with the goal BL-1 open, the pause as `heldZ` reads it: no answer, no lift.
const unmovedZ = (held: unknown[]) => [[OPEN_Z, null], 'open', held, 0]
const openSentZ = async ($: Engine, w: World) => {
  const [[text, drop], ...rest] = await sentZ($, w, 'use the blue theme', 'sdk') as [[string | null, unknown], ...unknown[]]
  return [[String(text).startsWith(OPEN_Z) ? OPEN_Z : text, drop], ...rest]
}

// ---- K-1: a pause ----

// Try B: a pause through ATE's tool while the run waits on a 🔵 with one goal open; a second pause is refused.
test("PUB P24: K-1 an SDK host's message at a pause through ATE's tool, pressed while the run waits on a handoff with one goal open and pressed twice, answers nothing, lifts nothing and kicks nothing", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, HANDOFF_Z)
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  await settleZ(w, 10_000)
  const waits = typeof loopB(w).waiting === 'string'
  const paused = await callAA($, { action: 'pause', words: 'hold on' })
  const twice = await callAA($, { action: 'pause', words: 'hold on again' })
  const held = [PAUSED_Z, 'pause', null, null]
  expect([waits, paused.startsWith('paused: '), twice.includes('the run is halted already'), heldZ(w), await openSentZ($, w)]).toEqual([true, true, true, held, unmovedZ(held)])
})

// Try C: a pause at a 🔵 wait; the goal answered through ATE's tool at the pause, then that answer undone.
test("PUB P24: K-1 an SDK host's message at a pause through ATE's tool, after a goal's answer there is undone, answers nothing, lifts nothing and kicks nothing", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, HANDOFF_Z)
  await callAA($, { action: 'pause', words: 'hold on' })
  await answerAD($, 'BL-1', 'red')
  await settleZ(w)
  const answered = itemB(w, 'BL-1').status
  await undoAA($)
  await settleZ(w)
  const held = [PAUSED_Z, 'pause', null, null]
  expect([answered, itemB(w, 'BL-1').status, heldZ(w), await openSentZ($, w)]).toEqual(['answered', 'open', held, unmovedZ(held)])
})

// Try D: a pause while the builder is mid-turn, whose turn then ends on a 🔵.
test("PUB P24: K-1 an SDK host's message at a pause through ATE's tool, pressed while the builder is mid-turn and its turn then ends on a handoff, answers nothing, lifts nothing and kicks nothing", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await callAA($, { action: 'pause', words: 'hold on' })
  await endsA($, w, HANDOFF_Z)
  const held = [PAUSED_Z, 'pause', null, null]
  expect([heldZ(w), await openSentZ($, w)]).toEqual([held, unmovedZ(held)])
})

// Try E: a pause while a checker runs, the main turn then ending on a 🔵, then the checker's PASS.
test("PUB P24: K-1 an SDK host's message at a pause through ATE's tool, pressed while a checker runs, after the main turn ends on a handoff and the checker passes, answers nothing, lifts nothing and kicks nothing", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  const id = tookZ(w)
  await callAA($, { action: 'pause', words: 'hold on' })
  await endsA($, w, HANDOFF_Z)
  await passZ($, w, id)
  const held = [PAUSED_Z, 'pause', null, null]
  expect([heldZ(w), await openSentZ($, w)]).toEqual([held, unmovedZ(held)])
})

// Try A, the one route found to a pause that also reads as waiting on the operator: phase 0 ends 🔵 with BL-1 open (parked,
// phase 1 kicked, the run's last banner 🔵), the pause after this phase set, phase 1 claimed through ATE's tool in a turn
// with no banner (the last banner kept), and the checker's PASS halts the run on the pause with that banner.
const reachedZ = async ($: Engine, on: On) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]))
  w.ctl.spawnGate = new Promise<void>(() => {})
  await $.session.start(START)
  await ateA($, 'arm todo-ops/RUN/LEDGER.md validate')
  await w.clock.settle()
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, HANDOFF_Z)
  await callAA($, { action: 'pause-after', words: 'pause after this phase' })
  await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: 'z1', action: 'claim' } as never)
  await endsA($, w, 'Phase 1 is built.')
  await passZ($, w, tookZ(w))
  return w
}
const REACHED_Z = ['paused after phase 1', 'pause', '🔵 HANDOFF STOP', null]

for (const kind of ['sdk', 'composer'] as const) {
  test(`PUB P24: K-1 at the pause after this phase reached with a handoff's banner, a message from the ${NAMED_Z[kind]} answers the open goal and lifts nothing: the pause is not lifted by a message and nothing is kicked`, async ($, on) => {
    const w = await reachedZ($, on)
    const before = heldZ(w)
    const sent = await sentZ($, w, 'use the blue theme', kind)
    expect([before, sent, linesA(w, 'clear-kick').length, String(itemB(w, 'BL-1').answer ?? '')])
      .toEqual([REACHED_Z, [['use the blue theme', null], 'answered', REACHED_Z, 0], 0, 'use the blue theme'])
  })

  // At this pause, which reads as waiting on the operator, a stop request is recorded as no goal's answer, on both paths
  // (Phase 24, VK-1): the goal stays open, and the message goes on to the session with ATE's line naming it.
  test(`PUB P24: K-1 at the pause after this phase reached with a handoff's banner, a stop request from the ${NAMED_Z[kind]} answers nothing, lifts nothing, kicks nothing and reaches the session`, async ($, on) => {
    const w = await reachedZ($, on)
    const [[text, drop], status, held, kicks] = await sentZ($, w, 'stop the run', kind) as [[unknown, unknown], ...unknown[]]
    expect([String(text).startsWith(noneZ('stop the run')), drop, status, held, kicks, linesA(w, 'clear-kick').length]).toEqual([true, null, 'open', REACHED_Z, 0, 0])
  })
}

// ---- K-2: the tripwire's halt ----

// The run armed with phase 0 kicked, then a rule file changed by a route the guards did not see, found at the turn's end.
const trippedZ = async ($: Engine, on: On) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  w.files[`${ROOT}/.claude/settings.json`] = '{ "changed": true }\n'
  await endsA($, w, 'working')
  return w
}
const tripZ = (w: World) => [String(loopB(w).halted).startsWith('governance surface changed'), loopB(w).haltBy ?? null]

for (const kind of ['composer', 'bridge'] as const) {
  test(`PUB P24: K-2 a typed message from the ${NAMED_Z[kind]} at a tripwire's halt lifts it and kicks, as a typed resume does, carrying the text as the note`, async ($, on) => {
    const w = await trippedZ($, on)
    const tripped = tripZ(w)
    const kicks = kicksZ(w)
    const reply = await sendZ($, 'go on, the settings change was mine', kind)
    await settleZ(w)
    expect([tripped, replyZ(reply), tripZ(w), kicksZ(w) - kicks, linesA(w, 'clear-kick').length, (w.seen.skills.at(-1) ?? '').includes('go on, the settings change was mine')])
      .toEqual([[true, 'tripwire'], [null, RESUMED_Z], [false, null], 1, 1, true])
  })

  test(`PUB P24: K-2 a typed resume from the ${NAMED_Z[kind]} at a tripwire's halt lifts it and kicks`, async ($, on) => {
    const w = await trippedZ($, on)
    const kicks = kicksZ(w)
    await sendZ($, 'resume', kind)
    await settleZ(w)
    expect([tripZ(w), kicksZ(w) - kicks, linesA(w, 'clear-kick').length]).toEqual([[false, null], 1, 1])
  })
}

for (const kind of ['composer', 'bridge', 'sdk'] as const) {
  test(`PUB P24: K-2 a stop request from the ${NAMED_Z[kind]} at a tripwire's halt lifts nothing and kicks nothing; it goes on with the line for Claude`, async ($, on) => {
    const w = await trippedZ($, on)
    const kicks = kicksZ(w)
    const replies: unknown[] = []
    for (const text of ['stop the run', 'please stop']) replies.push(replyZ(await sendZ($, text, kind)))
    await settleZ(w)
    expect([replies, tripZ(w), kicksZ(w) - kicks, linesA(w, 'clear-kick').length])
      .toEqual([[[`stop the run\n\n${STOP_LINE_Z}`, null], [`please stop\n\n${STOP_LINE_Z}`, null]], [true, 'tripwire'], 0, 0])
  })
}

test("PUB P24: K-2 an SDK host's message or resume at a tripwire's halt lifts it with no item answered never: each goes on as sent, and the halt stands", async ($, on) => {
  const w = await trippedZ($, on)
  const kicks = kicksZ(w)
  const replies: unknown[] = []
  for (const text of ['go on, the settings change was mine', 'resume']) replies.push(replyZ(await sendZ($, text, 'sdk')))
  await settleZ(w)
  expect([replies, tripZ(w), kicksZ(w) - kicks, linesA(w, 'clear-kick').length])
    .toEqual([[['go on, the settings change was mine', null], ['resume', null]], [true, 'tripwire'], 0, 0])
})

test("PUB P24: K-2 at a tripwire's halt ATE's tool's resume is refused and the halt stands; the band's Resume lifts it and kicks", async ($, on) => {
  const w = await trippedZ($, on)
  const refused = await callAA($, { action: 'resume', words: 'go on' })
  const stands = tripZ(w)
  const kicks = kicksZ(w)
  const ui = await bandC($)
  await pressAA(w, ui, 'resume')
  await settleZ(w)
  expect([refused, stands, tripZ(w), kicksZ(w) - kicks]).toEqual([TOOL_REFUSED_Z, [true, 'tripwire'], [false, null], 1])
})

// ---- VK-2: a comma, semicolon or colon at the end ----

test('PUB P24: VK-2 a comma, semicolon or colon at the end is end punctuation: stop, and stop the run, are stop requests', () => {
  const taken = ['stop,', 'stop the run,', 'stop;', 'stop the run:', 'please stop,', 'cancel:', 'stop the run, please,', 'Stop it now;', 'stop ,', 'kill the run,!']
  expect(taken.filter(text => !stopAsked(text))).toEqual([])
})

test('PUB P24: VK-2 with a comma, semicolon or colon at the end, a negation, another word, a bare end or kill, halt or pause is still no stop request', () => {
  const never = ['stop, the music', 'stop the music,', 'stop, after this phase', "don't stop the run,", 'do not stop;', 'end,', 'kill:', 'halt,', 'pause;', 'halt the run,',
    'resume,', ',', 'stop after this phase:', 'what does stop the run do?,']
  expect(never.filter(text => stopAsked(text))).toEqual([])
})

// A 🔵 halt with one goal open, as loop-58's `handoffV` stores it.
const handoffZ = async ($: Engine, on: On) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'phase 0', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), halted: HALTED_B, lastBanner: '🔵 HANDOFF STOP', waiting: null, gateId: 'g1' }))
  await settleZ(w)
  return w
}

for (const kind of ['sdk', 'composer'] as const) {
  test(`PUB P24: VK-2 stop, and stop the run, from the ${NAMED_Z[kind]} at a handoff halt with one goal open, a comma at the end, answer nothing, lift nothing and kick nothing`, async ($, on) => {
    const w = await handoffZ($, on)
    const before = [heldZ(w), kicksZ(w)]
    const replies: unknown[] = []
    for (const text of ['stop,', 'stop the run,']) replies.push(replyZ(await sendZ($, text, kind)))
    await settleZ(w)
    expect([replies, [heldZ(w), kicksZ(w)], itemB(w, 'BL-1').status]).toEqual([[[`stop,\n\n${STOP_LINE_Z}`, null], [`stop the run,\n\n${STOP_LINE_Z}`, null]], before, 'open'])
  })
}

// ---- VK-1: a stop request at the pause after this phase reached with a handoff's banner ----

// That pause reads as waiting on the operator (`waitsOnOperator`) and neither stop guard runs there (a pause is no wait and
// no halt a message clears), so `messageAnswer`'s own rule keeps a stop request from answering the open goal.
for (const kind of ['sdk', 'composer'] as const) {
  test(`PUB P24: VK-1 at a pause that reads as waiting on the operator, a stop request from the ${NAMED_Z[kind]} is recorded as no goal's answer: the goal stays open, the pause stands, nothing is kicked and it reaches the session with ATE's line`, async ($, on) => {
    const w = await reachedZ($, on)
    const kicks = kicksZ(w)
    const texts = ['stop the run', 'stop', 'please stop', 'stop the run,', 'kill the run']
    const reached: string[] = []
    for (const text of texts) {
      const [said, drop] = replyZ(await sendZ($, text, kind))
      await settleZ(w)
      if (String(said).startsWith(noneZ(text)) && drop === null) reached.push(text)
    }
    expect([reached, itemB(w, 'BL-1').status, itemB(w, 'BL-1').answer ?? null, linesA(w, 'item-answered').length, heldZ(w), kicksZ(w) - kicks, linesA(w, 'clear-kick').length])
      .toEqual([texts, 'open', null, 0, REACHED_Z, 0, 0])
  })

  for (const text of ['stop after this phase', "don't stop the run"]) {
    test(`PUB P24: VK-1 at a pause that reads as waiting on the operator, "${text}" from the ${NAMED_Z[kind]} is no stop request: it is recorded as the goal's answer, and the pause stands`, async ($, on) => {
      const w = await reachedZ($, on)
      const sent = await sentZ($, w, text, kind)
      expect([sent, String(itemB(w, 'BL-1').answer ?? ''), linesA(w, 'item-answered').length, linesA(w, 'clear-kick').length])
        .toEqual([[[text, null], 'answered', REACHED_Z, 0], text, 1, 0])
    })
  }
}
