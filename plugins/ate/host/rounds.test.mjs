// Phase 17, fix turn T4 (DECISIONS 773 (3), 783 (D); scope item I): the skills' words for ATE's two new refusals and for
// review rounds with no fixed number. A publish ATE refuses is followed by what it asks, and only the host's refusal is
// never retried; a big change's resume waits on the operator's reply to the updated plan; a pass that raises a blocker or
// a major is followed by another until one raises none, and a stop before that is said with its reason. Files the kit
// cannot read, so the sentences a planted bug can change are held here; what a session does with them is the live
// probe's steps 2, 3, 4 and 6.
// Run with: node --test host/rounds.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS = fileURLToPath(new URL('../skills', import.meta.url));
const PLAN = join(SKILLS, 'ate-plan', 'SKILL.md');
const PLANNING = join(SKILLS, 'ate-plan', 'templates', 'PLANNING.md');
const REFINE = join(SKILLS, 'ate-refine-plan', 'SKILL.md');
// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = join(SKILLS, 'ate-phase', 'RUN_LIFE.md');
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = to === undefined ? text.length : text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to ?? 'the end'}"`);
  return text.slice(start, end);
};
// The one line of a text that holds the words given.
const lineOf = (text, words) => {
  const lines = text.split('\n').filter((line) => line.includes(words));
  assert.equal(lines.length, 1, `one line holds "${words}"`);
  return lines[0];
};
// ATE's refusal of a publish, named by what stays of its words (fix turn T3 may sharpen the rest of them).
const ATES = "(its words begin `ate: ` and say the refusal is ATE's, not the host's) is followed by what they ask:";

test('PUB P17: T4 a critic pass that raises a blocker or a major is followed by another, fixed or declined and however small the fix, until a pass raises none; a stop before that is said in the chat and under Critic, with its reason', () => {
  const critic = section(textOf(PLAN), '## 5. The critic', '## 6. The checker');
  assert.ok(critic.includes('A pass that raises a blocker or a major is followed by another, whether you fixed or declined each and however small a fix was; a finding on text an earlier pass read and did not raise brings none, as above.'), 'another pass follows');
  assert.ok(critic.includes('The loop stops when a pass raises no blocker and no major on what changed;'), 'until a pass raises none');
  assert.ok(critic.includes('A stop before that, after a pass that raised a blocker or a major, is said in the chat and under Critic in `PLANNING.md`, with its reason.'), 'a stop before that is said, with its reason');
  // The old trigger, a later pass only where a fix changed a phase's scope or contract, is gone (validator 75's step 2).
  assert.ok(!critic.includes("fix changed a phase's scope or contract"), 'the old trigger is gone');
});

test("PUB P17: T4 a refine attacker that raises a blocker or a major on a phase is followed by a later attacker, fixed or declined, until one raises none; a stop before that is said in the chat and under Refine, with its reason; no count to reach", () => {
  const text = textOf(REFINE);
  const change = section(text, '**A change to the plan**', '## 4. Set up');
  assert.ok(change.includes('Where an attacker raises a blocker or a major on a phase, whether you fixed or declined it and however small a fix was, send a later attacker on that phase alone,'), 'a later attacker follows');
  assert.ok(change.includes('A finding on text an earlier attacker read and did not raise is fixed or declined with no new attacker.'), 'no new attacker for text read before');
  assert.ok(change.includes('The attack stops when an attacker raises no blocker and no major on what changed.'), 'until one raises none');
  assert.ok(change.includes('A stop before that, after an attacker that raised a blocker or a major, is said in the chat and under `## Refine` in `PLANNING.md`, with its reason.'), 'a stop before that is said, with its reason');
  // The old trigger is gone (validator 75's step 4); refine's line that there is no count to reach stays.
  assert.ok(!text.includes("fix changed a phase's scope or contract"), 'the old trigger is gone');
  assert.ok(text.includes('No rule here sets a count to reach'), "refine's no count to reach");
});

test("PUB P17: T4 the page's last looks go on until one asks for no fix you make; a stop before that is said in the chat and under Plan page, with its reason", () => {
  const checkers = section(textOf(PLAN), '## 8. The four checkers', '## 9. Show it, then refine');
  assert.ok(lineOf(checkers, 'Fix every finding in the page').endsWith(' The looks go on until one asks for no fix you make, a fix you decline recorded with its reason; a stop before that is said in the chat and under Plan page, with its reason.'), "§8's looks");
});

test("PUB P17: T4 the planning record keeps each pass's verdict line and, where the last pass raised a blocker or a major, why no pass followed: the template's Critic and refine's attack record", () => {
  const planning = textOf(PLANNING).split('\n');
  const critic = planning[planning.indexOf('## Critic') + 1] ?? '';
  assert.ok(critic.includes('the verdict line of each pass; where the last pass raised a blocker or a major, why no pass followed'), `the template's Critic: ${critic}`);
  const attack = section(textOf(REFINE), '## 2. Attack the plan', '## 3. Ask the operator');
  assert.ok(attack.includes("each with your response as you make it, and each attacker's verdict line; where the last attacker raised a blocker or a major, record why no attacker followed."), "refine's attack record");
});

test("PUB P17: T4 a publish ATE refuses is followed by what it asks, the final file read whole and the publish again, and only a publish the host refuses is never retried: the plan skill's §7, refine's redraw and the phase skill's stale republish", () => {
  const plan = textOf(PLAN);
  const publish = lineOf(section(plan, '## 7. The plan page', '## 8. The four checkers'), '**Publish it, deciding at that moment.**');
  assert.ok(publish.includes(`A publish ATE refuses ${ATES} read the final file whole, then publish again.`), "§7 follows ATE's refusal");
  assert.ok(publish.includes('or the host refuses the publish, the file alone is the page: never retry a publish the host refused;'), "§7 never retries the host's");
  assert.ok(!plan.includes('never retry a refused publish'), "§7's old words, which gave up at ATE's refusal, are gone");
  const refine = textOf(REFINE);
  assert.ok(section(refine, '## 6. Redraw the page', '## 7. Start now?').includes(`(or the file alone, never a publish the host refused retried): a page changed after its last look is never published. A publish ATE refuses ${ATES} read the final file whole, then publish again.`), "refine's redraw");
  assert.ok(!refine.includes('never a refused publish retried'), "refine's old words are gone");
  const stale = lineOf(textOf(RUN_LIFE), '**`page: stale` on the line.**');
  assert.ok(stale.includes(`A republish ATE refuses ${ATES} read the page's file whole again, then republish. A republish the host refuses, or one that fails, is one line in this phase's evidence, with the refusal's words;`), "the phase skill's stale republish");
  assert.ok(!stale.includes('A refused or failed republish'), "the phase skill's old words are gone");
});

test("PUB P17: T4 a big change's resume waits on the operator's reply to the updated plan: the phase skill shows the updated plan and page, asks for their yes, takes no earlier answer as it, and meets ATE's refusal of the resume by asking", () => {
  const large = lineOf(textOf(RUN_LIFE), 'action: "pause"');
  const redraw = large.indexOf("and redraw the page by the plan skill's §7 and §8 whole, as above.");
  const ask = large.indexOf(" Then show the operator the updated plan and its page (its link, or the file and how to open it) and ask for their yes to the plan as it now stands, ending the turn on that ask: their answers to the round's questions, given before the update, are not that yes, and ATE refuses the resume until the operator has replied after the plan's last change.");
  const yes = large.indexOf("The run goes on only on the operator's own yes to the plan as it now stands, given after that ask: then one call, `ate_change` with `action: \"resume\"`");
  assert.ok(redraw >= 0 && ask > redraw, 'the ask follows the update and the redraw');
  assert.ok(yes > ask, 'the resume follows the ask');
  assert.ok(large.includes("Where the tool refuses the resume because the plan changed after the operator's last message, do what its words ask: show them the updated plan and its page, ask for their yes, and resume once they reply."), "ATE's refusal of the resume is met by asking");
  assert.ok(large.includes("Where it refuses for a halt of ATE's tripwire, which only the operator's own Resume in the box or typed `resume` lifts, say so in a line and end the turn."), "the tripwire's halt, as before");
});
