// Phase 17, slice M (DECISIONS 731 (B) (2), 732 (B) (6); 534, 551, 554): refine's attack follows the plan's size and
// converges, as the plan's critic does (727 (B) (3)).
// The refine skill is a file the kit cannot read, so the sentences a planted bug can change are held here.
// Whether the attack ends on a real plan is a model's turn: the live probe's.
// Run with: node --test host/refine-attack.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const REFINE = at('../skills/ate-refine-plan/SKILL.md');
const PLAN = at('../skills/ate-plan/SKILL.md');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};
const attackOf = () => section(textOf(REFINE), '## 2. Attack the plan', '## 3. Ask the operator');
const askOf = () => section(textOf(REFINE), '## 3. Ask the operator', '## 4. Set up');
// §3's paragraph on a change to the plan: where a later attacker goes, and where the attack stops.
const changeOf = () => section(textOf(REFINE), '**A change to the plan**', '## 4. Set up');

test("PUB P17: M refine's first attacker goes on the tier the plan's size gives, a small plan's on ate:opus-high and a large one's on ate:opus-max, briefed from the plan's files alone", () => {
  // DECISIONS 732 (B) (6): the adversarial look before a run (534) at the plan critic's proportionate tier (551).
  assert.ok(attackOf().includes("Dispatch a fresh attacker on the tier the plan's size gives (the plan skill's §1): a small plan's on `ate:opus-high`, a large one's on `ate:opus-max`. Brief it from the plan's files alone: the goal as typed; the paths of `TODO_<NAME>.md`, `DECISIONS.md` and `PLANNING.md`, and of the project; never your reasoning or the plan's history."), 'the first attacker');
  // The size it follows is the plan skill's own.
  assert.ok(section(textOf(PLAN), '## 1. Read first', '## 2.').includes('Size the plan by what you read'), "the plan skill's §1 sizing");
});

// Rebased for Phase 17 fix turn T4 (DECISIONS 773 (3)): a later attacker follows every attacker that raised a blocker or a
// major, not only one whose fix changed a phase's scope or contract; where it goes and how it is briefed are as before.
test("PUB P17: M a later refine attacker goes where an attacker raised a blocker or a major on a phase, on that phase alone and the same tier, briefed with the findings already answered and what changed, and reads only what changed", () => {
  assert.ok(changeOf().includes("Where an attacker raises a blocker or a major on a phase, whether you fixed or declined it and however small a fix was, send a later attacker on that phase alone, on the same tier, briefed as the first with two things more: the findings already answered, each with your response, and what changed since; it reads only what changed."), 'the later attacker');
  // The old loop's fresh attacker, briefed as if nothing had been answered, is gone.
  assert.ok(!textOf(REFINE).includes('send a fresh attacker on that phase alone'), 'no fresh attacker on a changed phase');
});

test('PUB P17: M a finding on text an earlier refine attacker read and did not raise is fixed or declined with no new attacker', () => {
  const change = changeOf();
  const later = change.indexOf('send a later attacker on that phase alone');
  const finding = change.indexOf('A finding on text an earlier attacker read and did not raise is fixed or declined with no new attacker.');
  assert.ok(finding >= 0, 'no new attacker for it');
  assert.ok(later >= 0 && finding > later, 'said after the later attacker');
});

test("PUB P17: M refine's attack stops when an attacker raises no blocker and no major on what changed, and no count of attackers is set", () => {
  assert.ok(changeOf().includes('The attack stops when an attacker raises no blocker and no major on what changed.'), 'the stop rule');
  assert.ok(!textOf(REFINE).includes('or raises only what is answered already'), "the old stop rule's way out is gone");
  // DECISIONS 554: no count to reach or to cap, in the attack (§2) or its later attackers (§3).
  assert.ok(!/\b(\d+|two|three|four|five|six)\s+(more\s+)?(later\s+)?(attackers?|pass(es)?)\b|\bat most\b|\bup to\b/i.test(attackOf() + askOf()), 'no count of attackers');
});
