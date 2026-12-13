// ATE's launcher: starts Claude Code in this folder, as plain `claude` would, and starts it again with
// `claude --continue` after an unexpected end (a crash, a kill), at most three times in a row. A normal end, and an
// end the operator caused (Ctrl+C, SIGTERM, SIGHUP or a closed window), is never followed by a start. ATE's own
// takeover of the run is the add-on's; the launcher only starts the session again. It cannot help after a power cut
// or a PC restart. Every line it writes goes to standard error and starts `ate launcher:`. It writes no file.
//
// Usage: node <ATE's folder>/host/launch.mjs [claude's options]
// Its words are claude's options, and options only: a prompt word, -p and --print are refused, and so is a start
// inside a Claude Code session. It exits 2 for refused words; 1 when Claude Code cannot be found or started; the
// session's own code at an end it does not follow with a start (1 for an end by a signal); and, after the fourth
// unexpected end in a row, that end's code (1 for a signal).
import { spawn, spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { findClaude, onDisk, startPlan, systemProgram } from './find.mjs';

const SAY = 'ate launcher: ';
const LIMIT = 3;
const WAIT_MS = 5000;
const CTRL_C_MS = 2000;
const RESET_MS = 600_000;

// Why the words cannot start a session, or null. A word with no leading dash must follow one that has one: a prompt
// would be sent again at every restart, and a value goes right after its option.
export function refusal(words, env) {
  if (env.CLAUDECODE !== undefined) return 'this terminal is inside a Claude Code session (CLAUDECODE is set): start the launcher from a terminal of its own.';
  for (const [i, word] of words.entries()) {
    if (word === '-p' || word === '--print') return `${word} is refused: ATE's launcher starts an interactive session.`;
    if (!word.startsWith('-') && (i === 0 || !words[i - 1].startsWith('-'))) return `${JSON.stringify(word)} is not an option: a prompt would be sent again at every restart, and a value goes right after its option.`;
  }
  return null;
}

// The words of a start again: --continue, then the first start's words less every word that names a conversation of
// its own (each with its = form), and the value after -r, --resume or --session-id where it has no leading dash.
const RESUME = /^(-c|--continue|--fork-session|-r|--resume|--session-id)(=|$)/;
const TAKES_VALUE = /^(-r|--resume|--session-id)$/;
export function continueWords(words) {
  const kept = [];
  for (let i = 0; i < words.length; i += 1) {
    if (!RESUME.test(words[i])) kept.push(words[i]);
    else if (TAKES_VALUE.test(words[i]) && i + 1 < words.length && !words[i + 1].startsWith('-')) i += 1;
  }
  return ['--continue', ...kept];
}

// The rules, with everything they touch handed in:
//   start(args)  starts a session: { ended, kill(signal) }, `ended` a promise of { code, signal } at its end, which
//                rejects (or start throws) when it cannot be started
//   now()  the clock in ms;  wait(ms)  a promise that ends after ms;  say(line)  writes one line
//   onSignal(name, fn)  calls fn when SIGINT, SIGTERM or SIGHUP reaches the launcher
//   unraw()  takes the terminal out of raw mode;  platform  process.platform
// Returns the launcher's exit code.
export async function supervise(words, env, deps) {
  const refused = refusal(words, env);
  if (refused !== null) { deps.say(`${SAY}${refused} Nothing started.`); return 2; }
  let ctrlC = null;
  let stop = false;
  let waking = null;
  let session = null;
  // While the session runs, Ctrl+C is the session's: its time is noted. In the wait, it stops the launcher.
  deps.onSignal('SIGINT', () => {
    if (waking === null) ctrlC = deps.now();
    else { stop = true; waking(); }
  });
  // SIGTERM and SIGHUP stop the launcher. Off Windows SIGTERM is passed on to the session; SIGHUP reaches the session
  // from the terminal itself, as Windows' close of the window does.
  const told = (signal) => () => {
    stop = true;
    if (waking !== null) waking();
    else if (signal === 'SIGTERM' && deps.platform !== 'win32' && session !== null) session.kill('SIGTERM');
  };
  deps.onSignal('SIGTERM', told('SIGTERM'));
  deps.onSignal('SIGHUP', told('SIGHUP'));
  deps.say(`${SAY}starting Claude Code; if it ends unexpectedly (a crash, a kill), it is started again with --continue, at most ${LIMIT} times in a row.`);
  let args = words;
  let inRow = 0;
  for (;;) {
    const began = deps.now();
    let end;
    try {
      session = deps.start(args);
      end = await session.ended;
    } catch (error) {
      deps.say(`${SAY}launch failed: ${error.message}`);
      return 1;
    } finally {
      session = null;
    }
    const code = end.signal ? 1 : end.code;
    const at = deps.now();
    if (end.code === 0 || stop || (ctrlC !== null && at - ctrlC <= CTRL_C_MS)) return code;
    if (at - began >= RESET_MS) inRow = 0;
    inRow += 1;
    const how = end.signal ? `by signal ${end.signal}` : `with code ${end.code}`;
    deps.unraw();
    if (inRow > LIMIT) {
      deps.say(`${SAY}Claude Code ended ${how}: ${inRow} unexpected ends in a row; not starting it again.`);
      return code;
    }
    deps.say(`${SAY}Claude Code ended ${how}; starting it again with --continue in 5 s (restart ${inRow} of ${LIMIT}); Ctrl+C stops.`);
    await new Promise((resolve) => { waking = resolve; deps.wait(WAIT_MS).then(resolve); });
    waking = null;
    if (stop) { deps.say(`${SAY}stopped; Claude Code is not started again.`); return code; }
    args = continueWords(words);
  }
}

// ---- the program's own run --------------------------------------------------------------------------

// The session starts in this folder, with this terminal and this environment, in the launcher's own process group,
// Claude Code found on PATH and started by find.mjs's plan.
function startHere(args) {
  const platform = process.platform;
  const addDirs = args.flatMap((arg, i) => (arg === '--add-dir' && i + 1 < args.length ? [args[i + 1]] : arg.startsWith('--add-dir=') ? [arg.slice(10)] : []));
  const hands = { ...onDisk, platform, env: process.env, dir: process.cwd(), addDirs };
  const claude = findClaude(hands);
  const cmd = platform === 'win32' && /\.cmd$/i.test(claude) ? systemProgram('cmd', hands) : undefined;
  const plan = startPlan(claude, args, { platform, cmd });
  const child = spawn(plan.file, plan.args, { cwd: process.cwd(), env: process.env, stdio: 'inherit', ...plan.options });
  const ended = new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve({ code, signal }));
  });
  return { ended, kill: (signal) => child.kill(signal) };
}

// A killed session can leave the terminal raw, and then Ctrl+C would not reach the launcher. Turning raw mode off on a
// handle that never turned it on changes nothing, so on Windows it is turned on and off (the console's own input
// flags back); elsewhere stty sets the terminal sane.
function unraw() {
  if (!process.stdin.isTTY) return;
  if (process.platform === 'win32') {
    process.stdin.setRawMode(true);
    process.stdin.setRawMode(false);
    process.stdin.pause();
  } else {
    spawnSync('/bin/stty', ['sane'], { stdio: 'inherit' });
  }
}

const isMain = (() => {
  try {
    const ran = realpathSync(process.argv[1] ?? '');
    const self = realpathSync(fileURLToPath(import.meta.url));
    return process.platform === 'win32' ? ran.toLowerCase() === self.toLowerCase() : ran === self;
  } catch {
    return false;
  }
})();

if (isMain) {
  const code = await supervise(process.argv.slice(2), process.env, {
    platform: process.platform,
    start: startHere,
    now: () => Date.now(),
    wait: (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }),
    say: (line) => { process.stderr.write(`${line}\n`); },
    onSignal: (name, fn) => { process.on(name, fn); },
    unraw,
  });
  process.exit(code);
}
