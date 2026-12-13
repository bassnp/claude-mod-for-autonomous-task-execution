// Phase 17, slice F2 (code map §2.5, point 2): the ballot after a take, as `hooks/take.ts` rules it. Two sessions that
// both see a lapsed run both write a take; each then waits a short random time, reads the run again, and goes on only
// where its own take still stands, as the start pop-up's ballot does (`popupTick`). The module is pure: nothing calls it
// yet (slice F calls it from `takeOver`, after its write and before its kick), so these tests call it directly.
import { describe, expect, test } from 'claude-code/testing'
import { ballotWait, takeBallot } from '../hooks/take'

describe('PUB P17 F2: the ballot after a take', () => {
  const TAKE = { owner: 's-1', mark: 'mk1-ab' }
  const RUN = { armed: true, halted: null, owner: 's-1', mark: 'mk1-ab', beat: 1000, epoch: 3 }

  test('PUB P17: F2 ours still standing goes on', () => {
    expect(takeBallot(TAKE, RUN)).toEqual({ goes: true })
    // Only the owner and the mark judge it: a beat, an epoch or a halt written since are the kick's own check to judge.
    const later = { ...RUN, beat: 99_000, epoch: 4, halted: 'a halt' }
    expect(takeBallot(TAKE, later)).toEqual({ goes: true })
    expect(takeBallot(TAKE, { owner: 's-1', mark: 'mk1-ab' })).toEqual({ goes: true })
  })

  test('PUB P17: F2 another owner or another mark loses the take, logged as take-lost', () => {
    expect(takeBallot(TAKE, { ...RUN, owner: 's-2' })).toEqual({ goes: false, event: 'take-lost', why: 'another-owner' })
    expect(takeBallot(TAKE, { ...RUN, mark: 'mk2-cd' })).toEqual({ goes: false, event: 'take-lost', why: 'another-mark' })
    // Another session of the same id in another process (a second window on one conversation): its mark tells them apart.
    expect(takeBallot(TAKE, { ...RUN, owner: 's-1', mark: 'mk2-cd' }).goes).toBe(false)
    expect(takeBallot(TAKE, { ...RUN, owner: 's-2', mark: 'mk2-cd' }).goes).toBe(false)
  })

  test('PUB P17: F2 a state read again with no run, no owner or no lease loses, never goes on by default', () => {
    const lost = (why: string) => ({ goes: false, event: 'take-lost', why })
    expect(takeBallot(TAKE, null)).toEqual(lost('no-run'))
    expect(takeBallot(TAKE, undefined)).toEqual(lost('no-run'))
    for (const owner of [undefined, null, '']) expect(takeBallot(TAKE, { ...RUN, owner })).toEqual(lost('no-owner'))
    for (const mark of [undefined, null, '']) expect(takeBallot(TAKE, { ...RUN, mark })).toEqual(lost('no-lease'))
    // A take written with no owner or no mark stands for no session, even where the run read again holds the same.
    expect(takeBallot({ owner: '', mark: 'mk1-ab' }, { ...RUN, owner: '' })).toEqual(lost('no-owner'))
    expect(takeBallot({ owner: '', mark: 'mk1-ab' }, { ...RUN, owner: undefined })).toEqual(lost('no-owner'))
    expect(takeBallot({ owner: 's-1', mark: '' }, { ...RUN, mark: '' })).toEqual(lost('no-lease'))
    expect(takeBallot({ owner: 's-1', mark: '' }, { ...RUN, mark: null })).toEqual(lost('no-lease'))
  })

  test("PUB P17: F2 the ballot's wait stays within the pop-up's bounds for every draw", () => {
    // `popupTick`'s own wait: 250 ms plus up to 500 ms more, by `Math.random()`'s draw in [0, 1).
    for (let step = 0; step < 1000; step += 1) {
      const draw = step / 1000
      expect(ballotWait(draw)).toBe(250 + Math.floor(draw * 500))
    }
    expect(ballotWait(0)).toBe(250)
    expect(ballotWait(0.999_999_9)).toBe(749)
    // A draw outside [0, 1) never leaves the bounds: the wait is a whole number of ms from 250 to 749.
    for (const draw of [1, 1.5, 7, -0.25, -3, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      const wait = ballotWait(draw)
      expect([Number.isInteger(wait), wait >= 250, wait <= 749]).toEqual([true, true, true])
    }
    expect(ballotWait(1)).toBe(749)
    expect(ballotWait(-1)).toBe(250)
  })
})
