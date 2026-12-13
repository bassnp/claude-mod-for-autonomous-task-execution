// Phase 22, slice F (research/carried-items.md rows L2-1, L2-5, 18, 39, 70, L2-2, L2-3, L2-4): the halt's words. Every
// text the operator or the session reads says resume, the band's button, never "Clear halt" (L2-1), and the branch halt
// goes on with its branch (L2-5); a pause's halt reads ⏸️ paused in the replies' header too (18); its pop-up is titled
// paused (39); the toast and the pop-up name no phase of their own where the reason names one (70, L2-2); the re-kick
// cap's halt reads Max restarts with its next step everywhere (L2-3); a retired verb's usage says where the rest went
// (L2-4). Each test's name carries its item's id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import * as HOURS from '../hooks/hours'
import { cycleHalt, REKICK_CAP } from '../hooks/loop'
import { test, world, ROOT, START, PRESENT, RUN_LEDGER, filesB, block, armA, endsA, callAA, loopB, bandC, bandRows, turn } from './kit'

type World = ReturnType<typeof world>
const threeF = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'
const PASS_1 = 'Phase 1 done.\n🟡 COMPACTION STOP'
const settleF = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
const typedF = async ($: Engine, w: World, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await settleF(w)
}
const commandF = async ($: Engine, args: string) =>
  String(((await $.command.run({ command: 'ate', args, origin: { kind: 'composer' }, presentation: PRESENT })) as { text?: unknown }).text)
// The halt and pause toasts (`🛑 halted · ` or `⏸️ paused · `) since `from`.
const haltToastsF = (w: World, from: number) => w.seen.toasts.slice(from).filter(text => /^(?:🛑 halted|⏸️ paused) · /.test(text))

// ---- L2-1 with L2-5: resume, never Clear halt; the branch halt goes on with its branch ----

// HEAD's branch as the kit's git answers it (loop-3's C50 tests): switched between a 🟡 turn's end and its kick.
const HEAD_F = 'symbolic-ref --quiet --short HEAD'
const switchedF = async ($: Engine, w: World) => {
  w.ctl.git[HEAD_F] = { stdout: 'main\n' }
  await armA($, w)
  await $.turn.complete(turn(PASS_0))
  w.ctl.git[HEAD_F] = { stdout: 'other\n' }
  w.files[RUN_LEDGER] = '# LEDGER of the other branch\n'
  await settleF(w, 5000)
}

test('PUB P22: L2-1 a branch switch halts saying resume, never Clear halt, and resume goes on with the branch (L2-5), its kick sent on the operator\'s resume', async ($, on) => {
  const w = world(on, threeF())
  await switchedF($, w)
  const halted = String(loopB(w).halted)
  const [toasts, skills] = [w.seen.toasts.length, w.seen.skills.length]
  await typedF($, w, 'resume')
  const said = w.seen.toasts.slice(toasts).filter(text => text.includes('it was on'))
  const kick = w.seen.skills.slice(skills).at(-1) ?? ''
  expect([halted, halted.includes('Clear halt'), halted.includes(' on on '), said, said.some(text => text.includes(' on on ')), kick.split(':')[0]]).toEqual([
    'the branch changed: main to other; switch back to main and resume, or resume to go on with other', false, false,
    ['ATE: the run goes on with branch other; it was on main'], false, "Sent on the operator's resume (a typed reply in the terminal)",
  ])
})

test("PUB P22: L2-1 ATE's tool's pause replies that Resume in the box lifts it, and its resume's footer reads Resumed, never Clear halt nor Halt cleared", async ($, on) => {
  const w = world(on, threeF())
  await armA($, w)
  const said = await callAA($, { action: 'pause', words: 'hold on' })
  const ui = await bandC($)
  await ui.press({ key: 'resume' })
  await settleF(w)
  const footer = bandRows(await ui.drawn()).at(-1)
  await ui.unmount()
  expect([said.includes('Clear halt'), said.includes('Resume in the box, or resume through this tool when the operator asks, lifts it'), footer]).toEqual([
    false, true, '✓ Resumed · you',
  ])
})

// ---- 18: a pause's halt reads ⏸️ paused in the replies' header ----

test('PUB P22: 18 /ate status at a pause after this phase starts with the header ⏸️ paused, as the status line reads it', async ($, on) => {
  const w = world(on, threeF())
  await armA($, w)
  await callAA($, { action: 'pause-after' })
  await endsA($, w, PASS_0)
  const status = await commandF($, 'status')
  expect([status.startsWith('**ATE · ⏸️ paused · RUN · '), status.includes('🛑')]).toEqual([true, false])
})

// ---- 39, 70 and L2-2: one helper for the toast and the pop-up ----

test("PUB P22: 39 a pause's pop-up is titled paused, a halt's halted and an approval's needs your approval", () => {
  expect([
    HOURS.haltText('paused after phase 0', 'TOY', 'toy-app', 1, false, true).title,
    HOURS.haltText('blocked', 'TOY', 'toy-app', 1).title,
    HOURS.haltText('approval requested', 'TOY', 'toy-app', 1, true).title,
    HOURS.startText([{ project: 'toy-app', name: 'TOY', halted: 'paused after phase 0', paused: true, items: [] }])?.text,
  ]).toEqual(['ATE: TOY paused', 'ATE: TOY halted', 'ATE: TOY needs your approval', 'TOY paused: paused after phase 0'])
})

test('PUB P22: 70 the pop-up names no phase of its own where the reason names its phase, and keeps it where it does not', () => {
  const cycle = HOURS.haltText(cycleHalt(3), 'TOY', 'p', 3).text
  expect([
    cycle.split('Phase 3').length - 1, cycle.includes('phase 3'),
    HOURS.haltText('paused after phase 0', 'TOY', 'p', 1, false, true).text,
    HOURS.haltText('until reached: phase 1', 'TOY', 'p', 2, false, true).text,
    HOURS.haltText('blocked', 'TOY', 'p', 1).text,
  ]).toEqual([1, false, 'paused after phase 0. In p: /ate status', 'until reached: phase 1. In p: /ate status', 'phase 1: blocked. In p: /ate status'])
})

test('PUB P22: L2-2 a pause after this phase and continue until toast the closed phase alone, never the next one before it (70)', async ($, on) => {
  const w = world(on, threeF())
  await armA($, w)
  await callAA($, { action: 'pause-after' })
  let from = w.seen.toasts.length
  await endsA($, w, PASS_0)
  const after = haltToastsF(w, from)
  await typedF($, w, 'resume')
  await callAA($, { action: 'set', setting: 'until', value: 'phase 1' })
  from = w.seen.toasts.length
  await endsA($, w, PASS_1)
  expect([after, haltToastsF(w, from)]).toEqual([['⏸️ paused · RUN: paused after phase 0'], ['⏸️ paused · RUN: until reached: phase 1']])
})

// ---- L2-3: the re-kick cap's halt in one set of words, with its next step ----

test('PUB P22: L2-3 the re-kick cap\'s halt reads Max restarts with its next step in its toast, /ate status and its pop-up; the stored reason kept', async ($, on) => {
  const w = world(on, threeF())
  await armA($, w)
  const cap = Number(loopB(w).cap ?? REKICK_CAP)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), rekicks: cap }))
  const from = w.seen.toasts.length
  await endsA($, w, PASS_0)
  const words = `Max restarts reached (${cap}): raise Max restarts in Settings, then resume`
  const status = await commandF($, 'status')
  expect([loopB(w).halted, haltToastsF(w, from).map(text => text.endsWith(`: ${words}`)), status.includes(words), status.includes('re-kick cap'),
    HOURS.haltText(words, 'TOY', 'p', 0).text.includes(words)])
    .toEqual([`re-kick cap ${cap} reached`, [true], true, false, true])
})

// ---- L2-4: a retired verb's usage says where the rest went ----

test('PUB P22: L2-4 /ate pause answers the usage with the line that the rest is asked in plain words, and resume typed at a halt', async ($, on) => {
  world(on, threeF())
  await $.session.start(START)
  const text = await commandF($, 'pause')
  expect(text.split('\n').at(-1)).toBe('Everything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.')
})
