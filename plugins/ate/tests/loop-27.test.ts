// Phase 18, fix turn P: the review's last findings and fix turn A's leftovers, each a test first.
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, ROOT, RUN_DIR, world, filesB, block, armA, endsA, callAA, raiseA, linesA, loopB, turn } from './kit'

// V98-2 (validator 98's (a)): the claim reads the page as it was at its passing check (its content outside ATE's own
// status block), not a tool's mark, so a page changed by a shell command after the check owes its check again.
const PAGE_P = `${RUN_DIR}/plan.html`
const PAGE_TEXT_P = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const ADDON_P = decodeURIComponent((import.meta as unknown as { url: string }).url)
  .replace(/^file:\/\/(\/(?=[A-Za-z]:))?/, '').replace(/\/tests\/[^/]*$/, '')
const claimP = async ($: Engine, id: string) => String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const checkP = ($: Engine, id: string) =>
  $.tool.call({ tool: 'Bash', tool_use_id: id, command: `node "${ADDON_P}/skills/ate-plan/check-plan.mjs" todo-ops/RUN/plan.html` } as never)
const OWES_CHECK_P = 'ATE took nothing: the plan page, todo-ops/RUN/plan.html, was written after its last check'
const TAKEN_P = 'ATE took the claim on phase 1'
// Armed with the page there, phase 0 passed; then, where `written`, the page written by the Write tool and its check run.
const pageWorldP = async ($: Engine, on: Parameters<typeof world>[0], written: boolean) => {
  on('tool.call', { tool: 'Bash' }, (async () => ({ result: 'Page: PASS\n' })) as never)
  const w = world(on, { ...filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]), [PAGE_P]: PAGE_TEXT_P })
  on('tool.check', () => ({ decision: 'allow' as const, reason: 'the verdict beneath' }))
  await armA($, w)
  await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
  if (written) {
    const content = String(w.files[PAGE_P]).replace('<p>The plan.</p>', '<p>The plan, again.</p>')
    w.files[PAGE_P] = content
    await $.tool.call({ tool: 'Write', tool_use_id: 'w-1', file_path: PAGE_P, content } as never)
    await checkP($, 'd1')
  }
  return w
}

test('PUB P18: p a page changed by a shell command after its passing check refuses the claim, owing its check, and the check run clears it', async ($, on) => {
  const w = await pageWorldP($, on, true)
  w.files[PAGE_P] = String(w.files[PAGE_P]).replace('<p>The plan, again.</p>', '<p>The plan, by a shell.</p>')
  const refused = await claimP($, 'c1')
  await checkP($, 'd2')
  const taken = await claimP($, 'c2')
  expect([refused.startsWith(OWES_CHECK_P), taken.startsWith(TAKEN_P)]).toEqual([true, true])
})
test("PUB P18: p a page changed by a shell command after the arm's own seeded check refuses the claim, owing its check", async ($, on) => {
  const w = await pageWorldP($, on, false)
  w.files[PAGE_P] = String(w.files[PAGE_P]).replace('<p>The plan.</p>', '<p>The plan, by a shell.</p>')
  expect((await claimP($, 'c1')).startsWith(OWES_CHECK_P)).toBe(true)
})
test("PUB P18: p ATE's own status block rewritten after the page's passing check refuses no claim", async ($, on) => {
  const w = await pageWorldP($, on, true)
  w.files[PAGE_P] = String(w.files[PAGE_P]).replace(/<!-- ate-status -->[\s\S]*<!-- \/ate-status -->/, '<!-- ate-status -->\n<p>Another block.</p>\n<!-- /ate-status -->')
  expect((await claimP($, 'c1')).startsWith(TAKEN_P)).toBe(true)
})
// The controller's addition (the security review of `be4c0c2`): the page's hash is read as the add-on's own files are
// (`readOwn`, L-125, L-126), so a page that lands through a link outside the root is not read, and the claim is refused.
test('PUB P18: p a page placed through a link outside the root, then a passing check: the claim is refused, the page not read', async ($, on) => {
  const w = await pageWorldP($, on, false)
  w.ctl.links[PAGE_P] = 'D:\\elsewhere\\other.html'
  const content = String(w.files[PAGE_P]).replace('<p>The plan.</p>', '<p>The plan, again.</p>')
  w.files[PAGE_P] = content
  await $.tool.call({ tool: 'Write', tool_use_id: 'w-1', file_path: PAGE_P, content } as never)
  await checkP($, 'd1')
  // The check's mark is refused with the read (`pageChecked` notes it), so the claim owes the check, and is never taken.
  expect([(await claimP($, 'c1')).startsWith(OWES_CHECK_P), loopB(w).pageMark?.checked]).toEqual([true, false])
})

// Fix turn A's item 3, the rest (DECISIONS 815 (C), 818 (B) (1)): the refresh's wait kick after the compaction.
const sentP = (w: ReturnType<typeof world>) => [...w.seen.skills, ...w.seen.submits]
const REFRESH_P = "⏳ HANDS OFF STOP — context refresh (ATE's budget)"
const overP = (w: ReturnType<typeof world>) => {
  w.store.set(`loop:${ROOT}`, JSON.stringify({ ...loopB(w), budget: 120_000 }))
  w.ctl.contextTokens = 121_000
}
const minuteP = async (w: ReturnType<typeof world>) => {
  await w.clock.advance(70_000)
  await w.clock.settle()
}
// 815 (C)'s first weak point: in the footer's minute of the QA sign-off answered at the run's end, a compaction skipped,
// or refused, sends no kick, and the minute completes the run with its line. Skipped, the wait kick's re-check skips it
// (`held-start`). Refused: the kit's engine hands a throwing compaction hook on in its own words, which `compactRetried`
// reads as a refusal a try follows, so its route is the retry due (`compact-retry`), with no kick, and the minute's go
// completes the run before that try.
const FOOTER_P: [string, (w: ReturnType<typeof world>) => void, string][] = [
  ['skipped', w => { w.ctl.compactSkip = 'nothing to compact' }, 'held-start'],
  ['refused', w => { w.ctl.compactError = 'the engine refused the compaction' }, 'compact-retry'],
]
for (const [how, compaction, route_] of FOOTER_P) {
  test(`PUB P18: p past the budget in the footer's minute of the QA sign-off, the compaction ${how}: no kick, then the minute completes the run with its line`, async ($, on) => {
    const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
    await armA($, w)
    await raiseA($, { kind: 'qa', text: 'look at the page' })
    await endsA($, w, 'Phase 0 done.\n🟡 COMPACTION STOP')
    await claimP($, 'n1')
    await endsA($, w, "Phase 1 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 1")
    await callAA($, { action: 'answer', id: 'BL-1', value: 'done', words: 'I ran both QA steps. Done.' })
    overP(w)
    compaction(w)
    const before = sentP(w).length
    await endsA($, w, `Thanks for the sign-off.\n${REFRESH_P}`)
    const refreshed = sentP(w).slice(before)
    const result = String(linesA(w, 'compact').at(-1)?.result ?? '').split(':')[0]
    const skipped = linesA(w, 'rekick-skipped').at(-1)?.why
    await minuteP(w)
    const later = sentP(w).slice(before + refreshed.length)
    const route = skipped ?? (linesA(w, 'compact-retry').length === 1 ? 'compact-retry' : undefined)
    expect([result, refreshed.length, route, later.length, later.at(-1)?.includes('🟢 COMPLETION STOP'), loopB(w).baseline])
      .toEqual([how, 0, route_, 1, true, 'COMPLETE'])
  })
}
// `waitRekick`'s `heldAway`: a `/resume` away that lands during the refresh's compaction holds the wait's kick for the
// run's own conversation (one `away-step-held` line, no kick, no `rekick-skipped`), and its return sends it.
test('PUB P18: p a refresh while the run waits on BL-1, a /resume away during the compaction: the wait kick is held for the run, and sent at its return', async ($, on) => {
  const w = world(on, filesB([block(0, 'none', 'none')]))
  await armA($, w)
  await endsA($, w, 'Which region, us or eu?\n🔵 HANDOFF STOP')
  overP(w)
  const [before, skips] = [sentP(w).length, linesA(w, 'rekick-skipped').length]
  let release = () => {}
  w.ctl.compactGate = new Promise<void>(resolve => { release = resolve })
  await $.turn.complete(turn(`Nothing else to do without the region.\n${REFRESH_P}`))
  await w.clock.advance(1000)
  const gated = w.ctl.compactHeld
  await $.session.end({ reason: 'resume', sessionId: 'sess-1', resume: { id: 'sess-2' } })
  w.ctl.session = 'sess-2'
  w.ctl.compactGate = null
  release()
  await w.clock.advance(1000)
  await w.clock.settle()
  const away = [gated, sentP(w).length - before, linesA(w, 'away-step-held').map(l => [l.step, l.inView]), linesA(w, 'rekick-skipped').slice(skips).map(l => l.why)]
  w.ctl.session = 'sess-1'
  await minuteP(w)
  const back = [linesA(w, 'away-step-sent').map(l => l.step), sentP(w).slice(before).filter(text => text.includes('waits on the operator for BL-1')).length]
  expect([away, back]).toEqual([[true, 0, [['compact', 'sess-2']], []], [['compact'], 1]])
})
