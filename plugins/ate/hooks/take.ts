// The ballot after a take (Phase 17 slice F2; code map §2.5, point 2). The store has no compare-and-set, so two sessions
// that both see a lapsed run both write their take, and the later write wins. Each then waits a short random time, reads
// the run again, and goes on only where the take it wrote still stands: the start pop-up's ballot (`popupTick`) is the
// same three steps. Pure: slice F's `takeOver` calls it after its write and before its kick, and logs a loss by its event.
// Its rules: the take written (its owner and its mark) read again unchanged goes on; another owner or another mark loses;
// a run read again as nothing, or with no owner or no mark, loses, and so does a take written with none: nothing goes
// on by default. The wait is `popupTick`'s own, 250 ms plus up to 500 ms more by the draw, so both ballots share it.

// The take a session wrote: its session id as the run's `owner`, and its process's mark.
interface Take { owner: string; mark: string }

// The run as read again after the wait (the stored loop, or nothing where none is stored).
interface Seen { owner?: string | null; mark?: string | null }

// Why a take was lost: no run read again; no owner or no mark in it; or another's owner or mark.
type LostWhy = 'no-run' | 'no-owner' | 'no-lease' | 'another-owner' | 'another-mark'

// The ballot's answer: go on (kick), or the take lost (the band drawn only), with the line slice F logs for it.
type Ballot = { goes: true } | { goes: false; event: typeof TAKE_LOST; why: LostWhy }

// The event a lost take logs.
const TAKE_LOST = 'take-lost'

// `popupTick`'s wait: at least this many ms, and up to this many more by the draw.
const BALLOT_WAIT_MS = 250
const BALLOT_SPREAD_MS = 500

const lost = (why: LostWhy): Ballot => ({ goes: false, event: TAKE_LOST, why })

// Whether the take this session wrote still stands in the run read again after the wait.
export function takeBallot(take: Take, seen: Seen | null | undefined): Ballot {
  if (seen === null || seen === undefined) return lost('no-run')
  const owner = seen.owner ?? ''
  const mark = seen.mark ?? ''
  // A take written with no owner or no mark is lost here too: the run read again holds the same empties, or another's.
  if (owner === '') return lost('no-owner')
  if (mark === '') return lost('no-lease')
  if (owner !== take.owner) return lost('another-owner')
  if (mark !== take.mark) return lost('another-mark')
  return { goes: true }
}

// The ballot's wait in whole ms for a draw (`Math.random()`'s, in [0, 1)): `popupTick`'s 250 plus up to 500 more. A draw
// outside [0, 1), or no number, is held to it, so the wait never leaves 250 to 749.
export function ballotWait(draw: number): number {
  const share = Number.isFinite(draw) ? Math.min(Math.max(draw, 0), 1) : 0
  return BALLOT_WAIT_MS + Math.min(Math.floor(share * BALLOT_SPREAD_MS), BALLOT_SPREAD_MS - 1)
}
