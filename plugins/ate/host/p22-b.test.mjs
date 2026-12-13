// Phase 22 slice B (research/carried-items.md row L3-2): each kick runs the phase skill whole, so the branches of its §5
// "The run's life" that only some kicks need (`page: stale`, a change the operator asks mid-run, the end, the hold, the
// commit at completion) live in RUN_LIFE.md beside it, which the kicks that need one name; §5 keeps Urgency and a pointer.
// And (row 74) the end and the hold apply the page's redraw only where the run has a plan page. The kit cannot read these
// files, so their sizes and headings are held here.
// Run with: node --test host/p22-b.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const PHASE = at('../skills/ate-phase/SKILL.md');
const RUN_LIFE = at('../skills/ate-phase/RUN_LIFE.md');
const MOVED = [
  '- **`page: stale` on the line.**', '- **A change the operator asks while the run goes on.**', '  - Small: ', '  - Large: ',
  '  - Either way, ', '- **The end.**', '  - **The hold.**', '  - **The commit at completion.**',
];

test('P22 L3-2: the phase skill stays under 12,000 bytes, and RUN_LIFE.md holds the moved branches, which the skill no longer holds', () => {
  assert.ok(existsSync(PHASE) && statSync(PHASE).size < 12_000, `SKILL.md is ${existsSync(PHASE) ? statSync(PHASE).size : 'missing'} bytes`);
  const life = textOf(RUN_LIFE);
  const skill = textOf(PHASE);
  assert.deepEqual(MOVED.filter((head) => !life.split('\n').some((line) => line.startsWith(head))), []);
  assert.deepEqual(MOVED.filter((head) => skill.split('\n').some((line) => line.startsWith(head))), []);
  // §5 keeps Urgency and the pointer to the file.
  const five = skill.slice(skill.indexOf("## 5. The run's life"));
  assert.ok(five.includes('- **Urgency.**') && five.includes('`RUN_LIFE.md`'), "§5 keeps Urgency and names RUN_LIFE.md");
  assert.ok(!skill.includes('§5 says') && !skill.includes("§5's"), 'no reference left to a §5 branch that moved');
});

// Row 49: the kit cannot reach the `validator-spawn` line (its spawn mints no agent id: kit.ts, `agent.spawn`), so the
// line's source is held here: it writes the checker's effort from the constant its registration names.
test("P22 49: the validator-spawn line carries the checker's effort, from the one constant its registration names", () => {
  const source = textOf(at('../hooks/register.tsx'));
  const lines = source.split('\n');
  assert.deepEqual(lines.filter((line) => line.startsWith('const CHECKER_EFFORT = ')), ["const CHECKER_EFFORT = 'xhigh'"]);
  const spawn = lines.filter((line) => line.includes("event: 'validator-spawn',"));
  assert.equal(spawn.length, 1);
  assert.ok(spawn[0].includes('effort: CHECKER_EFFORT'), spawn[0]);
  const registration = source.slice(source.indexOf("name: 'validator',"), source.indexOf("name: 'recheck',"));
  assert.ok(registration.includes('effort: CHECKER_EFFORT,') && !/effort: '/.test(registration), 'the registration names the constant');
});

test('P22 74: the end and the hold redraw the page only where the run has a plan page', () => {
  const life = textOf(RUN_LIFE);
  const end = life.split('\n').find((line) => line.startsWith('- **The end.**')) ?? '';
  const hold = life.split('\n').find((line) => line.startsWith('  - **The hold.**')) ?? '';
  assert.ok(end.includes('Where the run has a plan page, redraw the page marked done'), end);
  assert.ok(end.includes("Where the run has no plan page, draw none: commit the plan's files, and every change the line names, by path."), end);
  assert.ok(hold.startsWith("  - **The hold.** Where the run has a plan page and ATE's line says the run's completion is held"), hold);
});
