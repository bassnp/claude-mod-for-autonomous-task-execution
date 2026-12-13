// The launcher's tests (launch.mjs; docs/SPEC.md R-38). Its rules are run through its seam, `supervise`, with the
// start, the clock, the wait and the signals handed in, so they take no real time; one test runs the real program on
// the stand-in (fake-claude.mjs), which takes the real wait.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layFake, lines, removeFolder } from './fake-claude.mjs';
import { supervise } from './launch.mjs';

const LAUNCHER = fileURLToPath(new URL('./launch.mjs', import.meta.url));

// Each play is one start's session: it runs `ran` ms (1 s where none is given) and ends with `code` or `signal`;
// `fire` names a signal that reaches the launcher `at` ms before that end. With `duringWait` a signal reaches the
// launcher while it waits, and the wait then never ends by itself. The clock moves only as the plays and the wait move it.
function rig(plays, { platform = 'linux', duringWait } = {}) {
  const r = { clock: 0, starts: [], lines: [], waits: [], kills: [], unraws: 0, order: [], on: {} };
  r.deps = {
    platform,
    now: () => r.clock,
    say: (line) => { r.lines.push(line); r.order.push('say'); },
    unraw: () => { r.unraws += 1; r.order.push('unraw'); },
    onSignal: (name, fn) => { r.on[name] = fn; },
    wait: (ms) => {
      r.waits.push(ms);
      r.order.push('wait');
      if (duringWait !== undefined) { r.on[duringWait](); return new Promise(() => undefined); }
      r.clock += ms;
      return Promise.resolve();
    },
    start: (args) => {
      r.starts.push(args);
      r.order.push('start');
      const play = plays[r.starts.length - 1];
      if (play === undefined) throw new Error('no play for this start');
      const ended = (async () => {
        await null;
        r.clock += (play.ran ?? 1000) - (play.at ?? 0);
        if (play.fire !== undefined) r.on[play.fire]();
        r.clock += play.at ?? 0;
        return { code: play.code ?? null, signal: play.signal ?? null };
      })();
      return { ended, kill: (signal) => { r.kills.push(signal); } };
    },
  };
  return r;
}

async function launched(words, plays, options = {}) {
  const r = rig(plays, options);
  r.code = await supervise(words, options.env ?? {}, r.deps);
  return r;
}

const RESTART = (how, k) => `ate launcher: Claude Code ended ${how}; starting it again with --continue in 5 s (restart ${k} of 3); Ctrl+C stops.`;
const restarts = (r) => r.lines.flatMap((line) => line.match(/\(restart (\d) of 3\)/)?.[1] ?? []).map(Number);

test('PUB P13: the launcher refuses a prompt word, a value after a value, -p, --print and a start inside a session, starting nothing', async () => {
  const cases = [
    { words: ['fix the bug'], says: '"fix the bug" is not an option' },
    { words: ['--model', 'opus', 'extra'], says: '"extra" is not an option' },
    { words: ['--verbose', '-p'], says: '-p is refused' },
    { words: ['--model', 'opus', '--print'], says: '--print is refused' },
    { words: ['--verbose'], env: { CLAUDECODE: '1' }, says: 'inside a Claude Code session' },
  ];
  for (const each of cases) {
    const r = await launched(each.words, [{ code: 0 }], { env: each.env });
    assert.equal(r.code, 2, each.says);
    assert.equal(r.starts.length, 0, each.says);
    assert.equal(r.lines.length, 1, each.says);
    assert.ok(r.lines[0].startsWith('ate launcher: ') && r.lines[0].includes(each.says) && r.lines[0].endsWith(' Nothing started.'), r.lines[0]);
  }
});

test('PUB P13: the launcher ends with the session at a normal end and starts it once', async () => {
  const r = await launched(['--model', 'opus'], [{ code: 0 }, { code: 0 }]);
  assert.equal(r.code, 0);
  assert.deepEqual(r.starts, [['--model', 'opus']]);
  assert.equal(r.lines.length, 1);
  assert.ok(r.lines[0].startsWith('ate launcher: ') && r.lines[0].includes('--continue'), r.lines[0]);
  assert.deepEqual(r.waits, []);
});

test('PUB P13: the launcher starts a session that ended unexpectedly again with --continue, less every resume word', async () => {
  const words = [
    '--model', 'opus', '-c', '--continue', '--continue=x', '-c=y', '--fork-session', '--fork-session=z',
    '-r', 'abc', '--resume', 'def', '--resume=ghi', '-r=jkl', '--resume', '--verbose',
    '--session-id', 'uuid-1', '--session-id=uuid-2', '--add-dir', 'D:/x',
  ];
  const r = await launched(words, [{ code: 1 }, { code: 0 }]);
  assert.equal(r.code, 0);
  assert.deepEqual(r.starts, [words, ['--continue', '--model', 'opus', '--verbose', '--add-dir', 'D:/x']]);
  assert.deepEqual(r.order, ['say', 'start', 'unraw', 'say', 'wait', 'start']);
  assert.equal(r.lines[1], RESTART('with code 1', 1));
  assert.deepEqual(r.waits, [5000]);
});

test('PUB P13: the launcher stops at the fourth quick unexpected end in a row, with its code', async () => {
  const quick = { ran: 1000, code: 3 };
  const r = await launched(['--verbose'], [quick, quick, quick, quick, { code: 0 }]);
  assert.equal(r.code, 3);
  assert.equal(r.starts.length, 4);
  assert.deepEqual(r.starts[3], ['--continue', '--verbose']);
  assert.deepEqual(restarts(r), [1, 2, 3]);
  assert.equal(r.lines.at(-1), 'ate launcher: Claude Code ended with code 3: 4 unexpected ends in a row; not starting it again.');
  const killed = { ran: 1000, signal: 'SIGKILL' };
  const s = await launched([], [killed, killed, killed, killed, { code: 0 }]);
  assert.equal(s.code, 1);
  assert.equal(s.starts.length, 4);
  assert.equal(s.lines[1], RESTART('by signal SIGKILL', 1));
  assert.equal(s.lines.at(-1), 'ate launcher: Claude Code ended by signal SIGKILL: 4 unexpected ends in a row; not starting it again.');
});

test('PUB P13: the launcher counts afresh after a session that ran 10 minutes', async () => {
  const quick = { ran: 1000, code: 1 };
  const r = await launched([], [quick, quick, quick, { ran: 600_000, code: 1 }, quick, quick, quick, { code: 0 }]);
  assert.equal(r.starts.length, 7);
  assert.deepEqual(restarts(r), [1, 2, 3, 1, 2, 3]);
  assert.equal(r.code, 1);
  assert.equal(r.lines.at(-1), 'ate launcher: Claude Code ended with code 1: 4 unexpected ends in a row; not starting it again.');
});

test('PUB P13: the launcher starts nothing after Ctrl+C 1 s before an unexpected end, and restarts after Ctrl+C 3 s before one', async () => {
  const near = await launched([], [{ ran: 5000, fire: 'SIGINT', at: 1000, code: 1 }, { code: 0 }]);
  assert.equal(near.code, 1);
  assert.equal(near.starts.length, 1);
  assert.deepEqual(near.waits, []);
  assert.equal(near.lines.length, 1);
  const far = await launched([], [{ ran: 5000, fire: 'SIGINT', at: 3000, code: 1 }, { code: 0 }]);
  assert.equal(far.code, 0);
  assert.equal(far.starts.length, 2);
  assert.equal(far.lines[1], RESTART('with code 1', 1));
});

test('PUB P13: the launcher starts nothing more after SIGTERM or SIGHUP while the session runs, or Ctrl+C during the wait', async () => {
  const term = await launched([], [{ fire: 'SIGTERM', signal: 'SIGTERM' }, { code: 0 }]);
  assert.equal(term.code, 1);
  assert.equal(term.starts.length, 1);
  assert.deepEqual(term.kills, ['SIGTERM']);
  const hup = await launched([], [{ fire: 'SIGHUP', code: 1 }, { code: 0 }], { platform: 'win32' });
  assert.equal(hup.code, 1);
  assert.equal(hup.starts.length, 1);
  assert.deepEqual(hup.kills, []);
  const termWindows = await launched([], [{ fire: 'SIGTERM', code: 1 }, { code: 0 }], { platform: 'win32' });
  assert.equal(termWindows.code, 1);
  assert.equal(termWindows.starts.length, 1);
  assert.deepEqual(termWindows.kills, []);
  const waiting = await launched([], [{ code: 4 }, { code: 0 }], { duringWait: 'SIGINT' });
  assert.equal(waiting.code, 4);
  assert.equal(waiting.starts.length, 1);
  assert.deepEqual(waiting.waits, [5000]);
  assert.equal(waiting.lines.at(-1), 'ate launcher: stopped; Claude Code is not started again.');
});

test('PUB P13: the real launcher starts the stand-in again with --continue after its first start ends with code 1', { timeout: 60_000 }, async () => {
  const home = mkdtempSync(join(tmpdir(), 'ate-launch-fake-'));
  const project = mkdtempSync(join(tmpdir(), 'ate-launch-dir-'));
  try {
    const claude = layFake(home, { exitCodes: [1, 0] });
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== 'CLAUDECODE'));
    env.ATE_CLAUDE = claude;
    const child = spawn(process.execPath, [LAUNCHER, '--model', 'haiku'], { cwd: project, env, stdio: ['ignore', 'ignore', 'pipe'] });
    let errors = '';
    child.stderr.on('data', (data) => { errors += data.toString(); });
    const guard = setTimeout(() => child.kill(), 30_000);
    const code = await new Promise((resolve) => { child.on('close', (exit) => resolve(exit)); });
    clearTimeout(guard);
    const starts = lines(join(home, 'seen.jsonl')).filter((entry) => entry.event === 'start');
    assert.equal(starts.length, 2);
    assert.deepEqual(starts[0].args, ['--model', 'haiku']);
    assert.deepEqual(starts[1].args, ['--continue', '--model', 'haiku']);
    assert.ok(errors.includes(RESTART('with code 1', 1)), errors);
    assert.equal(code, 0);
  } finally {
    await removeFolder(home);
    await removeFolder(project);
  }
});
