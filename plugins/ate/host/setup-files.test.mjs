// Setup's byte helper (design note 3, section A; docs/SPEC.md L-153), on real files in a temp folder: `hash` answers one
// JSON line per path, in order, and never a hash of what a link leads to.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const HELPER = fileURLToPath(new URL('./setup-files.mjs', import.meta.url));
// One run of the helper: its verb and arguments, the lines on its standard input, and its answer lines parsed.
const helper = (args, input) => {
  const run = spawnSync(process.execPath, [HELPER, ...args], { input: `${input.join('\n')}\n`, encoding: 'utf8' });
  return { status: run.status, stderr: run.stderr, lines: run.stdout.split('\n').filter((line) => line !== '').map((line) => JSON.parse(line)) };
};
const hash = (paths) => helper(['hash'], paths);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

test('PUB P7: setup-files hash answers each path with its size and SHA-256, in order, on real files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ate-setup-files-'));
  try {
    const text = join(dir, 'CLAUDE.md');
    const bytes = join(dir, 'with space', 'bin.dat');
    const empty = join(dir, 'empty.txt');
    mkdirSync(join(dir, 'with space'));
    writeFileSync(text, 'Never stop.\r\n﻿é\n');
    const blob = Buffer.from(Array.from({ length: 70000 }, (_, i) => (i * 7) % 256));
    writeFileSync(bytes, blob);
    writeFileSync(empty, '');
    const out = hash([text, bytes, empty]);
    assert.equal(out.status, 0);
    assert.deepEqual(out.lines, [
      { path: text, size: Buffer.byteLength('Never stop.\r\n﻿é\n'), sha256: sha(Buffer.from('Never stop.\r\n﻿é\n')) },
      { path: bytes, size: 70000, sha256: sha(blob) },
      { path: empty, size: 0, sha256: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PUB P7: setup-files hash answers an error line for a folder, a link and a missing path, never a hash of what a link leads to', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ate-setup-files-'));
  try {
    const folder = join(dir, 'folder');
    const target = join(dir, 'target');
    const junction = join(dir, 'junction');
    const file = join(dir, 'real.md');
    const fileLink = join(dir, 'link.md');
    mkdirSync(folder);
    mkdirSync(target);
    writeFileSync(join(target, 'inside.md'), 'inside\n');
    writeFileSync(file, 'real\n');
    // A junction needs no privilege on Windows (elsewhere it is a folder link); a file link may need one, so it is
    // checked where the system lets it be made.
    symlinkSync(target, junction, 'junction');
    let fileLinked = true;
    try {
      symlinkSync(file, fileLink, 'file');
    } catch {
      fileLinked = false;
    }
    const missing = join(dir, 'gone.md');
    const out = hash([folder, junction, missing, file, ...(fileLinked ? [fileLink] : [])]);
    assert.equal(out.status, 0);
    assert.deepEqual(out.lines.slice(0, 4), [
      { path: folder, error: 'a folder' },
      { path: junction, error: 'a link' },
      { path: missing, error: 'missing' },
      { path: file, size: 5, sha256: sha(Buffer.from('real\n')) },
    ]);
    if (fileLinked) assert.deepEqual(out.lines[4], { path: fileLink, error: 'a link' });
    assert.equal(out.lines.length, fileLinked ? 5 : 4);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---- Phase 7 slice S7b (design note 3, section G): setup's byte work ----

const scratch = () => mkdtempSync(join(tmpdir(), 'ate-setup-files-'));
const HEX64 = /^[0-9a-f]{64}$/;

test('PUB P7 S7b: setup-files copy: copies sit under neutral names only, and identical content shares one file', () => {
  const dir = scratch();
  try {
    const [a, b, c, folder, junction] = ['a.md', 'b.md', 'c.dat', 'folder', 'junction'].map((name) => join(dir, name));
    const files = join(dir, 'backup', 'files');
    const same = 'Never stop.\r\n';
    const blob = Buffer.from(Array.from({ length: 70000 }, (_, i) => (i * 13) % 256));
    writeFileSync(a, same);
    writeFileSync(b, same);
    writeFileSync(c, blob);
    mkdirSync(folder);
    symlinkSync(folder, junction, 'junction');
    const out = helper(['copy', files], [a, b, c, folder, junction]);
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(out.lines, [
      { path: a, size: Buffer.byteLength(same), sha256: sha(Buffer.from(same)) },
      { path: b, size: Buffer.byteLength(same), sha256: sha(Buffer.from(same)) },
      { path: c, size: 70000, sha256: sha(blob) },
      { path: folder, error: 'a folder' },
      { path: junction, error: 'a link' },
    ]);
    // Neutral names only: each copy is named by its own SHA-256, the two identical files share one, and nothing else is left.
    assert.deepEqual(readdirSync(files).sort(), [sha(Buffer.from(same)), sha(blob)].sort());
    for (const name of readdirSync(files)) {
      assert.match(name, HEX64);
      assert.equal(sha(readFileSync(join(files, name))), name);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PUB P7 S7b: setup-files head: the HEAD version of a tracked file is archived as committed, under its own hash; an untracked path answers an error', () => {
  const dir = scratch();
  try {
    const repo = join(dir, 'repo');
    const hooks = join(dir, 'no-hooks');
    mkdirSync(join(repo, '.claude'), { recursive: true });
    mkdirSync(hooks);
    const git = (...args) => spawnSync('git', ['-C', repo, '-c', 'user.name=ATE test', '-c', 'user.email=ate-test', '-c', 'commit.gpgsign=false',
      '-c', `core.hooksPath=${hooks}`, '-c', 'core.autocrlf=false', ...args], { encoding: 'utf8' });
    assert.equal(git('init', '-q').status, 0);
    const committed = '{\r\n  "hooks": {}\r\n}\r\n';
    writeFileSync(join(repo, '.claude', 'settings.json'), committed);
    assert.equal(git('add', '.claude/settings.json').status, 0);
    assert.equal(git('commit', '-q', '-m', 'seed').status, 0);
    writeFileSync(join(repo, '.claude', 'settings.json'), 'changed since\n');
    writeFileSync(join(repo, 'untracked.md'), 'new\n');
    const files = join(dir, 'files');
    const out = helper(['head', repo, files], ['.claude/settings.json', 'untracked.md']);
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(out.lines[0], { path: '.claude/settings.json', size: Buffer.byteLength(committed), sha256: sha(Buffer.from(committed)) });
    assert.equal(out.lines[1].path, 'untracked.md');
    assert.match(out.lines[1].error, /^git: /);
    assert.deepEqual(readdirSync(files), [sha(Buffer.from(committed))]);
    assert.equal(readFileSync(join(files, sha(Buffer.from(committed))), 'utf8'), committed);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PUB P7 S7b: setup-files remove: a regular file is removed; a folder, a link and a missing path are refused and left as they are', () => {
  const dir = scratch();
  try {
    const [file, folder, junction, gone] = ['old.events.jsonl', 'folder', 'junction', 'gone.md'].map((name) => join(dir, name));
    writeFileSync(file, '{"event":"a"}\n');
    mkdirSync(folder);
    writeFileSync(join(folder, 'kept.md'), 'kept\n');
    symlinkSync(folder, junction, 'junction');
    const out = helper(['remove'], [file, folder, junction, gone]);
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(out.lines, [
      { path: file, removed: true }, { path: folder, error: 'a folder' }, { path: junction, error: 'a link' }, { path: gone, error: 'missing' },
    ]);
    assert.deepEqual([existsSync(file), existsSync(join(folder, 'kept.md')), lstatSync(junction).isSymbolicLink()], [false, true, true]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PUB P7 S7c expiry: setup-files rmtree: a junction inside an expired archive is unlinked, never followed', (t) => {
  const dir = scratch();
  try {
    const archive = join(dir, 'project', '.pre-ate-archive', '2026-09-01T12-00-00Z');
    const [outside, file, gone] = [join(dir, 'outside'), join(dir, 'project', 'README.md'), join(dir, 'gone')];
    const kept = Buffer.from([0xef, 0xbb, 0xbf, 0x6b, 0x65, 0x70, 0x74, 0x0d, 0x0a, 0x00, 0xff]);
    mkdirSync(join(archive, 'files'), { recursive: true });
    mkdirSync(outside);
    writeFileSync(join(outside, 'kept.bin'), kept);
    writeFileSync(file, 'readme\n');
    writeFileSync(join(archive, 'MANIFEST.json'), '{ "schema": 1 }\n');
    writeFileSync(join(archive, 'RESTORE.md'), 'steps\n');
    writeFileSync(join(archive, 'files', 'a'.repeat(64)), 'copy\n');
    const junction = join(archive, 'files', 'junction');
    symlinkSync(outside, junction, 'junction');
    // Host point 4: what Node's lstat says a junction is.
    const seen = lstatSync(junction);
    t.diagnostic(`host point 4: lstat of a junction: isSymbolicLink ${seen.isSymbolicLink()}, isDirectory ${seen.isDirectory()}`);
    // A file and a missing path are refused and left as they are.
    const refused = helper(['rmtree'], [file, gone]);
    assert.equal(refused.status, 0, refused.stderr);
    assert.deepEqual(refused.lines, [{ path: file, error: 'a file' }, { path: gone, error: 'missing' }]);
    assert.equal(readFileSync(file, 'utf8'), 'readme\n');
    const out = helper(['rmtree'], [archive]);
    assert.equal(out.status, 0, out.stderr);
    assert.deepEqual(out.lines, [{ path: archive, removed: true, files: 4 }]);
    assert.equal(existsSync(archive), false);
    assert.deepEqual([readdirSync(outside), readFileSync(join(outside, 'kept.bin'))], [['kept.bin'], kept]);
    assert.deepEqual(readdirSync(join(dir, 'project', '.pre-ate-archive')), []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PUB P7 S7b: setup-files restore: each copy comes back byte-exact (a BOM, CRLF, binary), and a file setup created is removed', () => {
  const dir = scratch();
  try {
    const originals = {
      'CLAUDE.md': Buffer.from('﻿# Rules\r\nNever stop.\r\nkeep\r\n'),
      'sub dir/old.events.jsonl': Buffer.from('{"event":"a"}\n{"event":"b"}\n'),
      'bin.dat': Buffer.from(Array.from({ length: 4096 }, (_, i) => (i * 31) % 256)),
    };
    const files = join(dir, '.pre-ate-archive', 'id', 'files');
    mkdirSync(join(dir, 'sub dir'));
    for (const [path, bytes] of Object.entries(originals)) writeFileSync(join(dir, path), bytes);
    const copied = helper(['copy', files], Object.keys(originals).map((path) => join(dir, path)));
    assert.equal(copied.status, 0, copied.stderr);
    // The clean: one file rewritten, one removed, one left; a file setup created.
    writeFileSync(join(dir, 'CLAUDE.md'), '# Rules\nkeep\n');
    rmSync(join(dir, 'sub dir', 'old.events.jsonl'));
    writeFileSync(join(dir, '.gitignore'), '.pre-ate-archive/\n');
    const back = helper(['restore'], [
      ...Object.keys(originals).map((path, at) => JSON.stringify({ from: join(files, copied.lines[at].sha256), to: join(dir, path) })),
      JSON.stringify({ remove: join(dir, '.gitignore') }),
      JSON.stringify({ remove: join(dir, 'never-made.txt') }),
    ]);
    assert.equal(back.status, 0, back.stderr);
    assert.deepEqual(back.lines, [
      ...Object.entries(originals).map(([path, bytes]) => ({ to: join(dir, path), size: bytes.length, sha256: sha(bytes) })),
      { remove: join(dir, '.gitignore'), removed: true },
      { remove: join(dir, 'never-made.txt'), removed: false },
    ]);
    for (const [path, bytes] of Object.entries(originals)) assert.ok(readFileSync(join(dir, path)).equals(bytes), path);
    assert.equal(existsSync(join(dir, '.gitignore')), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The two strings setup's clean never spells (design note 3, section G.5), built from parts so this file holds neither.
const HOOKS_OFF = ['disable', 'All', 'Hooks'].join('');
const CLEAN_VERB = 'cle' + 'an';
test('PUB P7 S7b: the source never spells the two forbidden strings: a scan over hooks/, host/ and skills/', () => {
  const addon = fileURLToPath(new URL('..', import.meta.url));
  const spelled = [];
  const scan = (folder) => {
    if (!existsSync(folder)) return;
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) scan(path);
      else if (entry.isFile()) {
        readFileSync(path, 'utf8').split('\n').forEach((line, at) => {
          const gitClean = new RegExp(`\\bgit\\s+${CLEAN_VERB}\\b`, 'i').test(line)
            || (/\bgit\b/i.test(line) && new RegExp(`(['"\`])${CLEAN_VERB}\\1`, 'i').test(line));
          if (line.toLowerCase().includes(HOOKS_OFF.toLowerCase()) || gitClean) spelled.push(`${path}:${at + 1}`);
        });
      }
    }
  };
  for (const folder of ['hooks', 'host', 'skills']) scan(join(addon, folder));
  assert.deepEqual(spelled, []);
});
