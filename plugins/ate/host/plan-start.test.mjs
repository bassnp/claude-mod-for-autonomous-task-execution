// Phase 17, slice L (DECISIONS 727 (B) (2); 529, 531): plain words start the plan, setup's question answered among them.
// The rulebook and the plan skill are files the kit cannot read, so the sentences a planted bug can change are held here.
// Whether a session invokes the skill on such words is a model's turn: the live probe's.
// Run with: node --test host/plan-start.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const PLAN = at('../skills/ate-plan/SKILL.md');
const RULEBOOK = at('../rulebook/RULEBOOK.md');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};
// The plan skill's front-matter description, unquoted.
const descriptionOf = (text) => {
  const line = text.split('\n').find((each) => each.startsWith('description: '));
  assert.ok(line, 'the front matter has a description');
  return JSON.parse(line.slice('description: '.length));
};

test("PUB P17: L the rulebook's §3 sends the operator's ask to plan, or their answer to setup's question, to the ate-plan skill with their words as the goal, and nothing of that work is built before the plan's yes", () => {
  const operator = section(textOf(RULEBOOK), '## 3. The operator', '## 4.');
  assert.ok(operator.includes("When the operator asks you to plan work, or names what to build in answer to setup's question, invoke the `ate-plan` skill with their words as the goal, and build nothing of that work before the plan's yes."), "the rulebook's §3 sentence");
});

test("PUB P17: L the plan skill's description says it starts on an ask to plan or on what to build named in answer to setup's question, the operator's words the goal, and nothing is built before the plan's yes", () => {
  const description = descriptionOf(textOf(PLAN));
  assert.ok(description.includes("Use on /ate plan, or when the operator asks to plan, scope or lay out work for ATE, or names what to build in answer to setup's question: their words are the goal."), description);
  assert.ok(description.includes("It plans and never builds; nothing of the work is built before the plan's yes."), description);
});
