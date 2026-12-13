// Test support, never part of a run: a stand-in for `claude` that the launcher's test starts on the real system, and
// the helpers that lay it out and read what it saw. Each start writes one line and ends at once with the code the test
// gives it, so the launcher's start again is tested in seconds; no test starts the real program.
//
// As a program it is started by a shim that layFake writes: node fake-claude.mjs --play <home> <the launcher's arguments>
//   <home>/play.json   what to play (below)
//   <home>/seen.jsonl  what it saw: one `start` line per start, with its arguments
// What to play, optional:
//   exitCodes    the code each start ends with, by its count of `start` lines in seen.jsonl (the first start the
//                first code; 0 past the last, and 0 for every start where none is given)
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);

function play(home, args) {
  const plan = JSON.parse(readFileSync(join(home, 'play.json'), 'utf8'));
  const seen = join(home, 'seen.jsonl');
  appendFileSync(seen, `${JSON.stringify({ event: 'start', args })}\n`);
  process.exit((plan.exitCodes ?? [])[lines(seen).filter((entry) => entry.event === 'start').length - 1] ?? 0);
}

if (process.argv[2] === '--play') play(process.argv[3], process.argv.slice(4));

// ---- for the tests ------------------------------------------------------------------------------

// Lays the stand-in out in `home`, a folder outside every session's folder, and returns the path to give the launcher
// as ATE_CLAUDE: on Windows a .cmd shim, as npm's are; elsewhere a script that can be started (written, not proven).
export function layFake(home, plan = {}) {
  mkdirSync(home, { recursive: true });
  writeFileSync(join(home, 'play.json'), JSON.stringify(plan));
  if (process.platform === 'win32') {
    writeFileSync(join(home, 'claude.cmd'), `@"${process.execPath}" "${SELF}" --play "${home}" %*\r\n`);
    return join(home, 'claude.cmd');
  }
  writeFileSync(join(home, 'claude'), `#!/bin/sh\nexec "${process.execPath}" "${SELF}" --play "${home}" "$@"\n`, { mode: 0o755 });
  return join(home, 'claude');
}

// The lines of a JSON-lines file so far; none when it is not there. A last line that is still being written is left.
export function lines(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
}

// Removes a test's folder; one that a process still holds on Windows is tried again.
export async function removeFolder(folder) {
  for (let tries = 1; ; tries += 1) {
    try { return rmSync(folder, { recursive: true, force: true }); } catch (error) {
      if (!['EBUSY', 'EPERM', 'ENOTEMPTY'].includes(error.code) || tries === 50) throw error;
      await sleep(100);
    }
  }
}
