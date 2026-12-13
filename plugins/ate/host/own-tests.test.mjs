// Phase 17, slice L's part 7 (DECISIONS 730): two rules of Phase 17's slices whose planted bugs only older-named tests
// met, each held here by a test of its slice's own, in files the kit cannot read. The older tests stand as they are
// (host/rulebook-backlog.test.mjs's `PUB P10 S10ab rulebook`, host/setup-skill.test.mjs's first `PUB P7 S7d`).
// Run with: node --test host/own-tests.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');

// Slice E (`PUB P17 E: the rulebook does not name the run act, its kickoff held a minute with the box's Undo`).
test("PUB P17: E the rulebook's settings tool paragraph says it starts a plan's run when the operator asks, its kickoff held for a minute with the box's Undo, which stops the run and kicks nothing", () => {
  const paragraph = textOf(at('../rulebook/RULEBOOK.md')).split('\n').find((line) => line.startsWith("ATE's settings tool is `mcp__ate__ate_change`."));
  assert.ok(paragraph, "the rulebook's settings tool paragraph");
  assert.ok(paragraph.includes(" It starts a plan's run when the operator asks, its kickoff held for a minute with the box's Undo, which stops the run and kicks nothing. "), 'the run act');
});

// Slice C (`PUB P17 C: the setup skill is hidden from the model again`; DECISIONS 569): plain words start setup.
test('PUB P17: C the setup skill is open to the model: its front matter has no disable-model-invocation line, so plain words can start it', () => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(textOf(at('../skills/ate-setup/SKILL.md')));
  assert.ok(front, 'the setup skill opens with front matter');
  const keys = front[1].split('\n').map((line) => line.slice(0, line.indexOf(':')));
  assert.deepEqual([keys.includes('name'), keys.includes('disable-model-invocation')], [true, false], keys.join(', '));
});
