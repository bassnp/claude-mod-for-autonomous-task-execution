// Phase 18, fix turn A (DECISIONS 818 (B) (3), 809): the phase skill's words at the done page's hold, a file the kit
// cannot read, so the sentence a planted bug can change is held here.
// Run with: node --test host/p18-a.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = fileURLToPath(new URL('../skills/ate-phase/RUN_LIFE.md', import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');

test("PUB P18: a the phase skill's hold line names both of the operator's resumes, typed or asked of the session through ATE's tool with their words", () => {
  const hold = textOf(RUN_LIFE).split('\n').find((line) => line.includes('**The hold.**')) ?? '';
  assert.match(hold, /Where you cannot make it, say so to the operator: their own `resume` completes it as it stands, typed by them, or asked of you in their words, which you pass on with ATE's tool's `resume`\.$/);
  assert.doesNotMatch(hold, /the operator's own typed `resume` completes it/);
});
