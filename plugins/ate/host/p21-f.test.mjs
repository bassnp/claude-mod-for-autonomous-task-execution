// Phase 21 slice F (DECISIONS 891 (4) (b) and (c)): two agent texts brought in line with what Phase 21 made of them.
// The critic paragraph of agents/opus-max.md briefed a phase's checker (the claim, the phase text and the diff), which is
// ATE's own `ate:validator` now; the file's critic is the critic of a large plan, briefed from the plan's files alone, as
// the plan skill's §5 briefs it. And the phase skill's description said every phase goes through its builder, which a
// phase the plan marks `inline` does not. The kit cannot read these files, so their sentences are held here, as
// host/p21-e.test.mjs holds its own.
// Run with: node --test host/p21-f.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const PLAN = at('../skills/ate-plan/SKILL.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
const OPUS_MAX = at('../agents/opus-max.md');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};
// The one line of a text that holds the words given.
const lineOf = (text, words) => {
  const lines = text.split('\n').filter((line) => line.includes(words));
  assert.equal(lines.length, 1, `one line holds "${words}"`);
  return lines[0];
};
const frontOf = (file) => {
  const front = /^---\n([\s\S]*?)\n---\n/.exec(textOf(file));
  assert.ok(front, `${file} opens with front matter`);
  return front[1];
};

test("PUB P21: F opus-max.md's critic paragraph briefs the critic of a plan as the plan skill's §5 does: the goal and the plan's files by path, a numbered list of findings, and the verdict line last; none of a phase checker's brief is left", () => {
  const text = textOf(OPUS_MAX);
  assert.equal(lineOf(text, 'As the critic:'),
    "As the critic: you did not write the plan and you never saw the planner's reasoning. Your brief gives you the goal as the operator typed it and the plan's files, by path: `TODO_<NAME>.md`, `DECISIONS.md` and `PLANNING.md`. Assume the plan is wrong and try to show where: read the files yourself and look for each kind of fault your brief lists. While checking, never create, edit or delete a file. Return a numbered list of findings, each with its severity (blocker, major or minor), the phase it concerns and the fix you propose; on a later pass, read only what your brief says changed. The verdict line is the last line of your reply, with nothing after it: exactly `VERDICT: PASS` or `VERDICT: FAIL`.",
    'the critic paragraph');
  for (const old of ["the claim, the plan's phase text and the diff", "the builder's reasoning", 'Assume the claim is false', "run the project's own checks", 'Report each check as one line']) {
    assert.ok(!text.includes(old), `opus-max.md holds none of a phase checker's brief: "${old}"`);
  }
  // The plan skill's §5 asks the same of its critic, so the agent's text and its brief stay in step.
  const critic = section(textOf(PLAN), '## 5. The critic', '## 6. The checker');
  for (const asked of [
    'a large one\'s on `ate:opus-max`',
    "Brief it from the plan files alone: the goal as typed; the paths of `TODO_<NAME>.md`, `DECISIONS.md` and `PLANNING.md`; never your reasoning or your draft's history.",
    'it assumes the plan is wrong and tries to show where',
    'it reads only and creates, edits or deletes no file',
    'it returns a numbered list of findings, each with a severity (blocker, major, minor), the phase it concerns and the fix it proposes',
    'its last line is exactly `VERDICT: PASS` or `VERDICT: FAIL`',
    'it reads only what changed',
  ]) assert.ok(critic.includes(asked), `the plan skill's §5 asks it: "${asked}"`);
});

test("PUB P21: F the phase skill's description names the inline exception: the phase goes through its builder, or the session builds it where the plan marks the phase inline", () => {
  assert.equal(lineOf(frontOf(PHASE), 'description: '),
    "description: \"Do the one phase ATE started, test first, through the phase's builder, or yourself where the plan marks the phase inline, to a claim through ATE's tool that ATE's checker decides. Started by ATE at every kick; never by hand.\"",
    "the phase skill's description");
});
