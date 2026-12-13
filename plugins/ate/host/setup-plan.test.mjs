// Phase 17, slice L (DECISIONS 727 (B) (1) and (4)): the setup skill's last line and the plan skill's template copies.
// Files the kit cannot read, so the sentences a planted bug can change are held here, as host/setup-skill.test.mjs and
// host/plan.test.mjs hold theirs. What only a model's turn can show (the session asking what to build, the copies made
// by the Read and Write tools) is the live probe's.
// Run with: node --test host/setup-plan.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const SETUP = at('../skills/ate-setup/SKILL.md');
const PLAN = at('../skills/ate-plan/SKILL.md');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = to === undefined ? text.length : text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};

// 727 (B) (1): ATE's own line after the skill's names the undo and asks what to build; the skill's line restates neither.
test("PUB P17: L the setup skill's last line says how many rows ATE took and refused and that ATE makes the changes and says what it changed, and restates neither the undo nor the next step, which ATE's own line gives", () => {
  const end = section(textOf(SETUP), '## 4.');
  assert.ok(end.includes('That line says how many rows ATE took and how many it refused, as the answer said, and that ATE now makes the changes and says what it changed: no banner, no table, no hash, no path of the backup.'), 'the rows and the changes');
  assert.ok(end.includes("It restates neither the undo nor the next step: ATE's own line after it gives both."), "ATE's line gives both");
  assert.deepEqual(['/ate setup undo', '/ate plan', 'puts it all back'].filter((words) => end.includes(words)), [], 'no undo and no next step in the skill');
});

// 727 (B) (4): ATE's guard refuses a shell line that names ATE's own folder, and the guard stands (the rulebook's §7).
test("PUB P17: L the plan skill copies each template by the Read and Write tools, at each of its four copies, and says once why: ATE's guard refuses a shell command that names ATE's own folder", () => {
  const text = textOf(PLAN);
  const why = "ATE's guard refuses a shell command that names ATE's own folder";
  assert.equal(text.split(why).length, 2, 'the why, said once');
  assert.ok(text.includes(`never by a shell command: ${why}`), 'never by a shell command');
  const BY = 'read with the Read tool and written with the Write tool';
  for (const [from, to, names] of [
    ['## 1. Read first', '## 2.', '`${CLAUDE_SKILL_DIR}/templates/PLANNING.md`'],
    ['## 3. The talk, in rounds', '## 4.', '`templates/DECISIONS.md`'],
    ['## 4. Draft the plan', '## 5.', 'From `${CLAUDE_SKILL_DIR}/templates/`'],
    ['## 7. The plan page', '## 8.', '`${CLAUDE_SKILL_DIR}/../../page/plan.html`'],
  ]) {
    const lines = section(text, from, to).split('\n').filter((line) => line.includes(names));
    assert.equal(lines.length, 1, `${from}: one line names ${names}`);
    assert.ok(lines[0].includes(BY), `${from}: the copy of ${names} is ${BY}`);
  }
});
