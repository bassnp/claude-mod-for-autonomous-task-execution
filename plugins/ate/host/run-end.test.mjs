// Phase 17, fix turn T9 (DECISIONS 808 (A) (3); fix turn T8b's issue 3, T8's point in DECISIONS 807): the phase skill's
// words at the run's end agree with ATE's lines as built: the end kick's held line (the page committed before the 🔵),
// the done page's hold (the plan checker alone on the page, the commit by path, then ⏳) and the commit of what the
// complete line names (ATE's own writes among them) before what next. Words only, read from the skill file and from
// ATE's own source, so they are held here; what a session does with them is the live probe's step 8.
// Run with: node --test host/run-end.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const PHASE = fileURLToPath(new URL('../skills/ate-phase/RUN_LIFE.md', import.meta.url));
const REGISTER = fileURLToPath(new URL('../hooks/register.tsx', import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
// §5's one line that holds the words given, its backticks dropped, so a step reads as ATE's line says it.
const lifeLine = (words) => {
  const text = textOf(PHASE);
  const start = text.indexOf('- **`page: stale` on the line.**');
  assert.ok(start >= 0, "the phase skill's RUN_LIFE.md has the run's life");
  const lines = text.slice(start).split('\n').filter((line) => line.includes(words));
  assert.equal(lines.length, 1, `one line of §5 holds "${words}"`);
  return lines[0].replace(/`/g, '');
};
// The source line of ATE's that holds the words given (its own words, as the session gets them).
const ateLine = (words) => {
  const lines = textOf(REGISTER).split('\n').filter((line) => line.includes(words));
  assert.ok(lines.length >= 1, `ATE's source holds "${words}"`);
  return lines.join('\n');
};
const agree = (skill, ate, steps) => {
  for (const step of steps) {
    assert.ok(ate.includes(step), `ATE's line says "${step}"`);
    assert.ok(skill.toLowerCase().includes(step.toLowerCase()), `§5 says "${step}" as ATE's line does`);
  }
};

test("PUB P17: T9 the phase skill's §5 says what the session does at the done page's hold, as ATE's hold kick says it: the plan checker alone on the page until Page: PASS, the commit with the plan's files by path, then ⏳", () => {
  const skill = lifeLine("ATE's line says the run's completion is held");
  const ate = `${ateLine("The run's completion is held: ")}\n${ateLine("and commit it with the plan's files, by path; the run completes once that is on record.")}`;
  agree(skill, ate, [
    "The run's completion is held",
    'Redraw the page marked done',
    'run the plan checker alone on it until Page: PASS',
    "commit it with the plan's files, by path",
    'the run completes once that is on record',
    'End your turn with ⏳ HANDS OFF STOP',
  ]);
  // Phase 18 fix turn A (DECISIONS 818 (B) (3)): the operator's own way on, typed or asked through ATE's tool.
  assert.ok(skill.includes('their own resume completes it as it stands, typed by them'), "§5 names the operator's own way on, as the hold's box does");
});

test("PUB P17: T9 the phase skill's §5 commits what ATE's complete line names as uncommitted, ATE's own writes among them, before what next and the 🟢, as that line says it", () => {
  const skill = lifeLine("Where ATE's line says the run is complete and names changes that stand uncommitted");
  const ate = `${ateLine('Uncommitted changes stand (')}\n${ateLine("commit the plan's files by path before you ask what next")}`;
  agree(skill, ate, ["ATE's own writes among them", 'commit them by path before you ask what next']);
  assert.ok(skill.includes('end 🟢 COMPLETION STOP only after that commit'), '§5 puts the 🟢 after the commit');
});

test("PUB P17: T9 the phase skill's §5 commits the done page before the QA ask and its 🔵, as the end kick's held line says it", () => {
  const skill = lifeLine('**The end.**');
  const ate = `${ateLine("Once the page is redrawn marked done, commit it with the plan's files, by path.")}\n${ateLine('once the page is committed, end your turn with 🔵 HANDOFF STOP')}`;
  agree(skill, ate, ["Once the page is redrawn marked done, commit it with the plan's files, by path.", 'once the page is committed']);
  assert.ok(skill.indexOf("commit it with the plan's files, by path") < skill.indexOf('Ask the operator for the QA sign-off'), '§5 commits the page before the ask');
});
