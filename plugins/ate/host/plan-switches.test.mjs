// Phase 17 slice F, §7 (DECISIONS 666, 706 (F)(1)): `/ate arm`'s two switches are set in planning. The plan keeps them as
// two optional lines under `## Constraints`, each written by `/ate plan` only where the operator said so: new packages
// need a yes (naming any that are fine), and the context rebuild off. With neither, a run never stops for a package and
// the rebuild stays on. The checker passes a plan with both lines and a plan with neither.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPlan } from '../skills/ate-plan/check-plan.mjs';

const SKILL = fileURLToPath(new URL('../skills/ate-plan/', import.meta.url));
const TEMPLATE = readFileSync(join(SKILL, 'templates', 'TODO.md'), 'utf8');
const SKILL_TEXT = readFileSync(join(SKILL, 'SKILL.md'), 'utf8');
const between = (text, from, to) => text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));

const block = (n, title, last) => [
  `### Phase ${n}: ${title}`,
  '- Slice type: vertical: the command, its parsing and its tests',
  '- Expected duration: about an hour once started',
  '- Scope / Why: add.mjs takes two numbers and prints their sum',
  '- Executable assertions: `node --test` passes with 0 failures',
  '- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1',
  '- Runner tier: ate:opus-high',
  `- HITL flags: ${last ? 'qa: QA sign-off: run `node add.mjs 2 3` and see 5' : 'none'}`,
  `- Needs: ${n === 1 ? 'phase 0' : 'phase 0, phase 1'}`,
].join('\n');
const planWith = (constraints) => [
  '# TODO_ADD', '> Created 2026-10-13 · Records: todo-ops/ADD/ · Run it with: /ate run ADD', '',
  '## Deadlines (two dates only)', '- Final deadline: none set, as soon as possible', '- Current task: Phase 0, due once started plus its expected duration', '',
  '## Objective', 'a small command-line tool that adds two numbers, with tests', '',
  '## Constraints', '- Node 20 only (from: the goal as typed)', ...constraints, '',
  '## Out of scope (this list is the definition of done)', '- a web page', '',
  '## Threat model', 'none: no trust boundary is touched', '',
  '## Phases', '',
  '### Phase 0: Prerequisites',
  '- Slice type: horizontal: what only the operator can supply, and the local environment, before any build',
  '- Expected duration: about 20 minutes once started',
  '- Scope / Why: the environment the build needs',
  '- Prerequisites: none',
  '- Approved choice categories: none',
  '- Executable assertions: `node --version` prints a version and exits 0',
  '- Live behavioral probe: `node -e "console.log(1 + 1)"` prints 2',
  '- Runner tier: ate:opus-high',
  '- HITL flags: none',
  '- Needs: none', '',
  block(1, 'The adder', false), '', block(2, 'The tests', true), '',
].join('\n');
const PASS = { lines: ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: PASS'], pass: true };

test("PUB P17: F the plan's switches: the TODO template's Constraints carry the two optional lines, new packages needing a yes with the fine ones named, and the context rebuild off, each written only where the operator said so", () => {
  const constraints = between(TEMPLATE, '## Constraints', '## Out of scope');
  assert.ok(constraints.includes('New packages: need a yes (fine: <the packages the operator named as fine, comma-separated>)'));
  assert.ok(constraints.includes('Context rebuild: off'));
  assert.equal(constraints.split('only where the operator said so in planning; else delete this line').length, 3);
});

test("PUB P17: F the plan's switches: the plan skill writes each line only where the operator said so in planning, and says that with neither a run never stops for a package and the rebuild stays on", () => {
  assert.ok(SKILL_TEXT.includes('- **The run\'s two switches, set in planning.** Only where the operator said so in planning, write under Constraints `- New packages: need a yes (fine: <names, comma-separated>)`'));
  assert.ok(SKILL_TEXT.includes('and `- Context rebuild: off`'));
  assert.ok(SKILL_TEXT.includes('With neither line, a run never stops for a package, and ATE\'s context rebuild after a compaction stays on.'));
});

// DECISIONS 708 (3): the operator sees the switches before the plan's yes.
test("PUB P17: F the plan's switches: the plan skill says the plan page shows both lines where the plan has them, before the plan's yes", () => {
  assert.ok(SKILL_TEXT.includes("The plan page shows both lines where the plan has them, among its constraints, so the operator sees them before the plan's yes."));
});

test("PUB P17: F the plan's switches: the checker passes a plan with both lines, with one, and with neither", () => {
  assert.deepEqual(checkPlan(planWith([])), PASS);
  assert.deepEqual(checkPlan(planWith(['- New packages: need a yes (fine: zod, vitest) (from: answer 3)'])), PASS);
  assert.deepEqual(checkPlan(planWith(['- New packages: need a yes (from: answer 3)', '- Context rebuild: off (from: answer 4)'])), PASS);
});
