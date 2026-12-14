// Phase 21, slice E (DECISIONS 885 (1), (2), (3), (4) and (6)): the texts that steer agents, brought up to what slices A
// to D built in code. The skills, the rulebook and the agent files are files the kit cannot read, so the sentences a
// planted bug can change are held here, as host/plan-critic.test.mjs and host/commit-words.test.mjs hold theirs.
// Run with: node --test host/p21-e.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const PLAN = at('../skills/ate-plan/SKILL.md');
const TODO = at('../skills/ate-plan/templates/TODO.md');
const REFINE = at('../skills/ate-refine-plan/SKILL.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
const RULEBOOK = at('../rulebook/RULEBOOK.md');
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
const count = (text, words) => text.split(words).length - 1;

// 885 (1): `inline` is a fifth `Runner tier` value, not a fifth agent. What counts as a small phase is said once, in the
// planner's text, and the planner writes `inline` only where the operator asked for it; no default is named for it.
test("PUB P21: E the plan skill takes inline as a Runner tier value beside the five agent types, says once what a small phase is and writes inline only where the operator asked for it, and the plan template lists it", () => {
  const tier = lineOf(section(textOf(PLAN), '## 4. Draft the plan', '## 5. The critic'), '- **`Runner tier`:**');
  for (const type of ['`ate:opus-high`', '`ate:opus-xhigh`', '`ate:opus-max`', '`ate:sonnet-high`']) assert.ok(tier.includes(type), `the tier line names ${type}`);
  // Phase 25 slice D: a sixth value, beside the five agent types.
  assert.ok(tier.includes("`inline` is a sixth value and names no agent: the session builds the phase itself, with no builder call, and ATE's checker still checks it."), 'inline is a value, and who builds it');
  const SMALL = 'It is for a small phase only: one change to a few files, made and proven in a few commands, with nothing to research first and no interface, contract or data shape that later phases build on.';
  assert.ok(tier.includes(SMALL), 'what counts as a small phase');
  assert.ok(tier.endsWith(' Write `inline` only where the operator asked for it, never on your own judgment.'), 'the planner marks no phase inline unasked');
  // No default is named for inline: the line's one default is the builder for a phase that changes the project.
  assert.ok(tier.includes('`ate:opus-high` for any phase that changes the project, the default;'), "the line's default");
  assert.equal(count(tier, 'default'), 1, 'one default on the tier line');
  // Said once, in the planner's text only: no other skill, template or the rulebook says what a small phase is.
  const all = [PLAN, TODO, REFINE, PHASE, RULEBOOK].map(textOf).join('\n');
  assert.equal(count(all, 'small phase only'), 1, 'what counts as small is said once');
  assert.equal(count(all, 'made and proven in a few commands'), 1, 'what counts as small is said once');
  assert.equal(lineOf(textOf(TODO), '- Runner tier: «'), '- Runner tier: «one of ate:opus-high, ate:opus-xhigh, ate:opus-max, ate:sonnet-high; ate:sonnet-builder, only in a plan with the Sonnet builder line; or inline, only where the operator asked for it»', "the template's placeholder");
});

test("PUB P21: E the phase skill has the session build an inline phase itself with no builder call, sends any other phase to its builder first whatever its size, and keeps a fresh checker for every phase", () => {
  const text = textOf(PHASE);
  const first = lineOf(section(text, '## 2. Dispatch the work', '## 3. Red first, then green'), 'The dispatch is your first act after reading');
  // Kept for every other phase, word for word (the older `PUB P6 S5a` test in host/agents.test.mjs holds it too).
  assert.ok(first.startsWith("- The dispatch is your first act after reading, however small the phase looks. You never write the phase's code or tests yourself: two commands and one file are still the builder's. Your own commands check the builder's work; they do not do it."), 'the dispatch comes first');
  const INLINE = "The one exception is the plan's: a phase whose `Runner tier` line reads `inline` you build yourself, in this session, with no builder call, and what this skill asks of the builder and of its brief is yours to do.";
  assert.ok(first.includes(INLINE), 'an inline phase is built by the session itself');
  assert.ok(first.includes(' Any other phase goes to its builder, whatever its size.'), 'any other phase goes to its builder');
  assert.ok(first.endsWith(" ATE's checker is a fresh agent for every phase, an `inline` one too."), 'the checker stays a fresh agent for every phase');
  assert.ok(first.indexOf('however small the phase looks') < first.indexOf(INLINE), 'the rule comes before its one exception');
  assert.ok(!text.includes('small phase only'), 'the phase skill does not say what a small phase is');
});

// 885 (3): the checker of a phase is ATE's own `ate:validator`, at xhigh effort, spawned by ATE. `ate:opus-max` builds
// the hardest phase and is a large plan's critic; it is not the checker. The checker's model is settable, its effort not.
test("PUB P21: E the rulebook's agent team says the checker of a phase is ATE's own ate:validator at xhigh effort, spawned by ATE, and neither the rulebook nor opus-max.md calls ate:opus-max the fresh checker of a phase", () => {
  const rulebook = textOf(RULEBOOK);
  const team = section(rulebook, '## 8. The agent team', 'Adapted from GCAAS lite');
  // Phase 25 slice F2: the team is five agents (the Sonnet builder), so the count reads five.
  assert.ok(team.includes("The checker of a phase is none of these five. It is ATE's own `ate:validator`, at `xhigh` effort, spawned by ATE at your claim: briefed from the plan's phase text and the diff, never from the builder's reasoning, it runs the checks and ends with a verdict."), "who checks a phase, and at which effort");
  assert.equal(lineOf(team, '- `ate:opus-max`:'), "- `ate:opus-max`: the hardest work, and the critic of a large plan (a small plan's critic is on `ate:opus-high`).", "§8's line on ate:opus-max");
  assert.ok(!rulebook.includes('fresh checker of a phase'), 'no line of the rulebook calls an agent of the team the fresh checker of a phase');
  const front = /^---\n([\s\S]*?)\n---\n/.exec(textOf(OPUS_MAX));
  assert.ok(front, 'opus-max.md opens with front matter');
  assert.equal(lineOf(front[1], 'description: '), "description: \"The hardest work of a plan, and the critic of a large plan, briefed from the plan's files alone, that ends with a verdict.\"", "opus-max.md's description");
  assert.ok(!textOf(OPUS_MAX).includes('checker of a phase'), 'opus-max.md does not call itself the checker of a phase');
  // The settings tool's paragraph stays true: the checker's model is set there, its effort is not.
  const settings = lineOf(rulebook, "ATE's settings tool is `mcp__ate__ate_change`.");
  assert.ok(settings.includes("Auto-answer after, the checker's model, Yolo or office hours"), "the checker's model is settable");
  assert.ok(settings.includes("and the checker's effort, are not settable in this version"), "the checker's effort is not settable");
});

// 885 (4): three brief rules, each worded once in the phase skill's brief list and once in the rulebook's helper paragraph.
test("PUB P21: E the three brief rules are worded once in the phase skill's brief list and once in the rulebook's helper paragraph: stay inside the phase's files, stop where a check can pass only by breaking a stated constraint, and a report of at most about 2,000 tokens", () => {
  const phase = textOf(PHASE);
  const rulebook = textOf(RULEBOOK);
  const brief = lineOf(section(phase, '## 2.', '## 3.'), 'Each brief carries');
  const helper = lineOf(section(rulebook, '## 8. The agent team', 'Adapted from GCAAS lite'), 'A helper never prints a banner;');
  const RULES = [
    "stay inside the phase's files, with no edits or docs the phase did not ask for",
    'when a check can pass only by breaking a stated constraint, stop and report it',
    'at most about 2,000 tokens, with paths for anything longer',
  ];
  for (const rule of RULES) {
    assert.ok(brief.includes(rule), `the phase skill's brief list: ${rule}`);
    assert.ok(helper.includes(rule), `the rulebook's helper paragraph: ${rule}`);
    assert.equal(count(phase, rule), 1, `worded once in the phase skill: ${rule}`);
    assert.equal(count(rulebook, rule), 1, `worded once in the rulebook: ${rule}`);
  }
  // In the brief list: the first two among the rules a brief carries, the third on what the helper returns.
  assert.ok(brief.includes(`no secret printed or committed; ${RULES[0]}; ${RULES[1]}), the latest handoff by path`), 'the two rules stand in the list of rules');
  assert.ok(brief.includes(`and what to return, in ${RULES[2]}: what it changed, the tests by name`), "the report's size stands with what to return");
  assert.ok(helper.endsWith(` Every brief also carries three rules: ${RULES[0]}; ${RULES[1]}; and report in ${RULES[2]}.`), "the helper paragraph's three rules");
});

// 885 (6): the final re-check is ATE's own agent, spawned by ATE before the run completes; a phase it fails starts again
// with its reasons file. The session dispatches neither it nor the checker.
test("PUB P21: E the rulebook says ATE's final re-check runs every phase's Executable assertions again before the run completes and that the session dispatches neither it nor the checker, and the phase skill names the reasons file of a phase it sent back", () => {
  const rulebook = textOf(RULEBOOK);
  const checker = lineOf(section(rulebook, '## 4. How work runs', '## 5.'), '- A fresh checker per phase.');
  assert.ok(checker.endsWith(" Before the run completes, ATE's final re-check, one more fresh agent, runs every phase's `Executable assertions` again on the final code; a phase it fails starts again with its reasons, as after a FAIL."), "§4's final re-check");
  const green = lineOf(section(rulebook, '## 5. The six banners', '## 6.'), '- `🟢 COMPLETION STOP`:');
  assert.ok(green.includes('and the run completes when its record has every row done and the final re-check (§4) has passed. End on it only when'), 'the run completes after the final re-check');
  const team = section(rulebook, '## 8. The agent team', 'Adapted from GCAAS lite');
  assert.ok(team.includes(" The final re-check (§4) is ATE's own `ate:recheck`. You dispatch neither."), 'the session dispatches neither');
  const failed = lineOf(section(textOf(PHASE), '## 1. Read first', '## 2.'), '- After a FAIL:');
  assert.ok(failed.includes("in the file the line names (`todo-ops/<NAME>/evidence/phase-<n>.checker-<k-1>.md`; `todo-ops/<NAME>/evidence/recheck-<round>.md` where ATE's final re-check sent a passed phase back), before anything else."), "the re-check's reasons file");
});

// 885 (2): at the 2nd context refresh in a row with no progress, the refresh's kick carries the guard's hand-off
// sentence (`cycleHandoffLine` in hooks/loop.ts); the session follows it, and a 3rd such refresh halts the run.
test("PUB P21: E the phase skill has the session follow the compaction-cycle guard's hand-off: the rest of the phase goes to a fresh builder with the latest handoff by its path, none of it built by the session, and a third such refresh halts the run", () => {
  const wait = lineOf(section(textOf(PHASE), '## 4. End the turn', '## 5.'), '- `⏳ HANDS OFF STOP` when you wait on a helper');
  assert.ok(wait.includes('ATE refreshes your context and starts you again on this phase.'), "the budget's refresh, as before");
  assert.ok(wait.endsWith(" Where the line that starts you again says the phase refreshed its context twice in a row with no progress outside its records, do what it asks: hand the rest of the phase to a fresh builder, the Agent call the line names, with the latest handoff by its path, and build none of it yourself, an `inline` phase's too. A third such refresh halts the run."), "the guard's hand-off");
});
