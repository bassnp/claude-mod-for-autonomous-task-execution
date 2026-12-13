// Phase 17, fix turn T7 (DECISIONS 804 (B) (1) to (5); validator 97's findings 1 to 5): the skill steps the live probe saw
// skipped, and the order that made a session trip on ATE's redraw refusal. The page's last write is checked: a fix after
// the page's check is followed by the check alone, a whole Read and the publish. The page is published, recorded and
// committed in the turn of its last look, before the operator's yes is asked; refine's redraw is finished in the turn of
// its readiness list; a change typed for the phase in hand is made before that phase's claim. Words only, so they are
// held here; what a session does with them is the live probe's steps 3, 4 and 6.
// Run with: node --test host/skipped-steps.test.mjs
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
const OLD_LOOK = 'a fix that look asks for is made and looked at again';
const AGAIN = 'which checkers ran again for a fix after the page\'s check and why (or that none did)';

test("PUB P17: T7 a fix after the page's check is followed by the check alone, a whole Read and the publish, in that order, so the page's last write is checked; the four checkers run again only for what they judge: the plan skill's §7 and §8 and refine's redraw", () => {
  const plan = textOf(PLAN);
  const draw = lineOf(section(plan, '## 7. The plan page', '## 8. The four checkers'), '**The four checkers (§8)**');
  assert.ok(draw.includes("Fix what they find; then §6's page check again and one more look at the fixed file by the pictures checker, and only then publish it: a page changed after its last look is never published. A fix made after the page's check (one that look asks for among them) is followed by three steps, in this order: §6's page check run alone on the page until it prints `Page: PASS`, a whole Read of the final file (as the publish below asks), then the publish; a fix that Read asks for goes round the same three again. So the page's last write is always checked, and ATE refuses no claim for it."), "§7's three");
  assert.ok(draw.includes("The four checkers are not run again for such a fix unless it changes what one of them judges (§8): a fact, a step or a date against the plan (the first), a design answer (the second), a figure's drawing or layout (the third), or a sentence the operator reads, beyond its spelling or spacing (the fourth). That checker then reads the fixed file again before the three, and the record (§8) says which ran again and why, or that none did."), "§7's checkers again only for what they judge, and which");
  assert.ok(!draw.includes(OLD_LOOK), "§7's old order, a look's fix with no check after it, is gone");
  const checkers = lineOf(section(plan, '## 8. The four checkers', '## 9. Show it, then refine'), 'Fix every finding in the page');
  assert.ok(checkers.includes(" Then §6's page check again and one more look at the fixed file (the pictures checker again, or your own browser tool where you have one); a fix made after that check, one that look asks for among them, is followed by the three steps of §7, in order: the page check alone until `Page: PASS`, a whole Read of the final file, then the publish; a fix that Read asks for goes round the three again, and the four checkers run again only for a fix that changes what one of them judges (§7). Publish (§7) only the file the last look read:"), "§8's three");
  assert.ok(!checkers.includes(OLD_LOOK), "§8's old order is gone");
  const redraw = lineOf(section(textOf(REFINE), '## 6. Redraw the page', '## 7. Start now?'), 'Redraw the plan page with what refine found');
  assert.ok(redraw.includes("the four checkers, the fixes, then the page's check again and one more look at the fixed file, and only then the publish to the same link"), "refine's look before the publish");
  assert.ok(redraw.includes("A fix made after the page's check is followed by the three steps of the plan skill's §7, in order: the page's check alone until `Page: PASS`, a whole Read of the final file, then the publish; a fix that Read asks for goes round the three again, and the four checkers run again only for a fix that changes what one of them judges, as §7 says."), "refine's three");
  assert.ok(!redraw.includes(OLD_LOOK), "refine's old order is gone");
});

test("PUB P17: T7 the plan skill publishes the page in the turn of its last check and look, before it asks for the yes, and never ends a turn on a page written but not published while the Artifact tool is offered; with no tool it says so in that turn", () => {
  const plan = textOf(PLAN);
  const publish = lineOf(section(plan, '## 7. The plan page', '## 8. The four checkers'), '**Publish it, deciding at that moment.**');
  assert.ok(publish.includes("**Publish it, deciding at that moment.** Publish it in the same turn as the page's last check and last look, before you ask for the operator's yes (§9): never end a turn on a page written but not published while your tool list, deferred tools included, offers the Artifact tool (a publish the host refused aside, as below), and where it offers none, say so to the operator in that turn, as below. Look in your own tool list, deferred tools included, for the Artifact tool."), "§7's publish in the turn of the last check and look");
  const show = lineOf(section(plan, '## 9. Show it, then refine'), 'Show the page');
  assert.ok(show.startsWith('Show the page in the same turn as its publish (§7), its record (§8) and its commit, never before them: its link, or the file\'s path and how to open it;'), "§9 shows the page only after its publish, record and commit, in that turn");
  assert.ok(show.includes("Ask for the operator's yes in the chat: yes to the page, or what to change."), "§9's ask, after the show");
});

test("PUB P17: T7 the plan page's record is written after the publish, never before it, naming the link, the version the publish gave and the true last look; the planning template's Plan page reads the same", () => {
  const checkers = lineOf(section(textOf(PLAN), '## 8. The four checkers', '## 9. Show it, then refine'), 'Fix every finding in the page');
  const record = checkers.indexOf(`Write the record after the publish, never before it: record under Plan page in \`PLANNING.md\` the page's link (or that it is the file alone), each checker's findings and your response, ${AGAIN}, and the true last look: the whole Read of the final file after its last change that ATE took for the publish (when, and the version the publish gave;`);
  assert.ok(record >= 0, "§8's record after the publish, with the link, the version and the true last look");
  assert.ok(checkers.indexOf('Publish (§7) only the file the last look read') < record, "§8's record follows the publish");
  const planning = textOf(PLANNING).split('\n');
  const page = planning[planning.indexOf('## Plan page') + 1] ?? '';
  assert.ok(page.startsWith("«written after the publish, never before it: the page's path, and its link or why it is the file alone; each of the four checkers' findings, numbered, with the response; which checkers ran again for a fix after the page's check, and why, or that none did; the last look: the whole Read of the final file after its last change that ATE took for the publish (when, and the version the publish gave)"), `the template's Plan page: ${page}`);
});

test("PUB P17: T7 refine's redraw, its publish, its record and its commit are made in the turn of its readiness list, before that turn ends, the record after the publish; its show follows them", () => {
  const refine = textOf(REFINE);
  const redraw = lineOf(section(refine, '## 6. Redraw the page', '## 7. Start now?'), 'Redraw the plan page with what refine found');
  assert.ok(redraw.includes('the same `todo-ops/<NAME>/plan.html`, at the same link. Make the redraw, its publish, its record and its commit in the same turn as the readiness list (§5), before that turn ends: never end that turn on the list with any of the four not yet made, and never leave one for the operator to ask.'), "refine's redraw in the list's turn");
  assert.ok(redraw.includes(`After the publish, never before it, record the page round under \`## Refine\` in \`PLANNING.md\`, as the plan skill's §8 records its own under Plan page: each checker's findings with your response, ${AGAIN}, and the last look: the whole Read of the final file after its last change that ATE took for the publish (when, and the version the publish gave),`), "refine's record after the publish: its page round, its last look and its version");
  const start = section(refine, '## 7. Start now?', '**The run starts only');
  assert.ok(start.includes("In the same turn as the readiness list, once §6's redraw, publish, record and commit are made, show the page (its link, or the file and how to open it), and in a few plain lines what refine changed,"), "refine's show follows the redraw's publish and commit, in that turn");
});

test("PUB P17: T7 the phase skill makes a change typed for the phase in hand before that phase's claim, or asks then, never holding it past the claim; a small change's redraw looks and publishes in the plan skill's order before the next claim", () => {
  const life = textOf(RUN_LIFE);
  const change = lineOf(life, '**A change the operator asks while the run goes on.**');
  assert.ok(change.includes("anything else is small. A change the operator types for the phase in hand, while its builder runs or after, is made before that phase's claim and never held past it: where it fits the phase's contract as written, into the work (its test first, red then green); where it changes the contract (a test, a count, a deliverable), as a large change below, its pause made before the claim, so the resume takes the phase's new block into the run; where you cannot tell which, ask the operator then, and claim only once what they answer is made. Never claim the phase in hand with such a change unmade."), 'the phase in hand');
  const small = lineOf(life, '  - Small:');
  assert.ok(small.includes("(its check, its four checkers, its last look and its commit; never the redraw alone) in their order, before your next claim: after the four checkers, the last look, any fix after the page's check followed by the check alone, a whole Read of the final file and the publish to the same link, then the record and the commit; tell the operator in a line what changed"), "the small change's redraw looks and publishes before the next claim");
});
