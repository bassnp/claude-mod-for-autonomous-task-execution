// Phase 22, slice E (research/carried-items.md rows 5, 23, 38, 43, L5-5, 20 with 40, 44, 59, 24 (b)): the pause after
// this phase cancelled while the run is halted (5) and refused at the last phase, where In Focus draws no button for it
// (38); the band hidden or shown from a second window of the project (23), and a hidden band's draw reading the minute,
// so another window's show is drawn here (43); the footer's who words by whether the operator's words came with the
// tool's act (L5-5); Settings with no run draws Office hours (20, 40), opens on its values with the roles table folded
// last (44), lists the final re-check's role (59), and says `off` for no office hours (24 (b)). Each test's name carries
// its item's id after `PUB P22:`, which picks it for that item's planted bug's first try.
import { expect } from 'claude-code/testing'
import { test, world, ROOT, START, filesB, block, armA, endsA, callAA, linesA, loopB, bandC, tabC, pressAA, bandRows, shownOf } from './kit'

type World = ReturnType<typeof world>
type BandE = Awaited<ReturnType<typeof bandC>>
const twoE = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none')])
const threeE = () => filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')])
const PASS_0 = 'Phase 0 done.\n🟡 COMPACTION STOP'
const HIDDEN_E = `band-hidden:${ROOT}`
const HOURS_LONG = { timeoutMs: 20_000 }
const keysE = async (ui: BandE) => (await ui.findAll({ type: 'Button' })).map(each => String(each.key))
const rowsE = async (ui: BandE) => bandRows(await ui.drawn()).map(row => row.replace(/\s+/g, ' ').trim())
const footerE = async (ui: BandE) => (await rowsE(ui)).at(-1)
// What the band draws: the engine's own where ATE draws nothing above the prompt, else ATE's rows (loop-37's `drawnC`).
const drawnE = async (ui: BandE) => {
  const tree = await ui.drawn()
  return bandRows(tree).length === 0 ? shownOf(tree) : 'ATE'
}
const settleE = async (w: World, ms = 1000) => {
  await w.clock.advance(ms)
  await w.clock.settle()
}
// Settings opened at its first page, then paged down (its folds opened on the way) until the row named shows: that row,
// its runs of spaces made one; null where no page has it (loop-37's `settingC`, with the roles fold).
const settingE = async (ui: BandE, name: string) => {
  await ui.press({ key: 'tab:settings' })
  for (let i = 0; i < 16 && (await keysE(ui)).includes('page:up'); i++) await ui.press({ key: 'page:up' })
  // One fold is open at a time: each is opened once, the more settings first.
  const opened = new Set<string>()
  for (let i = 0; i < 16; i++) {
    const rows = await tabC(ui)
    const found = rows.find(each => each.trim().startsWith(name))
    if (found !== undefined) return found.replace(/\s+/g, ' ').trim()
    const keys = await keysE(ui)
    const fold = keys.includes('fold:settings') && !opened.has('settings') && rows.some(each => each.includes('more settings')) ? 'settings'
      : keys.includes('fold:roles') && !opened.has('roles') && rows.some(each => each.includes('▸ roles and models')) ? 'roles' : null
    if (fold !== null) {
      opened.add(fold)
      await ui.press({ key: `fold:${fold}` })
    }
    else if (keys.includes('page:down')) await ui.press({ key: 'page:down' })
    else return null
  }
  return null
}
const stepKeysE = async (ui: BandE, key: string) => (await keysE(ui)).filter(each => each.startsWith(`step:${key}:`))
const hoursRowE = (value: string) => `Office hours ········· [ < ] ${value} [ > ] when pop-ups may come`

// ---- 5: the pause after this phase cancelled while the run is halted ----

test('PUB P22: 5 a cancel of the pause after this phase is let through while the run is halted: the hold is dropped with one line, the halt stands', async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  await callAA($, { action: 'pause-after' })
  await callAA($, { action: 'pause', words: 'hold it' })
  const said = await callAA($, { action: 'pause-after-off' })
  expect([said.startsWith('**ATE · pause after this phase cancelled**\n\n'), loopB(w).pauseAfter ?? null, loopB(w).halted,
    linesA(w, 'pause-after').map(l => [l.set, l.phase])]).toEqual([true, null, `paused through ATE's tool: "hold it"`, [[true, 0], [false, 0]]])
})

// ---- 23: hide-band and show-band in a second window ----

test('PUB P22: 23 hide-band and show-band count in a second window of the project while another session holds the run', async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  w.ctl.session = 'sess-2'
  const hid = await callAA($, { action: 'hide-band', words: 'hide the band' })
  const held = w.store.get(HIDDEN_E) !== undefined
  const shown = await callAA($, { action: 'show-band', words: 'show it' })
  expect([hid.startsWith('**ATE · band hidden**'), held, shown.startsWith('**ATE · band shown**'), w.store.get(HIDDEN_E) ?? null,
    linesA(w, 'band-hidden').length, linesA(w, 'band-shown').length, linesA(w, 'command-refused').length]).toEqual([true, true, true, null, 1, 1, 0])
})

// ---- 38: no pause after this phase at the last phase ----

test('PUB P22: 38 at the last phase in hand In Focus draws no pause after this phase button, and the tool refuses it, saying that phase is the last', async ($, on) => {
  const w = world(on, twoE())
  await armA($, w)
  const ui = await bandC($)
  const first = (await keysE(ui)).includes('pause-after')
  await endsA($, w, PASS_0)
  const last = (await keysE(ui)).includes('pause-after')
  const said = await callAA($, { action: 'pause-after' })
  expect([first, loopB(w).baseline, last, said, loopB(w).pauseAfter ?? null, linesA(w, 'pause-after').length]).toEqual([
    true, 1, false, '**ATE · pause after this phase refused**\n\nphase 1 is the last; the run completes after it. Nothing changed.', null, 0,
  ])
})

// ---- 43: a hidden band reads the minute ----

test("PUB P22: 43 a hidden band reads the minute, so another window's show is drawn here at the next minute tick", async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  const ui = await bandC($)
  await callAA($, { action: 'hide-band', words: 'hide the band' })
  await w.clock.settle()
  const hidden = await drawnE(ui)
  w.store.delete(HIDDEN_E)
  await settleE(w, 60_000)
  expect([hidden, await drawnE(ui)]).toEqual(['engine', 'ATE'])
})

// ---- L5-5: the footer's who words by the operator's words ----

test("PUB P22: L5-5 the footer says · Claude for a set of Yolo through ATE's tool with no words, and · you asked where the operator's words came with it", async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  const ui = await bandC($)
  await callAA($, { action: 'set', setting: 'yolo', value: 'on' })
  await w.clock.settle()
  const unasked = await footerE(ui)
  await callAA($, { action: 'set', setting: 'yolo', value: 'off', words: 'turn yolo off' })
  await w.clock.settle()
  const asked = await footerE(ui)
  expect([unasked, asked]).toEqual(['✓ Yolo off → on · Claude [ Undo ]', '✓ Yolo on → off · you asked [ Undo ]'])
})

test("PUB P22: L5-5 the footer says · Claude for a set of Max restarts through ATE's tool with no words, and its undone line keeps it", async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  const ui = await bandC($)
  await callAA($, { action: 'set', setting: 'max_restarts', value: 20 })
  await w.clock.settle()
  const set = await footerE(ui)
  await callAA($, { action: 'undo' })
  await w.clock.settle()
  expect([set?.endsWith('· Claude [ Undo ]'), (await footerE(ui))?.endsWith('· Claude · undone')]).toEqual([true, true])
})

// ---- 20 with 40: Office hours on Settings with no run armed ----

test('PUB P22: 20 with no run armed Settings draws the Office hours row with its step arrows, and a press there toasts · this machine', HOURS_LONG, async ($, on) => {
  const w = world(on, threeE())
  await $.session.start(START)
  await w.clock.settle()
  const ui = await bandC($, 45)
  const before = [await settingE(ui, 'Office hours'), await stepKeysE(ui, 'office_hours')]
  const toasts = await pressAA(w, ui, 'step:office_hours:+')
  expect([before, toasts, await settingE(ui, 'Office hours')]).toEqual([
    [hoursRowE('off'), ['step:office_hours:+']], ['✓ Office hours 09:00-17:00 weekdays · this machine'], hoursRowE('09:00-17:00 weekdays'),
  ])
})

// ---- 44: Settings opens on its values ----

test("PUB P22: 44 armed Settings opens on its values: Compact at within the first three body rows, the roles table folded last, and a press's [ Undo ] in the footer", async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  const ui = await bandC($)
  await ui.press({ key: 'tab:settings' })
  const body = await tabC(ui)
  const top = body.slice(0, 3).some(row => row.trim().startsWith('Compact at'))
  const fold = body.map(row => row.trim()).filter(row => row.startsWith('▸ ')).at(-1)
  await pressAA(w, ui, 'step:max_restarts:+')
  expect([top, fold, body.some(row => row.includes('Builder')), (await footerE(ui))?.endsWith('[ Undo ]')]).toEqual([true, '▸ roles and models', false, true])
})

// ---- 59: the final re-check's role ----

test("PUB P22: 59 Settings' roles table lists the final re-check, at the checker's model and high effort", async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), validate: true, validatorModel: 'sonnet' }))
  const ui = await bandC($, 45)
  expect([await settingE(ui, 'Checker'), await settingE(ui, 'Final re-check')]).toEqual(['Checker sonnet xhigh', 'Final re-check sonnet high'])
})

// ---- 24 (b): no office hours read off ----

test('PUB P22: 24 armed Settings with no office hours says off, the word the preset cycle and the tool use', HOURS_LONG, async ($, on) => {
  const w = world(on, threeE())
  await armA($, w)
  const ui = await bandC($, 45)
  expect(await settingE(ui, 'Office hours')).toBe(hoursRowE('off'))
})
