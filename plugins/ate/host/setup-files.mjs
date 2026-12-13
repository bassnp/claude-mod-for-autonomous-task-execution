// Setup's byte work (docs/SPEC.md L-153 to L-157): what the add-on cannot do through
// `$.fs`, which has no delete, no byte write and no copy. The add-on runs it as `$.process.run([node, this file, verb,
// ...])`, with the Node its finder found. Node built-ins only. Every file is read and written as a stream; a link, a
// junction included, is never followed: `lstat` says what the path itself is. The verbs, each answering one JSON line
// per line of standard input, in the same order:
//   hash: paths; `{ path, size, sha256 }` for a regular file, `{ path, error }` for anything else (a folder, a link, a
//   missing path).
//   copy <dir>: paths; each regular file copied into <dir> (made as needed) under its own SHA-256 as its only name, so
//   identical content shares one file; `{ path, size, sha256 }` or `{ path, error }`.
//   head <root> <dir>: paths from <root>; each one's version in the commit HEAD names, as git holds its bytes (`git -C
//   <root> cat-file blob HEAD:./<path>`, git started from this file's own folder), copied into <dir> as `copy` does;
//   `{ path, size, sha256 }`, or `{ path, error: 'git: ...' }` for a path HEAD does not hold.
//   remove: paths; a regular file is removed: `{ path, removed: true }`; a folder, a link or a missing path is left
//   as it is: `{ path, error }`.
//   restore: JSON lines `{ from, to }` (the copy put back at `to`, made as needed, then hashed: `{ to, size, sha256 }`)
//   or `{ remove }` (a file setup created, removed: `{ remove, removed }`, false where it is not there); `{ ..., error }`.
//   rmtree: folder paths (an expired backup); each folder's tree is removed from the bottom up, and a link or
//   junction inside is unlinked as itself, never followed: `{ path, removed: true, files }`, `files` counting what was
//   unlinked; a link, a file or a missing path is left as it is: `{ path, error }`.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, lstatSync, mkdirSync, readdirSync, renameSync, rmdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const failure = (error) => `cannot be read (${error?.code ?? error?.message ?? String(error)})`;

// What the path itself is: null for a regular file, or why it is not one.
function notFile(path) {
  let stat;
  try {
    stat = lstatSync(path);
  } catch (error) {
    return error?.code === 'ENOENT' ? 'missing' : failure(error);
  }
  if (stat.isSymbolicLink()) return 'a link';
  if (stat.isDirectory()) return 'a folder';
  if (!stat.isFile()) return 'not a regular file';
  return null;
}

async function hashOne(path) {
  const why = notFile(path);
  if (why !== null) return { path, error: why };
  const digest = createHash('sha256');
  let size = 0;
  try {
    for await (const chunk of createReadStream(path)) {
      digest.update(chunk);
      size += chunk.length;
    }
  } catch (error) {
    return { path, error: failure(error) };
  }
  return { path, size, sha256: digest.digest('hex') };
}

// A stream written into <dir> under a passing name while it is hashed, then named by its SHA-256; where that name is
// there already, the same bytes are, and the new copy is dropped.
let parts = 0;
async function toPart(source, dir) {
  mkdirSync(dir, { recursive: true });
  const part = join(dir, `.part-${process.pid}-${parts++}`);
  const digest = createHash('sha256');
  let size = 0;
  const out = createWriteStream(part, { flags: 'wx' });
  try {
    for await (const chunk of source) {
      digest.update(chunk);
      size += chunk.length;
      if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
    }
    await new Promise((resolve, reject) => out.end((error) => (error ? reject(error) : resolve())));
  } catch (error) {
    out.destroy();
    drop(part);
    throw error;
  }
  return { part, size, sha256: digest.digest('hex') };
}
function drop(part) {
  try { unlinkSync(part); } catch { /* the part was never made */ }
}
function named({ part, size, sha256 }, dir) {
  if (existsSync(join(dir, sha256))) unlinkSync(part);
  else renameSync(part, join(dir, sha256));
  return { size, sha256 };
}
const intoStore = async (source, dir) => named(await toPart(source, dir), dir);

async function copyOne(path, dir) {
  const why = notFile(path);
  if (why !== null) return { path, error: why };
  try {
    return { path, ...(await intoStore(createReadStream(path), dir)) };
  } catch (error) {
    return { path, error: failure(error) };
  }
}

// git started from this file's own folder, never the project's, so no program in the project is taken for it.
const OWN_FOLDER = dirname(fileURLToPath(import.meta.url));
async function headOne(root, path, dir) {
  const child = spawn('git', ['-C', root, 'cat-file', 'blob', `HEAD:./${path}`], { cwd: OWN_FOLDER, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  const errors = [];
  child.stderr.on('data', (chunk) => errors.push(chunk));
  const exit = new Promise((resolve) => {
    child.on('error', (error) => resolve({ code: -1, error }));
    child.on('close', (code) => resolve({ code }));
  });
  let held;
  try {
    held = await toPart(child.stdout, dir);
  } catch (error) {
    await exit;
    return { path, error: `git: ${failure(error)}` };
  }
  const ended = await exit;
  if (ended.code !== 0) {
    // A path HEAD does not hold: what git wrote is dropped, and git's first line says why.
    drop(held.part);
    const said = Buffer.concat(errors).toString('utf8').split('\n').map((line) => line.trim()).find((line) => line !== '');
    return { path, error: `git: ${said ?? ended.error?.code ?? `exit ${ended.code}`}` };
  }
  return { path, ...named(held, dir) };
}

function removeOne(path) {
  const why = notFile(path);
  if (why !== null) return { path, error: why };
  try {
    unlinkSync(path);
    return { path, removed: true };
  } catch (error) {
    return { path, error: failure(error) };
  }
}

// A folder emptied and removed: what `lstat` calls a folder is entered, anything else (a file, a link, a junction) is
// unlinked as itself. The count of what was unlinked.
function emptied(dir) {
  let count = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const stat = lstatSync(path);
    if (!stat.isSymbolicLink() && stat.isDirectory()) count += emptied(path);
    else {
      unlinkSync(path);
      count += 1;
    }
  }
  rmdirSync(dir);
  return count;
}

function rmtreeOne(path) {
  const why = notFile(path);
  if (why !== 'a folder') return { path, error: why ?? 'a file' };
  try {
    return { path, removed: true, files: emptied(path) };
  } catch (error) {
    return { path, error: failure(error) };
  }
}

async function restoreOne(line) {
  let order;
  try {
    order = JSON.parse(line);
  } catch {
    return { error: 'not a JSON line' };
  }
  if (typeof order?.remove === 'string') {
    const why = notFile(order.remove);
    if (why === 'missing') return { remove: order.remove, removed: false };
    if (why !== null) return { remove: order.remove, error: why };
    try {
      unlinkSync(order.remove);
      return { remove: order.remove, removed: true };
    } catch (error) {
      return { remove: order.remove, error: failure(error) };
    }
  }
  if (typeof order?.from !== 'string' || typeof order?.to !== 'string') return { error: 'neither { from, to } nor { remove }' };
  const why = notFile(order.from);
  if (why !== null) return { to: order.to, error: `its copy is ${why}` };
  const there = notFile(order.to);
  if (there !== null && there !== 'missing') return { to: order.to, error: there };
  // Written beside the file under a passing name, then put in its place.
  const part = `${order.to}.ate-restore-${process.pid}`;
  try {
    mkdirSync(dirname(order.to), { recursive: true });
    const out = createWriteStream(part, { flags: 'wx' });
    for await (const chunk of createReadStream(order.from)) if (!out.write(chunk)) await new Promise((resolve) => out.once('drain', resolve));
    await new Promise((resolve, reject) => out.end((error) => (error ? reject(error) : resolve())));
    renameSync(part, order.to);
  } catch (error) {
    drop(part);
    return { to: order.to, error: failure(error) };
  }
  const back = await hashOne(order.to);
  return back.error === undefined ? { to: order.to, size: back.size, sha256: back.sha256 } : { to: order.to, error: back.error };
}

async function input() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8').split(/\r?\n/).filter((line) => line !== '');
}
const answer = (line) => process.stdout.write(`${JSON.stringify(line)}\n`);

const [verb, ...rest] = process.argv.slice(2);
if (verb === 'hash') {
  for (const path of await input()) answer(await hashOne(path));
} else if (verb === 'copy' && rest.length === 1) {
  for (const path of await input()) answer(await copyOne(path, rest[0]));
} else if (verb === 'head' && rest.length === 2) {
  for (const path of await input()) answer(await headOne(rest[0], path, rest[1]));
} else if (verb === 'remove') {
  for (const path of await input()) answer(removeOne(path));
} else if (verb === 'restore') {
  for (const line of await input()) answer(await restoreOne(line));
} else if (verb === 'rmtree') {
  for (const path of await input()) answer(rmtreeOne(path));
} else {
  process.stderr.write(`setup-files: no verb ${verb ?? '(none)'} with these arguments; this version knows hash, copy <dir>, head <root> <dir>, remove, restore and rmtree\n`);
  process.exitCode = 2;
}
