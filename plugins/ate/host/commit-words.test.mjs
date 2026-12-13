// Phase 17, fix turn Q (DECISIONS 747 (B), 748 (D) (1) to (4)): the skills' words the fourth attempt's live probe found
// unfollowed or missing. The page is never published after a change no look read; each redraw of a run runs the plan
// skill's §7 and §8 whole; each plan check runs alone on its own line; the phase's work is committed, by path, before its
// claim. Files the kit cannot read, so the sentences a planted bug can change are held here.
// Run with: node --test host/commit-words.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS = fileURLToPath(new URL('../skills', import.meta.url));
const PHASE = join(SKILLS, 'ate-phase', 'SKILL.md');
// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = join(SKILLS, 'ate-phase', 'RUN_LIFE.md');
const PLAN = join(SKILLS, 'ate-plan', 'SKILL.md');
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = to === undefined ? text.length : text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to ?? 'the end'}"`);
  return text.slice(start, end);
};
// The one line of a section that holds the words given.
const lineOf = (text, words) => {
  const lines = text.split('\n').filter((line) => line.includes(words));
  assert.equal(lines.length, 1, `one line holds "${words}"`);
  return lines[0];
};

test('PUB P17: Q the phase skill says the builder commits the red test and the green code by path, and the session commits the evidence and handoff before the claim', () => {
  const text = textOf(PHASE);
  const brief = lineOf(section(text, '## 2.', '## 3.'), 'Each brief carries');
  assert.ok(brief.includes('surgical changes; its commits, the red test and then the green code, each staged by path where the project is a git repository; no secret printed or committed'), "the builder's brief names its two commits, by path");
  const red = section(text, '## 3.', '## 4.');
  assert.ok(red.includes('and the red commit, the builder\'s, that holds the test, staged by path,'), "the red commit is the builder's, by path");
  assert.ok(red.includes('the green commit, the builder\'s, staged by path.'), "the green commit is the builder's, by path");
  assert.ok(lineOf(red, 'The handoff `todo-ops/<NAME>/handoff/phase-<n>.md`').endsWith(" Before the claim, commit the phase's evidence and handoff, staged by path, where the project is a git repository: nothing of the phase stands uncommitted when ATE checks it."), 'the evidence and handoff are committed before the claim');
  assert.ok(section(text, '## 4.', '## 5.').includes("- Done, proven and committed (§3): claim the phase through ATE's tool."), 'the claim comes once the work is committed');
});

test("PUB P17: Q the phase skill's pause round runs each plan check alone on its own line", () => {
  const large = lineOf(textOf(RUN_LIFE), 'action: "pause"');
  assert.ok(large.includes('check it as above (each checker run alone on its own line, never two joined), and redraw the page'), "the pause round's check runs each checker alone");
});

test("PUB P17: Q the phase skill's small change, pause round and end each redraw the page by the plan skill's §7 and §8 whole, never the redraw alone", () => {
  const life = textOf(RUN_LIFE);
  // Rebased for fix turn T7 (DECISIONS 804 (B) (5)): the small change's redraw goes in §7's order, before the next claim.
  assert.ok(lineOf(life, '  - Small:').includes("record it in `todo-ops/<NAME>/DECISIONS.md`, redraw the page by the plan skill's §7 and §8 whole (its check, its four checkers, its last look and its commit; never the redraw alone) in their order, before your next claim:"), "the small change's redraw");
  assert.ok(lineOf(life, 'action: "pause"').includes("and redraw the page by the plan skill's §7 and §8 whole, as above."), "the pause round's redraw");
  assert.ok(lineOf(life, '- **The end.**').includes("Where the run has a plan page, redraw the page marked done, with what was built, how to try it and what is left, by the plan skill's §7 and §8 whole, as above: its check, its four checkers, its last look and its commit."), "the end's redraw");
});

test('PUB P17: Q the plan skill never publishes a page changed after its last look: the page check and one more look follow the last fixes, and the record names the last look', () => {
  const text = textOf(PLAN);
  const page = section(text, '## 7. The plan page', '## 8. The four checkers');
  // Rebased for fix turn T7 (DECISIONS 804 (B) (3)): the look's fix is followed by the page check, a whole Read and the publish.
  assert.ok(page.includes("Fix what they find; then §6's page check again and one more look at the fixed file by the pictures checker, and only then publish it: a page changed after its last look is never published. A fix made after the page's check (one that look asks for among them) is followed by three steps, in this order: §6's page check run alone on the page until it prints `Page: PASS`, a whole Read of the final file (as the publish below asks), then the publish;"), "§7's draw");
  assert.ok(page.includes("The page's check, the four checkers of §8, the last look and the commit run at every draw of the page"), "§7's never skipped names the last look");
  const checkers = section(text, '## 8. The four checkers');
  assert.ok(lineOf(checkers, 'Fix every finding in the page').includes(" Then §6's page check again and one more look at the fixed file (the pictures checker again, or your own browser tool where you have one); a fix made after that check, one that look asks for among them, is followed by the three steps of §7, in order: the page check alone until `Page: PASS`, a whole Read of the final file, then the publish; a fix that Read asks for goes round the three again, and the four checkers run again only for a fix that changes what one of them judges (§7). Publish (§7) only the file the last look read: a page changed after its last look is never published. Write the record after the publish, never before it: record under Plan page in `PLANNING.md` the page's link (or that it is the file alone), each checker's findings and your response, which checkers ran again for a fix after the page's check and why (or that none did), and the true last look:"), "§8's last look and its record (rebased for fix turn T6: the true last look, DECISIONS 798 (B) (4); for fix turn T7: the look's fix checked, read whole and published, and the record after the publish, 804 (B) (2) and (3))");
  assert.ok(!text.includes('Render once more') && !text.includes('render once more'), 'no render once more stands without the page check before it');
});

// Turn R2 (DECISIONS 751 (C) (2)): the rulebook's claim line says, as the phase skill does, that the phase's evidence and
// handoff are committed with its work, by path, where the project is a git repository, before the claim.
test("PUB P17: R2 the rulebook says the phase's evidence and handoff are committed with its work by path before the claim", () => {
  const rulebook = textOf(fileURLToPath(new URL('../rulebook/RULEBOOK.md', import.meta.url)));
  const claim = lineOf(section(rulebook, '## 5.', '## 6.'), "you claim through ATE's tool");
  assert.ok(claim.startsWith("A phase that is done and proven, its evidence and handoff written and, where the project is a git repository, committed with the phase's work by path, you claim through ATE's tool, not with a banner of your own:"), "the rulebook's claim line names the commit before the claim");
});

// Turn R2 (DECISIONS 755): refine's redraw and the planning template's page record name the last look, as fix turn Q's
// rule has the plan skill name it: the page's check again and one more look follow the last fixes, before the publish.
test("PUB P17: R2 refine's redraw and the planning template's page record name the last look before the publish", () => {
  const refine = textOf(join(SKILLS, 'ate-refine-plan', 'SKILL.md'));
  const planning = textOf(join(SKILLS, 'ate-plan', 'templates', 'PLANNING.md'));
  // Rebased for fix turn T4 (DECISIONS 773 (3)): the publish the host refused is never retried; ATE's refusal is followed.
  // Rebased for fix turn T7 (DECISIONS 804 (B) (3)): the look's fix is followed by the page check, a whole Read and the publish.
  assert.ok(refine.includes("the four checkers, the fixes, then the page's check again and one more look at the fixed file, and only then the publish to the same link (or the file alone, never a publish the host refused retried): a page changed after its last look is never published."), "refine's redraw names the page check and the last look before the publish");
  assert.ok(refine.includes("A fix made after the page's check is followed by the three steps of the plan skill's §7, in order: the page's check alone until `Page: PASS`, a whole Read of the final file, then the publish;"), "refine's look's fix is checked and read whole before the publish");
  // Rebased for fix turn T6 (DECISIONS 798 (B) (4)): the last look is the whole Read ATE took for the publish.
  assert.ok(planning.includes("the last look: the whole Read of the final file after its last change that ATE took for the publish (when, and the version the publish gave), with ATE's refusal before it in its words if one came, or that it could not be made"), "the planning template's page record names the last look");
  assert.ok(!refine.includes('one more render') && !planning.includes('the last render'), 'neither file holds one more render or the last render');
});
