// Phase 17, slice L (DECISIONS 727 (B) (3); 551, 554, the operator's proportionate effort): the plan's critic converges.
// The plan skill and the rulebook are files the kit cannot read, so the sentences a planted bug can change are held here.
// Whether the loop ends on a real plan is a model's turn: the live probe's.
// Run with: node --test host/plan-critic.test.mjs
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
const criticOf = () => section(textOf(PLAN), '## 5. The critic', '## 6. The checker');

test("PUB P17: L the plan's critic goes on the tier §1's sizing gives, a small plan's on ate:opus-high and a large one's on ate:opus-max, and the rulebook's §8 line on ate:opus-max says the same", () => {
  assert.ok(criticOf().includes("Dispatch one fresh critic on the tier §1's sizing gives: a small plan's critic on `ate:opus-high`, a large one's on `ate:opus-max`."), 'the tier by size');
  assert.ok(section(textOf(PLAN), '## 1. Read first', '## 2.').includes('Size the plan by what you read'), "§1's sizing");
  const max = textOf(RULEBOOK).split('\n').filter((line) => line.startsWith('- `ate:opus-max`:'));
  assert.equal(max.length, 1, "§8's line on ate:opus-max");
  // Rewritten for Phase 21 slice E (DECISIONS 885 (3)): the line no longer calls ate:opus-max the fresh checker of a phase
  assert.equal(max[0], "- `ate:opus-max`: the hardest work, and the critic of a large plan (a small plan's critic is on `ate:opus-high`).");
});

test('PUB P17: L a later critic pass is briefed with the findings already answered and the phases changed since the last pass, and reads only what changed', () => {
  assert.ok(criticOf().includes('It goes on the same tier, briefed as the first with two things more: the findings already answered, each with your response, and the phases changed since the last pass; it reads only what changed.'), 'the later pass');
});

test('PUB P17: L a finding on text an earlier critic pass read and did not raise is fixed or declined with no new pass', () => {
  const response = section(criticOf(), 'Address each blocker and major in the plan', 'Record every finding and your response under Critic');
  assert.ok(response.includes('A finding on text an earlier pass read and did not raise is fixed or declined with no new pass.'), 'no new pass for it');
});

test("PUB P17: L the critic's loop stops when a pass raises no blocker and no major on what changed, and no count of passes is set", () => {
  const critic = criticOf();
  assert.ok(critic.includes('The loop stops when a pass raises no blocker and no major on what changed;'), 'the stop rule');
  // DECISIONS 554: no count to reach or to cap.
  assert.ok(!/\b(\d+|one|two|three|four|five|six)\s+(more\s+)?(critic\s+)?pass(es)?\b|\bat most\b|\bup to\b/i.test(critic), 'no count of passes');
});
