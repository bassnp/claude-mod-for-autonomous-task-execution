// How programs are found and started (the design note, rules 1a, 1b and 1c): never by bare name, and never from the
// session's folder.
// Run with: node --test host/find.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, win32 } from 'node:path';
import { findClaude, onDisk, startPlan, systemProgram } from './find.mjs';
import table from './find.cases.mjs';

const TABLE = table.cases;
const WINDOWS = process.platform === 'win32';

// This machine, for the tests that start a real program of Windows.
const HERE = { ...onDisk, platform: process.platform, env: process.env, addDirs: [] };

// The small machine of a case of the table: its files and links, as the finder's two hands. On win32 a file's name
// has no letter case and either separator, as on Windows itself.
function machine(each) {
  const win = each.platform === 'win32';
  const fold = (path) => (win ? win32.normalize(path).toLowerCase() : path);
  const links = Object.entries(each.links ?? {}).map(([from, to]) => [fold(from), to]);
  const realpath = (path) => {
    for (const [from, to] of links) {
      if (fold(path) === from) return to;
      if (fold(path).startsWith(from + (win ? '\\' : '/'))) return to + path.slice(from.length);
    }
    return path;
  };
  const files = new Set((each.files ?? []).map(fold));
  const env = { ...(each.env ?? {}) };
  if ('path' in each) env.PATH = each.path.join(win ? ';' : ':');
  if ('pathText' in each) env.PATH = each.pathText;
  return { platform: each.platform, env, dir: each.dir, addDirs: each.addDirs ?? [], isFile: (path) => files.has(fold(realpath(path))), realpath };
}

test("P2 1a: the finder's table of cases", () => {
  assert.ok(TABLE.length >= 83, 'the table lost cases');
  for (const each of TABLE) {
    // The node cases are the add-on's finder's (hooks/find.ts), run by the kit's `ATE P2: 1d …`.
    if (each.find === 'node') continue;
    const hands = machine(each);
    const find = () => {
      if (each.find === 'claude') return findClaude(hands);
      return systemProgram(each.find.slice('system:'.length), hands);
    };
    if ('error' in each) assert.throws(find, (error) => error.message.includes(each.error), each.name);
    else assert.equal(find(), each.expect, each.name);
  }
});

test("P2 1a: on the real file system, an entry that is a link into the session's folder is skipped by its native real path", (t) => {
  const root = mkdtempSync(join(tmpdir(), 'ate-find-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const name = WINDOWS ? 'claude.exe' : 'claude';
  const [session, real, link] = [join(root, 'session'), join(root, 'real'), join(root, 'link')];
  for (const folder of [join(session, 'bin'), real]) mkdirSync(folder, { recursive: true });
  for (const folder of [join(session, 'bin'), real]) writeFileSync(join(folder, name), '');
  // A junction on Windows (it needs no privilege), a symbolic link elsewhere.
  symlinkSync(join(session, 'bin'), link, 'junction');
  const hands = { ...onDisk, platform: process.platform, env: { PATH: [link, join(root, 'not-there'), real].join(delimiter) }, addDirs: [] };
  assert.equal(findClaude({ ...hands, dir: session }), join(real, name));
  assert.equal(findClaude({ ...hands, dir: join(root, 'another'), addDirs: [session] }), join(real, name));
  // The positive control: with another session's folder the link's own entry is the first that holds the program.
  assert.equal(findClaude({ ...hands, dir: join(root, 'another') }), join(link, name));
  // A folder of the program's name is not the program.
  mkdirSync(join(root, 'folder', name), { recursive: true });
  assert.equal(findClaude({ ...hands, env: { PATH: [join(root, 'folder'), real].join(delimiter) }, dir: session }), join(real, name));
  // The same gate on the other routes: ATE_CLAUDE given through the link, and a SystemRoot that is a link.
  const inside = /inside the session's folder or an --add-dir folder/;
  assert.throws(() => findClaude({ ...hands, env: { ATE_CLAUDE: join(link, name) }, dir: session }), inside);
  assert.equal(findClaude({ ...hands, env: { ATE_CLAUDE: join(link, name) }, dir: join(root, 'another') }), join(link, name));
  mkdirSync(join(session, 'bin', 'System32'));
  writeFileSync(join(session, 'bin', 'System32', 'taskkill.exe'), '');
  const windows = { ...hands, platform: 'win32', env: { SystemRoot: link } };
  if (WINDOWS) {
    assert.throws(() => systemProgram('taskkill', { ...windows, dir: session }), inside);
    assert.throws(() => systemProgram('taskkill', { ...windows, dir: join(root, 'another'), addDirs: [join(session, 'bin')] }), inside);
    assert.equal(systemProgram('taskkill', { ...windows, dir: join(root, 'another') }), join(link, 'System32', 'taskkill.exe'));
    assert.throws(() => systemProgram('cmd', { ...windows, dir: join(root, 'another') }), /is not a file that exists/);
  }
});

const CMD_EXE = 'C:\\Windows\\System32\\cmd.exe';
const SHIM = 'C:\\npm\\claude.cmd';
const WIN = { platform: 'win32', cmd: CMD_EXE };

test('P2 1b: an .exe is started directly, with no shell, whatever its arguments hold', () => {
  const args = ['-p', 'two words', '{"a":"b"}', '100%', 'a^b&c|d<e>f!', 'line\nbreak', 'C:\\folder\\'];
  assert.deepEqual(startPlan('C:\\a\\claude.exe', args, WIN), { file: 'C:\\a\\claude.exe', args, options: {} });
  assert.deepEqual(startPlan('C:\\a\\CLAUDE.EXE', args, WIN), { file: 'C:\\a\\CLAUDE.EXE', args, options: {} });
  // Off Windows nothing goes through a shell, whatever the program's name ends in.
  assert.deepEqual(startPlan('/usr/bin/claude', args, { platform: 'linux' }), { file: '/usr/bin/claude', args, options: {} });
  assert.deepEqual(startPlan('/opt/claude.cmd', args, { platform: 'linux' }), { file: '/opt/claude.cmd', args, options: {} });
});

test('P2 1b: a .cmd is started through cmd.exe /d /s /c, with the program and every argument quoted', () => {
  const plan = startPlan(SHIM, ['-p', '--model', 'haiku', 'C:\\some folder\\x', 'a=b,c;(d)', ''], WIN);
  assert.deepEqual(plan, {
    file: CMD_EXE,
    args: ['/d', '/s', '/c', '""C:\\npm\\claude.cmd" "-p" "--model" "haiku" "C:\\some folder\\x" "a=b,c;(d)" """'],
    options: { windowsVerbatimArguments: true },
  });
  assert.equal(startPlan('C:\\npm\\Claude.CMD', [], WIN).args[3], '""C:\\npm\\Claude.CMD""');
  assert.throws(() => startPlan(SHIM, [], { platform: 'win32' }), /cmd\.exe/);
});

test('P2 1b: with a .cmd, an argument that holds a refused character, or that ends in a backslash, is a launch error', () => {
  const refused = ['a"b', '100%', 'a^b', 'a&b', 'a|b', 'a<b', 'a>b', 'a!b', 'a\nb', 'a\rb', 'C:\\folder\\', '"', '\\'];
  for (const bad of refused) {
    assert.throws(() => startPlan(SHIM, ['-p', bad, 'fine'], WIN), /^Error: argument 2 cannot be passed to a \.cmd/, JSON.stringify(bad));
    // The same argument passes with an .exe.
    assert.doesNotThrow(() => startPlan('C:\\a\\claude.exe', ['-p', bad], WIN));
  }
  // The message says which argument and why, and never repeats what the argument holds.
  let message = '';
  try { startPlan(SHIM, ['--settings', '{"apiKeyHelper":"very-private"}'], WIN); } catch (error) { message = error.message; }
  assert.match(message, /argument 2 cannot be passed to a \.cmd/);
  assert.equal(message.includes('very-private'), false);
  // The program's own path is held to the same characters.
  assert.throws(() => startPlan('C:\\a&b\\claude.cmd', [], WIN), /the program's path cannot be passed to a \.cmd/);
  // A backslash inside an argument, and every other character, passes.
  assert.doesNotThrow(() => startPlan(SHIM, ['C:\\a\\b', "it's", 'a b', '(x)', '$HOME', '~', '#', '@', '*', '?', '[]', '{}', ';', ',', '=', '+', '`'], WIN));
});

// A stand-in for claude.cmd: a shim that starts node on a script, as npm's shims do, and prints its arguments back.
function shim(t) {
  const root = mkdtempSync(join(tmpdir(), 'ate-shim-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  writeFileSync(join(root, 'echo.mjs'), 'process.stdout.write(JSON.stringify(process.argv.slice(2)));\n');
  writeFileSync(join(root, 'claude.cmd'), `@"${process.execPath}" "${join(root, 'echo.mjs')}" %*\r\n`);
  return root;
}

test('P2 1b: a real .cmd start on Windows hands every argument over as it was given', { skip: !WINDOWS && 'cmd.exe is on Windows only' }, (t) => {
  const root = shim(t);
  const args = ['--dangerously-skip-permissions', '--continue', 'two words', 'a=b,c;(d)', "it's", 'C:/some/path', 'C:\\some folder\\settings.json', '', '--model', 'haiku'];
  const plan = startPlan(join(root, 'claude.cmd'), args, { platform: 'win32', cmd: systemProgram('cmd', HERE) });
  const run = spawnSync(plan.file, plan.args, { ...plan.options, cwd: root, env: { ...process.env, NoDefaultCurrentDirectoryInExePath: '1' }, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout), args);
});
