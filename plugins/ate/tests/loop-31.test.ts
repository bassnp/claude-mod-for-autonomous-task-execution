// Phase 18, fix turn U: validator 107's FAIL on step 5 and its findings 2 and 3, each a test first.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, RUN_DIR, START, world, filesA, filesB, block, armA, endsA, linesA, loopB } from './kit'

const PAGE_U = `${RUN_DIR}/plan.html`
const PLAN_U = `${ROOT}/TODO_RUN.md`
const PAGE_TEXT_U = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_U = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const claimU = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const checkU = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_U}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
const TAKEN_U = 'ATE took the claim on phase 1'

// ---- 1. A shell write of the run's page counts as a write of it (validator 107's step 5) ----

// Armed with the page there, phase 0 passed. A shell command that names `redraw.py` rewrites the page's body, one that
// names `status.py` its status block alone, as a script would; any other command is the plan checker's passing run.
const shellWorldU = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const files: { now: Record<string, unknown> | null } = { now: null }
  const answer = (async (_: unknown, e: { command?: unknown }) => {
    const page = String(files.now?.[PAGE_U] ?? '')
    if (String(e.command).includes('redraw.py')) {
      if (files.now !== null) files.now[PAGE_U] = page.replace(/<p>The plan[^<]*<\/p>/, '<p>The plan, by a script.</p>')
      return { result: '' }
    }
    if (String(e.command).includes('status.py')) {
      if (files.now !== null) files.now[PAGE_U] = page.replace(/<!-- ate-status -->[\s\S]*<!-- \/ate-status -->/, '<!-- ate-status -->\n<p>Another block.</p>\n<!-- /ate-status -->')
      return { result: '' }
    }
    return { result: 'Page: PASS\n' }
  }) as never
  on('tool.call', { tool: 'Bash' }, answer)
  on('tool.call', { tool: 'PowerShell' }, answer)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_U]: PAGE_TEXT_U })
  files.now = w.files as Record<string, unknown>
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  return w
}
const changePlanU = (w: ReturnType<typeof world>) => {
  w.files[PLAN_U] = `${String(w.files[PLAN_U])}\n<!-- a change asked mid-run -->\n`
}

test('PUB P18: u the plan changed, the page rewritten by a script through Bash, then its passing check: the claim is taken', async ($, on) => {
  const w = await shellWorldU($, on)
  changePlanU(w)
  const seq = loopB(w).pageMark?.seq
  await $.tool.call({ tool: 'Bash', tool_use_id: 's1', command: 'python redraw.py' } as never)
  const marked = [loopB(w).pageMark?.seq === seq + 1, loopB(w).pageMark?.checked]
  await checkU($, 'd1')
  expect([...marked, (await claimU($, 'c1')).startsWith(TAKEN_U)]).toEqual([true, false, true])
})
test('PUB P18: u the plan changed, the page rewritten by a script through PowerShell, then its passing check: the claim is taken', async ($, on) => {
  const w = await shellWorldU($, on)
  changePlanU(w)
  await $.tool.call({ tool: 'PowerShell', tool_use_id: 's1', command: 'python redraw.py' } as never)
  await checkU($, 'd1')
  expect((await claimU($, 'c1')).startsWith(TAKEN_U)).toBe(true)
})
test("PUB P18: u a shell call that leaves the page's body as it was, or rewrites its status block alone, moves no mark", async ($, on) => {
  const w = await shellWorldU($, on)
  const before = loopB(w).pageMark
  await $.tool.call({ tool: 'Bash', tool_use_id: 's1', command: 'git status' } as never)
  await $.tool.call({ tool: 'Bash', tool_use_id: 's2', command: 'python status.py' } as never)
  expect([loopB(w).pageMark?.seq, loopB(w).pageMark?.checked, (await claimU($, 'c1')).startsWith(TAKEN_U)]).toEqual([before?.seq, true, true])
})

// ---- 2. The Claude Artifacts server's publish is watched as the Artifact tool's is (validator 107's finding 2) ----

const LOOK_U = 'ate: todo-ops/RUN/plan.html has no look at its final file on record'
const OWED_U = 'ATE: the plan page, todo-ops/RUN/plan.html, was written and is not published.'
const owedU = (w: ReturnType<typeof world>) => w.seen.submits.filter(text => text.startsWith(OWED_U))
const writeU = async ($: Engine, w: ReturnType<typeof world>, words: string) => {
  const content = PAGE_TEXT_U.replace('<p>The plan.</p>', `<p>The plan, ${words}.</p>`)
  w.files[PAGE_U] = content
  await $.tool.call({ tool: 'Write', tool_use_id: `w-${words}`, file_path: PAGE_U, content } as never)
}
const filesU = ($: Engine) =>
  $.tool.call({ tool: 'mcp__claude-artifacts__publish_files', tool_use_id: 'pub', title: 'RUN', files: [{ as: 'index.html', path: PAGE_U }] } as never) as Promise<{ deny?: unknown }>
const versionU = ($: Engine, content: string) =>
  $.tool.call({ tool: 'mcp__claude-artifacts__publish_version', tool_use_id: 'pub', title: 'RUN', content } as never) as Promise<{ deny?: unknown }>
const planningU = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, { ...filesA(), [PAGE_U]: PAGE_TEXT_U })
  await $.session.start(START)
  await writeU($, w, 'drawn')
  return w
}

test("PUB P18: u a plan page published by the Claude Artifacts server's publish_files after its whole Read clears its publish prompt", async ($, on) => {
  const w = await planningU($, on)
  await $.tool.call({ tool: 'Read', tool_use_id: 'look', file_path: PAGE_U } as never)
  const published = await filesU($)
  await endsA($, w, 'Published.')
  expect([published.deny ?? null, owedU(w).length, linesA(w, 'publish-owed').length]).toEqual([null, 0, 0])
})
test("PUB P18: u the Claude Artifacts server's publish_files of a plan page with no look on record is refused in ATE's words", async ($, on) => {
  const w = await planningU($, on)
  const refused = await filesU($)
  expect([String(refused.deny).startsWith(LOOK_U), linesA(w, 'publish-refused').length]).toEqual([true, 1])
})
test("PUB P18: u the Claude Artifacts server's publish_version whose content is the plan page's text is refused with no look on record; other content is not", async ($, on) => {
  const w = await planningU($, on)
  const page = await versionU($, String(w.files[PAGE_U]))
  const other = await versionU($, '<html><body><p>Another page.</p></body></html>\n')
  expect([String(page.deny).startsWith(LOOK_U), other.deny ?? null]).toEqual([true, null])
})
test("PUB P18: u the planning page's publish prompt names the Claude Artifacts server's publish beside the Artifact tool", async ($, on) => {
  const w = await planningU($, on)
  await endsA($, w, 'The page is drawn and checked.')
  const words = owedU(w)[0] ?? ''
  expect([words.includes('the Artifact tool'), words.includes('the Claude Artifacts server\'s publish_files')]).toEqual([true, true])
})

// ---- 3. "Finish it as it stands" at the done hold goes through ATE's tool (validator 107's finding 3) ----

test("PUB P18: u the done hold's kick says to call ATE's tool's resume with the operator's words where they ask in chat to complete the run as it stands", async ($, on) => {
  const w = await shellWorldU($, on)
  await claimU($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await w.clock.advance(70_000)
  await w.clock.settle()
  const kicks = [...w.seen.skills, ...w.seen.submits].filter(text => text.includes("The run's completion is held: "))
  expect([kicks.length > 0, kicks.at(-1)?.includes("Where the operator asks in chat to complete the run as it stands, call ATE's tool's resume with their words at once; never ask them to type resume.")])
    .toEqual([true, true])
})
