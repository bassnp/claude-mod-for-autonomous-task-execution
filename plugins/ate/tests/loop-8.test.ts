// Phase 17, slice G, turn 3 (DECISIONS 622 (2), (3)): ATE's tool's reply with the store failing, and a credential's or a
// qa item's answer through the tool when the operator asked for it.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import * as BL from '../hooks/backlog'
import * as CF from '../hooks/config'
import * as H from '../hooks/hours'
import {
  test, START, world, actE, callAA, armA, raiseA, filesB, block, itemB, linesA, bandC, bandRows, BACKLOG, DECISIONS_T, boxE, FIELD_T, endsA,
  filesA, PAGE, ROOT, ateA, loopB, skillRuns, replied, PRESENT,
} from './kit'

// The tool's set of office hours whose store fails past its first read (O1; loop-3's case, DECISIONS
// 622 (3)): the tool's catch (`changeFailed`) refuses the call in words, that the change may have been made and where to
// look, as the typed command's catch said it; the kit's read of the call (`callAA`, under `actE`) gives those words.
test("PUB P17: G the tool's set of office hours whose store fails past its first read answers the caller in words, that the change may have been made", async ($, on) => {
  const w = world(on, {})
  await $.session.start(START)
  w.ctl.storeDown = key => key !== 'hours' && w.store.has('hours')
  const said = await actE($, 'hours 10:00-11:00')
  w.ctl.storeDown = false
  expect([said, (JSON.parse(String(w.store.get('hours'))) as Record<string, unknown>).start]).toEqual([
    'ate: the change tool failed (HooksError: no implementation for store.get); the change may have been made: look at the band before calling again.', '10:00'])
})

// ---- A credential's or a qa item's answer through the tool, when the operator asked for it (DECISIONS 622 (2), 623 (2);
// 531, 545, 548, 606): `value` is the answer, done or skip; `words` the operator's words that asked for it ----

// A key (P0.1, the plan's) that phase 0 waits on, and a look (BL-1, raised), in an armed run.
const KEY_PLAN_G = () => filesB([block(0, 'P0.1', 'none', ['- Prerequisites:', '  - P0.1 credential: STRIPE_KEY, the test key'])])
const keysG = async ($: Engine, w: ReturnType<typeof world>) => {
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
}
const askG = ($: Engine, id: string, value: unknown, words?: unknown, more: Record<string, unknown> = {}) =>
  callAA($, { action: 'answer', id, value, ...(words === undefined ? {} : { words }), ...more })
// The footer's line and its Undo buttons, as the band draws them.
const footG = async (ui: Awaited<ReturnType<typeof bandC>>) => [
  bandRows(await ui.drawn()).at(-1)?.replace(/ {2,}/g, '  '), (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => key.startsWith('unanswer:')).length,
]
// Everything the world keeps: its files and its store, as one text.
const keptG = (w: ReturnType<typeof world>) => JSON.stringify([w.files, [...w.store.entries()], w.seen.toasts])

test("PUB P17: G through the tool, a credential's Done with the operator's words that asked for it is taken: the item answered, its line and DECISIONS row naming the words, its step held the footer's minute with Undo", async ($, on) => {
  const w = world(on, KEY_PLAN_G())
  await keysG($, w)
  const ui = await bandC($)
  const said = await askG($, 'P0.1', 'Done', 'the key is in my env now, mark it done')
  await w.clock.settle()
  const foot = await footG(ui)
  await ui.unmount()
  const via = `ATE's tool, asked "the key is in my env now, mark it done"`
  expect([said.startsWith('**ATE · P0.1 answered "done"**'), itemB(w, 'P0.1').status, itemB(w, 'P0.1').answer, linesA(w, 'item-answered').map(l => [l.id, l.from]),
    String(w.files[DECISIONS_T]).includes(`ate_change answer P0.1 "done" (${via}), `), foot, linesA(w, 'change-refused')]).toEqual([
    true, 'answered', 'done', [['P0.1', via]], true, ['✓ P0.1 answered "done" · you asked  [ Undo ]', 1], [],
  ])
})

test("PUB P17: G through the tool, a qa item's Skip with the operator's words that asked for it is taken, its line naming the words", async ($, on) => {
  const w = world(on, KEY_PLAN_G())
  await keysG($, w)
  const said = await askG($, 'BL-1', ' skip ', 'skip that look, I checked the page myself')
  await w.clock.settle()
  const via = `ATE's tool, asked "skip that look, I checked the page myself"`
  expect([said.startsWith('**ATE · BL-1 answered "skip"**'), itemB(w, 'BL-1').status, itemB(w, 'BL-1').answer, linesA(w, 'item-answered').map(l => [l.id, l.from]),
    String(w.files[DECISIONS_T]).includes(`ate_change answer BL-1 "skip" (${via}), `)]).toEqual([true, 'answered', 'skip', [['BL-1', via]], true])
})

test("PUB P17: G through the tool, a credential's or a qa item's Done or Skip with no words that asked for it is refused, and nothing changes", async ($, on) => {
  const w = world(on, KEY_PLAN_G())
  await keysG($, w)
  const before = [w.files[BACKLOG], w.files[DECISIONS_T], JSON.stringify([...w.store.entries()])]
  const asks = [await askG($, 'P0.1', 'done'), await askG($, 'P0.1', 'skip', '   '), await askG($, 'BL-1', 'done', 7), await askG($, 'BL-1', 'skip', '')]
  await w.clock.settle()
  const credential = "P0.1 is a credential: its Done or Skip through ATE's tool needs the operator's words that asked for it"
  const qa = "BL-1 is a qa item: its Done or Skip through ATE's tool needs the operator's words that asked for it"
  expect([asks, itemB(w, 'P0.1').status, itemB(w, 'BL-1').status, linesA(w, 'item-answered'), linesA(w, 'change-refused').map(l => l.why), linesA(w, 'command-refused')]).toEqual([
    [credential, credential, qa, qa].map(why => `**ATE · change refused**\n\n${why}. Nothing changed.`), 'open', 'open', [], [credential, credential, qa, qa], [],
  ])
  expect([w.files[BACKLOG], w.files[DECISIONS_T], JSON.stringify([...w.store.entries()])]).toEqual(before)
})

test("PUB P17: G through the tool, a credential's or a qa item's answer other than done or skip is refused, the value in no reply and no record, even with words", async ($, on) => {
  const w = world(on, KEY_PLAN_G())
  await keysG($, w)
  const key = 'sk_test_51NqZ8xKeyShapedValue0123456789abcdef'
  const asks = [await askG($, 'P0.1', key, 'here is my key'), await askG($, 'BL-1', 'looks fine', 'the page looks fine to me'), await askG($, 'P0.1', undefined, 'the key is in')]
  await w.clock.settle()
  const credential = "P0.1 is a credential: its answer through ATE's tool is done or skip, and a key's own value goes into the operator's own environment or secret store, never into ATE"
  const qa = "BL-1 is a qa item: its answer through ATE's tool is done or skip"
  expect([asks, itemB(w, 'P0.1').status, itemB(w, 'BL-1').status, linesA(w, 'item-answered'), linesA(w, 'change-refused').map(l => l.why), keptG(w).includes(key), keptG(w).includes('looks fine')]).toEqual([
    [credential, qa, credential].map(why => `**ATE · change refused**\n\n${why}. Nothing changed.`), 'open', 'open', [], [credential, qa, credential], false, false,
  ])
})

test("PUB P17: G through the tool, a subagent's answer of a credential is refused as the other acts are, words and Done given, and nothing changes", async ($, on) => {
  const w = world(on, KEY_PLAN_G())
  await keysG($, w)
  const said = await askG($, 'P0.1', 'done', 'the key is in', { agentId: 'agent-1' })
  await w.clock.settle()
  expect([said, itemB(w, 'P0.1').status, linesA(w, 'item-answered')]).toEqual([
    '**ATE · change refused**\n\nthe call came from a subagent; only the main session hears the operator. Nothing changed.', 'open', []])
})

// ---- §3's three more places (DECISIONS 623 (4)): what the box's answer and its hints say name no retired typed verb ----

test("PUB P17: G a box answer's DECISIONS row names the box's answer, not the retired /ate answer", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await boxE($, w, 'answer BL-1 deep blue')
  const text = String(w.files[DECISIONS_T])
  expect([itemB(w, 'BL-1').answer, text.includes(`| answer BL-1 "deep blue" (${FIELD_T}), `), text.includes('/ate answer')]).toEqual(['deep blue', true, false])
})

test("PUB P17: G where the surface draws no field, a goal's hint names the chat, and a qa item's other words are refused naming the box, no typed verb", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which name' })
  await endsA($, w, 'This needs BL-1.\n🔵 HANDOFF STOP')
  const ui = await $.ui.mount({
    plugin: 'ate', surface: 'mobile', component: 'AbovePrompt',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 17, bodyColumns: 95, scroll: { offset: 0, bodyRows: 17 }, view: {} },
  })
  const rows = bandRows(await ui.drawn())
  await ui.unmount()
  const qa = BL.answerChecks({ id: 'BL-2', kind: 'qa', status: 'open', text: 'look at the page', phase: 0 } as never, 'looks fine')
  expect([rows.some(row => row.includes('type your answer to BL-1 in the chat')), rows.some(row => row.includes('/ate ')), qa]).toEqual([
    true, false, { why: 'qa-word', text: "a qa answer is done or skip: BL-2's Done or Skip in the box" }])
})

// BACKLOG.md's Answer with column (Phase 17, slice G's turn 5; DECISIONS 626 (2)): each open item's way to answer is the
// box or the chat, in words, as the six commands leave it; no typed `/ate answer` is named.
test("PUB P17: G BACKLOG.md's Answer with column names the box or the chat, no typed verb", async ($, on) => {
  const w = world(on, filesA())
  await armA($, w)
  await raiseA($, { kind: 'qa', text: 'look at the page' })
  await raiseA($, { kind: 'goal', text: 'which colour', options: ['blue', 'green'] })
  await raiseA($, { kind: 'goal', text: 'which greeting' })
  const page = String(w.files[PAGE])
  const open = page.slice(page.indexOf('## Open'), page.indexOf('## Follow-ups')).split('\n').filter(row => /^\| (P0|BL)-?\S* \|/.test(row))
  expect([open.map(row => [row.split(' | ')[0]!.slice(2), row.split(' | ').at(-1)!.replace(/ \|$/, '')]), page.includes('/ate ')]).toEqual([[
    ['P0.1', 'Done or Skip in the box, or say which in the chat'],
    ['P0.2', 'your words in the box, or say them in the chat'],
    ['BL-1', 'Done or Skip in the box, or say which in the chat'],
    ['BL-2', 'its letter, A to B, in the box, or say it in the chat'],
    ['BL-3', 'your words in the box, or say them in the chat'],
  ], false])
})

// The office-hours nag goes (Phase 17, slice G's turn 6; the code map's §5.4): with no office hours set, setup's scan and
// an arm say nothing of them and write no `hours-unset` line; the hours stay the tool's `set office_hours` to set.
test('PUB P17: G setup and an arm with no office hours ask for none, and write no hours-unset line', async ($, on) => {
  const w = world(on, filesA())
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` },
    'diff --quiet --ignore-submodules=none HEAD --': {}, 'ls-files -z --others --exclude-standard': {},
    'worktree list --porcelain': { stdout: `worktree ${ROOT}\nHEAD ${'0a1b2c3d'.repeat(5)}\nbranch refs/heads/main\n\n` },
    'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
  }
  await $.session.start(START)
  const scan = String((await ateA($, 'setup')).text).split('\n')
  await w.clock.settle()
  const armed = String(await armA($, w))
  expect([scan.length, scan.at(-1) === 'the setup skill judges the rule files; ATE then makes the changes at once and says what it changed.',
    armed.startsWith('**ATE · '), armed.includes('office hours'), linesA(w, 'hours-unset')]).toEqual([3, true, true, false, []])
})

// The practice goes (Phase 17, slice G's turn 6; DECISIONS 549, 559; the code map's §5.3): `/ate practice` and
// `/ate practice remove` typed are answered with the usage that names the six commands, and change nothing: no
// worktree is added or removed, no file or store entry written.
test('PUB P17: G /ate practice typed is answered with the five commands and changes nothing', async ($, on) => {
  const w = world(on, filesA())
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${ROOT}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` },
    'diff --quiet --ignore-submodules=none HEAD --': {}, 'ls-files -z --others --exclude-standard': {},
    'worktree list --porcelain': { stdout: `worktree ${ROOT}\nHEAD ${'0a1b2c3d'.repeat(5)}\nbranch refs/heads/main\n\n` },
    'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
  }
  await $.session.start(START)
  const before = keptG(w)
  const said = [String((await ateA($, 'practice')).text), String((await ateA($, 'practice remove')).text)]
  await w.clock.settle()
  expect([said, keptG(w) === before, w.seen.runs.filter(argv => argv[0] === 'git' && argv.includes('worktree') && !argv.includes('list'))]).toEqual([
    Array(2).fill('Usage:\n/ate setup\n/ate idea [<idea>]\n/ate plan [<goal>]\n/ate refine-plan [<NAME>]\n/ate run [<NAME>]\n/ate status\nEverything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.'), true, []])
})

// The texts that name a way to act (Phase 17, slice G's turn 8; the brief's §3): an item's pop-up, the Settings
// descriptions ATE writes to .ate/config.schema.json, an arm's reply and the tool's yolo replies name the box, the chat
// or the /config menu, and no retired typed verb (the arm's yolo note itself: loop-2's `PUB P3: an unset yolo setting`).
const RETIRED_G = /\/ate (answer|unlock|hours|yolo|disarm|practice)\b/
test('PUB P17: G an item pop-up, the Settings descriptions, an arm\'s reply and the tool\'s yolo replies name the box, the chat or the /config menu, no retired typed verb', async ($, on) => {
  const w = world(on, filesA())
  const popup = H.itemText('RUN', [
    { kind: 'credential', id: 'P0.1', phase: 0, text: 'the key' }, { kind: 'goal', id: 'BL-1', phase: 0, text: 'which size' },
    { kind: 'goal', id: 'BL-2', phase: 0, text: 'which colour', options: ['blue', 'green'], recommended: 'green' },
  ]).text
  const armed = String(await armA($, w))
  const said = [await actE($, 'yolo on'), await actE($, 'yolo off')].map(String)
  const texts = [popup, CF.configSchema(20), armed, ...said, ...w.seen.toasts]
  expect([popup, said.map(each => each.split('\n').at(-1)), texts.filter(each => RETIRED_G.test(each))]).toEqual([
    'the key: Done or Skip in the box; which size: answer in the box or in the chat; which colour A green, B blue: press one in the box',
    ['rule files, settings, hooks and skills are open to the agent, and each change is logged. The /config menu turns it off.',
      'rule files, settings, hooks and skills are refused to the agent again. The /config menu turns it on.'], []])
})

// The guards' denies and the armed refusals (Phase 17, slice G's turn 9; the brief's §3): a rule file's, the archive's and
// the shell's denies name the unlock asked for in the chat and yolo in the /config menu; a refusal that meets an armed run
// names the session's stop; the tool's unlock with no path and its schema name no typed verb.
test('PUB P17: G the guards\' denies, the armed refusals and the tool\'s unlock name the chat, the session\'s stop or the /config menu, no retired typed verb', async ($, on) => {
  const w = world(on, filesA())
  await armA($, w)
  const denied = async (input: Record<string, unknown>) => String(((await $.tool.call({ tool_use_id: 'g9', ...input } as never)) as { deny?: unknown }).deny)
  const shell = async (tool: string, command: string) => String(((await $.tool.check({ tool, input: { command }, tool_use_id: 's9' })) as { reason?: unknown }).reason)
  const texts = [
    await denied({ tool: 'Write', file_path: `${ROOT}/CLAUDE.md`, content: 'x' }),
    await denied({ tool: 'Read', file_path: `${ROOT}/.pre-ate-archive/pre-install/CLAUDE.md` }),
    await shell('Bash', 'echo x > CLAUDE.md'),
    await shell('PowerShell', 'claude plugin uninstall ate #"'),
    String((await ateA($, 'run')).text), String((await ateA($, 'plan')).text),
    await callAA($, { action: 'unlock', words: 'unlock it' }), JSON.stringify(w.seen.schemas.ate_change),
  ]
  expect([texts[0], texts[1], texts[6], texts.filter(each => RETIRED_G.test(each))]).toEqual([
    `ate: ${ROOT}/CLAUDE.md is governance surface, locked while yolo is off. One edit of it is allowed by mcp__ate__ate_change's unlock of ` +
      "CLAUDE.md, on the operator's ask or unasked where the session needs it, for ten minutes in this session; or rule files open to the " +
      'agent by turning yolo on in the /config menu or through mcp__ate__ate_change.',
    `ate: ${ROOT}/.pre-ate-archive/pre-install/CLAUDE.md is inside .pre-ate-archive, setup's backup of the rule files; the agent does not read it. ` +
      'The operator can open it by turning yolo on in the /config menu.',
    '**ATE · unlock refused**\n\nunlock needs the path of one rule file. Nothing changed.', []])
})

// ---- Phase 17, slice G, turn 10 (DECISIONS 560): the band's [ Allow once ] and [ No ] go; the one-minute row of
// Claude's change, with [ Undo ], stays ----

// The band's last row, its spaces squeezed, and the keys of the footer's buttons it draws, an offer's or an Undo's.
const offerFootG = async (ui: Awaited<ReturnType<typeof bandC>>) => [
  bandRows(await ui.drawn()).at(-1)?.replace(/ {2,}/g, '  '),
  (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => /^(allow|deny|undo):/.test(key)).map(key => key.replace(/:.*/, ':')),
]
// The tool's offer of Yolo, then its set with a value out of its words, then its set of Yolo on: the replies, the run's
// changes, the offer's lines and the footer's buttons after the first two, and the footer after the set.
const noOfferG = async ($: Engine, w: ReturnType<typeof world>) => {
  const ui = await bandC($)
  const offered = await callAA($, { action: 'offer', setting: 'yolo', value: 'on' })
  const odd = await callAA($, { action: 'set', setting: 'yolo', value: 'maybe' })
  await w.clock.settle()
  const loop = w.store.get(`loop:${ROOT}`)
  const kept = [loop === undefined ? null : JSON.parse(String(loop)).changes ?? null, linesA(w, 'setting-offered').length, (await offerFootG(ui))[1]]
  const set = (await callAA($, { action: 'set', setting: 'yolo', value: 'on' })).split('\n')[0]
  await w.clock.settle()
  const foot = await offerFootG(ui)
  await ui.unmount()
  return [offered, odd, kept, set, foot]
}
const NO_OFFER_G = [
  '**ATE · change refused**\n\naction must be set, undo or answer. Nothing changed.', '**ATE · change refused**\n\nyolo takes on or off. Nothing changed.', [null, 0, []],
  // Rebased for Phase 22 (L5-5): the set of Yolo here comes with no words of the operator's, so its footer reads · Claude.
  '**ATE · yolo on**', ['✓ Yolo off → on · Claude  [ Undo ]', ['undo:']],
]
test("PUB P17: G the band draws no Allow once or No: with a run armed, ATE's tool's offer is refused as an unknown action and changes nothing, and a set of Yolo draws the footer's one-minute row with Undo alone", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  expect(await noOfferG($, w)).toEqual(NO_OFFER_G)
})
test("PUB P17: G the band draws no Allow once or No: with no run armed, ATE's tool's offer is refused as an unknown action and changes nothing, and a set of Yolo draws the footer's one-minute row with Undo alone", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await $.session.start(START)
  expect(await noOfferG($, w)).toEqual(NO_OFFER_G)
})

// A run stored by an older build may keep a waiting offer on its changes: the tool's undo passes over it, as an entry of
// none of Settings' own keys, and with no change before it has nothing to undo.
test("PUB P17: G the tool's undo passes over an offer a run stored by an older build keeps on its changes, and with none before it has nothing to undo", async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  const key = `loop:${ROOT}`
  w.store.set(key, JSON.stringify({ ...JSON.parse(String(w.store.get(key))), changes: [{ id: 'c1', key: 'yolo', from: 'off', to: 'on', offer: 'waiting' }] }))
  const before = w.store.get(key)
  expect([await callAA($, { action: 'undo' }), w.store.get(key) === before, linesA(w, 'setting-changed').length]).toEqual(['nothing to undo', true, 0])
})

// The typed routes go (Phase 17, slice G's turn 11; DECISIONS 561, 570): `/ate yolo`, `/ate unlock`, `/ate hours` and
// `/ate disarm` typed, with words or with none, are answered with the usage that names the six commands, as `/ate
// practice` is, and change nothing: no file, store entry or toast written, no /config write, the run still armed. Their
// work is ATE's tool's (`actE`).
const SIX_G = 'Usage:\n/ate setup\n/ate idea [<idea>]\n/ate plan [<goal>]\n/ate refine-plan [<NAME>]\n/ate run [<NAME>]\n/ate status\nEverything else (pause, resume, stop, a setting) you ask in plain words in the chat; at a halt, type resume.'
const typedG = ($: Engine, forms: string[]) =>
  forms.reduce(async (all, args) => [...await all, String((await ateA($, args)).text)], Promise.resolve([] as string[]))
const TYPED_G = ['yolo', 'yolo on', 'yolo of', 'unlock CLAUDE.md', 'unlock', 'hours', 'hours 10:00-11:00', 'hours off', 'disarm']
test('PUB P17: G /ate yolo, /ate unlock, /ate hours and /ate disarm typed are answered with the five commands and change nothing', async ($, on) => {
  const w = world(on, filesA())
  await armA($, w)
  await w.clock.settle()
  const before = [keptG(w), w.seen.configs.length]
  const said = await typedG($, TYPED_G)
  expect([said, [keptG(w), w.seen.configs.length], w.store.has(`loop:${ROOT}`) && loopB(w).armed]).toEqual([Array(TYPED_G.length).fill(SIX_G), before, true])
})

// `/ate answer` typed goes too (Phase 17, slice G's turn 12; DECISIONS 561, 627): with an id and words, with an id
// alone, or with none, it is answered with the usage that names the six commands and changes nothing: the item still
// open, no file, store entry or toast written. The operator answers in the box; Claude passes on their words in the chat
// through ATE's tool's `answer`.
const TYPED_ANSWER_G = ['answer BL-1 blue', 'answer BL-1', 'answer']
test('PUB P17: G /ate answer typed is answered with the five commands and changes nothing', async ($, on) => {
  const w = world(on, filesA())
  await armA($, w)
  await raiseA($, { kind: 'goal', text: 'which colour' })
  await w.clock.settle()
  const before = keptG(w)
  const said = await typedG($, TYPED_ANSWER_G)
  expect([said, keptG(w) === before, itemB(w, 'BL-1').status]).toEqual([Array(TYPED_ANSWER_G.length).fill(SIX_G), true, 'open'])
})

// The tool's set of yolo in a session with no /config row (Phase 17, slice G's turn 12; DECISIONS 641 (1)): with the typed
// route gone, the tool's refusal carries the routes that work, each line under 80 characters: the /config row of an
// interactive session, and the terminal's `claude plugin configure … --values-stdin` with the value on standard input, then
// a restart. It never sends the operator back to the session, which is the one asking. Nothing is written.
const NO_ROW_G = (value: string) => [
  '**ATE · change refused**',
  '',
  'this session has no /config row for ate.yolo',
  '(a claude -p session has none). Two routes work:',
  '- in an interactive Claude Code session: the /config row;',
  '- from your own terminal, then restart the session:',
  '  claude plugin configure ate@autonomous-task-execution --values-stdin',
  `  given {"yolo":"${value}"} on standard input. Nothing changed.`,
].join('\n')
test("PUB P17: G the tool's set of yolo in a session with no /config row names the routes that work, the terminal's among them, in lines under 80 characters", async ($, on) => {
  const w = world(on, filesA())
  w.ctl.configRows = false
  await armA($, w)
  // Yolo off already, the tool's `off` is answered before any write (`Yolo is off already`), so the `on` set is the one.
  const said = String(await actE($, 'yolo on'))
  expect([said, said.split('\n').every(line => line.length < 80), linesA(w, 'yolo-unwritten').length, w.seen.configs]).toEqual([
    NO_ROW_G('true'), true, 1, []])
})

// The refine skill typed by its name (Phase 17, slice G's turn 13; DECISIONS 618 (3), C45): as the planning skill's, in a
// run armed here it is refused in `/ate refine-plan`'s armed words and does not run; from an origin off the list it is
// refused by the act's check; under another session's live lease it goes on beside that run, as a second window's
// planning does (DECISIONS 557); with no run armed it goes on, with one refine-started line.
const refineSkillG = ($: Engine, origin = 'composer') =>
  $.command.run({ command: 'ate:ate-refine-plan', args: 'RUN', origin: { kind: origin }, presentation: PRESENT } as never)
test("PUB P17: G the refine skill typed by its name is refused in a run armed here and from an origin off the list, and goes on beside another session's run", async ($, on) => {
  const w = world(on, filesA())
  const runs = skillRuns(on)
  await armA($, w)
  const typed = String((await refineSkillG($)).text)
  await w.clock.settle()
  const channel = String((await refineSkillG($, 'channel')).text)
  await w.clock.settle()
  const refused = linesA(w, 'command-refused').map(l => [l.verb, l.why, l.origin ?? null])
  const before = runs.filter(r => r.command === 'ate:ate-refine-plan').length
  // Another session's lease, stored live: its beat is now.
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), owner: 'other-sess', beat: Number(await w.clock.now()) }))
  await refineSkillG($)
  await w.clock.settle()
  expect([typed, RETIRED_G.test(typed), channel.includes('it came from the origin "channel"'), refused, before,
    runs.filter(r => r.command === 'ate:ate-refine-plan'), linesA(w, 'refine-started').map(l => l.plan), loopB(w).armed, loopB(w).owner]).toEqual([
    // Rebased for Phase 18 fix turn B (review C-3-2): the way on is a pause, not a stop.
    replied('ATE · refine-plan refused', 'a run is going here, and a refining turn ends without a banner, which would halt it. Pause the run first, then refine: ' +
      "the operator asks the session to pause it, or the session pauses it with ATE's tool's pause where the change is too large to make while the run goes; " +
      'planning and refine work while the run is paused. Nothing changed.'),
    false, true, [['refine-plan', 'armed', null], ['refine-plan', 'origin', 'channel']], 0,
    [{ command: 'ate:ate-refine-plan', args: 'RUN' }], ['RUN'], true, 'other-sess'])
})
test('PUB P17: G the refine skill typed by its name with no run armed runs once with its args', async ($, on) => {
  world(on, filesA())
  const runs = skillRuns(on)
  await $.session.start(START)
  await refineSkillG($)
  expect(runs.filter(r => r.command === 'ate:ate-refine-plan')).toEqual([{ command: 'ate:ate-refine-plan', args: 'RUN' }])
})
