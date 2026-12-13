// How programs are found and started: never by bare name, and never from the session's folder. On Windows a program
// started by bare name is taken from the starting folder first, and the starting folder of a session is a folder the
// session writes to. One rule, for the launcher and the add-on; the table of cases beside this file
// (find.cases.mjs) is run against every copy of it.
//
// The functions are pure. What they need is handed in as one object:
//   platform   process.platform
//   env        the environment (PATH, ATE_CLAUDE and SystemRoot are read from it; on Windows a name has no letter case)
//   dir        the session's folder;  addDirs  the folders given with --add-dir
//   isFile(path)    whether a file is there;  realpath(path)  its native real path (it may throw when nothing is there)
// Every refusal is thrown as an Error whose message says why; the launcher ends with it as `launch failed: <why>`.
import { realpathSync, statSync } from 'node:fs';
import { posix, win32 } from 'node:path';

// The two hands, on the real file system.
export const onDisk = {
  isFile: (path) => { try { return statSync(path).isFile(); } catch { return false; } },
  realpath: (path) => realpathSync.native(path),
};

const isWindows = (platform) => platform === 'win32';
const paths = (platform) => (isWindows(platform) ? win32 : posix);
// A full path on a drive (<letter>:\...); off Windows, one that starts with a slash. A relative path, a drive with no
// separator after it and a share path are none.
const isFull = (path, platform) => (isWindows(platform) ? /^[A-Za-z]:[\\/]/.test(path) : path.startsWith('/'));

// A variable's value. On Windows the name is looked for without letter case.
function envValue(env, name, platform) {
  if (!isWindows(platform)) return env[name];
  const key = Object.keys(env).find((each) => each.toUpperCase() === name.toUpperCase());
  return key === undefined ? undefined : env[key];
}

// A path as it is written (made plain: no dots, no last separator) and by its native real path.
function bothForms(path, { platform, realpath }) {
  const written = paths(platform).resolve(path);
  try { return [written, paths(platform).resolve(realpath(path))]; } catch { return [written]; }
}

// True when `inner` is `outer` or below it. On Windows letter case is ignored.
function within(inner, outer, platform) {
  const fold = (path) => (isWindows(platform) ? path.toLowerCase() : path);
  const p = paths(platform);
  const rel = p.relative(fold(outer), fold(inner));
  return rel === '' || !(rel === '..' || rel.startsWith(`..${p.sep}`) || p.isAbsolute(rel));
}

// True when the path is the session's folder, inside it, or an --add-dir folder or inside one: as written or by
// native real path, on both sides.
function inSession(path, hands) {
  const mine = bothForms(path, hands);
  const roots = [hands.dir, ...(hands.addDirs ?? [])].filter((root) => typeof root === 'string');
  return roots.some((root) => bothForms(root, hands).some((outer) => mine.some((inner) => within(inner, outer, hands.platform))));
}

const INSIDE = "is inside the session's folder or an --add-dir folder";

// The first of `names` found on PATH, as a full path. The walk is the finder's own:
// - an entry is used only when, with surrounding quotes removed, it is a full path; a relative entry, an empty one
//   and a share path are skipped;
// - an entry that is the session's folder or an --add-dir folder, or inside one, is skipped;
// - in each entry the names are looked for in their order, and the first file found is used;
// - a file that is inside the session's folder or an --add-dir folder after all (a link) is an error.
function findOnPath(what, names, hands) {
  const { platform, env, isFile } = hands;
  const p = paths(platform);
  for (const raw of String(envValue(env, 'PATH', platform) ?? '').split(p.delimiter)) {
    const entry = raw.replace(/^"(.*)"$/, '$1');
    if (!isFull(entry, platform) || inSession(entry, hands)) continue;
    for (const name of names) {
      const file = p.join(entry, name);
      if (!isFile(file)) continue;
      if (inSession(file, hands)) throw new Error(`${file} ${INSIDE}`);
      return file;
    }
  }
  throw new Error(`${what} was not found on PATH (looked for ${names.join(', then ')}, in the entries that are full paths outside the session's folders)`);
}

// The Claude Code executable: claude.exe, then claude.cmd (off Windows: claude). ATE_CLAUDE, when set, must be the
// full path of a file that exists and is not inside the session's folder or an --add-dir folder; anything else is an
// error, and PATH is not walked.
export function findClaude(hands) {
  const { platform, env, isFile } = hands;
  const named = envValue(env, 'ATE_CLAUDE', platform);
  if (named === undefined) return findOnPath('claude', isWindows(platform) ? ['claude.exe', 'claude.cmd'] : ['claude'], hands);
  if (!isFull(named, platform) || !isFile(named)) throw new Error('ATE_CLAUDE is not the full path of a file that exists');
  if (inSession(named, hands)) throw new Error(`ATE_CLAUDE ${INSIDE}`);
  return named;
}

// A program of Windows itself (taskkill, cmd, icacls): <SystemRoot>/System32/<name>.exe, and nothing else. It is held
// to the gates of every other route: SystemRoot must be a full path on a drive, and the program must be a file that
// exists and is not inside the session's folder or an --add-dir folder, as written or by native real path.
export function systemProgram(name, hands) {
  const { platform, env, isFile } = hands;
  const root = envValue(env, 'SystemRoot', platform);
  if (typeof root !== 'string' || !isFull(root, platform)) throw new Error(`no SystemRoot (a full path on a drive) in the environment: ${name} cannot be started`);
  const file = paths(platform).join(root, 'System32', `${name}.exe`);
  if (inSession(file, hands)) throw new Error(`${file} (from SystemRoot) ${INSIDE}`);
  if (!isFile(file)) throw new Error(`${file} (from SystemRoot) is not a file that exists`);
  return file;
}

const isCmd = (program, platform) => isWindows(platform) && /\.cmd$/i.test(program);
// What cmd.exe would read as its own: a quote, a variable, an escape, a pipe or redirection, a delayed variable or a
// line break; and a last backslash, which would escape the closing quote.
const refused = (text) => /["%^&|<>!\r\n]/.test(text) || text.endsWith('\\');

// How `program` is started with `args`: the file, its arguments and the options for spawn. An .exe is started
// directly, with no shell. A .cmd is started through cmd.exe /d /s /c, with the program and every argument quoted;
// an argument that cannot be quoted safely is an error. The message names the argument's place, never what it holds.
// `cmd` is the full path of cmd.exe (systemProgram).
export function startPlan(program, args, { platform, cmd }) {
  if (!isCmd(program, platform)) return { file: program, args, options: {} };
  if (typeof cmd !== 'string') throw new Error('a .cmd needs the full path of cmd.exe');
  if (refused(program)) throw new Error("the program's path cannot be passed to a .cmd safely: it holds one of \" % ^ & | < > ! or a line break, or ends in a backslash");
  args.forEach((arg, i) => {
    if (refused(arg)) throw new Error(`argument ${i + 1} cannot be passed to a .cmd safely: it holds one of " % ^ & | < > ! or a line break, or ends in a backslash`);
  });
  const line = [program, ...args].map((each) => `"${each}"`).join(' ');
  return { file: cmd, args: ['/d', '/s', '/c', `"${line}"`], options: { windowsVerbatimArguments: true } };
}
