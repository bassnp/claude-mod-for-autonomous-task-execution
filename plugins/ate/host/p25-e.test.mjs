// Phase 25, slice E (the slice list's Slice E; the phase's rule 4): a phase on the Sonnet builder whose check FAILs twice is
// built by Opus from its next try, and ATE's kick line names that try's builder. The phase skill's section 2 says the kick
// line's builder wins over the block's `Runner tier`; the skill is a file the kit cannot read, so it is held here.
// Run with: node --test host/p25-e.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PHASE_SKILL = fileURLToPath(new URL('../skills/ate-phase/SKILL.md', import.meta.url));
// Short: the skill stays under 12,000 bytes (`host/p22-b.test.mjs`); the kick line's own sentence names the type.
const SENTENCE = "A builder the kick line names wins over the block's.";

test("PUB P25: E the phase skill's section 2 says the kick line's builder wins over the block's Runner tier, in one sentence", () => {
  const text = readFileSync(PHASE_SKILL, 'utf8');
  const start = text.indexOf('## 2. Dispatch the work');
  const end = text.indexOf('## 3.', start);
  assert.ok(start >= 0 && end > start, 'section 2 is there');
  const section = text.slice(start, end);
  assert.equal(section.split(SENTENCE).length - 1, 1, 'the sentence is in section 2 once');
  assert.equal(text.split(SENTENCE).length - 1, 1, 'and nowhere else');
  // It stands in the bullet that names the builder, after the block's tier is named.
  const bullet = section.split('\n').find((line) => line.startsWith("- The builder is the agent the block's `Runner tier` line names"));
  assert.ok(bullet !== undefined && bullet.endsWith(SENTENCE), 'it ends the builder bullet');
});
