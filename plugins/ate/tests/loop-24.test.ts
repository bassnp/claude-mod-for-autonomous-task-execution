// Phase 18, fix turn G: the review's findings, each a test first.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, RUN_DIR, START, world, filesB, block, ateA, armA, endsA, linesA, loopB } from './kit'
import type { ClassicHooks } from './kit'

const bypassG = ($: Engine) => ($ as unknown as { classic: ClassicHooks }).classic.UserPromptSubmit({ prompt: 'hello', permission_mode: 'bypassPermissions' })
type AnswerG = { deny?: string; result?: unknown }
const writeG = async ($: Engine, file_path: string) =>
  (await $.tool.call({ tool: 'Write', tool_use_id: 'w', file_path, content: 'x' } as never)) as AnswerG

// The rule-file refusals under DECISIONS 545 (the rulebook's line 74): an unlock is the session's act through ATE's tool,
// on the operator's ask or unasked where the session needs the edit, so no refusal says only the operator edits the file.
test('PUB P18: g each rule-file refusal, the memory folder\'s and the shell\'s say the session may unlock the file unasked where it needs the edit, and none says only the operator edits it', async ($, on) => {
  const w = world(on, { ...filesB([block(0, 'none', 'none')]), [`${ROOT}/CLAUDE.md`]: 'rules\n' })
  await $.session.start(START)
  w.ctl.env.CLAUDE_CONFIG_DIR = 'C:/profiles/lab'
  await bypassG($)
  await ateA($, 'run RUN')
  await w.clock.settle()
  const memory = 'C:/profiles/lab/projects/C--other/memory/MEMORY.md'
  const said: [string, string][] = [
    ['CLAUDE.md', String((await writeG($, `${ROOT}/CLAUDE.md`)).deny)],
    ['.claude/settings.json', String((await writeG($, `${ROOT}/.claude/settings.json`)).deny)],
    [memory, String((await writeG($, memory)).deny)],
    ['shell', String((await $.tool.check({ tool: 'Bash', input: { command: 'echo x >> AGENTS.md' }, tool_use_id: 'b1' })).reason)],
  ]
  expect(said.map(([rel, text]) => [rel, text.startsWith('ate: '), text.includes('only the operator'), text.includes("mcp__ate__ate_change's unlock"),
    text.includes("on the operator's ask or unasked where the session needs it"), text.includes('turning yolo on in the /config menu')])).toEqual(
    said.map(([rel]) => [rel, true, false, true, true, true]))
})

// The claim's gate's git reads (the review's LIMIT: a read that times out or fails in a repository leaves the claim
// "taken as it is", with no word): the claim is still taken, and the failed read is logged and said.
const PAGE_G = `${RUN_DIR}/plan.html`
const PAGE_TEXT_G = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_G = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const claimG = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const checkG = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_G}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
const minuteG = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
test("PUB P18: g a claim whose uncommitted-changes check cannot read git in the repository is taken as it is, with a claim-unchecked line and a toast naming the failed read", async ($, on) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_G]: PAGE_TEXT_G })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  await claimG($, 'n1')
  await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
  await minuteG(w)
  const content = PAGE_TEXT_G.replace('<p>The plan.</p>', '<p>The plan, done.</p>')
  w.files[PAGE_G] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-done', file_path: PAGE_G, content } as never)
  await checkG($, 'd1')
  w.ctl.git['rev-parse --show-toplevel'] = { stdout: `${ROOT}\n` }
  w.ctl.git['diff --quiet --ignore-submodules=none HEAD --'] = { exitCode: 124, stderr: 'the read timed out after 15000 ms' }
  w.ctl.git['show HEAD:todo-ops/RUN/plan.html'] = { stdout: String(w.files[PAGE_G]) }
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
  await endsA($, w, "The page is redrawn, checked and committed.\n⏳ HANDS OFF STOP — context refresh (ATE's budget)")
  await minuteG(w)
  const why = 'git diff failed: the read timed out after 15000 ms'
  expect([loopB(w).baseline, linesA(w, 'claim-unchecked').map(l => l.why).slice(0, 1),
    w.seen.toasts.filter(text => text === `ATE: the check for uncommitted changes could not read git (${why}), so the claim was taken as it is.`).length > 0])
    .toEqual(['COMPLETE', [why], true])
})
