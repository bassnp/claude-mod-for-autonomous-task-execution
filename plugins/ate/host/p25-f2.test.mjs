// Phase 25, slice F2 (the slice list's Slice F, its words; the phase's rule 5): the rulebook, the phase skill, the page's
// look and the docs say who builds each phase. These are files the kit cannot read, so they are held here. The docs
// (`README.md`, `docs/`) stand beside the plugin in the repo, not in it: where they are not there (a planted-bug run's
// copy of the plugin alone), their tests are skipped with that reason.
// Run with: node --test host/p25-f2.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const textOf = (path) => readFileSync(path, 'utf8');
const RULEBOOK = at('../rulebook/RULEBOOK.md');
const PHASE = at('../skills/ate-phase/SKILL.md');
const LOOK = at('../page/LOOK.md');
const REPO = at('../../../');
const doc = (path) => textOf(`${REPO}${path}`);
const DOCS = existsSync(`${REPO}docs/HOW_IT_WORKS.md`) && existsSync(`${REPO}plugins/ate/host/p25-f2.test.mjs`)
  ? false : "the repo's docs are not beside this copy of the plugin";
const flat = (text) => text.replace(/\s+/g, ' ');
const SWITCH = '`- Sonnet builder: on (from: <your answer, or the brief>)`';

test("PUB P25: F2 the rulebook's agent team names five agents, the Sonnet builder's line off by default and only for a phase whose block names it in a plan with the operator's line", () => {
  const text = textOf(RULEBOOK);
  const team = text.slice(text.indexOf('## 8. The agent team'), text.indexOf('How a phase runs, from the kick to the claim'));
  assert.ok(team.includes('Five agents come with ATE.'), 'five agents');
  assert.ok(team.includes('The checker of a phase is none of these five.'), 'none of these five');
  assert.ok(!/\b[Ff]our agents\b|none of these four/.test(text), 'no count of four is left');
  const lines = team.split('\n').filter((line) => line.startsWith('- `ate:'));
  assert.equal(lines.length, 5, `one line per agent: ${JSON.stringify(lines)}`);
  const sonnet = lines.filter((line) => line.startsWith('- `ate:sonnet-builder`:'));
  assert.equal(sonnet.length, 1, 'one line for the Sonnet builder');
  assert.equal(sonnet[0], "- `ate:sonnet-builder`: a builder on Sonnet, off by default. Only for a phase whose block names it, in a plan whose Constraints carry the operator's `- Sonnet builder: on (from: …)` line; never your own choice.");
  assert.equal(text.split('ate:sonnet-builder').length - 1, 1, 'the rulebook names the Sonnet builder on that line only');
});

test("PUB P25: F2 the phase skill's builder bullet names the Sonnet builder only where the block or the kick line names it, and the skill stays under 12,000 bytes", () => {
  const text = textOf(PHASE);
  assert.ok(statSync(PHASE).size < 12_000, `SKILL.md is ${statSync(PHASE).size} bytes`);
  const bullet = text.split('\n').find((line) => line.startsWith("- The builder is the agent the block's `Runner tier` line names"));
  assert.ok(bullet !== undefined, 'the builder bullet is there');
  assert.ok(bullet.includes("`ate:opus-high`, `ate:opus-xhigh`, `ate:opus-max`, or `ate:sonnet-builder` only where the block or kick line names it."), bullet);
  assert.ok(bullet.includes('Never `ate:sonnet-high` for a phase that writes (no file tool); readers and researchers may be it, fanned out.'), 'the researcher rule is kept');
  assert.equal(text.split('ate:sonnet-builder').length - 1, 1, 'the skill names the Sonnet builder in that bullet only');
  const call = text.split('\n').find((line) => line.startsWith('- The call, exactly:'));
  assert.ok(call.includes("the Agent tool with `subagent_type` set to that builder's type as written, `description` naming the phase, `prompt` the brief below; no `model` of your own."), call);
});

test("PUB P25: F2 the page look says who builds each phase for a plan with the Sonnet builder line, in the screens' words, and draws a plan without it as before", () => {
  const text = textOf(LOOK);
  const answers = flat(text.slice(text.indexOf('## 1. What the page answers'), text.indexOf('## 2. ')));
  assert.ok(answers.includes("Where the plan's Constraints carry `- Sonnet builder: on (from: …)`, each phase also says who builds it, from its `Runner tier`: `built by the Sonnet builder`, `built by Opus` (an `ate:opus-` tier) or `built by the main session` (`inline`); and where the page shows what the operator set, it names that line with its source. A plan without the line is drawn exactly as before."), 'the rule in §1');
});

test("PUB P25: F2 the docs say how the Sonnet builder is turned on and what stays on Opus", { skip: DOCS }, () => {
  const how = doc('docs/HOW_IT_WORKS.md');
  assert.ok(how.includes(`The builders run on Opus; only where you ask for it, in planning or in the brief, does the plan carry ${SWITCH} under its Constraints, and then its ordinary phases go to \`ate:sonnet-builder\`, on Sonnet at high effort. Phase 0, a phase that fixes an interface, a contract or a data shape later phases build on, and one that touches sign-in, payments or secrets stay on Opus: the plan check refuses the Sonnet builder there.`), 'HOW_IT_WORKS: who builds, and the switch');
});

test("PUB P25: F2 the docs say a Sonnet phase moves up to Opus after two FAILs, and that a re-check's FAIL does not by itself move it", { skip: DOCS }, () => {
  const fail = doc('docs/HOW_IT_WORKS.md').split('\n').find((line) => line.startsWith('- **FAIL:**'));
  assert.ok(fail.includes(' A phase on the Sonnet builder whose check FAILs twice is built by `ate:opus-high` from its next try, with one `builder-moved-up` line in the event log.'), 'the move up');
  assert.ok(fail.endsWith(" A FAIL of the final re-check that sends a phase back does not by itself move it up: it counts toward the two, and the phase moves up at its own check's next FAIL."), 'the re-check');
});

test("PUB P25: F2 the docs' count of agents is five, in the rulebook, README.md and docs/DEVELOPING.md, and no doc says four", { skip: DOCS }, () => {
  assert.ok(doc('docs/DEVELOPING.md').includes('- `agents/`, `rulebook/`: the five agent tiers (`opus-high`, `opus-xhigh`, `opus-max`, `sonnet-builder`, `sonnet-high`) and the rulebook sent with every request.'), 'DEVELOPING');
  assert.ok(doc('README.md').includes('a builder agent, one of the five ATE ships, builds each phase, on Opus unless you ask for Sonnet on ordinary phases, or the session itself'), 'README');
  for (const path of ['README.md', 'ATE_OVERVIEW.md', 'docs/HOW_IT_WORKS.md', 'docs/DEVELOPING.md', 'docs/KNOWN_LIMITS.md', 'docs/CHANGELOG.md', 'docs/UPGRADING.md']) {
    assert.ok(!/\bfour (agents|agent tiers|builders)\b/i.test(doc(path)), `${path} says four`);
  }
});

test("PUB P25: F2 the known limits say what the Sonnet builder is not, with the trial's measured saving and its limits", { skip: DOCS }, () => {
  const limits = doc('docs/KNOWN_LIMITS.md');
  assert.ok(limits.includes(`- **The Sonnet builder, \`ate:sonnet-builder\`, is not on by default, and which phases it may build is a word list, untested on hard phases.** Only a plan whose Constraints carry ${SWITCH}, written at your ask, sends phases to it. The plan check errs to Opus: a phase whose block names a word such as \`key\`, \`token\` or \`schema\` stays on Opus even where the word is harmless. A trial of seven runs on Claude Code 2.1.346, on small, well-specified phases, saw every phase pass its check at the first try, the Sonnet-built ones too, and a saving of $0.17 to $0.34 a run, about a tenth, since the Opus head and the checker are most of a run's cost; it saw no FAIL, no hard phase and no move up to Opus, so the rule for which phases stay on Opus is untested as to quality on hard phases.`), 'KNOWN_LIMITS');
});

test("PUB P25: F2 the known limits name a here-document as an example of the command prompt, not a class", { skip: DOCS }, () => {
  const limits = doc('docs/KNOWN_LIMITS.md');
  assert.ok(limits.includes("Before such a command (in one run, a helper's command that began with a here-document) Claude Code shows its own prompt"), 'the example');
  assert.ok(!limits.includes('(one that begins with a here-document, for one)'), 'the class is gone');
});

test("PUB P25: F2 the known limits say a brief's Build with Sonnet yes is the ask for the Sonnet builder, and count four helper agents with a shell", { skip: DOCS }, () => {
  const limits = doc('docs/KNOWN_LIMITS.md');
  assert.ok(limits.includes("A brief's `Build with Sonnet` answer is recorded on the plan's head, and a `yes` is your ask for the Sonnet builder: the plan carries the `Sonnet builder` line, and its ordinary phases go to it."), 'the brief answer');
  assert.ok(limits.includes("ATE's four helper agents with a shell say a command is plain") && !limits.includes('changes no phase\'s builder'), 'the count and no stale words');
});

test("PUB P25: F2 the changelog says the plan page's body and the words name the Sonnet builder", { skip: DOCS }, () => {
  const line = doc('docs/CHANGELOG.md').split('\n').find((each) => each.startsWith('- **The screens say who builds each phase:**'));
  assert.ok(line.endsWith(" The plan page's body, drawn for a plan with the line, says the same of each phase and names the line with its source; the rulebook, the phase skill and the docs name the Sonnet builder as ATE's fifth agent."), line);
});
