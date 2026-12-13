// Phase 21 slice G (DECISIONS 892 (6) (b)): agents/opus-max.md's opening line said the agent is dispatched "as its
// critic", the run's; its description (line 3) and the rulebook's agent team (`rulebook/RULEBOOK.md`) make it the
// critic of a large plan, and the run's checker is ATE's own `ate:validator`. The kit cannot read the file, so its
// sentence is held here, as host/p21-f.test.mjs holds the critic paragraph.
// Run with: node --test host/p21-g.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const OPUS_MAX = at('../agents/opus-max.md');
const RULEBOOK = at('../rulebook/RULEBOOK.md');

test("PUB P21: G opus-max.md's opening line dispatches it for the hardest work or as the critic of a large plan, as its description and the rulebook's agent team say", () => {
  const text = textOf(OPUS_MAX);
  const lines = text.split('\n').filter((line) => line.startsWith('You are dispatched for '));
  assert.deepEqual(lines, [
    'You are dispatched for the hardest work of an Autonomous Task Execution run, or as the critic of a large plan. Your brief says which. ' +
      "ATE's rulebook reaches the session that dispatched you, not you: the rules your task needs are in your brief. " +
      'Never end your reply with a banner line; the session that dispatched you ends the turn.',
  ], 'the opening line');
  assert.ok(!text.includes('or as its critic'), 'opus-max.md no longer says it is dispatched as the run\'s critic');
  assert.ok(text.includes('description: "The hardest work of a plan, and the critic of a large plan,'), 'the description names the critic of a large plan');
  assert.ok(textOf(RULEBOOK).includes('- `ate:opus-max`: the hardest work, and the critic of a large plan'), "the rulebook's agent team names the critic of a large plan");
});
