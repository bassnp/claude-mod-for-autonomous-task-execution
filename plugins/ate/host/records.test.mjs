// Phase 17, fix turn T6 (DECISIONS 798 (B) (4); validator 95's Medium point): the plan skill's `## Plan page` record and
// refine's record name the true last look: the whole Read of the final file after its last change that ATE took for the
// publish, and ATE's refusal before it if one came; refine's record holds its page round. Words only, so they are held
// here; what a session writes is the live probe's steps 3 and 4.
// Run with: node --test host/records.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (rel) => fileURLToPath(new URL(rel, import.meta.url));
// Read inside the test, so a missing file fails on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const lineWith = (text, words) => text.split('\n').filter((line) => line.includes(words));
const LAST = 'the whole Read of the final file after its last change that ATE took for the publish (when, and the version the publish gave)';

test("PUB P17: T6 the plan skill names the page's true last look: §7's whole Read is it, and §8's record names it with ATE's refusal before it; no earlier look stands for it", () => {
  const plan = textOf(at('../skills/ate-plan/SKILL.md'));
  const [publish = ''] = lineWith(plan, '**Publish it, deciding at that moment.**');
  assert.ok(publish.includes("ATE refuses a publish with no such look on record. That Read is the page's last look, recorded under Plan page (§8) with ATE's refusal before it in its words, if one came. A publish ATE refuses"), "§7's Read is the last look, and is recorded");
  const [record = ''] = lineWith(plan, 'Fix every finding in the page');
  // Rebased for fix turn T7 (DECISIONS 804 (B) (2)): the record, written after the publish, names the link and the checkers run again.
  assert.ok(record.includes(`record under Plan page in \`PLANNING.md\` the page's link (or that it is the file alone), each checker's findings and your response, which checkers ran again for a fix after the page's check and why (or that none did), and the true last look: ${LAST.replace(' (when, and the version the publish gave)', ' (when, and the version the publish gave; with the file alone, your whole Read of it after its last change)')}, and ATE's refusal before it in its words, if one came; a look made before a later change, the pictures checker's too, is never named the last look.`), "§8's record");
  assert.ok(!record.includes('the last look (what read it, and when)'), "§8's old record words are gone");
});

test("PUB P17: T6 the planning template's Plan page and refine's redraw record the true last look; refine's record holds its page round", () => {
  const planning = textOf(at('../skills/ate-plan/templates/PLANNING.md'));
  assert.ok(planning.includes(`the last look: ${LAST}, with ATE's refusal before it in its words if one came, or that it could not be made`), "the template's Plan page");
  assert.ok(!planning.includes('the last look (what read it, and when)'), "the template's old words are gone");
  const refine = textOf(at('../skills/ate-refine-plan/SKILL.md'));
  const [redraw = ''] = lineWith(refine, 'Redraw the plan page with what refine found and the readiness list');
  // Rebased for fix turn T7 (DECISIONS 804 (B) (4)): the page round is recorded after the publish, with the checkers run again.
  assert.ok(redraw.includes(`After the publish, never before it, record the page round under \`## Refine\` in \`PLANNING.md\`, as the plan skill's §8 records its own under Plan page: each checker's findings with your response, which checkers ran again for a fix after the page's check and why (or that none did), and the last look: ${LAST}, with ATE's refusal before it in its words, if one came. Commit the plan's files and the page`), "refine's page round and its last look");
});
