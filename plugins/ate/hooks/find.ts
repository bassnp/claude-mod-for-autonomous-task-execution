// How the add-on finds Node for setup's helper runs: never by bare name, and never in a
// folder a session writes to. On Windows a program started by bare name is taken from the starting folder first.
// This is the add-on's copy of the host's finder (host/find.mjs). The add-on runs inside Claude Code, without Node's
// own modules for paths and files, so the code cannot be one file; the table of cases beside the host's copy
// (host/find.cases.mjs) is run against both.
//
// No `$` here, so it is testable on its own. What it needs is handed in as one object:
//   platform   'win32' or 'posix' (platformOf)
//   path       the PATH's text; undefined when there is none
//   dirs       the session's folders: its own, and every folder a session below it gets
//   look(path) what the path leads to: undefined when nothing is there; else whether it is a file, and `realPath`,
//              where it lands (every link followed), undefined when the engine does not say
// The real path is the engine's, not Node's native one. What is there but has no real path cannot be told to be
// outside the session's folders, so it is never used. Every refusal is thrown as an Error whose message says why.

export type Platform = 'win32' | 'posix'

export type FinderHands = {
  platform: Platform
  path: string | undefined
  dirs: string[]
  look: (path: string) => Promise<{ isFile: boolean; realPath: string | undefined } | undefined>
}

// The engine names no platform; a full path it hands over shows it. A drive letter is Windows. Anything else is read
// as not Windows, where a PATH is split at a colon and a full path starts with a slash.
export const platformOf = (fullPath: string): Platform => (/^[A-Za-z]:[\\/]/.test(fullPath) ? 'win32' : 'posix')

const SEPARATOR = { win32: '\\', posix: '/' } as const
const DELIMITER = { win32: ';', posix: ':' } as const

// A full path on a drive (<letter>:\...); off Windows, one that starts with a slash. A relative path, a drive with no
// separator after it and a share path are none.
const isFull = (path: string, platform: Platform) => (platform === 'win32' ? /^[A-Za-z]:[\\/]/.test(path) : path.startsWith('/'))

// A full path made plain: one kind of separator, no dots, no last separator.
function plain(path: string, platform: Platform): string {
  const isWindows = platform === 'win32'
  const parts: string[] = []
  for (const part of (isWindows ? path.slice(2) : path).split(isWindows ? /[\\/]/ : '/')) {
    if (part === '..') parts.pop()
    else if (part !== '' && part !== '.') parts.push(part)
  }
  return `${isWindows ? path.slice(0, 2) : ''}${SEPARATOR[platform]}${parts.join(SEPARATOR[platform])}`
}

// True when `inner` is `outer` or below it, both plain. On Windows letter case is ignored.
function within(inner: string, outer: string, platform: Platform): boolean {
  const fold = (path: string) => (platform === 'win32' ? path.toLowerCase() : path)
  const [below, above] = [fold(inner), fold(outer)]
  return below === above || below.startsWith(above.endsWith(SEPARATOR[platform]) ? above : `${above}${SEPARATOR[platform]}`)
}

// The same inside-or-outside rule for a file the add-on reads on a session's behalf (docs/SPEC.md L-88): the file is
// the session's own only when it lands, every link followed, where it is written, below where the root lands. A file
// reached through a link (to a place outside the root or inside it), one written outside the root, the root itself, a
// path that is not full, and what the engine does not place (no real path for the file or for the root) are refused.
export function ownFile(root: string, realRoot: string | undefined, file: string, realFile: string | undefined, platform: Platform): boolean {
  if (realRoot === undefined || realFile === undefined || !isFull(root, platform) || !isFull(file, platform)) return false
  const [outer, inner] = [plain(root, platform), plain(file, platform)]
  if (!within(inner, outer, platform) || inner.length === outer.length) return false
  const below = inner.slice(outer.length).replace(/^[\\/]/, '')
  // Where it would land with no link on the way, and where it does land: the same place, by `within` both ways.
  const [due, landed] = [plain(`${realRoot}${SEPARATOR[platform]}${below}`, platform), plain(realFile, platform)]
  return within(landed, due, platform) && within(due, landed, platform)
}

const INSIDE = "is inside the session's folder or an --add-dir folder"
const UNPLACED = 'the engine does not say where it lands'

// Node, as a full path: node.exe (off Windows: node), the first found on PATH. The walk is the finder's own:
// - an entry is used only when, with surrounding quotes removed, it is a full path; a relative entry, an empty one
//   and a share path are skipped;
// - an entry that is one of the session's folders, or inside one, is skipped: as written or by real path, on both sides;
// - an entry that leads nowhere holds nothing, and one that is there but has no real path cannot be compared: skipped;
// - a file that is inside one of the session's folders after all (a link) is an error; so is one with no real path.
// A session's folder that is not a full path, or is there but has no real path, cannot be compared with anything: an
// error too. One that is not there yet has only its written form.
export async function findNode(hands: FinderHands): Promise<string> {
  const { platform, look } = hands
  const stray = hands.dirs.find(dir => !isFull(dir, platform))
  if (stray !== undefined) throw new Error(`a session's folder is not a full path (${stray}), so nothing can be told to be outside it`)
  const roots: string[] = []
  for (const dir of hands.dirs) {
    const seen = await look(dir)
    if (seen !== undefined && seen.realPath === undefined) throw new Error(`a session's folder is there (${dir}), but ${UNPLACED}, so nothing can be told to be outside it`)
    roots.push(plain(dir, platform))
    if (seen?.realPath !== undefined) roots.push(plain(seen.realPath, platform))
  }
  const inside = (path: string) => roots.some(outer => within(plain(path, platform), outer, platform))
  const name = platform === 'win32' ? 'node.exe' : 'node'
  for (const raw of (hands.path ?? '').split(DELIMITER[platform])) {
    const entry = raw.replace(/^"(.*)"$/, '$1')
    if (!isFull(entry, platform) || inside(entry)) continue
    const folder = await look(entry)
    if (folder?.realPath === undefined || inside(folder.realPath)) continue
    const file = plain(`${entry}${SEPARATOR[platform]}${name}`, platform)
    const found = await look(file)
    if (found === undefined || !found.isFile) continue
    if (found.realPath === undefined) throw new Error(`${file} was found, but ${UNPLACED}, so it cannot be told to be outside the session's folders`)
    if (inside(found.realPath)) throw new Error(`${file} ${INSIDE}`)
    return file
  }
  throw new Error(`node was not found on PATH (looked for ${name}, in the entries that are full paths outside the session's folders)`)
}
