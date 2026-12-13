// Phase 17, slice C's turn 6 (DECISIONS 595 (2), 657 (5), 662 (2)): the rulebook's lines on ATE's setup and its undo,
// a file the kit cannot read, held here as host/rulebook-backlog.test.mjs holds its backlog section.
// Run with: node --test host/rulebook-setup.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const RULEBOOK = at('../rulebook/RULEBOOK.md');
const REGISTER = at('../hooks/register.tsx');

test("PUB P17: C rulebook: the settings tool's never-unasked list is the change tool's, undo ATE's setup among them, in its words and order", () => {
  const list = "Never do these unasked: start a run, resume a paused or halted run, say a key is in place, sign off the QA, undo ATE's setup, or change a goal.";
  assert.ok(textOf(RULEBOOK).includes(` ${list} `), "the rulebook's settings tool paragraph");
  assert.ok(textOf(REGISTER).includes(`"for the next run. ${list} " +`), "the change tool's description");
});

test("PUB P17: C rulebook: the settings tool's paragraph names setup-undo, done only when the operator asks for it", () => {
  const act = "resumes a paused or halted run, unlocks a rule file for one edit, sets ATE up in this project when the person asks for it (`setup`), and undoes ATE's setup of this project (`setup-undo`), only when the operator asks for it.";
  assert.ok(textOf(RULEBOOK).includes(act), "the rulebook's settings tool paragraph");
});

// Turn 7 (DECISIONS 669 (3)): the `setup` act, in the change tool's words.
test("PUB P17: C rulebook: the settings tool's paragraph names the setup act, setting ATE up in this project when the person asks for it, in the change tool's words", () => {
  const words = 'set ATE up in this project when the person asks for it';
  assert.ok(textOf(RULEBOOK).includes(`, sets ATE up in this project when the person asks for it (\`setup\`), `), "the rulebook's settings tool paragraph");
  assert.ok(textOf(REGISTER).includes(`; ${words}; or undo ATE`), "the change tool's description");
});

// Turn 8 (DECISIONS 671 (2)): the refine skill's never-unasked list is the rulebook's, word for word.
test("PUB P17: C refine skill: its never-unasked list is the rulebook's, in its words and order", () => {
  const list = "start a run, resume a paused or halted run, say a key is in place, sign off the QA, undo ATE's setup, or change a goal.";
  assert.ok(textOf(RULEBOOK).includes(` Never do these unasked: ${list} `), "the rulebook's settings tool paragraph");
  const skill = textOf(at('../skills/ate-refine-plan/SKILL.md'));
  assert.ok(skill.includes(`You may do any act that can be undone, each said in your reply with its way to undo it. You never do these unasked: ${list} A goal changes only on the operator's own words.`), "the refine skill's never-unasked list");
});

test("PUB P17: C setup skill: with an empty id line it says asking for ATE's setup in plain words, or typing /ate setup, sets ATE up", () => {
  const line = "If that line is empty, ATE did not start you and no scan is open: say in one line that asking for ATE's setup in plain words, or typing `/ate setup`, sets ATE up, and end the turn there.";
  assert.ok(textOf(at('../skills/ate-setup/SKILL.md')).includes(line), "the setup skill's empty-id line");
});

test("PUB P17: C rulebook: the locked records name neither the relay's .ate-host/ nor NODE.json", () => {
  const text = textOf(RULEBOOK);
  assert.ok(text.includes("- Locked in every mode: ATE's own folder, its records (`.ate/`), Claude Code's plugin folders,"), "the rulebook's locked line");
  assert.deepEqual(['.ate-host', 'NODE.json'].filter((name) => text.includes(name)), [], 'no rulebook line names the relay');
});
