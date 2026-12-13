// Phase 17, slice M (DECISIONS 732 (B) (1), (4), (5), (8); validator 69's live probe): the plan page's steps are never
// skipped, the plan checker runs alone on its line, a change that adds or removes a phase is large, and the plan's
// RESUME.md says how the run starts. The skills and the template are files the kit cannot read, so the sentences a
// planted bug can change are held here. What a session does with them is a model's turn: the live probe's.
// Run with: node --test host/plan-steps.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const PLAN = at('../skills/ate-plan/SKILL.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = at('../skills/ate-phase/RUN_LIFE.md');
const RESUME = at('../skills/ate-plan/templates/RESUME.md');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = to === undefined ? text.length : text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to ?? 'the end'}"`);
  return text.slice(start, end);
};
const lifeOf = () => textOf(RUN_LIFE);

test("PUB P17: M the page's check, its four checkers and its commit run at every draw of the page, and an ask for speed skips none", () => {
  const page = section(textOf(PLAN), '## 7. The plan page', '## 8. The four checkers');
  // Rebased for Phase 17 fix turn Q (DECISIONS 748 (D) (1)): the last look runs at every draw too.
  const never = page.indexOf("- **Never skipped.** The page's check, the four checkers of §8, the last look and the commit run at every draw of the page, the first and each redraw, refine's and a run's among them: an ask for the page now, or for speed, shortens the talk, never these.");
  assert.ok(never >= 0, 'the never-skipped bullet');
  // At the end of §7's list, after its commit's bullet.
  assert.ok(never > page.indexOf('- **Keep it in git.**') && page.indexOf('\n- ', never + 1) < 0, "§7's last bullet");
});

test('PUB P17: M the plan checker runs alone on its line, as written, from the project\'s root, never after a cd or a Set-Location', () => {
  const checker = section(textOf(PLAN), '## 6. The checker', '## 7. The plan page');
  const command = checker.indexOf('node "${CLAUDE_SKILL_DIR}/check-plan.mjs" TODO_<NAME>.md');
  const alone = checker.indexOf("Run it alone on its line, as written, from the project's root: never after a `cd`, a `Set-Location` or another command. ATE's guard lets that one command through and refuses a line that adds to it, since the line then names ATE's own folder.");
  assert.ok(alone >= 0, 'alone on its line');
  assert.ok(command >= 0 && alone > command, "said after the checker's command");
  // The phase skill's small change runs the same checker, and says so.
  assert.ok(lifeOf().includes('TODO_<NAME>.md` until it prints PASS, alone on its line as the plan skill\'s §6 says)'), "the phase skill's small change");
});

test('PUB P17: M a change that adds or removes a phase is large: planned in a pause, and taken into the run at the resume', () => {
  const life = lifeOf();
  assert.ok(life.includes('It is large where it changes a goal, a phase already started (the one in hand among them), or what the run delivers, or adds or removes a phase; anything else is small.'), 'the size rule');
  const large = section(life, '  - Large:', '  - Either way');
  assert.ok(large.includes('`ate_change` with `action: "pause"`'), 'planned in a pause');
  assert.ok(large.includes('`ate_change` with `action: "resume"` and their words as they typed them, which lifts the pause, takes into the run the phases the plan now adds and drops those not yet started that it no longer has, and sends the run on;'), 'taken in at the resume');
});

test("PUB P17: M the plan's RESUME.md says the run starts on the operator's yes in plain words or /ate run", () => {
  const lines = textOf(RESUME).split('\n');
  assert.equal(lines[4], "Next step: the operator's yes to the plan page starts refine; then the operator's yes to start, in plain words, or `/ate run «NAME»`, starts the run. A fresh session continues from these files alone.", 'its next step');
  assert.ok(!textOf(RESUME).includes('then type `/ate run'), 'no typed run alone');
});
