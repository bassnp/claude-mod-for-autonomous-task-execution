// Phase 18, fix turn T (fix turn R's item 8, fix turn Q's issue): the phase skill's words at the run's end, a file the kit
// cannot read, so the sentence a planted bug can change is held here.
// Run with: node --test host/p18-t.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = fileURLToPath(new URL('../skills/ate-phase/RUN_LIFE.md', import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');

test("PUB P18: t the phase skill's end line commits, with the page, every change ATE's end-kick line names as uncommitted", () => {
  const end = textOf(RUN_LIFE).split('\n').find((line) => line.includes('**The end.**')) ?? '';
  assert.match(end, /Once the page is redrawn marked done, commit it with the plan's files, by path\. Where ATE's end-kick line names changes that stand uncommitted \(its `Uncommitted changes stand \(…\)`\), commit every one of them with the page, by path, each as the line names it\./);
});
