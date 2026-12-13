// Phase 17, fix turn T5 (DECISIONS 796 (B); validator 96's line 30): the plan skill's §7 asks for the look ATE's gate
// needs before the plan page's publish: a whole Read of the final file after its last change, whoever made it, the
// session's own fixes too, with a `limit` to its last line where it is longer than the Read tool reads unasked. A file
// the kit cannot read, so its words are held here; what a session does with them is the live probe's step 3.
// Run with: node --test host/look.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PLAN = fileURLToPath(new URL('../skills/ate-plan/SKILL.md', import.meta.url));
// Read inside the test, so a missing file fails on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const LOOK = "first read the final file whole after its last change, whoever made it (your own fixes and ATE's status-block write too), from its first line and, where it is longer than the Read tool reads with no `limit`, with a `limit` reaching its last line: ATE refuses a publish with no such look on record.";

test("PUB P17: T5 the plan skill's publish reads the final file whole after its last change, whoever made it, as ATE's gate asks; the line's other rules stand", () => {
  const lines = textOf(PLAN).split('\n').filter((line) => line.includes('**Publish it, deciding at that moment.**'));
  assert.equal(lines.length, 1, 'one line holds the publish');
  const line = lines[0] ?? '';
  assert.ok(line.includes(LOOK), 'the look the gate needs');
  assert.ok(!line.includes('where anyone but you wrote it since you last did'), 'the old words, which skipped the Read after your own fixes, are gone');
  const kept = [
    'Look in your own tool list, deferred tools included, for the Artifact tool.',
    'publish `todo-ops/<NAME>/plan.html` with it as a private claude.ai page, which opens on the operator\'s phone and is shared only when they choose;',
    "A publish ATE refuses (its words begin `ate: ` and say the refusal is ATE's, not the host's) is followed by what they ask: read the final file whole, then publish again.",
    'Where you do not have the Artifact tool, or the host refuses the publish, the file alone is the page: never retry a publish the host refused;',
    'say in the chat that the page is the file, its path, how to open it (in a browser), and the refusal\'s words if there was one.',
  ];
  for (const rule of kept) assert.ok(line.includes(rule), `kept: ${rule}`);
});
