// Phase 17, slice E (DECISIONS 545 to 548, 557, 560, 561, 570, 571, 573): the session's control through ATE's tool and
// the five commands.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, BACKLOG, RUN_LEDGER, RECORD_B, START, world, filesA, filesB, block, ateA, armA, loopB, linesA, raceF, heldQ, callAA, bandC, kicksB, endsA, backlogE, replied, skillRuns, turn, PRESENT, beforeAA, actE } from './kit'
import type { ClassicHooks } from './kit'
import { freshState } from '../hooks/loop'

const ARM_E = 'arm todo-ops/RUN/LEDGER.md'
const bypassE = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
const keptE = (w: ReturnType<typeof world>) => {
  const held = w.store.get(`disarmed:${ROOT}`)
  if (held === undefined) return null
  const kept = JSON.parse(String(held)) as Record<string, unknown>
  delete kept.disarmedAt
  return kept
}

// `stop` on ATE's tool (DECISIONS 561, 570): its reply, the loop removed, the run kept
// under its own key that `/ate run <NAME>` brings back (L-250), and its one `session-act` line with its words.
test("PUB P17: E stop act: a run stopped through ATE's tool is disarmed, the run kept that /ate run RUN brings back, and one session-act line with the act, its words and its session", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await $.session.start(START)
  await bypassE($)
  await ateA($, 'run RUN')
  await w.clock.settle()
  // The act's own state after the stop.
  const stopped = await callAA($, { action: 'stop', words: 'stop the run' })
  const keptAct = [w.store.get(`loop:${ROOT}`) ?? null, keptE(w)?.run, keptE(w)?.armed]
  await ateA($, 'run RUN')
  await w.clock.settle()
  expect([stopped, keptAct, w.store.get(`disarmed:${ROOT}`) ?? null, loopB(w).armed,
    linesA(w, 'session-act').map(l => [l.act, l.input, l.words, typeof l.session]), linesA(w, 'disarm').length]).toEqual([
    replied('ATE · disarmed', '/ate run RUN brings it back as it was (phase 0 of 2); any other arm here drops it, and a fresh arm starts the attempts and parks again from the ledger.'),
    [null, 'RUN', true], null, true, [['stop', {}, 'stop the run', 'string']], 1,
  ])
})

const runE = async ($: Engine, w: ReturnType<typeof world>) => {
  await $.session.start(START)
  await bypassE($)
  await ateA($, 'run RUN')
  await w.clock.settle()
}
const PAUSED_E = (words: string) => `paused through ATE's tool: "${words}"`

// `pause` and `resume` on ATE's tool (DECISIONS 573 (1), (2)): the pause is the run's halt with its words as the reason,
// the run armed and held, no kick going; the band's Clear halt lifts it as any halt, and so does the tool's `resume`.
// Its own limit: one test of the pause, its Clear halt and the tool's resume (1472 ms alone), past 5000 ms in a sharded
// kit run under load (5058 ms in the controller's `kit-v1`, 5136 ms in `kit-w1`); the acts are one road, so it is kept whole.
test("PUB P17: E pause act halts the run: ATE's tool's pause halts the armed run with the words that asked for it as its reason, the run still armed and no kick going, and Clear halt in the band or the tool's resume each lifts it, with one session-act line per act", { timeoutMs: 15_000 }, async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runE($, w)
  const ui = await bandC($)
  const kicks = kicksB(w)
  const paused = await callAA($, { action: 'pause', words: 'hold on a moment' })
  await w.clock.advance(5 * 60 * 1000)
  await w.clock.settle()
  const held = [loopB(w).armed, loopB(w).halted, kicksB(w) - kicks]
  await ui.press({ key: 'resume' })
  await w.clock.settle()
  const cleared = loopB(w).halted
  await callAA($, { action: 'pause', words: 'pause again' })
  const resumed = await callAA($, { action: 'resume', words: 'go on now' })
  await w.clock.settle()
  const notHalted = await callAA($, { action: 'resume', words: 'go on' })
  expect([paused.startsWith('paused: '), held, cleared, resumed, loopB(w).halted, notHalted, linesA(w, 'operator').map(l => l.answer), linesA(w, 'operator').at(-1)?.via,
    linesA(w, 'session-act').map(l => [l.act, l.words])]).toEqual([
    true, [true, PAUSED_E('hold on a moment'), 0], null, 'resumed: the halt is lifted, and the run goes on', null, '**ATE · change refused**\n\nno run is halted here. Nothing changed.',
    ['clear', 'clear'], `ATE's tool, asked "go on now"`,
    [['pause', 'hold on a moment'], ['pause', 'pause again'], ['resume', 'go on now'], ['resume', 'go on']],
  ])
})

// The tripwire's halt stays the operator's (DECISIONS 548, 605): ATE's tool's `resume` refuses it and leaves it standing,
// the operator's typed `resume` lifts it, and the tool's `resume` then lifts a pause again.
test("PUB P17: E resume act refused at a tripwire halt: where a changed governance surface halts the run, ATE's tool's resume is refused and the halt stands, the operator's typed resume lifts it, and the tool's resume lifts a pause after it", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runE($, w)
  w.files[`${ROOT}/.claude/settings.json`] = '{ "changed": true }\n'
  await endsA($, w, 'working')
  const tripped = String(loopB(w).halted)
  const refusedAct = await callAA($, { action: 'resume', words: 'go on' })
  const stands = loopB(w).halted
  await $.prompt.submit({ text: 'resume', origin: { kind: 'composer' }, wait: false })
  await w.clock.advance(1000)
  await w.clock.settle()
  const lifted = [loopB(w).halted, loopB(w).haltBy ?? null]
  await callAA($, { action: 'pause', words: 'hold it' })
  const resumed = await callAA($, { action: 'resume', words: 'go on now' })
  expect([tripped.startsWith('governance surface changed'), refusedAct, stands === tripped, lifted, resumed]).toEqual([
    true, "**ATE · change refused**\n\nthe run is halted by ATE's tripwire, which only the operator's own Resume in the box or typed resume lifts. Nothing changed.", true, [null, null],
    'resumed: the halt is lifted, and the run goes on',
  ])
})

// `resume` is done only when asked (DECISIONS 573 (2), 606): a call with no words, or empty ones, changes nothing.
test("PUB P17: E resume act needs its words: ATE's tool's resume with no words, or with empty words, is refused saying the words that asked for it are needed, and the pause stands", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runE($, w)
  await callAA($, { action: 'pause', words: 'hold it' })
  const none = await callAA($, { action: 'resume' })
  const empty = await callAA($, { action: 'resume', words: '  ' })
  const NEEDS = "**ATE · change refused**\n\nresume needs the operator's words that asked for it. Nothing changed."
  expect([none, empty, loopB(w).halted]).toEqual([NEEDS, NEEDS, PAUSED_E('hold it')])
})

// The session's `resume` keeps the stored prints (DECISIONS 607): a governance file changed while the run is paused is
// found at the next turn's end and halts it as the tripwire does; only the operator's own Clear halt takes new prints.
test("PUB P17: E resume act keeps the prints: a governance file changed while the run is paused through ATE's tool, then the tool's resume, halts the run at the next turn's end on the tripwire with its tamper line naming the file, where the operator's Clear halt in the band takes the change in and the next turn's end does not halt on it", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runE($, w)
  const ui = await bandC($)
  await callAA($, { action: 'pause', words: 'hold it' })
  w.files[`${ROOT}/.claude/settings.json`] = '{ "changed": 1 }\n'
  const resumed = await callAA($, { action: 'resume', words: 'go on' })
  await w.clock.settle()
  await endsA($, w, 'working')
  const byAct = [resumed, String(loopB(w).halted).startsWith('governance surface changed'), loopB(w).haltBy ?? null, linesA(w, 'tamper').map(l => l.changed)]
  await ui.press({ key: 'resume' })
  await w.clock.settle()
  await callAA($, { action: 'pause', words: 'hold it again' })
  w.files[`${ROOT}/.claude/settings.json`] = '{ "changed": 2 }\n'
  await ui.press({ key: 'resume' })
  await w.clock.settle()
  await endsA($, w, 'working')
  // The control's turn end halts on its missing banner alone, past the tripwire's compare.
  expect([byAct, loopB(w).halted, loopB(w).haltBy ?? null, linesA(w, 'tamper').length]).toEqual([
    ['resumed: the halt is lifted, and the run goes on', true, 'tripwire', [['.claude/settings.json']]], 'no banner at turn end', null, 1,
  ])
})

// `unlock` on ATE's tool (DECISIONS 545): it unlocks the file, its line naming the tool as its origin.
test("PUB P17: E unlock act: ATE's tool's unlock of a rule file unlocks it, its unlock line naming the tool, with one session-act line holding the path and the words", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await runE($, w)
  const unlocked = await callAA($, { action: 'unlock', path: '.claude/settings.json', words: 'unlock the settings file' })
  expect([unlocked.startsWith('**ATE · unlocked .claude/settings.json**'), linesA(w, 'unlock').map(l => [l.path, l.origin]),
    linesA(w, 'session-act').map(l => [l.act, l.input, l.words])]).toEqual([
    true, [['.claude/settings.json', 'ate_change']], [['unlock', { path: '.claude/settings.json' }, 'unlock the settings file']],
  ])
})

// A second session in the project (DECISIONS 557): its pause and its stop work through ATE and move no lease; its resume
// and its unlock are refused as held, and a subagent's act anywhere is refused.
test("PUB P17: E second session's acts: where another session holds the run, ATE's tool's pause here halts it with its owner kept, a resume or an unlock here is refused as held, a subagent's act is refused, and a stop here stops it", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await runE($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess' }))
  const sub = await callAA($, { action: 'pause', words: 'pause', agentId: 'sub-1' })
  const paused = await callAA($, { action: 'pause', words: 'pause the run' })
  const halted = [loopB(w).halted, loopB(w).owner]
  const resumed = await callAA($, { action: 'resume', words: 'go on' })
  const unlocked = await callAA($, { action: 'unlock', path: '.claude/settings.json', words: 'unlock it' })
  await callAA($, { action: 'stop', words: 'stop it' })
  expect([sub, paused.startsWith('paused: '), halted, /another session holds this run/.test(resumed), /another session holds this run/.test(unlocked),
    w.store.has(`loop:${ROOT}`)]).toEqual([
    '**ATE · change refused**\n\nthe call came from a subagent; only the main session hears the operator. Nothing changed.', true, [PAUSED_E('pause the run'), 'other-sess'], true, true, false,
  ])
})

// The tool's description (DECISIONS 545, 546, 573): the acts the session never does unasked, every other one done unasked
// where it is needed and can be undone, and each said in the reply.
test("PUB P17: E description's fences: ATE's tool's description names the acts the session never does unasked, says every other act may be done unasked where it is needed and can be undone, and says each act is said in the reply", async ($, on) => {
  const described: string[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'tool.register') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const e = args[1] as { name?: unknown; description?: unknown }
      if (e.name === 'ate_change') described.push(String(e.description))
      return handler(...args)
    })
  }) as unknown as typeof on
  world(wrapped, {})
  await $.session.start(START)
  const text = described[0] ?? ''
  expect([
    "Never do these unasked: start a run, resume a paused or halted run, say a key is in place, sign off the QA, undo ATE's setup, or change a goal.",
    'Every other act may be done unasked where it is needed, since each can be undone.',
    'Say each act you make in your reply.',
    'Call it only when the operator asks',
    // A set of Yolo or office hours applies at once (DECISIONS 560): no offer words are left.
    'set Yolo or office hours, at once',
    'Allow once', 'offer',
  ].map(each => text.includes(each))).toEqual([true, true, true, false, true, false, false])
})

// The arm's store-size refusal over a finished loop (turn 1's inference from DECISIONS 571's shape; DECISIONS 486): the
// step's prune has removed the finished loop's key by the refusal, and its `command-refused` line still reaches the
// project's events file.
test("PUB P17: E store-size refusal's line over a finished loop: where the run's loop is stored neither armed nor halted with a phase not done and the add-on's store is over an arm's limit, /ate arm again is refused on the store's size and its command-refused line is in the project's events file", async ($, on) => {
  const w = world(on, filesA())
  await armA($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, halted: null }))
  w.store.set('filler', JSON.stringify('x'.repeat(3 * 1024 * 1024)))
  const reply = String((await ateA($, ARM_E)).text)
  await w.clock.settle()
  expect([reply.startsWith('**ATE · arm refused**'), linesA(w, 'command-refused').map(l => [l.verb, l.why])]).toEqual([true, [['arm', 'store-size']]])
})

// The finished loop's arm refused on its record (fix slice F8's item 2; DECISIONS 571): the step's prune has removed the
// stored loop's key by the refusal, and its `command-refused` line still reaches the project's events file.
test("PUB P17: E refused arm's line over a finished loop: where the run's loop is stored neither armed nor halted with a phase not done, and another hand puts back the print that loop holds while /ate arm again waits between its survey and its step, the refused arm's command-refused line is in the project's events file", async ($, on) => {
  const race = raceF(on, 2)
  const w = world(race.on, filesA())
  await armA($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), armed: false, halted: null }))
  const own = w.files[BACKLOG]
  w.files[BACKLOG] = `${own}\n`
  await w.clock.advance(1000)
  race.arm()
  const arming = ateA($, ARM_E)
  const held = await heldQ(race.hold)
  const before = [w.files[RUN_LEDGER], w.files[RECORD_B]]
  w.files[BACKLOG] = own!
  race.release()
  const reply = String((await arming).text)
  await w.clock.settle()
  expect([held, reply.startsWith('**ATE · arm refused**'), linesA(w, 'command-refused').map(l => [l.verb, l.why]), [w.files[RUN_LEDGER], w.files[RECORD_B]]]).toEqual([
    true, true, [['arm', 'record']], before,
  ])
})

// A plain arm of a ledger spelled another way (DECISIONS 610 (4)): the run it stores reads, records and kicks as the
// record's own spelling does, at the arm and at a turn's end, with the agent's edit of the ledger found and put back.
const spelledE = async ($: Engine, w: ReturnType<typeof world>, ledger: string) => {
  await $.session.start(START)
  const armed = String((await ateA($, `arm ${ledger}`)).text).split('\n')[0]
  await w.clock.settle()
  const kicks = kicksB(w)
  w.files[RUN_LEDGER] = `${w.files[RUN_LEDGER]}\nAn edit by the agent.\n`
  await endsA($, w, 'Working on it.\n⏳ HANDS OFF STOP')
  const record = JSON.parse(String(w.files[RECORD_B])) as Record<string, unknown>
  return [armed, loopB(w).armed, loopB(w).halted, loopB(w).run, record.name, record.ledger, kicksB(w) - kicks, linesA(w, 'ledger-edited').map(l => [l.ledger, l.why]),
    w.files[RUN_LEDGER]?.includes('An edit by the agent.')]
}
test("PUB P17: E a ledger spelled another way: a plain /ate arm of the ledger written with backslashes stores the run RUN, its record's own ledger path, and at a turn's end finds the agent's edit of the ledger and puts it back, as the record's spelling does", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await spelledE($, w, 'todo-ops\\RUN\\LEDGER.md')).toEqual([
    '**ATE · 🛠️ running · RUN · phase 0: Step 0**', true, null, 'RUN', 'RUN', 'todo-ops/RUN/LEDGER.md', 0, [['todo-ops/RUN/LEDGER.md', 'changed']], false,
  ])
})

// A ledger named in another letter case (DECISIONS 612 (2)), on a disk that reads paths without case as Windows does:
// a plain arm of `todo-ops/run/LEDGER.md` for the plan folder `RUN` names the run by the folder's spelling on disk, so the
// run, its record and its name go as one, first arm or over the record an earlier arm of `RUN` left.
const casedE = async ($: Engine, w: ReturnType<typeof world>, ledger: string, before = false) => {
  w.ctl.caseless = true
  await $.session.start(START)
  if (before) {
    await ateA($, 'arm todo-ops/RUN/LEDGER.md')
    await w.clock.settle()
    await actE($, 'disarm')
    await w.clock.settle()
  }
  const armed = String((await ateA($, `arm ${ledger}`)).text).split('\n')[0]
  await w.clock.settle()
  const kicks = kicksB(w)
  const stored = () => JSON.parse(String(w.store.get(`loop:${ROOT}`) ?? 'null')) as Record<string, unknown> | null
  if (stored() !== null) {
    w.files[RUN_LEDGER] = `${w.files[RUN_LEDGER]}\nAn edit by the agent.\n`
    await endsA($, w, 'Working on it.\n⏳ HANDS OFF STOP')
  }
  const records = Object.keys(w.files).filter(f => f.startsWith(`${ROOT}/.ate/run/`))
  const record = JSON.parse(String(w.files[records[0] ?? ''] ?? 'null')) as Record<string, unknown> | null
  const status = String((await ateA($, 'status')).text).split('\n')[0]
  return [armed, stored()?.armed, stored()?.run, records, record?.name, record?.ledger, kicksB(w) - kicks, linesA(w, 'ledger-edited').map(l => [l.ledger, l.why]),
    w.files[RUN_LEDGER]?.includes('An edit by the agent.'), status]
}
const CASED_E = [
  '**ATE · 🛠️ running · RUN · phase 0: Step 0**', true, 'RUN', [RECORD_B], 'RUN', 'todo-ops/RUN/LEDGER.md', 0, [['todo-ops/RUN/LEDGER.md', 'changed']], false,
  '**ATE · 🛠️ running · RUN · phase 0: Step 0**',
]
test("PUB P17: E a ledger named in another letter case: on a disk that reads paths without case, a plain /ate arm of todo-ops/run/LEDGER.md for the plan folder RUN stores the run RUN with its one record, as an arm of the folder's own case does, and a turn's end and /ate status go as that run", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await casedE($, w, 'todo-ops/run/LEDGER.md')).toEqual(CASED_E)
})
test("PUB P17: E a ledger named in another letter case over the record an earlier arm of RUN left, disarmed: the plain arm of todo-ops/run/LEDGER.md goes as the run RUN", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await casedE($, w, 'todo-ops/run/LEDGER.md', true)).toEqual(CASED_E)
})
test("PUB P17: E a ledger named in another letter case, the control: the arm of the folder's own case on the same disk", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await casedE($, w, 'todo-ops/RUN/LEDGER.md')).toEqual(CASED_E)
})

// `set` on yolo and office_hours (DECISIONS 560; slice E's brief §1): applied at once through ATE's own
// code, with one `setting-changed` line and the footer's line with [ Undo ] for its minute; that press, or the tool's
// `undo`, in the minute puts back the value before. Each setting is read where ATE keeps it:
// Yolo as the newest /config write left it, office hours in the store, in the prints' words.
const heads = async (w: ReturnType<typeof world>) => {
  const hours = w.store.get('hours')
  const held = hours === undefined ? null : JSON.parse(String(hours)) as Record<string, unknown>
  return [`**ATE · yolo ${w.seen.configs.filter(c => c.key === 'ate.yolo').at(-1)?.value === true ? 'on' : 'off'}**`,
    `**ATE · office hours · ${held === null ? 'not set' : `${String(held.start)}-${String(held.end)} ${String(held.days)}`}**`]
}
const footE = async (ui: Awaited<ReturnType<typeof bandC>>) => (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => key.startsWith('undo:'))
const pressE = async (w: ReturnType<typeof world>, ui: Awaited<ReturnType<typeof bandC>>, key: string) => {
  await ui.press({ key })
  await w.clock.settle()
}
const setsE = async ($: Engine, w: ReturnType<typeof world>) => {
  const ui = await bandC($)
  const before = await heads(w)
  const yolo = (await callAA($, { action: 'set', setting: 'yolo', value: 'on' })).split('\n')[0]
  await w.clock.settle()
  const yoloSet = [await heads(w), await footE(ui)]
  const undoYolo = await footE(ui)
  await pressE(w, ui, undoYolo[0] ?? 'undo:none')
  const yoloBack = await heads(w)
  const hours = (await callAA($, { action: 'set', setting: 'office_hours', value: '17:00-22:00 daily' })).split('\n')[0]
  await w.clock.settle()
  const hoursSet = [await heads(w), (await footE(ui)).length]
  const undone = await callAA($, { action: 'undo' })
  const hoursBack = await heads(w)
  const lines = linesA(w, 'setting-changed').map(l => [l.key, l.from, l.to, typeof l.id === 'string' || typeof l.undid === 'string'])
  return [before, yolo, yoloSet[0], (yoloSet[1] as string[]).length, yoloBack, hours, hoursSet, undone, hoursBack, lines, linesA(w, 'change-refused').length]
}
const SETS_E = [
  ['**ATE · yolo off**', '**ATE · office hours · not set**'], '**ATE · yolo on**', ['**ATE · yolo on**', '**ATE · office hours · not set**'], 1,
  ['**ATE · yolo off**', '**ATE · office hours · not set**'], '**ATE · office hours set · 17:00-22:00 daily**',
  [['**ATE · yolo off**', '**ATE · office hours · 17:00-22:00 daily**'], 1], 'undone: Office hours off → 17:00-22:00 daily',
  ['**ATE · yolo off**', '**ATE · office hours · not set**'],
  [['yolo', 'off', 'on', true], ['yolo', 'on', 'off', true], ['office_hours', 'off', '17:00-22:00 daily', true], ['office_hours', '17:00-22:00 daily', 'off', true]], 0,
]
test("PUB P17: E set yolo and office hours with a run armed: ATE's tool's set applies each at once through the command's own code, with its setting-changed line and the footer's Undo, and that press or the tool's undo in the minute puts the value before back", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await $.session.start(START)
  await ateA($, ARM_E)
  await w.clock.settle()
  expect(await setsE($, w)).toEqual(SETS_E)
})
test("PUB P17: E set yolo and office hours with no run armed: the same at once, with the footer's Undo and the tool's undo, and past the footer's minute the tool's undo takes nothing back", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await $.session.start(START)
  const sets = await setsE($, w)
  await callAA($, { action: 'set', setting: 'yolo', value: 'on' })
  await w.clock.advance(61 * 1000)
  await w.clock.settle()
  // With no run armed, the project's events file takes the lines all the same, as the act's own line (DECISIONS 616 (3)).
  expect([sets, await callAA($, { action: 'undo' }), (await heads(w))[0]]).toEqual([SETS_E, 'nothing to undo', '**ATE · yolo on**'])
})
test("PUB P17: E an idle set of another setting through ATE's tool, and the tool's undo of it: with no run armed, each setting-changed line reaches the project's events file", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await $.session.start(START)
  const set = await callAA($, { action: 'set', setting: 'max_restarts', value: 5 })
  const undone = await callAA($, { action: 'undo' })
  expect([set.startsWith('Max restarts 5'), undone.startsWith('undone: '), w.store.has(`loop:${ROOT}`),
    linesA(w, 'setting-changed').map(l => [l.key, l.to, typeof l.id === 'string', typeof l.undid === 'string'])]).toEqual([
    true, true, false, [['max_restarts', 5, true, false], ['max_restarts', 30, false, true]],
  ])
})
// An unlock act with no run armed (DECISIONS 616 (3)): its unlock line reaches the project's events file, as its
// session-act line does.
test("PUB P17: E unlock act with no run armed: its unlock line, naming the tool, reaches the project's events file with its session-act line", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await $.session.start(START)
  const unlocked = await callAA($, { action: 'unlock', path: '.claude/settings.json', words: 'unlock the settings file' })
  expect([unlocked.startsWith('**ATE · unlocked .claude/settings.json**'), w.store.has(`loop:${ROOT}`), linesA(w, 'unlock').map(l => [l.path, l.origin]),
    linesA(w, 'session-act').map(l => l.act)]).toEqual([true, false, [['.claude/settings.json', 'ate_change']], ['unlock']])
})

// An Undo of the tool's set of office hours that the run armed with none took (`hours-adopted`) takes the adoption back
// too (DECISIONS 614 (2)): the run as it was before the set, with one `hours-adoption-undone` line naming it; the footer's
// [ Undo ] and the tool's `undo` alike.
const adoptE = async ($: Engine, w: ReturnType<typeof world>, undo: 'press' | 'tool') => {
  await $.session.start(START)
  await ateA($, ARM_E)
  await w.clock.settle()
  const ui = await bandC($)
  const none = loopB(w).hours ?? null
  await callAA($, { action: 'set', setting: 'office_hours', value: '17:00-22:00 daily' })
  await w.clock.settle()
  const took = [(loopB(w).hours ?? null) !== null, linesA(w, 'hours-adopted').length]
  if (undo === 'press') await pressE(w, ui, (await footE(ui))[0] ?? 'undo:none')
  else await callAA($, { action: 'undo' })
  await w.clock.settle()
  const back = [loopB(w).hours ?? null, (await heads(w))[1], linesA(w, 'hours-adoption-undone').map(l => [l.run, typeof l.undid])]
  await callAA($, { action: 'set', setting: 'office_hours', value: '17:00-22:00 daily' })
  await actE($, 'hours off')
  await w.clock.settle()
  return [none, took, back, (loopB(w).hours ?? null) !== null]
}
const ADOPT_E = [null, [true, 1], [null, '**ATE · office hours · not set**', [['RUN', 'string']]], true]
test("PUB P17: E an Undo of a set the run adopted: where a run armed with no office hours takes the tool's set of them, the footer's Undo in the minute leaves the run with none again, with one line naming it, and the tool's clear of office hours after a set leaves the run its hours", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await adoptE($, w, 'press')).toEqual(ADOPT_E)
})
test("PUB P17: E an Undo of a set the run adopted, by the tool's undo: the run has none again, with one line naming it", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  expect(await adoptE($, w, 'tool')).toEqual(ADOPT_E)
})

// The `run` act (slice E's brief §1; DECISIONS 531, 539, 545, 548, 560, 573, 606): `/ate run`'s own path with ATE's tool
// as its origin, the plan named or the project's one plan; its kickoff held for the footer's minute with [ Undo ] on the
// stored run (a held start of the kind `run`), built at its time; the press or the tool's `undo` in that minute stops the
// run as the `stop` act does, and nothing is kicked.
const ASKED_E = 'start the run now'
const twoE = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const runActE = async ($: Engine, w: ReturnType<typeof world>, input: Record<string, unknown> = {}) => {
  await $.session.start(START)
  await bypassE($)
  const ui = await bandC($)
  const kicks = kicksB(w)
  const said = await callAA($, { action: 'run', words: ASKED_E, ...input })
  await w.clock.settle()
  return { ui, kicks, said }
}
const minuteE = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(61 * 1000)
  await w.clock.settle()
}
const kickedE = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits].filter(text => text.includes(`(ATE's tool, asked "${ASKED_E}")`)).length
test("PUB P17: E run act held a minute: ATE's tool's run with no NAME, where the project has one plan, arms it through /ate run's own path and holds its kickoff for the footer's minute with Undo, then kicks it once, its cause naming ATE's tool and the words, with one session-act line", async ($, on) => {
  const w = world(on, twoE())
  const { ui, kicks, said } = await runActE($, w)
  const held = [loopB(w).armed, loopB(w).run, loopB(w).heldStart?.kind, kicksB(w) - kicks, (await footE(ui)).length]
  await minuteE(w)
  expect([said.split('\n')[0], held, kicksB(w) - kicks, kickedE(w), loopB(w).heldStart ?? null,
    linesA(w, 'session-act').map(l => [l.act, l.input, l.words]), linesA(w, 'start-held').map(l => l.kind), linesA(w, 'decision-made').map(l => l.via)]).toEqual([
    '**ATE · 🛠️ running · RUN · phase 0: Step 0**', [true, 'RUN', 'run', 0, 1], 1, 1, null, [['run', {}, ASKED_E]], ['run'], [`ATE's tool, asked "${ASKED_E}"`],
  ])
})
const undoneE = async ($: Engine, w: ReturnType<typeof world>, how: 'press' | 'tool' | 'stop') => {
  const { ui, kicks } = await runActE($, w, { plan: 'RUN' })
  if (how === 'press') await pressE(w, ui, (await footE(ui))[0] ?? 'undo:none')
  else if (how === 'tool') await callAA($, { action: 'undo' })
  else await callAA($, { action: 'stop', words: 'stop it' })
  await minuteE(w)
  return [w.store.has(`loop:${ROOT}`), kicksB(w) - kicks, linesA(w, 'disarm').length, linesA(w, 'start-dropped').map(l => [l.kind, l.why])]
}
test("PUB P17: E run act's Undo: the footer's Undo in the run act's minute stops the run as the stop act does, with one start-dropped line, and nothing is kicked", async ($, on) => {
  const w = world(on, twoE())
  expect(await undoneE($, w, 'press')).toEqual([false, 0, 1, [['run', 'undone']]])
})
test("PUB P17: E run act's Undo by the tool's undo: the run stops, with one start-dropped line, and nothing is kicked", async ($, on) => {
  const w = world(on, twoE())
  expect(await undoneE($, w, 'tool')).toEqual([false, 0, 1, [['run', 'undone']]])
})
test("PUB P17: E run act's minute, the stop act: the held start is dropped with one start-dropped line and nothing is kicked", async ($, on) => {
  const w = world(on, twoE())
  expect(await undoneE($, w, 'stop')).toEqual([false, 0, 1, [['run', 'disarmed']]])
})
test("PUB P17: E run act's mode check: outside bypass mode ATE's tool's run is refused by /ate run's own mode check, as the typed /ate run RUN is, and nothing is armed", async ($, on) => {
  const w = world(on, twoE())
  await $.session.start(START)
  await ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'default' })
  const typed = String((await ateA($, 'run RUN')).text)
  const act = await callAA($, { action: 'run', plan: 'RUN', words: ASKED_E })
  // With no run armed, the refusals' command-refused lines, the typed command's and the act's, reach the project's events
  // file, as the act's own line does (DECISIONS 616 (3)).
  expect([act, /default mode, not bypass/.test(act), w.store.has(`loop:${ROOT}`), linesA(w, 'session-act').map(l => [l.act, l.input]),
    linesA(w, 'command-refused').map(l => [l.verb, l.why])]).toEqual([typed, true, false, [['run', { plan: 'RUN' }]], [['run', 'mode'], ['run', 'mode']]])
})
test("PUB P17: E run act needs its words: ATE's tool's run with no words, or empty words, is refused saying the words that asked for it are needed, and nothing is armed", async ($, on) => {
  const w = world(on, twoE())
  await $.session.start(START)
  await bypassE($)
  const none = await callAA($, { action: 'run', plan: 'RUN' })
  const empty = await callAA($, { action: 'run', plan: 'RUN', words: '  ' })
  const WHY = "**ATE · change refused**\n\nrun needs the operator's words that asked for it. Nothing changed."
  expect([none, empty, w.store.has(`loop:${ROOT}`)]).toEqual([WHY, WHY, false])
})
test("PUB P17: E run act with two plans and no NAME: ATE's tool's run names both plans and starts none; with the NAME it runs that one", async ($, on) => {
  const w = world(on, { ...twoE(), [`${ROOT}/TODO_OTHER.md`]: '# TODO_OTHER\n' })
  const { said } = await runActE($, w)
  const none = [said, w.store.has(`loop:${ROOT}`)]
  const named = await callAA($, { action: 'run', plan: 'RUN', words: ASKED_E })
  expect([none, named.split('\n')[0], loopB(w).run]).toEqual([
    ['**ATE · change refused**\n\nthe project has 2 plans (OTHER, RUN): name the one to run. Nothing changed.', false], '**ATE · 🛠️ running · RUN · phase 0: Step 0**', 'RUN',
  ])
})
// The act's NAME is one NAME and no more (DECISIONS 570 (2), 615): `/ate run`'s options are not the tool's, so a `plan`
// holding words past the NAME (`RUN reset`, `RUN cap=999`) is refused before anything is read, with one change-refused
// line, the run kept at its disarm and its record as they were.
test("PUB P17: E run act's NAME is one NAME: ATE's tool's run with a plan of RUN reset, or RUN cap=999, is refused with nothing changed, the record and the run kept at its disarm as they were", async ($, on) => {
  const debug: Record<string, unknown>[] = []
  const w = world(on, twoE())
  on('ui.log', (_, e) => {
    const text = String(e.text)
    if (text.startsWith('ate: {')) debug.push(JSON.parse(text.slice('ate: '.length)) as Record<string, unknown>)
    return { value: undefined }
  })
  await $.session.start(START)
  await bypassE($)
  await ateA($, 'run RUN')
  await w.clock.settle()
  await actE($, 'disarm')
  const before = [w.files[RECORD_B], w.store.get(`disarmed:${ROOT}`)]
  const reset = await callAA($, { action: 'run', plan: 'RUN reset', words: ASKED_E })
  const capped = await callAA($, { action: 'run', plan: 'RUN cap=999', words: ASKED_E })
  await w.clock.settle()
  const WHY = "**ATE · change refused**\n\nthe plan is one NAME of letters, digits, _ or -, with no options: /ate run's options are the operator's own. Nothing changed."
  expect([reset, capped, w.store.has(`loop:${ROOT}`), [w.files[RECORD_B], w.store.get(`disarmed:${ROOT}`)], debug.filter(l => l.event === 'change-refused').length]).toEqual([
    WHY, WHY, false, before, 2,
  ])
})
// A NAME in another letter case (DECISIONS 614 (1)): on a disk that reads paths without case, `/ate run run` and the act
// with NAME `run` run the plan `RUN`, its record and ledger the folder's spelling on disk, as the arm takes them.
const casedRunE = async ($: Engine, w: ReturnType<typeof world>, how: 'typed' | 'act') => {
  w.ctl.caseless = true
  await $.session.start(START)
  await bypassE($)
  if (how === 'typed') await ateA($, 'run run')
  else await callAA($, { action: 'run', plan: 'run', words: ASKED_E })
  await w.clock.settle()
  return [loopB(w).run, String(loopB(w).ledgerPath).endsWith('/todo-ops/RUN/LEDGER.md'), Object.keys(w.files).filter(path => /\/\.ate\/.*\/run\.json$/.test(path))]
}
test("PUB P17: E run of a NAME in another letter case, typed: on a disk that reads paths without case, /ate run run runs the plan RUN with its own record and ledger", async ($, on) => {
  const w = world(on, twoE())
  expect(await casedRunE($, w, 'typed')).toEqual(['RUN', true, []])
})
test("PUB P17: E run of a NAME in another letter case, the act: ATE's tool's run with NAME run runs the plan RUN with its own record and ledger", async ($, on) => {
  const w = world(on, twoE())
  expect(await casedRunE($, w, 'act')).toEqual(['RUN', true, []])
})
// Edge cases of the held start (slice E's brief, turn 6 (b)).
test("PUB P17: E run act's turn ends in the minute: the turn that made the act, ending before the kickoff goes, is not read as a run's turn, with no halt and no kick, and the held start goes once at its time", async ($, on) => {
  const w = world(on, twoE())
  const { kicks } = await runActE($, w)
  await endsA($, w, 'I asked ATE to start the run.')
  const ended = [loopB(w).halted, kicksB(w) - kicks, loopB(w).turns ?? 0, loopB(w).heldStart?.kind]
  await minuteE(w)
  expect([ended, kicksB(w) - kicks, kickedE(w), loopB(w).halted]).toEqual([[null, 0, 0, 'run'], 1, 1, null])
})
test("PUB P17: E run act's minute, a restart: a session started afresh that takes over a run whose run act's start is held lets it go at once, with one kick naming ATE's tool and the words", async ($, on) => {
  const heldStart = { kind: 'run', rows: [], due: Date.parse('2026-10-01T12:00:30Z'), epoch: 1, via: `ATE's tool, asked "${ASKED_E}"` }
  const stored = { [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 0, false), owner: 'dead-sess', beat: 0, epoch: 1, run: 'RUN', heldStart } }
  const w = world(on, twoE(), undefined, stored)
  await $.session.start(START)
  await w.clock.settle()
  expect([kicksB(w), kickedE(w), loopB(w).heldStart ?? null, linesA(w, 'start-dropped').length]).toEqual([1, 1, null, 0])
})
test("PUB P17: E run act's minute, an answer: an item answered through ATE's tool in the minute neither swallows the held start nor sends a second kick: it goes once, naming ATE's tool's run", async ($, on) => {
  const item = { id: 'BL-1', kind: 'goal', phase: 1, text: 'which region', source: 'tool', by: null, proposedAt: '2026-10-01T11:00:00Z', status: 'open', parks: [] }
  const w = world(on, { ...twoE(), [BACKLOG]: backlogE('RUN', [item]) })
  const { kicks } = await runActE($, w)
  const answered = await callAA($, { action: 'answer', id: 'BL-1', words: 'eu-west' })
  await w.clock.settle()
  const held = [loopB(w).heldStart?.kind, kicksB(w) - kicks]
  await minuteE(w)
  await minuteE(w)
  expect([answered.startsWith('**ATE · change refused**'), held, kicksB(w) - kicks, kickedE(w)]).toEqual([false, ['run', 0], 1, 1])
})
// The store refusing the hold (DECISIONS 615, 616 (1)): the store's set of the run with its held start throws, so the
// kickoff goes at once, as the typed command kicks it, and the reply says no Undo minute was held.
test("PUB P17: E run act's hold refused by the store: where the store refuses to keep the held start, the run act's kickoff goes at once, once, naming ATE's tool, and its reply says no Undo minute was held", async ($, on) => {
  const w = world(beforeAA(on, 'store.set', e => {
    if ((e.value as { heldStart?: { kind?: string } } | null)?.heldStart?.kind === 'run') throw new Error('EIO: this set is refused for this test')
  }), twoE())
  const { kicks, said } = await runActE($, w)
  await minuteE(w)
  expect([said.split('\n\n').at(-1), loopB(w).armed, loopB(w).heldStart ?? null, kicksB(w) - kicks, kickedE(w), linesA(w, 'start-held').length]).toEqual([
    'Its kickoff went at once: the store refused to hold it, so no Undo minute was held; ATE\'s tool\'s stop ends the run.', true, null, 1, 1, 0,
  ])
})
test("PUB P17: E run act's minute, a second run act: it is refused as an armed run is, and nothing is held twice", async ($, on) => {
  const w = world(on, twoE())
  const { kicks } = await runActE($, w)
  const due = loopB(w).heldStart?.due
  const again = await callAA($, { action: 'run', plan: 'RUN', words: 'start it again' })
  await minuteE(w)
  expect([/a run is armed here/.test(again), due === undefined, linesA(w, 'start-held').length, kicksB(w) - kicks]).toEqual([true, false, 1, 1])
})

// The commands (DECISIONS 561, 573, 583; six since Phase 24 slice A2, DECISIONS 938): `/ate setup`, `/ate idea`,
// `/ate plan`, `/ate refine-plan`, `/ate run` and `/ate status`, none with required words, and no usage words name a
// retired verb. A retired verb typed gets the same usage (slice G deleted their typed routes).
const SIX_E = ['Usage:', '/ate setup', '/ate idea [<idea>]', '/ate plan [<goal>]', '/ate refine-plan [<NAME>]', '/ate run [<NAME>]', '/ate status', 'Everything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.']
const RETIRED_E = ['practice', 'answer', 'hours', 'unlock', 'yolo', 'disarm']
test('PUB P17: E the five commands: an unknown verb is answered with the usage naming /ate setup, /ate plan, /ate refine-plan, /ate run and /ate status, none with required words and no retired verb, and a retired verb typed gets the same usage', async ($, on) => {
  world(on, twoE())
  await $.session.start(START)
  const text = String((await ateA($, 'hello')).text)
  expect([text.split('\n'), RETIRED_E.filter(verb => text.includes(`/ate ${verb}`)), (await ateA($, 'yolo')).text, (await ateA($, 'yolo of')).text]).toEqual([
    SIX_E, [], SIX_E.join('\n'), SIX_E.join('\n'),
  ])
})
test('PUB P17: E /ate run with no NAME: where the project has one plan, /ate run alone runs it', async ($, on) => {
  const w = world(on, twoE())
  await $.session.start(START)
  await bypassE($)
  const said = String((await ateA($, 'run')).text).split('\n')[0]
  await w.clock.settle()
  expect([said, loopB(w).armed, loopB(w).run, kicksB(w)]).toEqual(['**ATE · 🛠️ running · RUN · phase 0: Step 0**', true, 'RUN', 1])
})
test('PUB P17: E /ate run with no NAME and two plans: its reply names both and starts none', async ($, on) => {
  const w = world(on, { ...twoE(), [`${ROOT}/TODO_OTHER.md`]: '# TODO_OTHER\n' })
  await $.session.start(START)
  await bypassE($)
  const said = (await ateA($, 'run')).text
  await w.clock.settle()
  expect([said, w.store.has(`loop:${ROOT}`), kicksB(w)]).toEqual([
    replied('ATE · run refused', 'the project has 2 plans (OTHER, RUN): name the one to run. Nothing changed.'), false, 0,
  ])
})
const PLAN_TALK_E = replied('ATE · plan started', 'the ate-plan skill takes the goal from this conversation, or asks for it: it reads the project first, then asks in rounds.')
test('PUB P17: E /ate plan with no words starts the planning talk: the ate-plan skill with no goal; with words, those words are its first message', async ($, on) => {
  const w = world(on, {})
  const runs = skillRuns(on)
  await $.session.start(START)
  const bare = (await ateA($, 'plan')).text
  await w.clock.settle()
  const worded = (await ateA($, 'plan a small tool')).text
  await w.clock.settle()
  expect([bare, worded, runs]).toEqual([
    PLAN_TALK_E, replied('ATE · plan started', 'the ate-plan skill has the goal: it reads the project first, then asks in rounds.'),
    [{ command: 'ate:ate-plan', args: '' }, { command: 'ate:ate-plan', args: 'a small tool' }],
  ])
})
test('PUB P17: E /ate refine-plan starts the ate-refine-plan skill by its name, with the words as the plan it names, and a run armed here refuses it', async ($, on) => {
  const w = world(on, twoE())
  const runs = skillRuns(on)
  await $.session.start(START)
  await bypassE($)
  const bare = (await ateA($, 'refine-plan')).text
  await w.clock.settle()
  const named = (await ateA($, 'refine-plan RUN')).text
  await w.clock.settle()
  await ateA($, 'run RUN')
  await w.clock.settle()
  const armed = (await ateA($, 'refine-plan')).text
  await w.clock.settle()
  expect([bare, named, armed, runs.filter(each => each.command !== 'ate:ate-phase')]).toEqual([
    replied('ATE · refine started', "the ate-refine-plan skill takes the plan this conversation named, or the project's one plan."),
    replied('ATE · refine started', 'the ate-refine-plan skill has the plan RUN.'),
    // Rebased for Phase 18 fix turn B (review C-3-2): the way on is a pause, not a stop.
    replied('ATE · refine-plan refused', 'a run is going here, and a refining turn ends without a banner, which would halt it. Pause the run first, then refine: ' +
      "the operator asks the session to pause it, or the session pauses it with ATE's tool's pause where the change is too large to make while the run goes; " +
      'planning and refine work while the run is paused. Nothing changed.'),
    [{ command: 'ate:ate-refine-plan', args: '' }, { command: 'ate:ate-refine-plan', args: 'RUN' }],
  ])
})

// A second window's planning (DECISIONS 557, 617 (1)): where another session holds the run, a typed /ate plan and
// /ate refine-plan here start their skills as a second window's pause, stop and answer go through, no lease moves, and
// the planning turn's end here, with no banner, leaves the holder's run as it was.
test("PUB P17: E second window's planning: where another session holds the run, a typed /ate plan and /ate refine-plan here start their skills, move no lease, and the planning turn's end here leaves the holder's run as it was", async ($, on) => {
  const w = world(on, twoE())
  const runs = skillRuns(on)
  await runE($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess' }))
  const before = w.store.get(`loop:${ROOT}`)
  const kicks = kicksB(w)
  const planned = (await ateA($, 'plan a small tool')).text
  await w.clock.settle()
  const refined = (await ateA($, 'refine-plan RUN')).text
  await w.clock.settle()
  // The planning skill typed by its name goes on there too.
  await $.command.run({ command: 'ate:ate-plan', args: 'another tool', origin: { kind: 'composer' }, presentation: PRESENT })
  await w.clock.settle()
  await $.turn.complete(turn('Which region should the tool use, us or eu?'))
  await w.clock.settle()
  expect([planned, refined, runs.filter(each => each.command !== 'ate:ate-phase'), linesA(w, 'plan-started').map(l => l.goal), w.store.get(`loop:${ROOT}`) === before,
    kicksB(w) - kicks, linesA(w, 'command-refused')]).toEqual([
    replied('ATE · plan started', 'the ate-plan skill has the goal: it reads the project first, then asks in rounds.'),
    replied('ATE · refine started', 'the ate-refine-plan skill has the plan RUN.'),
    [{ command: 'ate:ate-plan', args: 'a small tool' }, { command: 'ate:ate-refine-plan', args: 'RUN' }, { command: 'ate:ate-plan', args: 'another tool' }],
    ['a small tool', 'another tool'], true, 0, [],
  ])
})
