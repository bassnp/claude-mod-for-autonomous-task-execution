// Phase 18, fix turn A (DECISIONS 813 (B), 818 (B), 819): the leads Phase 17 left. ATE arms no run whose plan's files
// stand uncommitted in a git project; a plan page written with no run armed and not published gets one prompt at the
// turn's end to publish it without asking leave; a refresh at the done page's hold with nothing owed asks no redraw.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, RUN_DIR, START, filesA, filesB, block, armA, ateA, endsA, linesA, loopB, replied, turn } from './kit'
import type { ClassicHooks } from './kit'
import { mayTakeOver } from '../hooks/loop'

// git in the project's root as the kit answers it: a repository whose tree holds the tracked changes and the untracked
// files given, each list NUL-separated as ATE reads it.
const gitP18 = (w: ReturnType<typeof world>, tracked: string[], untracked: string[]) => {
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: tracked.length > 0 ? 1 : 0 }
  w.ctl.git['diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --'] = { stdout: tracked.map(path => `${path}\0`).join('') }
  w.ctl.git['ls-files -z --others --exclude-standard'] = { stdout: untracked.map(path => `${path}\0`).join('') }
}
const bypassP18 = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
const sentP18 = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits]

// ---- 1. No arm with the plan's files uncommitted (DECISIONS 813 (B), finding 1; 773 (3)) ----

test("PUB P18: a /ate run that creates the run is refused while the plan's files stand uncommitted in a git project, naming them and the way on; committed, it arms", async ($, on) => {
  const w = world(on, filesA())
  await $.session.start(START)
  await bypassP18($)
  gitP18(w, ['todo-ops/RUN/LEDGER.md'], ['TODO_RUN.md', 'todo-ops/RUN/plan.html', 'src/app.mjs'])
  const first = String((await ateA($, 'run RUN')).text)
  const stored = w.store.get(`loop:${ROOT}`) ?? null
  // Work outside the plan's files holds no arm: the claim's gate is the phase's.
  gitP18(w, [], ['src/app.mjs'])
  const second = String((await ateA($, 'run RUN')).text)
  expect([first, stored, linesA(w, 'command-refused').map(line => [line.why, line.paths]), second.includes('run started: TODO_RUN.md'), loopB(w).armed]).toEqual([
    replied('ATE · run refused', "the plan's files stand uncommitted (todo-ops/RUN/LEDGER.md, TODO_RUN.md, todo-ops/RUN/plan.html), and ATE arms no run on " +
      'files git does not hold: commit them by path, then ask for the run again. Nothing changed.'),
    null, [['uncommitted', ['todo-ops/RUN/LEDGER.md', 'TODO_RUN.md', 'todo-ops/RUN/plan.html']]], true, true,
  ])
})

test("PUB P18: a /ate run with no git repository at the root arms as before, the plan's files unread by git", async ($, on) => {
  const w = world(on, filesA())
  await $.session.start(START)
  await bypassP18($)
  const said = String((await ateA($, 'run RUN')).text)
  expect([said.includes('run started: TODO_RUN.md'), loopB(w).armed, linesA(w, 'command-refused').length]).toEqual([true, true, 0])
})

// ---- 2. The planning page's publish prompted (DECISIONS 813 (B), finding 1; 545; 773 (3)) ----

const PAGE_P18 = `${RUN_DIR}/plan.html`
const PAGE_TEXT_P18 = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const writeP18 = async ($: Engine, w: ReturnType<typeof world>, words: string) => {
  const content = PAGE_TEXT_P18.replace('<p>The plan.</p>', `<p>The plan, ${words}.</p>`)
  w.files[PAGE_P18] = content
  await $.tool.call({ tool: 'Write', tool_use_id: `w-${words}`, file_path: PAGE_P18, content } as never)
}
const OWED_P18 = 'ATE: the plan page, todo-ops/RUN/plan.html, was written and is not published. Publish it now as a private page, without asking the operator first'
const owedP18 = (w: ReturnType<typeof world>) => w.seen.submits.filter(text => text.startsWith(OWED_P18)).length

test("PUB P18: a plan page written with no run armed and not published gets one ATE prompt at the turn's end to publish it without asking; a publish clears it", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_P18]: PAGE_TEXT_P18 })
  await $.session.start(START)
  await writeP18($, w, 'drawn')
  await endsA($, w, 'The page is drawn and checked. Shall I publish it?')
  const told = owedP18(w)
  await endsA($, w, 'Waiting for your word.')
  const again = owedP18(w)
  await writeP18($, w, 'fixed')
  await $.tool.call({ tool: 'Read', tool_use_id: 'look', file_path: PAGE_P18 } as never)
  const published = (await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', file_path: PAGE_P18 } as never)) as { deny?: unknown }
  await endsA($, w, 'Published.')
  const words = w.seen.submits.find(text => text.startsWith(OWED_P18)) ?? ''
  expect([told, again, published.deny ?? null, owedP18(w), linesA(w, 'publish-owed').map(line => line.path),
    words.includes('read the final file whole after its last change, then publish it'), words.includes('say so in the chat: the page is the file, todo-ops/RUN/plan.html')])
    .toEqual([1, 1, null, 1, ['todo-ops/RUN/plan.html'], true, true])
})

test("PUB P18: a run's own page written while it is armed gets no planning prompt: the run's redraw is its own", async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [PAGE_P18]: PAGE_TEXT_P18 })
  await armA($, w)
  await writeP18($, w, 'redrawn')
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  expect([owedP18(w), linesA(w, 'publish-owed').length]).toEqual([0, 0])
})

// ---- 3. A refresh at the done page's hold with nothing owed (DECISIONS 818 (B) (2)) ----

const claimP18 = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const ADDON_P18 = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const checkP18 = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_P18}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
// The world with the page; every Bash command is answered as the plan checker's passing run, and the host allows it.
const pageWorldP18 = (on: Parameters<typeof world>[0]) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_P18]: PAGE_TEXT_P18 })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  return w
}
const minuteP18 = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
const REFRESH_P18 = "⏳ HANDS OFF STOP — context refresh (ATE's budget)"

test("PUB P18: a refresh at the done page's hold with the redraw checked and committed asks no redraw again; the sweep completes the run with its line", async ($, on) => {
  const w = pageWorldP18(on)
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimP18($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await minuteP18(w)
  const box = loopB(w).waiting
  await writeP18($, w, 'done')
  await checkP18($, 'd1')
  gitP18(w, [], [])
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: String(w.files[PAGE_P18]) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  const before = sentP18(w).length
  await endsA($, w, `The page is redrawn, checked and committed.\n${REFRESH_P18}`)
  const refreshed = sentP18(w).slice(before)
  const skipped = linesA(w, 'rekick-skipped').at(-1)?.why
  await minuteP18(w)
  expect([String(box).startsWith('every phase done; the run completes once the done page is on record: '), refreshed.filter(text => text.includes("The run's completion is held: ")).length,
    skipped, loopB(w).baseline, sentP18(w).filter(text => text.includes('ATE: the done page is on record, so the run is complete.')).length])
    .toEqual([true, 0, 'done-on-record', 'COMPLETE', 1])
})

// ---- 4. The refresh's wait kick, each re-check after the compaction (DECISIONS 815 (C), 818 (B) (1)) ----

// A ⏳ past the budget whose compaction waits at the kit's gate until `open()`: what a test does meanwhile lands during
// the compaction.
const gatedP18 = async ($: Engine, w: ReturnType<typeof world>, answer: string) => {
  let release = () => {}
  w.ctl.compactGate = new Promise<void>(resolve => { release = resolve })
  await $.turn.complete(turn(`${answer}\n${REFRESH_P18}`))
  await w.clock.advance(1000)
  return async () => {
    w.ctl.compactGate = null
    release()
    await w.clock.advance(1000)
    await w.clock.settle()
  }
}
const REFRESHED_P18 = 'ATE refreshed the context: the session passed its slice budget.'
const storedP18 = (w: ReturnType<typeof world>, change: Record<string, unknown>) => {
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), ...change }))
}
const DURING_P18: [string, ($: Engine, w: ReturnType<typeof world>) => Promise<unknown> | void][] = [
  ['not-waiting', (_, w) => storedP18(w, { waiting: null })],
  ['pending', (_, w) => storedP18(w, { checkerDue: true })],
  // Another process's lease: its id and its own mark (the same mark with another id is this process away: fix turn P).
  ['not-holder', (_, w) => storedP18(w, { owner: 'sess-other', mark: 'mark-other' })],
]
for (const [why, during] of DURING_P18) {
  test(`PUB P18: a refresh while the run waits on BL-1 sends no wait kick where the run read after the compaction is ${why}`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none')]))
    await armA($, w)
    await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
    storedP18(w, { budget: 120_000 })
    w.ctl.contextTokens = 121_000
    const before = sentP18(w).length
    const open = await gatedP18($, w, 'Nothing else to do without the region.')
    const held = w.ctl.compactHeld
    await during($, w)
    await open()
    expect([held, sentP18(w).slice(before).filter(text => text.includes(REFRESHED_P18)).length, linesA(w, 'rekick-skipped').at(-1)?.why]).toEqual([true, 0, why])
  })
}

// ---- 5. `/exit` while a run is armed (DECISIONS 822; validator 99's `session-left` note) ----

// The kit runs one process a test, so the next session's start is read by the takeover's own rule (`mayTakeOver`), which
// the start applies; `PUB P13: a closed window hands the run on at once` takes such a run over at a start.
test('PUB P18: /exit while a run is armed halts nothing: the run stays armed, its lease lapsed at once, so the next session takes it over at its start with no typed resume', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  const at = Number(loopB(w).epoch) + 1000
  const before = mayTakeOver(loopB(w) as never, 'sess-next', at)
  await $.session.end({ reason: 'prompt_input_exit', sessionId: 'sess-1', resume: { id: 'sess-1' } } as never)
  const left = loopB(w)
  expect([before, left.armed, left.halted, left.beat, mayTakeOver(left as never, 'sess-next', at)]).toEqual([false, true, null, 0, true])
})
