// Phase 22 slice G (research/carried-items.md, slice G's rows): the rulebook's words the session reads on every request,
// and the files validate type-checks. L5-2: a turn with no banner waits while a helper of the run is out (loop.ts
// `decide`), and §5 says so. 60: §8's dispatch line names the agents the session dispatches, never ATE's own checkers.
// L5-7: `claude plugin validate` skips its whole type check while one file is over 1 MiB (docs/DEVELOPING.md), so every
// file of hooks/ and tests/ stays under it.
// Run with: node --test host/p22-g.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const RULEBOOK = readFileSync(at('../rulebook/RULEBOOK.md'), 'utf8');
const section = (n) => RULEBOOK.split(`\n## ${n}. `)[1]?.split('\n## ')[0] ?? '';

test('PUB P22 L5-2: the rulebook\'s §5 sentence on a turn that ends with no banner names the wait on a helper of the run', () => {
  const sentence = section(5).split(/(?<=\.) /).find((s) => s.includes('ends with none'));
  assert.ok(sentence !== undefined, "§5's no-banner sentence");
  assert.ok(sentence.includes('unless a helper of the run is still out: ATE then waits on that helper'), sentence);
});

test("PUB P22 60: the rulebook's §8 dispatch line has researchers and critics fan out, never checkers", () => {
  const line = section(8).split('\n').find((l) => l.includes('fan out'));
  assert.ok(line !== undefined, "§8's dispatch line");
  assert.ok(line.includes('researchers and critics fan out'), line);
  assert.ok(!line.includes('checkers'), line);
});

const MIB = 1_048_576;
test('PUB P22 L5-7: every file of hooks/ and tests/ is under 1 MiB, where validate would skip its whole type check', () => {
  const over = [];
  for (const dir of ['../hooks/', '../tests/']) {
    for (const name of readdirSync(at(dir))) {
      const size = statSync(at(dir + name)).size;
      if (size >= MIB) over.push(`${dir.slice(3)}${name}: ${size} bytes`);
    }
  }
  assert.deepEqual(over, []);
});
