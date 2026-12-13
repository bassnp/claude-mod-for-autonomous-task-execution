// Phase 17, fix turn T (DECISIONS 762 (A), 773 (3)): the claim gate and setup read git's path lists so no name is ever
// quoted, each named from the project's root; a plan page's publish waits on a look at its final file; a paused run's
// resume waits on the operator's reply after the plan last changed. Real git, and each name staged as given, are
// `host/git-names.test.mjs`'s (a kit file imports only the kit and claude-code).
import { expect } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'
import { test, world, ROOT, START, RUN_DIR, filesA, filesB, block, armA, ateA, endsA, callAA, linesA, loopB } from './kit'
import { dirtyPaths, setupRefusals } from '../hooks/setup'
import { compactRetried } from '../hooks/loop'

// ---- 1. The claim gate's quoted paths (DECISIONS 762 (A)) ----

// A path as git prints it in a line at its default `core.quotePath` (true): plain where every byte is printable ASCII (a
// space and an apostrophe stay plain), else in double quotes with each byte past ASCII in octal and `"` and `\` escaped
// (validator 77's `gitdemo.txt`: `"caf\303\251/src/a.mjs"`, `src/my notes.md`, `"src/r\303\251sum\303\251.md"`).
const quotedT = (path: string) => {
  const bytes = [...new TextEncoder().encode(path)]
  if (bytes.every(byte => byte >= 0x20 && byte < 0x7f && byte !== 0x22 && byte !== 0x5c)) return path
  return `"${bytes.map(byte => (byte >= 0x7f || byte < 0x20 ? `\\${byte.toString(8).padStart(3, '0')}` : byte === 0x22 || byte === 0x5c ? `\\${String.fromCharCode(byte)}` : String.fromCharCode(byte))).join('')}"`
}
const byBytesT = (a: string, b: string) => {
  const [x, y] = [new TextEncoder().encode(a), new TextEncoder().encode(b)]
  for (let k = 0; k < Math.min(x.length, y.length); k += 1) if (x[k] !== y[k]) return (x[k] ?? 0) - (y[k] ?? 0)
  return x.length - y.length
}
// A repository in the kit's git, answering each read as real git does: `top` its top; `sub` the project's root below it
// ('' at the top); `tracked` the project's tracked changes (changed or deleted), from the root; `untracked` its new files,
// from the root; `outside` tracked changes outside the root, from the top. The base's reads (`784a023`) are git's lines,
// named from the top for `diff` and quoted; the NUL-separated reads name from the root and leave the outside out.
type RepoT = { top: string; sub: string; tracked: string[]; untracked: string[]; outside?: string[] }
const gitT = (w: ReturnType<typeof world>, repo: RepoT) => {
  const fromTop = [...(repo.outside ?? []), ...repo.tracked.map(path => (repo.sub === '' ? path : `${repo.sub}/${path}`))].sort(byBytesT)
  const lines = (paths: string[]) => paths.map(path => `${quotedT(path)}\n`).join('')
  const nul = (paths: string[]) => paths.map(path => `${path}\0`).join('')
  w.ctl.git = {
    'rev-parse --show-toplevel': { stdout: `${repo.top}\n` }, 'rev-parse --verify HEAD': { stdout: `${'0a1b2c3d'.repeat(5)}\n` },
    'config user.name': { stdout: 'The Operator\n' }, 'config user.email': { stdout: 'the-operators-address\n' },
    'diff --quiet --ignore-submodules=none HEAD --': { exitCode: fromTop.length > 0 ? 1 : 0 },
    'diff --name-only HEAD --': { stdout: lines(fromTop) },
    'ls-files --others --exclude-standard': { stdout: lines([...repo.untracked].sort(byBytesT)) },
    'diff --name-only -z --no-renames --relative --ignore-submodules=none HEAD --': { stdout: nul([...repo.tracked].sort(byBytesT)) },
    'ls-files -z --others --exclude-standard': { stdout: nul([...repo.untracked].sort(byBytesT)) },
  }
}
// The project's root a folder `café dir` below its repository's top, and the kit's run moved there.
const CAFE_T = 'C:/work/café dir'
const moved = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([path, text]) => [path.startsWith(`${ROOT}/`) ? `${CAFE_T}${path.slice(ROOT.length)}` : path, text]))
const LAYOUTS_T = {
  below: { label: "the project's root a folder café dir below its repository's top", root: CAFE_T, top: 'C:/work', sub: 'café dir' },
  top: { label: "the project's root at its repository's top", root: ROOT, top: ROOT, sub: '' },
} as const
type LayoutT = (typeof LAYOUTS_T)[keyof typeof LAYOUTS_T]
const runT = async ($: Engine, on: Parameters<typeof world>[0], layout: LayoutT, phases = 2) => {
  const w = world(on, moved2(filesB(Array.from({ length: phases }, (_, n) => block(n, 'none', 'none'))), layout))
  w.ctl.root = layout.root
  w.ctl.cwd = layout.root
  await $.session.start({ ...START, cwd: layout.root })
  await ateA($, 'arm todo-ops/RUN/LEDGER.md')
  await w.clock.settle()
  return w
}
const moved2 = (files: Record<string, string>, layout: LayoutT) => (layout.root === ROOT ? files : moved(files))
const eventsT = (w: ReturnType<typeof world>, layout: LayoutT, name: string) =>
  (w.files[`${layout.root}/ate.events.sess-1.jsonl`] ?? '').split('\n').filter(line => line !== '').map(line => JSON.parse(line) as Record<string, unknown>).filter(line => line.event === name)
// ATE's own writes in the project, as a run makes them: the ledger, the page and the decisions changed; the backlog, a
// checker's report, the events file, `.ate/`, the local settings file and setup's backup new.
const OWN_TRACKED_T = ['todo-ops/RUN/DECISIONS.md', 'todo-ops/RUN/LEDGER.md', 'todo-ops/RUN/plan.html']
const OWN_NEW_T = ['.ate/run/RUN.json', '.claude/settings.local.json', '.pre-ate-archive/x/MANIFEST.json', 'ate.events.jsonl', 'todo-ops/RUN/BACKLOG.md', 'todo-ops/RUN/evidence/phase-0.checker-1.md']
const claimT = async ($: Engine, id: string) =>
  String(((await $.tool.call({ tool: 'mcp__ate__ate_backlog', tool_use_id: id, action: 'claim' } as never)) as { result?: unknown }).result)
const TAKEN_T = 'ATE took the claim on phase 0'
const refusedT = (names: string[]) => `ATE took nothing: the phase's work is not committed (${names.join(', ')}); commit it by path, then claim again.`

for (const layout of Object.values(LAYOUTS_T)) {
  const repo = (tracked: string[], untracked: string[]): RepoT => ({ top: layout.top, sub: layout.sub, tracked: [...OWN_TRACKED_T, ...tracked], untracked: [...OWN_NEW_T, ...untracked] })

  test(`PUB P17: T ATE's own writes alone never hold a claim (${layout.label})`, async ($, on) => {
    const w = await runT($, on, layout)
    gitT(w, repo([], []))
    const said = await claimT($, 'q1')
    expect([said.startsWith(TAKEN_T) ? TAKEN_T : said, eventsT(w, layout, 'claim-taken').map(line => 'uncommitted' in line)]).toEqual([TAKEN_T, [false]])
  })

  test(`PUB P17: T a change ATE did not write is refused once, named from the root as git stages it, unquoted (${layout.label})`, async ($, on) => {
    const w = await runT($, on, layout)
    gitT(w, repo(["src/l'été résumé.md"], ['src/nouveau fichier é.md']))
    const first = await claimT($, 'q1')
    const second = await claimT($, 'q2')
    expect([first, second.startsWith(TAKEN_T), eventsT(w, layout, 'claim-taken').map(line => line.uncommitted)])
      .toEqual([refusedT(["src/l'été résumé.md", 'src/nouveau fichier é.md']), true, [["src/l'été résumé.md", 'src/nouveau fichier é.md']]])
  })

  test(`PUB P17: T a renamed file and a deleted file are named so too (${layout.label})`, async ($, on) => {
    const w = await runT($, on, layout)
    // `src/old name.mjs` moved to `src/new namé.mjs`, and `src/gone é.mjs` deleted, neither staged: git lists the two
    // tracked paths as deleted and the new one as untracked.
    gitT(w, repo(['src/gone é.mjs', 'src/old name.mjs'], ['src/new namé.mjs']))
    expect(await claimT($, 'q1')).toBe(refusedT(['src/gone é.mjs', 'src/old name.mjs', 'src/new namé.mjs']))
  })
}

// The rule for a change outside the root: it is not this project's. git names the project's changes from its root and
// leaves the rest out, so a change elsewhere in the repository neither holds a claim nor is named in one.
test("PUB P17: T a change in the repository outside the project's root is not this project's: it never holds a claim and is never named", async ($, on) => {
  const layout = LAYOUTS_T.below
  const w = await runT($, on, layout, 3)
  const outside = { top: layout.top, sub: layout.sub, untracked: OWN_NEW_T, outside: ['elsewhere/x.md'] }
  gitT(w, { ...outside, tracked: OWN_TRACKED_T })
  const alone = await claimT($, 'q1')
  await endsA($, w, "Phase 0 done.\n⏳ HANDS OFF STOP — awaiting ATE's pass of phase 0")
  // The next phase's claim, the project's own change beside the outside one: the project's change alone is named.
  gitT(w, { ...outside, tracked: [...OWN_TRACKED_T, 'src/a.mjs'] })
  const both = await claimT($, 'q2')
  expect([alone.startsWith(TAKEN_T) ? TAKEN_T : alone, both]).toEqual([TAKEN_T, refusedT(['src/a.mjs'])])
})

// The class: setup's dirty check reads git as the claim gate does.
test("PUB P17: T setup's dirty check names a change from the root as git stages it, unquoted, and ATE's own install changes in a folder below the top never count", async ($, on) => {
  const layout = LAYOUTS_T.below
  const w = world(on, { [`${CAFE_T}/README.md`]: 'readme\n' })
  w.ctl.root = CAFE_T
  w.ctl.cwd = CAFE_T
  w.ctl.repo = { root: 'C:/work', remote: null, internal: false }
  const own = { top: layout.top, sub: layout.sub, tracked: ['.claude/settings.local.json'], untracked: ['.ate/run/RUN.json', 'ate.events.jsonl'] }
  gitT(w, { ...own, tracked: [...own.tracked, "src/l'été résumé.md"], untracked: [...own.untracked, 'src/nouveau fichier é.md'] })
  await $.session.start({ ...START, cwd: CAFE_T })
  const dirty = String((await ateA($, 'setup')).text)
  // The two committed: ATE's own install changes alone stand.
  gitT(w, own)
  const after = String((await ateA($, 'setup')).text)
  expect([dirty.includes("the tree has changes you have not committed: src/l'été résumé.md, src/nouveau fichier é.md; commit or stash them"),
    after.includes('the tree has changes you have not committed')]).toEqual([true, false])
})

// Validator 90's finding D: setup's retry after a failed commit drops the paths of its own clean (`pending`) from the
// dirty tree, read as git's `-z` list gives them: a nested rule file in a folder with non-ASCII letters among them.
test("PUB P17: T setup's retry after a failed commit: its own changes in a folder with non-ASCII letters are pending, never dirty", () => {
  const ok = { exitCode: 0, stdout: '', stderr: '' }
  const facts = {
    armed: false, repo: true, toplevel: ok, head: ok, diff: { exitCode: 1, stdout: '', stderr: '' }, others: ok,
    names: { exitCode: 0, stdout: '.gitignore\0CLAUDE.md\0équipe/CLAUDE.md\0', stderr: '' },
    userName: { ...ok, stdout: 'The Operator\n' }, userEmail: { ...ok, stdout: 'the-operators-address\n' }, node: true,
    pending: ['CLAUDE.md', '.gitignore', 'équipe/CLAUDE.md'],
  }
  expect([dirtyPaths(facts), setupRefusals(facts), dirtyPaths({ ...facts, pending: ['CLAUDE.md', '.gitignore'] })]).toEqual([[], null, ['équipe/CLAUDE.md']])
})

// ---- 2. A plan page's publish waits on a look at its final file (DECISIONS 773 (3)) ----

const PAGE_T = `${RUN_DIR}/plan.html`
const PAGE_TEXT_T = '<html><body>\n<h1>RUN</h1>\n<!-- ate-status -->\n<p>not yet</p>\n<!-- /ate-status -->\n<p>The plan.</p>\n</body></html>\n'
const pageWorldT = (on: Parameters<typeof world>[0]) => world(on, { ...filesA(), [PAGE_T]: PAGE_TEXT_T, [`${ROOT}/notes/other.html`]: '<p>other</p>\n' })
const publishT = async ($: Engine, input: Record<string, unknown>) => {
  const out = (await $.tool.call({ tool: 'Artifact', tool_use_id: 'pub', ...input } as never)) as { result?: unknown; deny?: unknown }
  return out.deny === undefined ? `taken: ${String(out.result)}` : String(out.deny)
}
const readT = ($: Engine, input: Record<string, unknown>) => $.tool.call({ tool: 'Read', tool_use_id: 'look', ...input } as never)
const LOOK_T = 'ate: todo-ops/RUN/plan.html has no look at its final file on record'

test("PUB P17: T a plan page's publish with no look at its final file is refused, a part read is no look, and the refusal says what to do", async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const none = await publishT($, { file_path: 'todo-ops\\RUN\\plan.html', icon: 'map' })
  await readT($, { file_path: PAGE_T, offset: 1, limit: 3 })
  const part = await publishT($, { file_path: PAGE_T })
  expect([none.startsWith(LOOK_T), part.startsWith(LOOK_T), none.includes('read the whole file, in one Read or in parts that together reach every line (a Read the host cuts short at its token cap counts for the lines it shows), or have the pictures checker look at it, then publish again'),
    none.includes("ATE's own status-block write changes the file too"), linesA(w, 'publish-refused').map(line => line.path)])
    .toEqual([true, true, true, true, ['todo-ops/RUN/plan.html', 'todo-ops/RUN/plan.html']])
})

test("PUB P17: T a look at the plan page's final file, then its publish, is taken; a change after the look, or ATE's status-block write, refuses it again", async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const said: string[] = []
  await readT($, { file_path: PAGE_T })
  said.push(await publishT($, { file_path: PAGE_T, icon: 'map' }))
  w.files[PAGE_T] = String(w.files[PAGE_T]).replace('The plan.', 'The plan, fixed.')
  said.push(await publishT($, { file_path: PAGE_T, url: 'https://claude.ai/artifact/x' }))
  await readT($, { file_path: PAGE_T, offset: 1, limit: 2000 })
  said.push(await publishT($, { file_path: PAGE_T, url: 'https://claude.ai/artifact/x' }))
  // ATE's own status-block write after the look: phase 0 blocks, and the page's marks are rewritten. (A 🟡 here is refused
  // since Phase 18 fix turn T: the page's change above owes its check, as the tool's claim would be; DECISIONS 847 (D).)
  const before = String(w.files[PAGE_T])
  await endsA($, w, 'Phase 0 is stuck.\n🛑 BLOCKED STOP')
  said.push(await publishT($, { file_path: PAGE_T, url: 'https://claude.ai/artifact/x' }))
  expect([String(w.files[PAGE_T]) !== before, said.map(text => (text.startsWith('taken') ? 'taken' : text.startsWith(LOOK_T) ? 'refused' : text))])
    .toEqual([true, ['taken', 'refused', 'taken', 'refused']])
})

test("PUB P17: T a helper's whole Read counts as the look; another file's publish and a list go as before; an asset upload of the page is refused with no look and taken with one", async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const other = await publishT($, { file_path: `${ROOT}/notes/other.html` })
  const asset = await publishT($, { file_path: PAGE_T, url: 'https://claude.ai/artifact/x', asset: true })
  const list = await publishT($, { action: 'list' })
  await readT($, { file_path: PAGE_T, agentId: 'a-pictures' })
  const page = await publishT($, { file_path: PAGE_T })
  const looked = await publishT($, { file_path: PAGE_T, url: 'https://claude.ai/artifact/x', asset: true })
  expect([other, asset.startsWith(LOOK_T), list, page, looked, linesA(w, 'publish-refused').length])
    .toEqual(['taken: written', true, 'taken: written', 'taken: written', 'taken: written', 1])
})

// ---- Fix turn T3 (DECISIONS 780): the gate's four holes ----

const OTHER_T3 = `${ROOT}/notes/other.html`
const URL_T3 = 'https://claude.ai/artifact/x'
const shortT3 = (text: string) => (text.startsWith('taken') ? 'taken' : text.startsWith(LOOK_T) ? 'refused' : text)
const eachT3 = async ($: Engine, inputs: Record<string, unknown>[]) => {
  const said: string[] = []
  for (const input of inputs) said.push(shortT3(await publishT($, input)))
  return said
}

// 1.4: the page as any source of an Artifact call, whatever its action: a supporting file (a map's string or `{from}`, a
// list's `{path}`, a source read from `root`), an asset upload among others, a read naming it.
const SOURCES_T3: Record<string, unknown>[] = [
  { file_path: OTHER_T3, files: { 'p.html': PAGE_T } },
  { file_path: OTHER_T3, files: { 'p.html': { from: 'todo-ops/RUN/plan.html', contentType: 'text/html' } } },
  { file_path: OTHER_T3, files: [{ path: 'todo-ops/RUN/plan.html' }] },
  { file_path: OTHER_T3, root: 'todo-ops/RUN', files: { 'p.html': 'plan.html' } },
  { url: URL_T3, asset: true, file_paths: [OTHER_T3, PAGE_T] },
  { action: 'read', url: URL_T3, file_path: PAGE_T },
]
const NO_SOURCE_T3: Record<string, unknown>[] = [
  { action: 'read', url: URL_T3 }, { action: 'list' }, { action: 'open', url: URL_T3 }, { action: 'delete', url: URL_T3 },
  { action: 'pin', url: URL_T3 }, { action: 'unpin', url: URL_T3 }, { action: 'quickstart', intent: 'other' },
]

test('PUB P17: T3 every Artifact call that names the plan page as a source is gated whatever its action: a supporting file, a source under root, an asset upload; a call naming no source goes on', async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const before = await eachT3($, SOURCES_T3)
  const none = await eachT3($, NO_SOURCE_T3)
  await readT($, { file_path: PAGE_T })
  const after = await eachT3($, SOURCES_T3)
  expect([before, none, after, linesA(w, 'publish-refused').length])
    .toEqual([SOURCES_T3.map(() => 'refused'), NO_SOURCE_T3.map(() => 'taken'), SOURCES_T3.map(() => 'taken'), SOURCES_T3.length])
})

// 1.1: the page by another spelling of its path.
const SPELLED_T3 = ['todo-ops/RUN/./plan.html', 'todo-ops/RUN/../RUN/plan.html', 'todo-ops//RUN/plan.html', `c${PAGE_T.slice(1)}`]
const SHORT_NAME_T3 = 'ate: todo-ops/RUN/PLAN~1.HTM may be a plan page, but its spelling cannot be read as one path'

test("PUB P17: T3 the plan page by another spelling is the page: ./, ../, a doubled separator and the root's drive letter in another case are each refused with no look; a short name for it is refused", async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const said = await eachT3($, SPELLED_T3.map(file_path => ({ file_path })))
  const short = await publishT($, { file_path: 'todo-ops/RUN/PLAN~1.HTM' })
  expect([said, short.startsWith(SHORT_NAME_T3), linesA(w, 'publish-refused').map(line => line.path)])
    .toEqual([SPELLED_T3.map(() => 'refused'), true, [...SPELLED_T3.map(() => 'todo-ops/RUN/plan.html'), 'todo-ops/RUN/PLAN~1.HTM']])
})

test('PUB P17: T3 a look at the plan page by one spelling serves its publish by another', async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  await readT($, { file_path: 'c:\\toy\\todo-ops//RUN/./plan.html' })
  const plain = await publishT($, { file_path: PAGE_T })
  await readT($, { file_path: PAGE_T })
  const spelled = await publishT($, { file_path: 'todo-ops\\RUN\\..\\RUN\\plan.html' })
  expect([shortT3(plain), shortT3(spelled), linesA(w, 'publish-refused').length]).toEqual(['taken', 'taken', 0])
})

// The controller's review (07:32 UTC): a short name is read as `shortOf` reads one, name by name from the root's start.
// A file whose own name holds `~1` is another file; the root's own names may be short; the NT hashed form counts.
const SHORTS_T3 = ['C:/TOY~1/todo-ops/RUN/plan.html', 'todo-ops/RUN/PLAN~1.HTM', 'todo-ops/RUN/PL3F2A~1.HTM', 'TODO-O~1/RUN/plan.html']

test("PUB P17: T3 a short name is the plan page's only where each name may stand for the page's own, the root's names among them; a file whose own name holds ~1 is another file", async ($, on) => {
  const w = world(on, { ...filesA(), [PAGE_T]: PAGE_TEXT_T, [`${RUN_DIR}/notes~1.txt`]: 'notes\n' })
  await armA($, w)
  const notes = await publishT($, { file_path: 'todo-ops/RUN/notes~1.txt' })
  const said: boolean[] = []
  for (const path of SHORTS_T3) said.push((await publishT($, { file_path: path })).startsWith(`ate: ${path} may be a plan page, but its spelling cannot be read as one path`))
  expect([notes, said]).toEqual(['taken: written', SHORTS_T3.map(() => true)])
})

// The controller's item (06:54 UTC): each refusal of the gate begins `ate: ` and says it is ATE's, not the host's, so a
// session keeping to the skill reads the whole file and publishes again. The failed check is reached by a stored look
// that is no JSON.
const MISSING_T3 = "ate: todo-ops/RUN/plan.html has no look at its final file on record (no whole Read of it is kept): read the whole file, in one Read " +
  'or in parts that together reach every line (a Read the host cuts short at its token cap counts for the lines it shows), or have the ' +
  "pictures checker look at it, then publish again; ATE's own status-block write changes the file too, so a look after it is needed. " +
  "This refusal is ATE's, not the host's: publish again once the look is made."
const FAILED_T3 = "ate: the plan page's publish check failed (<why>), so the publish is refused. This refusal is ATE's, not the host's: read the whole " +
  'file, then publish again.'
const SPELLING_T3 = 'ate: todo-ops/RUN/PLAN~1.HTM may be a plan page, but its spelling cannot be read as one path (a Windows short name stands in it): ' +
  "name the page by its own path, todo-ops/<NAME>/plan.html, read the whole file, then publish again. This refusal is ATE's, not the host's: " +
  'publish again by that path once the look is made.'

test("PUB P17: T3 each refusal of the plan page's publish begins ate: and says it is ATE's, not the host's: the missing look's, the failed check's and the short name's", async ($, on) => {
  const w = pageWorldT(on)
  await armA($, w)
  const missing = await publishT($, { file_path: PAGE_T })
  const spelling = await publishT($, { file_path: 'todo-ops/RUN/PLAN~1.HTM' })
  w.store.set('look:C:/toy:todo-ops/run/plan.html', JSON.stringify('{ no look'))
  const failed = (await publishT($, { file_path: PAGE_T })).replace(/check failed \(.*\), so/, 'check failed (<why>), so')
  expect([missing, failed, spelling]).toEqual([MISSING_T3, FAILED_T3, SPELLING_T3])
})

// 1.2: the Read tool's own answer, registered before the world (as loop-2's `landing` is): the page changes while the
// Read runs, after the tool read it, so what the Read showed is not the file as it stands after.
test('PUB P17: T3 a Read during which the plan page changes keeps no look: the publish after it is refused', async ($, on) => {
  const files: Record<string, string> = { ...filesA(), [PAGE_T]: PAGE_TEXT_T }
  on('tool.call', { tool: 'Read' }, () => {
    files[PAGE_T] = PAGE_TEXT_T.replace('The plan.', 'The plan, changed while the Read ran.')
    return { result: PAGE_TEXT_T }
  })
  const w = world(on, files)
  await armA($, w)
  await readT($, { file_path: PAGE_T })
  const said = await publishT($, { file_path: PAGE_T })
  expect([shortT3(said), linesA(w, 'publish-refused').map(line => line.why)]).toEqual(['refused', ['no-look']])
})

// ---- Fix turn T3, item 2: untracked work inside a submodule (validator 90's finding B) ----

// git as it answers with a new file inside the submodule `lib/sub` (validator 90's `gitreal.txt`, `subUntracked`): its
// reads without `--ignore-submodules=none` see nothing of it; with it, the submodule is changed and named by its path.
// `tracked` is the rest of the project's tracked changes. The keys are built here, so each read is scripted both ways.
const subT3 = (w: ReturnType<typeof world>, tracked: string[]) => {
  const nul = (paths: string[]) => paths.map(path => `${path}\0`).join('')
  const reads = (flag: string) => ({
    [`diff --quiet ${flag}HEAD --`]: { exitCode: flag === '' && tracked.length === 0 ? 0 : 1 },
    [`diff --name-only -z --no-renames --relative ${flag}HEAD --`]: { stdout: nul(flag === '' ? tracked : ['lib/sub', ...tracked]) },
  })
  Object.assign(w.ctl.git, reads(''), reads('--ignore-submodules=none '))
}

test("PUB P17: T3 untracked work inside a submodule holds the claim, named by the submodule's path", async ($, on) => {
  const layout = LAYOUTS_T.top
  const w = await runT($, on, layout)
  gitT(w, { top: layout.top, sub: '', tracked: OWN_TRACKED_T, untracked: OWN_NEW_T })
  subT3(w, OWN_TRACKED_T)
  expect(await claimT($, 'q1')).toBe(refusedT(['lib/sub']))
})

test("PUB P17: T3 setup with untracked work inside a submodule is refused as dirty, naming the submodule's path", async ($, on) => {
  const w = world(on, { [`${ROOT}/README.md`]: 'readme\n' })
  w.ctl.repo = { root: ROOT, remote: null, internal: false }
  gitT(w, { top: ROOT, sub: '', tracked: [], untracked: [] })
  subT3(w, [])
  await $.session.start(START)
  const said = String((await ateA($, 'setup')).text)
  expect(said.includes('the tree has changes you have not committed: lib/sub; commit or stash them')).toBe(true)
})

// ---- 3. A paused run's resume waits on the operator's reply after the plan last changed (DECISIONS 773 (3)) ----

const PLAN_T = `${ROOT}/TODO_RUN.md`
const typedT = ($: Engine, text: string, kind = 'composer') => $.prompt.submit({ text, origin: { kind } as never, wait: false })
const RESUMED_T = 'resumed: the halt is lifted, and the run goes on'
// Fix turn T5 (DECISIONS 796 (B)): the words name the operator's own way out too, the box's Clear halt.
const CHANGED_T = "**ATE · change refused**\n\nthe plan changed after the operator's last message: show them the updated plan and its page, ask for their yes, " +
  "and resume once they reply; the operator's own Resume in the box lifts the pause too. Nothing changed."
const pausedT = async ($: Engine, on: Parameters<typeof world>[0]) => {
  const w = world(on, filesB([block(0, 'none', 'none'), block(1, 'none', 'none')]))
  await armA($, w)
  await typedT($, 'I also want a --lines option; plan it.')
  await w.clock.settle()
  expect((await callAA($, { action: 'pause', words: 'I also want a --lines option; plan it.' })).startsWith('paused: the run is halted')).toBe(true)
  return w
}
const changePlanT = (w: ReturnType<typeof world>) => { w.files[PLAN_T] = `${String(w.files[PLAN_T])}\n### Phase 2: Lines\n- Slice type: vertical\n` }

test("PUB P17: T a paused run's resume after the plan changed is refused until the operator's message after it; then it is taken", async ($, on) => {
  const w = await pausedT($, on)
  changePlanT(w)
  const refused = await callAA($, { action: 'resume', words: 'A new phase of its own. Yes, --lines.' })
  const halted = loopB(w).halted !== null
  await typedT($, 'Yes, the updated plan is right: go on.')
  await w.clock.settle()
  const taken = await callAA($, { action: 'resume', words: 'Yes, the updated plan is right: go on.' })
  expect([refused, halted, taken, linesA(w, 'change-refused').map(line => line.why).filter(why => String(why).startsWith('the plan changed'))])
    .toEqual([CHANGED_T, true, RESUMED_T, [CHANGED_T.slice('**ATE · change refused**\n\n'.length, -'. Nothing changed.'.length)]])
})

test("PUB P17: T a paused run's resume with the plan unchanged since the operator's last message is taken as before", async ($, on) => {
  await pausedT($, on)
  expect(await callAA($, { action: 'resume', words: 'Never mind, go on.' })).toBe(RESUMED_T)
})

test("PUB P17: T a plan change after the operator's message refuses the resume; ATE's own kick and a task notification between are no reply", async ($, on) => {
  const w = await pausedT($, on)
  await typedT($, 'A new phase of its own, after phase 1.')
  await w.clock.settle()
  changePlanT(w)
  const first = await callAA($, { action: 'resume', words: 'A new phase of its own, after phase 1.' })
  await typedT($, '/ate:ate-phase Sent by ATE: the run goes on', 'plugin')
  await typedT($, 'A background task finished.', 'task-notification')
  await w.clock.settle()
  const second = await callAA($, { action: 'resume', words: 'A new phase of its own, after phase 1.' })
  expect([first, second, loopB(w).halted !== null]).toEqual([CHANGED_T, CHANGED_T, true])
})

// ---- 5. A compaction refused for having no messages kicks at once (validator 75's Low item) ----

// The engine's words in attempt 5's probe, in a new session that took the run (E105, E107, E109): "No messages to compact".
// Like "Not enough messages to compact." (C23), no try later can land, so the kick goes at once with no retry.
test("PUB P17: T a compaction refused with no messages to compact is never tried again: the kick goes at once", () => {
  expect([
    compactRetried('ate: $.session.compact: No messages to compact'), compactRetried('ate: $.session.compact: Not enough messages to compact.'),
    compactRetried('ate: $.session.compact: Error during compaction: API Error: Connection dropped (ECONNRESET).'),
  ]).toEqual([false, false, true])
})
