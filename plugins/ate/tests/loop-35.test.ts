// Phase 20, slice A (DECISIONS 874 (2), (3)): the pause after this phase and continue until, two run controls reached
// through ATE's tool (asked in plain words) and the band. The pause after this phase is held on the run and read at the
// next phase's PASS close, after the verdict is written and before the next kick; continue until is a rule on the run
// read at the same close. Each halt is a pause's (`haltBy: 'pause'`, no approval), lifted as the at-once pause is.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, armA, endsA, raiseA, callAA, linesA, loopB, rowB, itemB, kicksB, bandC, tabC, pressAA, turn, bandRows } from './kit'

const threeA = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const pauseAfterA = ($: Engine) => callAA($, { action: 'pause-after' })
const cancelA = ($: Engine) => callAA($, { action: 'pause-after-off' })
const untilA = ($: Engine, value: string) => callAA($, { action: 'set', setting: 'until', value })
const SET_A = '**ATE · pause after this phase set**'
const REFUSED_A = (why: string) => `**ATE · pause after this phase refused**\n\n${why}. Nothing changed.`
const UNTIL_REFUSED_A = (why: string) => `**ATE · until refused**\n\n${why}. Nothing changed.`
// A message typed by the operator in the terminal.
const typedA = async ($: Engine, w: ReturnType<typeof world>, text: string) => {
  await $.prompt.submit({ text, origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
}
// The checker out on the phase in hand (the kit mints no checker of its own: written as a spawn that took), then its reply.
const checkerA = (w: ReturnType<typeof world>) => w.store.set(`loop:${ROOT}`, JSON.stringify({
  ...loopB(w), pending: { agentId: 'v1', index: loopB(w).baseline, attempt: 1, model: 'haiku', at: Number(w.clock.now()) }, validators: ['v1'],
}))
const verdictA = async ($: Engine, w: ReturnType<typeof world>, verdict: 'PASS' | 'FAIL') => {
  await $.turn.complete(turn(`Check 1 ${verdict}\nVERDICT: ${verdict}`, { agentId: 'v1' }))
  await w.clock.advance(1000)
  await w.clock.settle()
}
// The run's halt as stored: its reason, its gate, its maker and the hold.
const haltA = (w: ReturnType<typeof world>) => [loopB(w).halted, loopB(w).gate, loopB(w).haltBy ?? null, loopB(w).pauseAfter ?? null]
const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'
const PASS_1 = 'Phase 1 done.\n🟡 COMPACTION STOP'
const UNTIL_BACK_A = (rule: string) => `continue until is back to all (it was ${rule})`
// The time `hh:mm` next comes after `now`, on this machine's clock.
const nextAtA = (now: number, hh: number, mm: number) => {
  const at = new Date(now)
  at.setHours(hh, mm, 0, 0)
  if (at.getTime() <= now) at.setDate(at.getDate() + 1)
  return at.getTime()
}
const clockA = (ms: number) => `${String(new Date(ms).getHours()).padStart(2, '0')}:${String(new Date(ms).getMinutes()).padStart(2, '0')}`

// ---- 1. Pause after this phase ----

test("PUB P20: A pause after this phase through ATE's tool sets the hold on the run at the phase in hand, writes one line and its session-act, answers in the reply's shape, and the run goes on", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  const said = await pauseAfterA($)
  expect([said.startsWith(`${SET_A}\n\n`), said.includes('phase 0 is in hand'), loopB(w).pauseAfter, loopB(w).halted, loopB(w).armed]).toEqual([true, true, 0, null, true])
  expect([linesA(w, 'pause-after').map(l => [l.set, l.phase]), linesA(w, 'session-act').map(l => l.act)]).toEqual([[[true, 0]], ['pause-after']])
})

test('PUB P20: A the hold halts the run at the next phase close: paused after phase <n>, no approval, haltBy pause, the pass recorded and the next phase in hand, nothing compacted or kicked, the hold cleared', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  const kicks = kicksB(w)
  const compacts = w.seen.compacts.length
  await endsA($, w, PASS_0)
  expect(haltA(w)).toEqual(['paused after phase 0', null, 'pause', null])
  expect([loopB(w).baseline, rowB(w, 0).status, rowB(w, 1).status, kicksB(w) - kicks, w.seen.compacts.length - compacts, linesA(w, 'passed').map(l => l.phase),
    linesA(w, 'hold-reached').map(l => [l.phase, l.pause, l.until])]).toEqual([1, 'done', 'pending', 0, 0, [0], [[0, true, null]]])
})

test('PUB P20: A the hold never stops mid-phase: ⏳ turns leave the run going with the hold set, and only the phase close halts it', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  await endsA($, w, 'Working on it.\n⏳ HANDS OFF STOP — awaiting the builder on phase 0')
  const waited = [loopB(w).halted, loopB(w).pauseAfter]
  await endsA($, w, 'Still working on it.\n⏳ HANDS OFF STOP — awaiting the builder on phase 0')
  const again = [loopB(w).halted, loopB(w).pauseAfter]
  await endsA($, w, PASS_0)
  expect([waited, again, loopB(w).halted]).toEqual([[null, 0], [null, 0], 'paused after phase 0'])
})

test("PUB P20: A a checker's FAIL is no close for the hold or the rule: both stand through it, and the PASS after it halts once, the pause's reason, its verdict on record before the halt", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await untilA($, 'phase 0')
  await pauseAfterA($)
  checkerA(w)
  await verdictA($, w, 'FAIL')
  const failed = [loopB(w).halted, loopB(w).pauseAfter, loopB(w).until?.rule, rowB(w, 0).status]
  checkerA(w)
  await verdictA($, w, 'PASS')
  expect(failed).toEqual([null, 0, 'phase 0', 'failed'])
  expect([...haltA(w), rowB(w, 0).status, rowB(w, 0).verdicts.map((v: Record<string, unknown>) => v.verdict), linesA(w, 'passed').map(l => l.checker),
    linesA(w, 'decision').filter(l => l.kind === 'halt').length]).toEqual(['paused after phase 0', null, 'pause', null, 'done', ['FAIL', 'PASS'], ['v1'], 1])
})

test('PUB P20: A after the last phase the hold does nothing: the run completes and the hold is dropped', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, PASS_0)
  // Rebased for Phase 22 (polish 38): the tool refuses the set at the last phase now, so the hold is put on the stored run
  // as one held there (an older build's) would be; it still does nothing at the close.
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), pauseAfter: 1 }))
  const set = loopB(w).pauseAfter
  await endsA($, w, PASS_1)
  expect([set, loopB(w).armed, loopB(w).baseline, loopB(w).halted, loopB(w).pauseAfter ?? null, linesA(w, 'complete').length]).toEqual([1, false, 'COMPLETE', null, null, 1])
})

test("PUB P20: A a chat message does not lift the hold's halt; the operator's typed resume does, and the run goes on with the next phase", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  await endsA($, w, PASS_0)
  await typedA($, w, 'what is left to do?')
  const talked = haltA(w)
  const skills = w.seen.skills.length
  await typedA($, w, 'resume')
  expect(talked).toEqual(['paused after phase 0', null, 'pause', null])
  expect([...haltA(w), loopB(w).baseline, w.seen.skills.slice(skills).some(text => text.includes('Phase 1 of TODO_RUN.md'))]).toEqual([null, null, null, null, 1, true])
})

test("PUB P20: A the band's Resume and ATE's tool's resume lift the hold's halt as they lift a pause", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  await endsA($, w, PASS_0)
  const ui = await bandC($)
  await pressAA(w, ui, 'resume')
  const pressed = haltA(w)
  await pauseAfterA($)
  await endsA($, w, PASS_1)
  const second = haltA(w)
  const said = await callAA($, { action: 'resume', words: 'go on' })
  expect([pressed, second, said, haltA(w), loopB(w).baseline]).toEqual([
    [null, null, null, null], ['paused after phase 1', null, 'pause', null], 'resumed: the halt is lifted, and the run goes on', [null, null, null, null], 2,
  ])
})

test('PUB P20: A pause-after-off cancels the hold with one line and the next close kicks the next phase', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  const said = await cancelA($)
  await endsA($, w, PASS_0)
  expect([said.startsWith('**ATE · pause after this phase cancelled**\n\n'), loopB(w).pauseAfter ?? null, loopB(w).halted, loopB(w).baseline,
    linesA(w, 'pause-after').map(l => [l.set, l.phase])]).toEqual([true, null, null, 1, [[true, 0], [false, 0]]])
})

test('PUB P20: A pause after this phase is refused with Nothing changed where no run is armed and where the run is halted, and its cancel where none is set', async ($, on) => {
  const w = world(on, threeA())
  await $.session.start(START)
  const idle = await pauseAfterA($)
  await armA($, w)
  const none = await cancelA($)
  await callAA($, { action: 'pause', words: 'hold it' })
  const halted = await pauseAfterA($)
  expect([idle, none, halted, loopB(w).pauseAfter ?? null, linesA(w, 'pause-after').length]).toEqual([
    REFUSED_A('no run is armed here'), REFUSED_A('no pause after this phase is set'), REFUSED_A(`the run is halted: paused through ATE's tool: "hold it"`), null, 0,
  ])
})

test("PUB P20: A ATE's tool's pause halts at once as before, its reason and its reply unchanged, with the hold set", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  const said = await callAA($, { action: 'pause', words: 'hold it' })
  expect([said.startsWith('paused: the run is halted (paused through ATE\'s tool: "hold it")'), loopB(w).halted, loopB(w).haltBy, loopB(w).baseline])
    .toEqual([true, 'paused through ATE\'s tool: "hold it"', 'pause', 0])
})

test('PUB P20: A a PASS close that leaves the run waiting on an answer halts on the hold instead; a chat message neither lifts it nor answers, and the resume brings the wait back, whose answer goes on', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none', ['- Prerequisites:', '  - P0.1 goal: the greeting word, hello or hi']), block(1, 'phase 0, P0.1', 'none'), block(2, 'phase 1', 'none')]))
  await armA($, w)
  await pauseAfterA($)
  await endsA($, w, PASS_0)
  const held = [...haltA(w), loopB(w).waiting ?? null]
  await typedA($, w, 'hello')
  const talked = [loopB(w).halted, itemB(w, 'P0.1').status]
  await typedA($, w, 'resume')
  const resumed = [loopB(w).halted, loopB(w).waiting ?? null]
  const skills = w.seen.skills.length
  await typedA($, w, 'hello')
  expect([held, talked, resumed]).toEqual([
    ['paused after phase 0', null, 'pause', null, null], ['paused after phase 0', 'open'], [null, 'waiting on you: P0.1 (phase 1 waits on them)'],
  ])
  expect([itemB(w, 'P0.1').answer, loopB(w).baseline, w.seen.skills.slice(skills).some(text => text.includes('Phase 1 of TODO_RUN.md'))]).toEqual(['hello', 1, true])
})

// ---- 2. The band ----

test('PUB P20: A In Focus draws [ Pause after this phase ] while the run goes; its press sets the hold with a toast and the button reads [ Cancel pause ], whose press cancels it', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  const ui = await bandC($)
  const before = await tabC(ui)
  const set = await pressAA(w, ui, 'pause-after')
  const after = await tabC(ui)
  const held = loopB(w).pauseAfter
  const cancelled = await pressAA(w, ui, 'pause-after')
  expect([before.some(row => row.includes('[ Pause after this phase ]')), set, held, after.some(row => row.includes('[ Cancel pause ]')),
    after.some(row => row.includes('Pause after this phase ]'))]).toEqual([true, ['✓ Pause after this phase · RUN: the run halts at the next phase close'], 0, true, false])
  expect([cancelled, loopB(w).pauseAfter ?? null, linesA(w, 'pause-after').map(l => l.set)]).toEqual([['✓ Pause cancelled · RUN'], null, [true, false]])
})

test('PUB P20: A a pause of either kind shows on the band as ⏸️ paused with [ Resume ] and no pause button; another halt stays 🛑 halted', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await pauseAfterA($)
  await endsA($, w, PASS_0)
  const ui = await bandC($)
  const held = await tabC(ui)
  await pressAA(w, ui, 'resume')
  await callAA($, { action: 'pause', words: 'hold it' })
  const paused = await tabC(ui)
  await typedA($, w, 'resume')
  await endsA($, w, 'I am stuck.\n🛑 BLOCKED STOP')
  const blocked = await tabC(ui)
  const shows = (rows: string[]) => [rows.some(row => row.includes('⏸️ Paused')), rows.some(row => row.includes('[ Resume ]')), rows.some(row => row.includes('Pause after')),
    rows.some(row => row.includes('🛑 Halted'))]
  expect([shows(held), shows(paused), shows(blocked)]).toEqual([[true, true, false, false], [true, true, false, false], [false, true, false, true]])
})

// ---- 3. Continue until ----

test('PUB P20: A continue until phase <n> halts the run at that phase\'s PASS close with until reached, no approval and haltBy pause; the typed resume sets it back to all and says so', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  const settings = () => [loopB(w).budget, loopB(w).cap, loopB(w).stallMinutes, loopB(w).timerMinutes, JSON.stringify(loopB(w).changes ?? [])]
  const before = settings()
  const said = await untilA($, 'phase 1')
  const kept = [loopB(w).until?.rule, loopB(w).until?.phase, settings()]
  await endsA($, w, PASS_0)
  const first = loopB(w).halted
  await endsA($, w, PASS_1)
  const reached = [...haltA(w), loopB(w).baseline, loopB(w).until?.rule]
  const toasts = w.seen.toasts.length
  await typedA($, w, 'resume')
  expect([said.startsWith('**ATE · until set**\n\nContinue until phase 1: '), kept, first]).toEqual([true, ['phase 1', 1, before], null])
  expect(reached).toEqual(['until reached: phase 1', null, 'pause', null, 2, 'phase 1'])
  expect([loopB(w).halted, loopB(w).until ?? null, w.seen.toasts.slice(toasts).filter(text => text.includes(UNTIL_BACK_A('phase 1'))).length,
    linesA(w, 'until-reset').map(l => l.rule), settings()]).toEqual([null, null, 1, ['phase 1'], before])
})

test("PUB P20: A ATE's tool's resume at continue until's halt sets the rule back to all and its reply says so", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await untilA($, 'phase 0')
  await endsA($, w, PASS_0)
  const said = await callAA($, { action: 'resume', words: 'go on' })
  expect([said, loopB(w).until ?? null, loopB(w).halted]).toEqual([`resumed: the halt is lifted, and the run goes on; ${UNTIL_BACK_A('phase 0')}`, null, null])
})

test('PUB P20: A continue until refuses a phase already closed, a phase not in the run, a form it does not read, and no run armed, each with Nothing changed', async ($, on) => {
  const w = world(on, threeA())
  await $.session.start(START)
  const idle = await untilA($, 'phase 1')
  await armA($, w)
  await endsA($, w, PASS_0)
  const closed = await untilA($, 'phase 0')
  const missing = await untilA($, 'phase 9')
  const odd = await untilA($, 'soon')
  expect([idle, closed, missing, odd, loopB(w).until ?? null, linesA(w, 'setting-changed').filter(l => l.key === 'until').length]).toEqual([
    UNTIL_REFUSED_A('no run is armed here'), UNTIL_REFUSED_A('phase 0 has closed already'), UNTIL_REFUSED_A('the run has no phase 9'),
    UNTIL_REFUSED_A('until takes phase <n>, all, a time such as 18:30, or hours such as 2h'), null, 0,
  ])
})

test('PUB P20: A continue until HH:MM resolves once to the next such local time, a time already past today to tomorrow', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  const now = Number(w.clock.now())
  const later = now + 90 * 60_000
  const soon = clockA(later)
  await untilA($, soon)
  const ahead = [loopB(w).until?.rule, loopB(w).until?.at]
  const past = clockA(now - 60 * 60_000)
  await untilA($, past)
  const [hh, mm] = soon.split(':').map(Number)
  const [ph, pm] = past.split(':').map(Number)
  expect([ahead, [loopB(w).until?.rule, loopB(w).until?.at]]).toEqual([[soon, nextAtA(now, hh ?? 0, mm ?? 0)], [past, nextAtA(now, ph ?? 0, pm ?? 0)]])
})

// Its own limit: 2.6 s alone and past the 5 s default in a whole-kit run of four shards (5.01 s, 2026-12-10); the clock steps are the check.
test('PUB P20: A continue until <n>h resolves once to an instant: a close before it goes on, one met during a phase waits for the close, and a PASS close at the instant halts', { timeoutMs: 15_000 }, async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  const set = Number(w.clock.now())
  await untilA($, '1h')
  const at = loopB(w).until?.at
  await endsA($, w, PASS_0)
  const early = loopB(w).halted
  await w.clock.advance(set + 3_600_000 - Number(w.clock.now()) - 2000)
  await w.clock.settle()
  await endsA($, w, 'Working on it.\n⏳ HANDS OFF STOP — awaiting the builder on phase 1')
  const mid = loopB(w).halted
  await w.clock.advance(set + 3_600_000 - Number(w.clock.now()))
  await $.turn.complete(turn(PASS_1))
  await w.clock.advance(1000)
  await w.clock.settle()
  expect([at, early, mid, ...haltA(w), loopB(w).baseline]).toEqual([set + 3_600_000, null, null, 'until reached: 1h', null, 'pause', null, 2])
})

test('PUB P20: A the pause and the rule due at the same close make one halt with the pause\'s reason, and the resume clears both', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await untilA($, 'phase 0')
  await pauseAfterA($)
  await endsA($, w, PASS_0)
  const halted = [...haltA(w), loopB(w).until?.rule, linesA(w, 'decision').filter(l => l.kind === 'halt').length]
  await typedA($, w, 'resume')
  expect([halted, haltA(w), loopB(w).until ?? null]).toEqual([['paused after phase 0', null, 'pause', null, 'phase 0', 1], [null, null, null, null], null])
})

test('PUB P20: A continue until never counts a parked phase as a close: a 🔵 that parks the phase it names leaves the run going', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await untilA($, 'phase 0')
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await endsA($, w, 'This needs the colour (BL-1).\n🔵 HANDOFF STOP')
  expect([rowB(w, 0).status, loopB(w).halted, loopB(w).until?.rule, linesA(w, 'hold-reached').length]).toEqual(['parked', null, 'phase 0', 0])
})

test('PUB P20: A Settings draws Continue until while the run is armed; its [ < ] [ > ] step the remaining phases and all, and the footer shows the change with [ Undo ], whose press takes it back', async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await endsA($, w, PASS_0)
  const ui = await bandC($)
  // Settings opened, then paged down until its Continue until row shows: that row, its runs of spaces made one.
  const row = async () => {
    await ui.press({ key: 'tab:settings' })
    for (let i = 0; i < 12 && !(await tabC(ui)).some(each => each.includes('Continue until')); i++) await ui.press({ key: 'page:down' })
    return (await tabC(ui)).find(each => each.includes('Continue until'))?.replace(/\s+/g, ' ').trim()
  }
  const drawn = await row()
  const left = await pressAA(w, ui, 'step:until:-')
  const two = [loopB(w).until?.rule, await row()]
  await pressAA(w, ui, 'step:until:-')
  const one = [loopB(w).until?.rule, await row(), (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => key.startsWith('step:until'))]
  await pressAA(w, ui, 'step:until:+')
  const id = String(loopB(w).untilChange?.id)
  await ui.press({ key: 'tab:focus' })
  const footer = bandRows(await ui.drawn()).at(-1)?.replace(/\s+/g, ' ').trim()
  const undone = await pressAA(w, ui, `undo:${id}`)
  expect([drawn, left, two, one]).toEqual([
    'Continue until ······· [ < ] all [ > ] halts at a phase close', ['✓ Continue until phase 2 · RUN'],
    ['phase 2', 'Continue until ······· [ < ] phase 2 [ > ] halts at a phase close'], ['phase 1', 'Continue until ······· [ < ] phase 1 [ > ] halts at a phase close', ['step:until:+']],
  ])
  expect([footer, undone, loopB(w).until?.rule, linesA(w, 'setting-changed').filter(l => l.key === 'until').map(l => [l.from, l.to])]).toEqual([
    '✓ Continue until phase 1 → phase 2 · you [ Undo ]', [], 'phase 1', [['all', 'phase 2'], ['phase 2', 'phase 1'], ['phase 1', 'phase 2'], ['phase 2', 'phase 1']],
  ])
})

// Phase 22, V1a4-1 (DECISIONS 927): the hold and the rule due at a PASS read while the run is halted are kept, owed to
// that halt's lift, which halts on them; the resume of that halt goes on.
test("PUB P20: A a checker's PASS read while the run is halted already keeps the hold and the rule owed: the pass is recorded with no kick, the resume halts on them, and after the next resume the next phase's close goes on", async ($, on) => {
  const w = world(on, threeA())
  await armA($, w)
  await untilA($, 'phase 0')
  await pauseAfterA($)
  await callAA($, { action: 'pause', words: 'hold it' })
  checkerA(w)
  const kicks = kicksB(w)
  await verdictA($, w, 'PASS')
  const passed = [loopB(w).halted, loopB(w).baseline, loopB(w).pauseAfter ?? null, loopB(w).until?.due ?? null, rowB(w, 0).status, kicksB(w) - kicks]
  await typedA($, w, 'resume')
  const resumed = [loopB(w).halted, loopB(w).pauseAfter ?? null, loopB(w).until ?? null, kicksB(w) - kicks]
  await typedA($, w, 'resume')
  const again = [loopB(w).halted, loopB(w).until ?? null]
  await endsA($, w, PASS_1)
  expect([passed, resumed, again, loopB(w).halted, loopB(w).baseline]).toEqual([['paused through ATE\'s tool: "hold it"', 1, 0, null, 'done', 0],
    ['paused after phase 0', null, { rule: 'phase 0', phase: 0, due: true }, 0], [null, null], null, 2])
})
