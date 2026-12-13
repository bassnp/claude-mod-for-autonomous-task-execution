// The skills' words for ATE's tool (Phase 17, slice S; DECISIONS 573, 605, 606, 621): files the kit cannot read, so the
// sentences a planted bug can change are held here, as host/agents.test.mjs and host/rulebook-backlog.test.mjs hold theirs.
// Run with: node --test host/skills-words.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILLS = fileURLToPath(new URL('../skills', import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
// Every file under a skill's folder: its SKILL.md, its templates and its scripts.
const filesOf = (dir) => (existsSync(dir) ? readdirSync(dir).flatMap((name) => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? filesOf(path) : [path];
}) : []);

test('PUB P17: S the phase skill\'s large change pauses with the operator\'s words alone and goes on after their yes by the resume act with their words, never by the run act', () => {
  // The run's life's branches moved to RUN_LIFE.md beside the phase skill (Phase 22, L3-2).
  const text = textOf(join(SKILLS, 'ate-phase', 'RUN_LIFE.md'));
  const start = text.indexOf('- **A change the operator asks while the run goes on.**');
  assert.ok(start >= 0, "the phase skill's RUN_LIFE.md has the change's branch");
  const large = text.slice(start).split('\n').filter((line) => line.includes('action: "pause"'));
  assert.equal(large.length, 1, "§5 has one line with the pause call, the large change's");
  const [line] = large;
  // A paused run is armed and halted: the run act is refused on an armed run (`runCommand`), so the way on is the resume act.
  assert.ok(!line.includes('action: "run"'), 'the large change goes on by no run act');
  assert.ok(line.includes("`ate_change` with `action: \"resume\"` and their words as they typed them"), "the way on is one resume call with the operator's words");
  assert.ok(/own yes[^.]*action: "resume"/.test(line), "the resume comes only after the operator's own yes");
  // The pause takes the words that asked for it and nothing else (`actCall` passes `pauseAct` no plan).
  assert.ok(line.includes("`ate_change` with `action: \"pause\"` and the operator's words that asked for the change"), "the pause call carries the operator's words");
  assert.ok(!line.includes("the plan's name"), 'no call of the large change names a plan, which neither act reads');
  // The resume act's two refusals the session meets: no words, and the tripwire's halt.
  assert.ok(line.includes('tripwire'), "the line says the resume cannot lift the tripwire's halt");
});

test('PUB P17: S the phase, plan, refine-plan, verify-dev-env and idea skills name no retired typed verb', () => {
  const RETIRED = ['/ate answer', '/ate unlock', '/ate hours', '/ate yolo', '/ate disarm', '/ate practice'];
  // Phase 24 slice A1: the idea skill is the fifth.
  const files = ['ate-phase', 'ate-plan', 'ate-refine-plan', 'ate-verify-dev-env', 'ate-idea'].flatMap((skill) => filesOf(join(SKILLS, skill)));
  assert.ok(files.length >= 5 && ['ate-phase', 'ate-idea'].every((skill) => files.some((file) => file.endsWith(join(skill, 'SKILL.md')))), 'the five skills\' files are read');
  for (const file of files) {
    for (const verb of RETIRED) assert.ok(!textOf(file).includes(verb), `${file.slice(SKILLS.length + 1)} names the retired ${verb}`);
  }
  // Their places now: an item's answer in the box or the operator's own words in the chat; office hours in the words themselves.
  assert.ok(textOf(join(SKILLS, 'ate-phase', 'SKILL.md')).includes("the operator's answer to the item, in the box or in their own words in the chat (which you pass through `mcp__ate__ate_change`'s `answer`), unparks it"), "the phase skill's 🔵 line names the operator's two ways");
  assert.ok(textOf(join(SKILLS, 'ate-plan', 'SKILL.md')).includes('`set` on `office_hours`, in words such as `17:00-22:00 daily`, or `off`'), "the plan skill's office hours are set in the words themselves");
});
