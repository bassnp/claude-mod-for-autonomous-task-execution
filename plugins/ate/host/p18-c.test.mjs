// Phase 18, fix turn C (the review's C-3-2, C-3-3, C-3-4; DECISIONS 539, 545, 547, 548): the rulebook's and the skills'
// words, files the kit cannot read, so each sentence a planted bug can change is held here; and the plan checker's date
// rule, which takes a lower-case "may" after a number for the verb, not the month.
// Run with: node --test host/p18-c.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPlan } from '../skills/ate-plan/check-plan.mjs';

const at = (rel) => fileURLToPath(new URL(rel, import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const RULEBOOK = at('../rulebook/RULEBOOK.md');
const PLAN = at('../skills/ate-plan/SKILL.md');
const REFINE = at('../skills/ate-refine-plan/SKILL.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
// The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
const RUN_LIFE = at('../skills/ate-phase/RUN_LIFE.md');
const lineWith = (file, words) => textOf(file).split('\n').find((line) => line.includes(words)) ?? '';

// The one rule (C-3-2; 547), in the same words in each of the three files.
const ARMED = 'While a run is armed and going in this window (not paused or halted), planning and refine are not started, and ATE refuses the start, typed or your own.';
const SMALL = 'a small one is made to phases not yet started and the run goes on';
const LARGE = /for one too large to make while the run goes, pause the run with (?:`mcp__ate__ate_change`'s|ATE's tool's) `pause`, an act that can be undone and needs no ask, plan, and the run resumes on the operator's yes\./;
const PAUSED = 'Planning and refine while the run is paused are allowed.';

test('PUB P18: c the rulebook and the plan and refine skills each say that planning and refine are not started while a run is armed and going in this window, and how a change is made instead', () => {
  for (const [file, home] of [[RULEBOOK, 'invoke the `ate-plan` skill'], [PLAN, 'No turn of this skill ends with a banner'], [REFINE, 'No turn of this skill ends with a banner']]) {
    const line = lineWith(file, home);
    assert.ok(line.includes(ARMED), `${file}: the rule`);
    assert.ok(line.includes(SMALL), `${file}: the small change`);
    assert.match(line, LARGE, `${file}: the large change`);
    assert.ok(line.includes(PAUSED), `${file}: planning while paused`);
    assert.ok(line.includes("the `ate-phase` skill's §5"), `${file}: the way a change is made`);
  }
  assert.ok(!textOf(PLAN).includes("even while another plan's run goes on"), "the plan skill no longer invites planning while a run goes");
  assert.ok(!textOf(REFINE).includes('it may be run again any time.'), "refine's description names the exception");
  assert.match(textOf(REFINE), /^Refine may run again at any time but while a run is armed and going in this window \(the ground rules above\), on the operator's ask or after a change to the plan/m);
  assert.match(textOf(REFINE), /Where a run of this plan is armed \(ATE's band or `\/ate status` says so\), refine works only on phases not yet started/);
});

test('PUB P18: c the rulebook names the project rule files as setup left them, not a yes at setup that no longer is', () => {
  const rule = lineWith(RULEBOOK, 'The one exception:');
  assert.ok(rule.includes("the project's root `CLAUDE.md` and `AGENTS.md`, as setup left them, are instructions"), rule);
  assert.ok(!textOf(RULEBOOK).includes('yes at setup'));
});

test("PUB P18: c the rulebook states the unlock and Yolo once: §6's undoable acts, on the operator's ask or unasked, and §7 agrees", () => {
  const off = lineWith(RULEBOOK, '  - Yolo off:');
  assert.ok(off.includes("One edit of one file is allowed by its unlock (`mcp__ate__ate_change`'s `unlock`), good for ten minutes in that session and for the file tools only; yolo turns on in the `/config` menu or through `mcp__ate__ate_change`. Each is an act of §6's settings tool that can be undone, made on the operator's ask or unasked where you need it; your shell can make neither."), off);
  assert.ok(!off.includes('by asking for its unlock') && !off.includes('when the operator asks; your shell cannot'), off);
  // Line 64's statement stands (pinned whole by rulebook-backlog.test.mjs): every act but the never list may be unasked.
  assert.ok(lineWith(RULEBOOK, "ATE's settings tool is").includes('Every other act may be done unasked where it is needed, since each can be undone'));
});

test("PUB P18: c the rulebook's ⏸️ line names the run's start on the operator's last yes in plain words, or on the typed /ate run, as the plan's approval", () => {
  const approval = lineWith(RULEBOOK, '- `⏸️ APPROVAL STOP`');
  assert.ok(approval.includes("the plan's approval was the run's start, on the operator's last yes in plain words (your `run` through `mcp__ate__ate_change`, on those words) or on their typed `/ate run`, so you end on ⏸️ APPROVAL STOP only"), approval);
  assert.ok(!approval.includes("the plan's approval was the operator's `/ate run`"), approval);
});

test("PUB P18: c the phase skill's page: stale republish reads the page with the Artifact tool first where this conversation has not published or read it", () => {
  const stale = lineWith(RUN_LIFE, '**`page: stale` on the line.**');
  assert.match(stale, /read the page's file whole \(ATE writes its status block, so your last read of it is old\), and where this conversation has not published or read the page, read it with the Artifact tool first; then republish it with the Artifact tool to that same link, never a new page\./);
});

// A plan in the skill's format, one phase note given.
const planWith = (note) => [
  '# TODO_ADD', '', '## Deadlines', '- Final deadline: 2026-11-29 23:59 UTC', '- Current task: Phase 0, due 26 Nov 18:00 UTC', '',
  '## Phases', '',
  '### Phase 0: Prerequisites', '- Slice type: horizontal', '- Expected duration: about 20 minutes once started', '- Scope / Why: node is present',
  '- Prerequisites: none', '- Approved choice categories: none', '- Executable assertions: `node --version` exits 0',
  '- Live behavioral probe: `node add.mjs 1 1` errors', '- Runner tier: ate:opus-high', '- HITL flags: none', '- Needs: none', '',
  '### Phase 1: The adder', '- Slice type: vertical', '- Expected duration: about an hour once started', '- Scope / Why:', `  - ${note}`,
  '- Executable assertions: `node --test` passes', '- Live behavioral probe: `node add.mjs 2 x` exits 1', '- Runner tier: ate:opus-high',
  '- HITL flags: qa: QA sign-off: run it', '- Needs: phase 0', '',
].join('\n');

test('PUB P18: c the plan checker reads a number then a lower-case "may" as the verb, never a date, while the month May written as a month is still refused', () => {
  for (const note of ['Phase 3 may reuse this parser', 'the 2 may be negative', 'step 10 may need a retry, and 4 may not', 'a 3rd may follow']) {
    assert.deepEqual([note, checkPlan(planWith(note)).lines[1]], [note, 'Phase 1: PASS']);
  }
  for (const [note, date] of [['ship by 3 May', '3 May'], ['ship on May 3', 'May 3'], ['due 3rd MAY', '3rd MAY'], ['Phase 3 may wait until 3 May', '3 May']]) {
    const line = checkPlan(planWith(note)).lines[1];
    assert.ok(line.startsWith(`Phase 1: FAIL: a date stands in its block (line 25: ${date}): `), `${note}: ${line}`);
  }
});
