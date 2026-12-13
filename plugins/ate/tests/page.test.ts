// Phase 17, slice B (DECISIONS 550, 555; the code map's Q3, sections 3.2 and 3.4): the plan page's status block, as
// `hooks/page.ts` renders it from the run's record, and the rewrite of the text between the page's two markers. Both
// are pure: nothing calls them yet (slice F wires them into the record's write), so these tests call them directly.
import { describe, expect, test } from 'claude-code/testing'
import type { ItemState, PhaseRecord, PhaseStatus, RunRecord } from '../hooks/loop'
import { pageStatus, rewriteStatus, STATUS_CLOSE, STATUS_OPEN } from '../hooks/page'

describe("PUB P17 B: the plan page's status block", () => {
  // A phase of the record, its other fields as a fresh record has them.
  const phaseB = (n: number, title: string, status: PhaseStatus, extra: Partial<PhaseRecord> = {}): PhaseRecord => ({
    n, title, status, attempts: status === 'pending' ? 0 : 1, fails: 0, needs: null, snapshot: null, brief: null, verdicts: [],
    startedAt: null, doneAt: null, ...extra,
  })
  const recordB = (phases: PhaseRecord[]): RunRecord => ({ schema: 1, name: 'ADD', plan: 'TODO_ADD.md', ledger: 'todo-ops/ADD/LEDGER.md', epoch: 1, phases })
  const AT = '2026-11-26T10:05:00.000Z'
  // Each row of the block's table: the phase's number, its title, its mark's class and word, and its note.
  const ROW = /<tr><th scope="row"><span class="tbl-id">Phase (\d+)<\/span>(.*?)<\/th><td><span class="mark (mark-[a-z]+)">([^<]*)<\/span><\/td><td>(.*?)<\/td><\/tr>/g
  const rowsB = (block: string) => [...block.matchAll(ROW)].map(found => found.slice(1, 6))
  const summaryB = (block: string) => /<p class="txt">(.*?)<\/p>/.exec(block)?.[1] ?? null

  test('PUB P17: B the status block marks each phase by its status: to come, in hand, done, waits for you, stopped, failed', async () => {
    const block = 'Phase 3: The page\n- Slice type: vertical: the page\n- Expected duration: about 2 hours\n- Runner tier: ate:opus-high'
    const record = recordB([
      phaseB(0, 'Prerequisites', 'done'),
      phaseB(1, 'The adder', 'blocked', { attempts: 5, reason: 'five FAILs since the last clear' }),
      phaseB(2, 'The tests', 'parked', { parkedOn: ['P0.1', 'BL-2'] }),
      phaseB(3, 'The page', 'in-progress', { attempts: 2, startedAt: '2026-11-26T09:20:00.000Z', snapshot: { block, print: 'p', at: '2026-11-26T09:20:00.000Z' } }),
      phaseB(4, 'The retry', 'failed', { attempts: 1, reason: 'the checker found no test' }),
      phaseB(5, 'The docs', 'pending'),
    ])
    const out = pageStatus(record, AT, [])
    expect(rowsB(out)).toEqual([
      ['0', 'Prerequisites', 'mark-done', 'Done', 'passed'],
      ['1', 'The adder', 'mark-risk', 'Stopped', 'stopped: five FAILs since the last clear'],
      ['2', 'The tests', 'mark-you', 'Waits for you', 'waits on your answer to P0.1, BL-2'],
      ['3', 'The page', 'mark-hand', 'In hand', 'attempt 2 · started <span class="date">26 Nov 09:20 UTC</span> · expected: about 2 hours'],
      ['4', 'The retry', 'mark-risk', 'Failed', 'runs again: the checker found no test'],
      ['5', 'The docs', 'mark-next', 'To come', ''],
    ])
    expect(summaryB(out)).toBe('As of <span class="date">26 Nov 10:05 UTC</span>: 1 of 6 phases done. Phase 3 is in hand. Phase 2 waits for you. Phase 1 is stopped.')
    // Every phase done: complete, or waiting on the operator's open items (a choice never holds it).
    const done = recordB([phaseB(0, 'Prerequisites', 'done'), phaseB(1, 'The adder', 'done', { attempts: 3 })])
    expect(rowsB(pageStatus(done, AT, [])).map(row => [row[2], row[4]])).toEqual([['mark-done', 'passed'], ['mark-done', 'passed on attempt 3']])
    expect(summaryB(pageStatus(done, AT, []))).toBe('As of <span class="date">26 Nov 10:05 UTC</span>: Every phase is done.')
    const items: ItemState[] = [{ id: 'BL-1', kind: 'qa', status: 'open' }, { id: 'BL-2', kind: 'choice', status: 'open' }]
    expect(summaryB(pageStatus(done, AT, items))).toBe('As of <span class="date">26 Nov 10:05 UTC</span>: Every phase is done; the run waits on your open items: BL-1.')
  })

  test("PUB P17: B the status block escapes the record's text, so a title or a reason cannot add markup to the page", async () => {
    const record = recordB([
      phaseB(0, 'Prerequisites', 'done'),
      phaseB(1, '<b>A & B</b>', 'blocked', { reason: 'the "check" <script>x</script>' }),
    ])
    const out = pageStatus(record, AT, [])
    expect(rowsB(out)[1]).toEqual(['1', '&lt;b&gt;A &amp; B&lt;/b&gt;', 'mark-risk', 'Stopped', 'stopped: the &quot;check&quot; &lt;script&gt;x&lt;/script&gt;'])
    expect([out.includes('<script'), out.includes('<b>'), out.includes(STATUS_OPEN), out.includes(STATUS_CLOSE)]).toEqual([false, false, false, false])
  })

  // A page as the template has it: text before, the two markers with the block between, text after; CRLF line ends.
  const pageB = (inner: string) => ['<title>Plan</title>', '<div class="page">', `  ${STATUS_OPEN}`, inner, `  ${STATUS_CLOSE}`, '  <p>after · ✓</p>', '</div>', ''].join('\r\n')

  test('PUB P17: B a page with a status marker missing is not written, and the reason names the missing marker', async () => {
    const page = pageB('<p class="txt">old</p>')
    const noOpen = page.replace(STATUS_OPEN, '')
    const noClose = page.replace(STATUS_CLOSE, '')
    const neither = noOpen.replace(STATUS_CLOSE, '')
    const outs = [noOpen, noClose, neither].map(each => rewriteStatus(each, '<p class="txt">new</p>'))
    expect(outs.map(out => [out.page, 'reason' in out ? out.reason : null])).toEqual([[null, 'markers-missing'], [null, 'markers-missing'], [null, 'markers-missing']])
    const texts = outs.map(out => ('text' in out ? out.text : ''))
    expect([texts[0]?.includes(STATUS_OPEN), texts[0]?.includes(STATUS_CLOSE), texts[1]?.includes(STATUS_CLOSE), texts[1]?.includes(STATUS_OPEN), texts[2]?.includes(STATUS_OPEN), texts[2]?.includes(STATUS_CLOSE)])
      .toEqual([true, false, true, false, true, true])
  })

  test('PUB P17: B a page with a status marker doubled, or the two out of order, is not written, and the reason says so', async () => {
    const page = pageB('<p class="txt">old</p>')
    const twoOpens = page.replace(STATUS_OPEN, `${STATUS_OPEN}\r\n${STATUS_OPEN}`)
    const twoCloses = page.replace(STATUS_CLOSE, `${STATUS_CLOSE}${STATUS_CLOSE}`)
    const swapped = page.replace(STATUS_OPEN, 'OPEN').replace(STATUS_CLOSE, STATUS_OPEN).replace('OPEN', STATUS_CLOSE)
    const outs = [twoOpens, twoCloses, swapped].map(each => rewriteStatus(each, '<p class="txt">new</p>'))
    expect(outs.map(out => [out.page, 'reason' in out ? out.reason : null])).toEqual([[null, 'markers-doubled'], [null, 'markers-doubled'], [null, 'markers-out-of-order']])
    expect(outs.map(out => ('text' in out ? out.text.length > 0 : false))).toEqual([true, true, true])
  })

  test('PUB P17: B the rewrite changes only the text between the two markers, byte for byte, and says whether it changed', async () => {
    const page = pageB('<p class="txt">old</p>\r\n<p>two</p>')
    const block = '<p class="txt">new</p>\n<p>lines</p>'
    const out = rewriteStatus(page, block)
    if (out.page === null) throw new Error(`refused: ${'text' in out ? out.text : ''}`)
    const head = page.slice(0, page.indexOf(STATUS_OPEN) + STATUS_OPEN.length)
    const tail = page.slice(page.indexOf(STATUS_CLOSE))
    expect([out.page.startsWith(head), out.page.endsWith(tail), out.changed]).toEqual([true, true, true])
    // Between the markers: the block alone, on its own lines, in the page's own line ends, the closing marker's indent kept.
    expect(out.page.slice(head.length, out.page.length - tail.length)).toBe('\r\n<p class="txt">new</p>\r\n<p>lines</p>\r\n  ')
    // The same block again changes nothing; another block changes the inside alone.
    const again = rewriteStatus(out.page, block)
    expect([again.page === out.page, 'changed' in again ? again.changed : null]).toEqual([true, false])
    const other = rewriteStatus(out.page, '<p class="txt">other</p>')
    if (other.page === null) throw new Error('refused')
    expect([other.page.startsWith(head), other.page.endsWith(tail), other.page.slice(head.length, other.page.length - tail.length)])
      .toEqual([true, true, '\r\n<p class="txt">other</p>\r\n  '])
  })
})
