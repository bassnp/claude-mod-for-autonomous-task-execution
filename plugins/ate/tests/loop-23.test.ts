// Phase 18, fix turn F (DECISIONS 486, 830): the review's remaining fixes (`evidence/phase-18-review.md`), each by its
// lens id: C-3-5, one events file per window; the off mark's failed read at a session's start (830 (C)).
import { expect } from 'claude-code/testing'
import type { On } from 'claude-code'
import type { Engine } from 'claude-code/testing'
import { test, world, filesB, block, armA, setAA, heldQ, slash, ateA, debugAA, START, ROOT } from './kit'

// ---- C-3-5: two windows on one project never lose a line of the event log ----

// The world's `on`, with a read of `gate.path` answered at once but handed back only at `release`: the reader holds the
// text it read while another window writes, as a window waiting between its read and its write does (the host offers
// no append, so each line is a read of the whole file and a write of it). `hold(path)` arms the next such read.
const windowsF = (on: On) => {
  const raw = on as unknown as (...args: unknown[]) => unknown
  const gate = { path: '', held: false, released: Promise.resolve(), release: () => undefined as void }
  const wrapped = ((event: string, ...rest: unknown[]) => {
    if (event !== 'fs.read') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) => {
      const result = handler(...args)
      if (gate.held || slash(String((args[1] as { path: string }).path)) !== gate.path) return result
      gate.held = true
      return gate.released.then(() => result)
    })
  }) as unknown as On
  const hold = (path: string) => {
    gate.path = path
    gate.held = false
    gate.released = new Promise<void>(done => { gate.release = done })
  }
  return { on: wrapped, gate, hold }
}
const eventFilesF = (files: Record<string, string>) => Object.keys(files).filter(path => /\/ate\.events[^/]*\.jsonl$/.test(path))
const linesF = (files: Record<string, string>) =>
  eventFilesF(files).flatMap(path => (files[path] ?? '').split('\n').filter(line => line !== '').map(line => JSON.parse(line) as Record<string, unknown>))
// One line the add-on logs: a Skill-tool start of the planning skill while a run goes here, refused.
const actF = ($: Engine) => $.tool.call({ tool: 'Skill', tool_use_id: 'sk1', skill: 'ate-plan' } as never)
// The events file the add-on wrote a line to in `act`: the one whose text changed.
const writtenF = async (w: ReturnType<typeof world>, act: () => Promise<unknown>) => {
  const before = Object.fromEntries(eventFilesF(w.files).map(path => [path, w.files[path]]))
  await act()
  return eventFilesF(w.files).filter(path => w.files[path] !== before[path])
}

test("PUB P18: f two windows on one project log 100 lines each and all 200 are kept: each window writes an events file of its own, so the other window's line written between a read and a write is never lost", async ($, on) => {
  const race = windowsF(on)
  const w = world(race.on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  // Window B's file is the one the add-on writes under B's session; window A's the one it writes under A's.
  // (B's line: a setting B changes through ATE's tool, a line whichever session holds the run.)
  w.ctl.session = 'sess-2'
  const bFiles = await writtenF(w, () => setAA($, 'max_restarts', '21'))
  w.ctl.session = 'sess-1'
  const aFiles = await writtenF(w, () => actF($))
  const [a, b] = [aFiles[0] ?? '', bFiles[0] ?? '']
  const event = String(linesF({ [a]: w.files[a] ?? '' }).at(-1)?.event)
  const start = linesF(w.files).filter(line => line.event === event).length
  // 99 rounds more, each window's 100th line in the last: A reads its file, B writes its own line meanwhile (as B's add-on
  // does: B's file read whole and written whole with the line at its end), then A writes.
  let held = 0
  for (let n = 1; n < 100; n++) {
    race.hold(a)
    const act = actF($)
    if (await heldQ(race.gate)) held += 1
    w.files[b] = `${w.files[b] ?? ''}${JSON.stringify({ at: new Date(0).toISOString(), event: 'window-b', n })}\n`
    race.gate.release()
    await act
    race.hold('')
  }
  const lines = linesF(w.files)
  const bLine = linesF({ [b]: w.files[b] ?? '' }).find(line => line.event !== 'window-b' && line.event !== event)
  // Kept: each window's naming line, A's 99 and B's 99, across every window's file.
  expect([aFiles.length, bFiles.length, a !== b, start, held, bLine === undefined, lines.filter(line => line.event === event || line.event === 'window-b').length + (bLine === undefined ? 0 : 1)]).toEqual(
    [1, 1, true, 1, 99, false, 200])
})

// ---- 830 (C): a session's start whose read of the off mark fails is on (ATE's guards stay on, fail closed), and says so ----

test("PUB P18: f a session's start whose read of the off mark fails is on, as with no mark, logs off-unread with why, and tells the session the mark could not be read", async ($, on) => {
  // The world's `fs.exists`, but the off mark's read fails (the host takes one handler per event).
  const raw = on as unknown as (...args: unknown[]) => unknown
  const failing = ((event: string, ...rest: unknown[]) => {
    if (event !== 'fs.exists') return raw(event, ...rest)
    const handler = rest[rest.length - 1] as (...args: unknown[]) => unknown
    return raw(event, ...rest.slice(0, -1), (...args: unknown[]) =>
      slash(String((args[1] as { path: string }).path)).endsWith('/.ate/off') ? Promise.reject(new Error('EACCES: permission denied')) : handler(...args))
  }) as unknown as On
  const debug = debugAA(on)
  const w = world(failing, { [`${ROOT}/README.md`]: 'readme\n', [`${ROOT}/.ate/off`]: 'ATE is off in this project, since /ate setup undo; /ate setup sets it up again.\n' })
  await $.session.start(START)
  const status = String((await ateA($, 'status')).text)
  const unread = debug.filter(line => line.includes('"event":"off-unread"'))
  // The why is the failed read's own error as the host hands it on; the toast names it too.
  const why = /"why":"([^"]+)"/.exec(unread[0] ?? '')?.[1] ?? ''
  expect([
    status.includes('ATE is off in this project'), unread.length, why !== '',
    w.seen.toasts.filter(text => text.includes(`the off mark .ate/off could not be read (${why})`) && text.includes('ATE is on in this session')).length,
  ]).toEqual([false, 1, true, 1])
})
