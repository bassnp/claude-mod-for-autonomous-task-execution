// The phase skill's numbering of a phase a large change adds (Phase 17, slice O; DECISIONS 736 (C) (5)): a resume takes
// only the phases numbered past the run's last, so the skill says to number an added phase there and never to renumber a
// phase the run holds. A file the kit cannot read, so its sentence is held here, as host/skills-words.test.mjs holds others.
// Run with: node --test host/phase-numbers.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const PHASE_SKILL = fileURLToPath(new URL('../skills/ate-phase/RUN_LIFE.md', import.meta.url));

test("PUB P17: O the phase skill numbers a phase added mid-run past the run's last phase and never renumbers a phase the run holds", () => {
  const text = existsSync(PHASE_SKILL) ? readFileSync(PHASE_SKILL, 'utf8') : '';
  const large = text.split('\n').filter((line) => line.includes('action: "pause"'));
  assert.equal(large.length, 1, "the phase skill has one line with the pause call, the large change's");
  // Rebased for Phase 17 fix turn Q (DECISIONS 748 (D) (2), (3)): the check and the redraw after it are worded whole.
  assert.ok(large[0].includes("update the plan and its decisions (number each phase it adds past the run's last phase, since a resume takes only those, and never renumber a phase the run already holds), check it as above (each checker run alone on its own line, never two joined), and redraw the page by the plan skill's §7 and §8 whole, as above."),
    'the large change numbers each added phase past the run\'s last and renumbers none the run holds');
});
