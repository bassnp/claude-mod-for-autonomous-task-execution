// Phase 24, slice A2 (DECISIONS 937 (4), 938): `/ate idea`, the sixth command, wired as `/ate plan` is. The verb's form
// sits between setup and plan in the usage and the slash menu's hint; the idea is the rest of the typed line, spaces kept,
// passed to the ate-idea skill from a later event, with an `idea-started` line in the event log, redacted. It is an
// operator act: refused in a run going here with planning's own words, allowed in a second window while another holds
// the run, the off line under the off mark. The skill typed by its name or started by the Skill tool gets the same
// hooks, and the idea skill's own start of the plan skill is taken as planning's start. And the shell guard lets the
// idea skill's spelling of the brief check through, alone. Each test's name carries `A2` after `PUB P24:`, with words of
// its planted bug's label.
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { freshState } from '../hooks/loop'
import { test, world, ROOT, START, PRESENT, RUN_LEDGER, replied, filesB, block, armA, ateA, linesA, loopB, skillRuns } from './kit'

type World = ReturnType<typeof world>
// A made-up token of a GitHub token's shape, built from parts so this file holds none.
const SECRET_A2 = `${'gh'}${'p_'}${'d'.repeat(15)}${'7'.repeat(15)}`
// An idea with spaces inside it, kept as typed.
const IDEA_A2 = 'a small  tool that counts  words, with tests'
const USAGE_A2 = ['Usage:', '/ate setup', '/ate idea [<idea>]', '/ate plan [<goal>]', '/ate refine-plan [<NAME>]', '/ate run [<NAME>]', '/ate status',
  'Everything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.']
const STARTED_A2 = replied('ATE · idea started', 'the ate-idea skill has the idea: it reads the project first, then asks one question a round and writes the brief.')
const TALK_A2 = replied('ATE · idea started', 'the ate-idea skill takes the idea from this conversation, or asks for it: it reads the project first, then asks one question a round and writes the brief.')
// Planning's own refusal in a run going here, word for word, under the idea's header and the plan's.
const ARMED_WHY_A2 = 'a run is going here, and a planning turn ends without a banner, which would halt it. Pause the run first, then plan: the operator asks the session ' +
  "to pause it, or the session pauses it with ATE's tool's pause where the change is too large to make while the run goes; planning and refine work " +
  'while the run is paused. Nothing changed.'
const ARMED_A2 = `**ATE · idea refused**\n\n${ARMED_WHY_A2}`
const PLAN_ARMED_A2 = `**ATE · plan refused**\n\n${ARMED_WHY_A2}`
const OFF_A2 = 'ATE is off in this project, since /ate setup undo; /ate setup sets it up again.'
// A stored run that is not armed, so the add-on's lines go to the events file (L-53).
const storedA2 = () => ({ [`loop:${ROOT}`]: { ...freshState(RUN_LEDGER, 1), armed: false, owner: 'sess-1', beat: 0, epoch: 1, run: 'RUN' } })
const twoA2 = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const ideasA2 = (runs: { command: string; args: string }[]) => runs.filter(each => each.command === 'ate:ate-idea')
const skillA2 = async ($: Engine, skill: string, args?: string) =>
  (await $.tool.call({ tool: 'Skill', tool_use_id: 'sk1', skill, ...(args === undefined ? {} : { args }) } as never)) as { result?: unknown; deny?: unknown }
const byNameA2 = ($: Engine, args: string, origin: unknown = { kind: 'composer' }) =>
  $.command.run({ command: 'ate:ate-idea', args, origin: origin as never, presentation: PRESENT } as never)
// Another session's lease on the run, stored live: its beat is now.
const heldA2 = async (w: World) => w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess', beat: Number(await w.clock.now()) }))

// ---- 1. The sixth command's form: the usage and the slash menu's hint ----

test("PUB P24: A2 the usage names six commands, idea between setup and plan, one per line: an unknown verb, /ate ideas, /ate Idea and /ate IDEA get it and start nothing", async ($, on) => {
  const w = world(on, twoA2())
  const runs = skillRuns(on)
  await $.session.start(START)
  const said: [string, string[]][] = []
  for (const args of ['stauts', 'ideas', 'Idea', 'IDEA a tool', 'ideas a tool', 'idea-a-tool']) said.push([args, String((await ateA($, args)).text).split('\n')])
  await w.clock.settle()
  expect([said, runs]).toEqual([['stauts', 'ideas', 'Idea', 'IDEA a tool', 'ideas a tool', 'idea-a-tool'].map(args => [args, USAGE_A2]), []])
})

test("PUB P24: A2 the slash menu's hint names the six commands in their order, idea between setup and plan", async ($, on) => {
  const hints: unknown[] = []
  const raw = on as unknown as (...args: unknown[]) => unknown
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'command.register') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const e = args[1] as { name?: unknown; argumentHint?: unknown }
      if (e.name === 'ate') hints.push(e.argumentHint)
      return handler(...args)
    })
  }) as unknown as On
  world(wrapped, {})
  await $.session.start(START)
  expect(hints).toEqual(['setup | idea [<idea>] | plan [<goal>] | refine-plan [<NAME>] | run [<NAME>] | status'])
})

// ---- 2. /ate idea starts the ate-idea skill ----

test('PUB P24: A2 /ate idea <words> starts the ate-idea skill from a later event with the words as typed, spaces kept, leading spaces taken, and writes one idea-started line', async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  const runs = skillRuns(on)
  await $.session.start(START)
  const out = await ateA($, `   idea  ${IDEA_A2}  `)
  // Not inside the command's own hook: the skill starts from a later event, as `/ate plan`'s does.
  const before = ideasA2(runs).length
  await w.clock.settle()
  expect([out.text, before, ideasA2(runs), linesA(w, 'idea-started').map(l => l.idea), loopB(w).armed]).toEqual([
    STARTED_A2, 0, [{ command: 'ate:ate-idea', args: IDEA_A2 }], [IDEA_A2], false,
  ])
})

test('PUB P24: A2 /ate idea with no words starts the ate-idea skill with none, and the reply says the skill takes the idea from the conversation or asks for it', async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  const runs = skillRuns(on)
  await $.session.start(START)
  const out = await ateA($, 'idea')
  await w.clock.settle()
  const spaced = await ateA($, '  idea   ')
  await w.clock.settle()
  expect([out.text, spaced.text, ideasA2(runs), linesA(w, 'idea-started').map(l => l.idea)]).toEqual([
    TALK_A2, TALK_A2, [{ command: 'ate:ate-idea', args: '' }, { command: 'ate:ate-idea', args: '' }], ['', ''],
  ])
})

test('PUB P24: A2 a secret-shaped idea is redacted in the idea-started line: the record rule masks it, and the events file never holds it', async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  skillRuns(on)
  await $.session.start(START)
  expect((await ateA($, `idea deploy with ${SECRET_A2}`)).text).toBe(STARTED_A2)
  await w.clock.settle()
  const events = Object.entries(w.files).filter(([path]) => /\/ate\.events[^/]*\.jsonl$/.test(path)).map(([, text]) => text).join('')
  expect([linesA(w, 'idea-started').map(l => l.idea), events.includes(SECRET_A2), events.includes('idea-started')]).toEqual([['deploy with [REDACTED]'], false, true])
})

// ---- 3. An operator act: refused in a run going here, allowed in a second window, refused from an origin off the list ----

test("PUB P24: A2 /ate idea in a run armed and going here is refused in planning's own words, logs one command-refused line, starts nothing, and the run goes on", async ($, on) => {
  const w = world(on, twoA2())
  const runs = skillRuns(on)
  await armA($, w)
  const refused = linesA(w, 'command-refused').length
  const typed = (await ateA($, 'idea a tool')).text
  await w.clock.settle()
  const plan = (await ateA($, 'plan a tool')).text
  await w.clock.settle()
  expect([typed, plan, linesA(w, 'command-refused').slice(refused).map(l => [l.verb, l.why]), ideasA2(runs), linesA(w, 'idea-started'), loopB(w).armed, loopB(w).halted])
    .toEqual([ARMED_A2, PLAN_ARMED_A2, [['idea', 'armed'], ['plan', 'armed']], [], [], true, null])
})

test("PUB P24: A2 a second window's /ate idea, while another session holds the run on a live lease, starts the skill there and changes nothing in the run's record", async ($, on) => {
  const w = world(on, twoA2())
  const runs = skillRuns(on)
  await armA($, w)
  await heldA2(w)
  const before = w.store.get(`loop:${ROOT}`)
  const refused = linesA(w, 'command-refused').length
  const out = (await ateA($, 'idea a second tool')).text
  await w.clock.settle()
  expect([out, ideasA2(runs), linesA(w, 'idea-started').map(l => l.idea), w.store.get(`loop:${ROOT}`) === before, linesA(w, 'command-refused').length - refused])
    .toEqual([STARTED_A2, [{ command: 'ate:ate-idea', args: 'a second tool' }], ['a second tool'], true, 0])
})

test('PUB P24: A2 /ate idea from an origin off the list is refused as an operator act, logged with the origin, and starts nothing', async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  const runs = skillRuns(on)
  await $.session.start(START)
  const said: [string, unknown][] = []
  for (const [origin, name] of [[{ kind: 'plugin', name: 'other' }, 'plugin'], [{ kind: 'channel' }, 'channel']] as const) {
    said.push([name, (await $.command.run({ command: 'ate', args: 'idea a tool', origin: origin as never, presentation: PRESENT } as never)).text])
  }
  await w.clock.settle()
  expect([said, ideasA2(runs), linesA(w, 'command-refused').map(l => [l.verb, l.why, l.origin]), linesA(w, 'idea-started')]).toEqual([
    ['plugin', 'channel'].map(name => [name, replied('ATE · idea refused', `it came from the origin "${name}". Only the terminal, a phone or web client and an SDK host may write a brief. Nothing changed.`)]),
    [], [['idea', 'origin', 'plugin'], ['idea', 'origin', 'channel']], [],
  ])
})

test('PUB P24: A2 /ate idea under the off mark answers the off line and starts nothing', async ($, on) => {
  const w = world(on, { ...twoA2(), [`${ROOT}/.ate/off`]: `${OFF_A2}\n` })
  const runs = skillRuns(on)
  await $.session.start(START)
  const said = [(await ateA($, 'idea a tool')).text, (await ateA($, 'idea')).text]
  await w.clock.settle()
  expect([said, ideasA2(runs)]).toEqual([[OFF_A2, OFF_A2], []])
})

// ---- 4. The skill typed by its name, or started by the Skill tool ----

test("PUB P24: A2 the idea skill typed by its name in a run armed and going here is refused in /ate idea's words, the skill not run, no idea-started line", async ($, on) => {
  const w = world(on, twoA2())
  const runs = skillRuns(on)
  await armA($, w)
  const refused = linesA(w, 'command-refused').length
  const typed = (await byNameA2($, 'a tool')).text
  await w.clock.settle()
  const channel = (await byNameA2($, 'a tool', { kind: 'channel' })).text
  await w.clock.settle()
  expect([typed, String(channel).includes('it came from the origin "channel"'), linesA(w, 'command-refused').slice(refused).map(l => [l.verb, l.why]), ideasA2(runs), linesA(w, 'idea-started'), loopB(w).armed])
    .toEqual([ARMED_A2, true, [['idea', 'armed'], ['idea', 'origin']], [], [], true])
})

test("PUB P24: A2 the idea skill typed by its name with no run armed runs once with its args and writes one idea-started line; in a second window beside another session's run it goes on too", async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  const runs = skillRuns(on)
  await $.session.start(START)
  await byNameA2($, 'a tool')
  await w.clock.settle()
  const first = [ideasA2(runs).length, linesA(w, 'idea-started').map(l => l.idea)]
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  await heldA2(w)
  const before = w.store.get(`loop:${ROOT}`)
  await byNameA2($, 'another tool')
  await w.clock.settle()
  expect([first, ideasA2(runs), linesA(w, 'idea-started').map(l => l.idea), w.store.get(`loop:${ROOT}`) === before]).toEqual([
    [1, ['a tool']], [{ command: 'ate:ate-idea', args: 'a tool' }, { command: 'ate:ate-idea', args: 'another tool' }], ['a tool', 'another tool'], true,
  ])
})

test("PUB P24: A2 a Skill-tool start of the idea skill, by its ate: name or its bare name ate-idea, in a run armed and going here is denied in /ate idea's words, and the run goes on", async ($, on) => {
  const w = world(on, twoA2())
  await armA($, w)
  const full = await skillA2($, 'ate:ate-idea', 'a tool')
  const bare = await skillA2($, 'ate-idea')
  const other = await skillA2($, 'ate:ate-phase')
  await w.clock.settle()
  expect([full.deny, bare.deny, other.deny, linesA(w, 'idea-started'), loopB(w).armed, loopB(w).halted]).toEqual([ARMED_A2, ARMED_A2, undefined, [], true, null])
})

test("PUB P24: A2 a Skill-tool start of the idea skill with no run going here goes on and writes its idea-started line, its args the idea, redacted", async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  await $.session.start(START)
  const full = await skillA2($, 'ate:ate-idea', `a tool with ${SECRET_A2}`)
  const bare = await skillA2($, 'ate-idea')
  await w.clock.settle()
  expect([full.deny, bare.deny, linesA(w, 'idea-started').map(l => l.idea)]).toEqual([undefined, undefined, ['a tool with [REDACTED]', '']])
})

test("PUB P24: A2 the idea skill's own Skill-tool start of the plan skill is taken as planning's start: logged plan-started with the brief's name, refused only in a run going here in planning's words, never a second idea", async ($, on) => {
  const w = world(on, twoA2(), undefined, storedA2())
  skillRuns(on)
  await $.session.start(START)
  await ateA($, 'idea a tool that adds')
  await w.clock.settle()
  // The idea skill's end: its option 1 starts the plan skill with the Skill tool, args the brief's NAME.
  const planned = await skillA2($, 'ate:ate-plan', 'ADDER')
  await w.clock.settle()
  const logged = [linesA(w, 'idea-started').map(l => l.idea), linesA(w, 'plan-started').map(l => l.goal)]
  // Beside another session's run: planning goes on there, so this start does too.
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  const stored = w.store.get(`loop:${ROOT}`)
  await heldA2(w)
  const beside = await skillA2($, 'ate-plan', 'ADDER')
  await w.clock.settle()
  // A run going here: refused as planning's own start is.
  w.store.set(`loop:${ROOT}`, String(stored))
  const refused = linesA(w, 'command-refused').length
  const here = await skillA2($, 'ate:ate-plan', 'ADDER')
  await w.clock.settle()
  expect([planned.deny, logged, beside.deny, here.deny, linesA(w, 'command-refused').slice(refused).map(l => [l.verb, l.why]),
    linesA(w, 'idea-started').length, linesA(w, 'plan-started').map(l => l.goal), loopB(w).armed]).toEqual([
    undefined, [['a tool that adds'], ['ADDER']], undefined, PLAN_ARMED_A2, [['plan', 'armed']], 1, ['ADDER', 'ADDER'], true,
  ])
})

// ---- 5. The shell guard and the idea skill's brief check ----

// The add-on's own folder as the engine names it in a kit run, as `loop-13.test.ts`'s Q tests read it; the idea skill's
// check command spells the plan checker through its own folder (`${CLAUDE_SKILL_DIR}/../ate-plan/check-plan.mjs`), with
// forward slashes, or with the skill's folder as Windows writes it.
const ADDON_A2 = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const SPELLINGS_A2 = [`${ADDON_A2}/skills/ate-idea/../ate-plan/check-plan.mjs`, `${ADDON_A2.replace(/\//g, '\\')}\\skills\\ate-idea/../ate-plan/check-plan.mjs`]
const ALONE_A2 = "ate: the plan checker runs alone on its own line: node, the checker's path and one plan file, with nothing joined before or after it (the plan skill's §6). Run each check as its own command."
const saidA2 = async ($: Engine, tool: string, command: string) => {
  const answer = (await $.tool.check({ tool, input: { command }, tool_use_id: 's' })) as { decision?: string; reason?: string }
  return answer.decision === 'deny' ? answer.reason : 'ran'
}

for (const yolo of [false, true]) {
  test(`PUB P24: A2 the shell guard lets the idea skill's brief check through, its checker path resolved through ../ from the Bash and the PowerShell tool, and refuses it joined to anything (yolo ${yolo ? 'on' : 'off'})`, { options: { yolo } }, async ($, on) => {
    const w = world(on, { ...twoA2(), [`${ROOT}/BRIEF_X.md`]: '# BRIEF_X\n' })
    on('tool.check', () => ({ decision: 'ask' as const, reason: 'the verdict beneath' }))
    // An armed run, so the guard's lines go to the events file.
    await armA($, w)
    const alone: unknown[] = []
    const joined: unknown[] = []
    for (const tool of ['Bash', 'PowerShell']) {
      for (const checker of SPELLINGS_A2) {
        alone.push(await saidA2($, tool, `node "${checker}" BRIEF_X.md`))
        joined.push(await saidA2($, tool, `node "${checker}" BRIEF_X.md && echo x`), await saidA2($, tool, `node "${checker}" BRIEF_X.md; echo checked`))
      }
    }
    await w.clock.settle()
    expect([alone, joined, linesA(w, 'checker-run').map(line => line.plan), linesA(w, 'guard-deny').map(line => line.why)]).toEqual([
      Array(4).fill('ran'), Array(8).fill(ALONE_A2), Array(4).fill('BRIEF_X.md'), Array(8).fill(yolo ? 'locked' : 'governance'),
    ])
  })
}
