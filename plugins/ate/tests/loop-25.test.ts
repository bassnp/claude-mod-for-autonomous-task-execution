// Phase 18, fix turn K: the review's findings, each a test first.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, RUN_DIR, START, world, filesB, block, ateA, armA, endsA, linesA, loopB, callAA, setAA, bandC, pressAA } from './kit'
import type { ClassicHooks } from './kit'
import type { On } from 'claude-code'

const bypassK = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
const writeK = async ($: Engine, file_path: string) =>
  ((await $.tool.call({ tool: 'Write', tool_use_id: 'w', file_path, content: 'x' } as never)) as { deny?: string }).deny !== undefined
const unlockK = ($: Engine) => callAA($, { action: 'unlock', path: 'CLAUDE.md', words: 'unlock the rules file' })
const UNDONE_K = 'undone: the unlock of CLAUDE.md, before its edit; an edit of it is refused again'
const unlockLogK = (w: ReturnType<typeof world>) => Object.entries(w.files).filter(([path]) => path.endsWith('/unlock.log.jsonl'))
  .flatMap(([, text]) => String(text).split('\n').filter(line => line !== '').map(line => String((JSON.parse(line) as { event?: unknown }).event)))

// G-1, the unlock's undo (DECISIONS 836 (B), 545; the rulebook's line 74): ATE's tool's undo takes back a standing unlock
// this session holds that is not yet spent, the newest of an unlock and a setting change first.
test("PUB P18: k ATE's tool's undo takes back a standing unlock this session holds, the newest of an unlock and a setting change first, with its lines and a reply naming the file, and the unlock's reply says how to undo it", async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [`${ROOT}/CLAUDE.md`]: 'rules\n' })
  await $.session.start(START)
  await bypassK($)
  await ateA($, 'run RUN')
  await w.clock.settle()
  await setAA($, 'max_restarts', '20')
  await w.clock.advance(1000)
  const unlocked = await unlockK($)
  const first = await callAA($, { action: 'undo' })
  const refused1 = await writeK($, `${ROOT}/CLAUDE.md`)
  await unlockK($)
  await w.clock.advance(1000)
  await setAA($, 'max_restarts', '25')
  const second = await callAA($, { action: 'undo' })
  const third = await callAA($, { action: 'undo' })
  const refused2 = await writeK($, `${ROOT}/CLAUDE.md`)
  expect([unlocked.includes("ATE's tool's undo, or the box's Undo in its minute, takes it back before its edit"), first, refused1,
    second.startsWith('undone: Max restarts'), third, refused2, linesA(w, 'unlock-undone').map(l => l.path),
    unlockLogK(w).filter(event => event === 'unlock-undone').length]).toEqual([
    true, UNDONE_K, true, true, UNDONE_K, true, ['CLAUDE.md', 'CLAUDE.md'], 2,
  ])
})

// The same with no run armed, and the band's footer: the unlock shows there for its minute with [ Undo ], whose press
// takes it back as the tool's undo does; a spent unlock is not taken back.
test("PUB P18: k the footer shows ATE's tool's unlock with [ Undo ] for its minute, whose press takes it back, and with no run the tool's undo takes back a standing unlock but never a spent one", async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [`${ROOT}/CLAUDE.md`]: 'rules\n' })
  await $.session.start(START)
  await bypassK($)
  const ui = await bandC($)
  await unlockK($)
  await w.clock.settle()
  const keys = (await ui.findAll({ type: 'Button' })).map(each => String(each.key)).filter(key => /^undo:u\d+$/.test(key))
  const toasts = keys.length === 1 ? await pressAA(w, ui, keys[0] as string) : ['no unlock row']
  const refused1 = await writeK($, `${ROOT}/CLAUDE.md`)
  await unlockK($)
  const undone = await callAA($, { action: 'undo' })
  const refused2 = await writeK($, `${ROOT}/CLAUDE.md`)
  await unlockK($)
  const written = !(await writeK($, `${ROOT}/CLAUDE.md`))
  const spent = await callAA($, { action: 'undo' })
  expect([keys.length, toasts, refused1, undone, refused2, written, spent, linesA(w, 'unlock-undone').length]).toEqual([
    1, [], true, UNDONE_K, true, true, 'nothing to undo', 2,
  ])
})

// The claim's repository check (DECISIONS 836 (A)): a `rev-parse --show-toplevel` that runs past its time is a failed read
// in `missed`, as the diff's and ls-files' are; outside a repository it stays silent.
const PAGE_K = `${RUN_DIR}/plan.html`
const PAGE_TEXT_K = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_K = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const claimK = ($: Engine, id: string) => $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)
const checkK = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_K}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
const minuteK = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
// `repo`: the engine's own read finds a repository at the root (Phase 18 fix turn N: the check reads it first).
const claimDoneK = async ($: Engine, on: On, toplevel: { exitCode: number; stderr: string }, repo = false) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_K]: PAGE_TEXT_K })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimK($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await minuteK(w)
  const content = PAGE_TEXT_K.replace('<p>The plan.</p>', '<p>The plan, done.</p>')
  w.files[PAGE_K] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_K, content } as never)
  await checkK($, 'd1')
  if (repo) w.ctl.repo = { root: ROOT, remote: null, internal: false }
  w.ctl.git['rev-parse --show-toplevel'] = toplevel
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: String(w.files[PAGE_K]) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  await endsA($, w, "The page is redrawn, checked and committed.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  await minuteK(w)
  return [loopB(w).baseline, linesA(w, 'claim-unchecked').map(l => l.why).slice(0, 1), w.seen.toasts.some(text => text.startsWith('ATE: the check for uncommitted changes'))]
}
test('PUB P18: k a claim whose repository check runs past its time is taken as it is, with a claim-unchecked line naming the read and a toast', async ($, on) => {
  expect(await claimDoneK($, on, { exitCode: 124, stderr: 'the read timed out after 15000 ms' }, true))
    .toEqual(['COMPLETE', ['git rev-parse failed: the read timed out after 15000 ms'], true])
})
test('PUB P18: k a claim outside a repository is taken as it is with no claim-unchecked line and no toast', async ($, on) => {
  expect(await claimDoneK($, on, { exitCode: 128, stderr: 'fatal: not a git repository (or any of the parent directories): .git' }))
    .toEqual(['COMPLETE', [], false])
})

// A failed write of the plan page's status block (fix turn G's Undone 1): one `page-unwritten` line with why and a toast,
// as `page-skipped` says a page left as it is, and the run goes on.
test('PUB P18: k a plan page whose write fails is one page-unwritten line with why and one toast, and the run goes on', async ($, on) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  const fail = { on: false }
  const failing = ((event: string, ...rest: unknown[]) => {
    if (event !== 'fs.write') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      if (fail.on && String((args[1] as { path: string }).path).replace(/\\/g, '/').endsWith('/todo-ops/RUN/plan.html')) throw new Error('disk full')
      return handler(...args)
    })
  }) as unknown as On
  const w = world(failing, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none'), block(2, 'none', 'none')]), [PAGE_K]: PAGE_TEXT_K })
  await armA($, w)
  fail.on = true
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await endsA($, w, 'Phase 1 done.\n🟡 COMPACTION STOP')
  // The engine answers a handler's throw as its own failed write, so the why is the engine's words for it.
  const whys = linesA(w, 'page-unwritten').map(l => String(l.why))
  expect([whys.length, whys[0] !== '', w.seen.toasts.filter(text => text.startsWith(`ATE: the plan page could not be written (${whys[0]})`)).length,
    loopB(w).halted]).toEqual([1, true, 1, null])
})

// The phase's own claim (the controller's 04:2x item, DECISIONS 773 (2)): a git read of its uncommitted-changes check
// that runs past its time in the repository leaves the claim taken as it is, logged and said, as the done page's hold does.
test("PUB P18: k the phase's claim whose uncommitted-changes check cannot read git in the repository is taken as it is, with a claim-unchecked line and the toast naming the failed read", async ($, on) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_K]: PAGE_TEXT_K })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 124, stderr: 'the read timed out after 15000 ms' }
  const taken = String(((await claimK($, 'c1')) as { result?: unknown }).result)
  const why = 'git diff failed: the read timed out after 15000 ms'
  expect([taken.startsWith('ATE took the claim on phase 1'), linesA(w, 'claim-unchecked').map(l => l.why),
    w.seen.toasts.filter(text => text === `ATE: the check for uncommitted changes could not read git (${why}), so the claim was taken as it is.`).length])
    .toEqual([true, [why], 1])
})
