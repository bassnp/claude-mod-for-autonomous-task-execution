// Phase 25, slice D (the slice list's Slice D; the phase's rules 1 to 3): a builder on Sonnet, `ate:sonnet-builder`, its
// own agent beside the read-only researcher; the operator's switch, one line under the plan's `## Constraints`, written
// only at the operator's ask; and the plan check's rules for a phase on it: only in a plan with that line, never on
// Phase 0, only with `- Touches: none`, and only where its block names no word of a trust boundary or a data shape. The
// plan check, the agent files, the plan skill and its template are files the kit cannot read, so they are held here.
// Run with: node --test host/p25-d.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkPlan } from '../skills/ate-plan/check-plan.mjs';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const textOf = (file) => readFileSync(file, 'utf8');
const AGENTS = at('../agents');
const PLAN_SKILL = at('../skills/ate-plan/SKILL.md');
const TODO = at('../skills/ate-plan/templates/TODO.md');
const CHECKER = at('../skills/ate-plan/check-plan.mjs');
const LOOP = at('../hooks/loop.ts');
const between = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};
const lineOf = (text, words) => {
  const lines = text.split('\n').filter((line) => line.includes(words));
  assert.equal(lines.length, 1, `one line holds "${words}"`);
  return lines[0];
};

// A plan of the format, its Constraints and its phases given: Phase 0, then phases 1 to k, each needing every earlier
// phase (the format's default), the last ending its HITL flags on the QA sign-off. A phase's `touches` adds its line.
const LINE = "- Sonnet builder: on (from: the operator's answer 5)";
const QA = 'qa: QA sign-off: run `node add.mjs 2 3` and see 5';
const head = (constraints) => [
  '# TODO_ADD', '> Created 2026-10-13 · Records: todo-ops/ADD/ · Run it with: /ate run ADD', '',
  '## Deadlines (two dates only)', '- Final deadline: none set, as soon as possible', '- Current task: Phase 0, due once started plus its expected duration', '',
  '## Objective', 'a small command-line tool that adds two numbers, with tests', '',
  '## Constraints', '- Node 20 only (from: the goal as typed)', ...constraints, '',
  '## Out of scope (this list is the definition of done)', '- a web page', '',
  '## Threat model', 'none: no trust boundary is touched', '',
  '## Phases', '',
];
const zero = (tier, extra) => [
  '### Phase 0: Prerequisites',
  '- Slice type: horizontal: what only the operator can supply, and the local environment, before any build',
  '- Expected duration: about 20 minutes once started',
  '- Scope / Why: the environment the build needs',
  '- Prerequisites: none',
  '- Approved choice categories: none',
  '- Executable assertions: `node --version` prints a version and exits 0',
  '- Live behavioral probe: `node -e "console.log(1 + 1)"` prints 2',
  `- Runner tier: ${tier}`,
  '- HITL flags: none',
  '- Needs: none', ...extra, '',
];
const step = (n, { title = 'The adder', scope = 'add.mjs takes two numbers and prints their sum', tier = 'ate:opus-high', flags = 'none', touches } = {}) => [
  `### Phase ${n}: ${title}`,
  '- Slice type: vertical: the command, its parsing and its tests',
  '- Expected duration: about an hour once started',
  `- Scope / Why: ${scope}`,
  '- Executable assertions: `node --test` passes with 0 failures',
  '- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1',
  `- Runner tier: ${tier}`,
  `- HITL flags: ${flags}`,
  `- Needs: ${Array.from({ length: n }, (_, k) => `phase ${k}`).join(', ')}`,
  ...(touches === undefined ? [] : touches.map((value) => `- Touches: ${value}`)), '',
];
const planOf = ({ constraints = [], zeroTier = 'ate:opus-high', zeroExtra = [], phases = [{}, {}] } = {}) => [
  ...head(constraints), ...zero(zeroTier, zeroExtra),
  ...phases.flatMap((options, i) => step(i + 1, { ...(i === phases.length - 1 ? { flags: QA } : {}), ...options })),
].join('\n');
const check = (options) => checkPlan(planOf(options)).lines;
const PASS3 = ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: PASS'];
const SONNET = { tier: 'ate:sonnet-builder', touches: ['none'] };

// The check's words, as it prints them.
const FORM = "- Sonnet builder: on (from: <the operator's answer, by its number, or the brief>)";
const NO_LINE = `Runner tier ate:sonnet-builder needs the line ${FORM} under ## Constraints, and only the operator's ask adds it`;
const NOT_FORM = (n) => `the Sonnet builder line at line ${n} is not ${FORM}`;
const ZERO = 'Phase 0 is never on ate:sonnet-builder: it stays on an Opus tier';
const NO_TOUCHES = 'no Touches line: a phase on ate:sonnet-builder says - Touches: none, that it fixes no interface, contract or data shape later phases build on and touches no sign-in, payments or secrets';
const TOUCHES = (value) => `Touches: ${value}: a phase that fixes an interface, a contract or a data shape later phases build on, or touches sign-in, payments or secrets, stays on an Opus tier`;
const WORDS = (words) => `its block names ${words}: a phase that touches sign-in, payments, secrets or a data shape stays on an Opus tier; move it to one, or rewrite the line where the word means none of these`;

// ---- Decision 1: the agent ----

const frontOf = (text) => {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, 'the file opens with front matter');
  return Object.fromEntries(match[1].split('\n').map((line) => {
    const value = line.slice(line.indexOf(': ') + 2);
    return [line.slice(0, line.indexOf(': ')), value.startsWith('"') ? JSON.parse(value) : value];
  }));
};

test("PUB P25: D the agent sonnet-builder.md is a builder on Sonnet at high effort with no tools line, on only where the plan's own line turns it on, its work paragraph the Opus builder's with the plain-command rule, and sonnet-high.md keeps its five tools", () => {
  assert.deepEqual(readdirSync(AGENTS).sort(), ['opus-high.md', 'opus-max.md', 'opus-xhigh.md', 'sonnet-builder.md', 'sonnet-high.md']);
  const text = textOf(`${AGENTS}/sonnet-builder.md`);
  assert.ok(!text.includes('\r'), 'LF line ends only');
  const front = frontOf(text);
  // A wrong value drops an agent silently (the registry skips a malformed definition), so each is pinned.
  assert.deepEqual(Object.keys(front), ['name', 'description', 'model', 'effort']);
  assert.deepEqual([front.name, front.model, front.effort], ['sonnet-builder', 'sonnet', 'high']);
  assert.ok(!/^tools:/m.test(text), 'no tools line: it holds the shell and the file tools, as the Opus builder does');
  assert.ok(front.description.includes("used only where the plan's own Sonnet builder line, which only the operator's ask adds, turns it on"), 'its description');
  // The body: opus-high.md's, the builder's name its own; the work paragraph word for word, the plain-command rule last.
  const body = (file) => file.slice(/^---\n[\s\S]*?\n---\n/.exec(file)[0].length).split(/\n\n+/);
  const [opening, work, ending] = body(text);
  const opus = body(textOf(`${AGENTS}/opus-high.md`));
  assert.equal(opening, opus[0].replace('You are the default builder', 'You are the Sonnet builder'));
  assert.deepEqual([work, ending], [opus[1], opus[2]]);
  assert.ok(work.endsWith('A Bash command you send is plain, one command a call, and never holds a here-document; a script you need goes in a file by the Write tool (under your own scratch folder where your brief lets you write none in the project) and is run by one plain command, because Claude Code stops and asks the operator about a command it cannot read, and for a helper that question has no time limit, so the whole run waits.'), 'the plain-command rule');
  const researcher = textOf(`${AGENTS}/sonnet-high.md`);
  assert.equal(lineOf(researcher, 'tools: '), 'tools: Read, Grep, Glob, WebFetch, WebSearch');
  assert.deepEqual([frontOf(researcher).model, frontOf(researcher).effort], ['sonnet', 'high']);
});

test('PUB P25: D the two tier lists, the plan check\'s TIERS and the loop\'s SHIPPED_TIERS, are one set of five with ate:sonnet-builder among them', () => {
  const namesIn = (file, pattern) => [...pattern.exec(textOf(file))[1].matchAll(/'([^']+)'/g)].map((found) => found[1]).sort();
  const checker = namesIn(CHECKER, /^const TIERS = \[([^\]]*)\];$/m);
  assert.deepEqual(checker, ['ate:opus-high', 'ate:opus-max', 'ate:opus-xhigh', 'ate:sonnet-builder', 'ate:sonnet-high']);
  assert.deepEqual(namesIn(LOOP, /^export const SHIPPED_TIERS = \[([^\]]*)\]$/m), checker);
});

// ---- Decision 3: the plan check's first rule, and the switch line's form ----

test("PUB P25: D the plan check passes a phase on the Sonnet builder only in a plan with the operator's line under Constraints, and refuses it without, naming the line and that only the operator's ask adds it", () => {
  assert.deepEqual(check({ constraints: [LINE], phases: [SONNET, {}] }), PASS3);
  assert.deepEqual(check({ phases: [SONNET, {}] }), ['Phase 0: PASS', `Phase 1: FAIL: ${NO_LINE}`, 'Phase 2: PASS', 'Plan: FAIL']);
  // Only under ## Constraints: the same line under the Objective is no switch.
  const elsewhere = planOf({ phases: [SONNET, {}] }).replace('a small command-line tool that adds two numbers, with tests', `a small command-line tool that adds two numbers, with tests\n${LINE}`);
  assert.deepEqual(checkPlan(elsewhere).lines, ['Phase 0: PASS', `Phase 1: FAIL: ${NO_LINE}`, 'Phase 2: PASS', 'Plan: FAIL']);
  // Any tier the check does not know is still refused, its list naming the Sonnet builder.
  assert.deepEqual(check({ constraints: [LINE], phases: [{ tier: 'ate:sonnet-build' }, {}] })[1],
    'Phase 1: FAIL: Runner tier must be one of ate:opus-max, ate:opus-xhigh, ate:opus-high, ate:sonnet-high, ate:sonnet-builder, inline');
});

test('PUB P25: D the plan check refuses a Sonnet builder line with no source, or one not on, as a fault of Phase 0, and reads none of them as the switch', () => {
  for (const bad of ['- Sonnet builder: on', '- Sonnet builder: on (from: )', '- Sonnet builder: on (from:)', '- Sonnet builder: off (from: the operator\'s answer 5)', '- Sonnet builder: yes (from: the operator\'s answer 5)']) {
    assert.deepEqual([bad, check({ constraints: [bad], phases: [SONNET, {}] })], [bad, [`Phase 0: FAIL: ${NOT_FORM(13)}`, `Phase 1: FAIL: ${NO_LINE}`, 'Phase 2: PASS', 'Plan: FAIL']]);
  }
  // With no phase on the Sonnet builder the line is still refused: the plan says a switch it does not hold.
  assert.deepEqual(check({ constraints: ['- Sonnet builder: on'] }), [`Phase 0: FAIL: ${NOT_FORM(13)}`, 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: FAIL']);
});

// ---- Rule 3: where the Sonnet builder may not build ----

test('PUB P25: D the plan check keeps Phase 0 off the Sonnet builder, the switch on', () => {
  assert.deepEqual(check({ constraints: [LINE], zeroTier: 'ate:sonnet-builder', zeroExtra: ['- Touches: none'] }), [`Phase 0: FAIL: ${ZERO}`, 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: FAIL']);
});

test('PUB P25: D the plan check refuses a Sonnet builder phase whose Touches line is missing, doubled or anything but none, each of its six values, and the planner\'s honest rewrite to an Opus tier passes', () => {
  const phase1 = (options) => check({ constraints: [LINE], phases: [options, {}] })[1];
  assert.equal(phase1({ tier: 'ate:sonnet-builder' }), `Phase 1: FAIL: ${NO_TOUCHES}`);
  assert.equal(phase1({ tier: 'ate:sonnet-builder', touches: ['none', 'none'] }), 'Phase 1: FAIL: Touches line appears 2 times');
  for (const value of ['interface', 'contract', 'data shape', 'sign-in', 'payments', 'secrets', 'data shape, secrets', 'None']) {
    assert.deepEqual([value, phase1({ tier: 'ate:sonnet-builder', touches: [value] })], [value, `Phase 1: FAIL: ${TOUCHES(value)}`]);
  }
  // The rewrite: the phase moved to an Opus tier, its Touches line kept or dropped.
  assert.equal(phase1({ tier: 'ate:opus-xhigh', touches: ['data shape'] }), 'Phase 1: PASS');
  assert.equal(phase1({ tier: 'ate:opus-high' }), 'Phase 1: PASS');
});

test('PUB P25: D the plan check refuses a Sonnet builder phase whose block names a word of a trust boundary or a data shape, in a negation, a file name, its title or a credential item, naming the words, and the rewrite passes', () => {
  const phase1 = (options) => check({ constraints: [LINE], phases: [{ ...SONNET, ...options }, {}] })[1];
  assert.equal(phase1({ scope: 'no payments here: add.mjs takes two numbers' }), `Phase 1: FAIL: ${WORDS('payments')}`);
  assert.equal(phase1({ scope: 'reads the limits from `src/auth/token.ts`' }), `Phase 1: FAIL: ${WORDS('auth, token')}`);
  assert.equal(phase1({ title: 'The Sign-in page' }), `Phase 1: FAIL: ${WORDS('sign-in')}`);
  assert.equal(phase1({ flags: 'credential: the npm login' }), `Phase 1: FAIL: ${WORDS('credential, login')}`);
  assert.equal(phase1({ scope: 'moves the API Keys; the keys stay out of the logs; a Schema migration; Stripe checkout and its webhook' }),
    `Phase 1: FAIL: ${WORDS('keys, schema, migration, stripe, checkout, webhook')}`);
  assert.equal(phase1({ scope: 'OAuth, authentication, authorization, a password, the secrets and billing, encrypted' }),
    `Phase 1: FAIL: ${WORDS('oauth, authentication, authorization, password, secrets, billing, encrypted')}`);
  // Words that only look like one: an author, a keyboard, a sign-off.
  assert.equal(phase1({ scope: 'the author names a keyboard shortcut; the monkey test; the sign-off text' }), 'Phase 1: PASS');
  // The planner's rewrite of the line, the word gone where it meant none of these, passes.
  assert.equal(phase1({ scope: 'add.mjs formats the sum to two places' }), 'Phase 1: PASS');
});

test('PUB P25: D the plan check passes a Sonnet builder phase that two later phases need, the last phase with its QA sign-off, and an inline phase beside them', () => {
  // Phase 1 is needed by Phases 2 and 3 (every earlier phase, the format's default): no count of Needs refuses it.
  assert.deepEqual(check({ constraints: [LINE], phases: [SONNET, { tier: 'inline' }, SONNET] }), ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Phase 3: PASS', 'Plan: PASS']);
});

test('PUB P25: D the plan check reads no Touches line on an Opus phase, the switch off or on, a switch line with no Sonnet phase passes, and a plan with neither checks as before', () => {
  assert.deepEqual(check(), PASS3);
  assert.deepEqual(check({ phases: [{ touches: ['payments'] }, { touches: ['none'] }] }), PASS3);
  assert.deepEqual(check({ constraints: [LINE], phases: [{ touches: ['data shape'] }, {}] }), PASS3);
  assert.deepEqual(check({ constraints: [LINE] }), PASS3);
  assert.deepEqual(check({ constraints: ['- New packages: need a yes (from: answer 3)', '- Context rebuild: off (from: answer 4)'] }), PASS3);
});

// ---- Decision 2 and 4: the template and the plan skill ----

test('PUB P25: D the TODO template carries the Sonnet builder line under Constraints only where the operator asked for it, the Runner tier placeholder names ate:sonnet-builder, and a Touches line only on a phase on it', () => {
  const template = textOf(TODO);
  const constraints = between(template, '## Constraints', '## Out of scope');
  assert.ok(constraints.includes("- «Sonnet builder: on (from: the operator's answer, by its number, or the brief, BRIEF_<NAME>.md): only where the operator asked for it, in planning or in the brief; else delete this line»"), 'the switch line');
  assert.equal(lineOf(template, '- Runner tier: «'), "- Runner tier: «one of ate:opus-high, ate:opus-xhigh, ate:opus-max, ate:sonnet-high; ate:sonnet-builder, only in a plan with the Sonnet builder line; or inline, only where the operator asked for it»");
  const block = template.slice(template.indexOf('### Phase «n»'));
  assert.ok(block.trimEnd().endsWith("- Needs: «phase 0, phase 1, P0.1: every earlier phase by default, plus the Phase 0 ids it uses»\n- «Touches: none: only on a phase on ate:sonnet-builder, which fixes no interface, contract or data shape later phases build on and touches no sign-in, payments or secrets; else delete this line»"), 'the Touches line, last in the block');
});

test("PUB P25: D the plan skill's tier rule: the Sonnet builder only in a plan with the operator's line, an ordinary phase on it and a foundation or trust-boundary phase on Opus, never the researcher on a phase that writes", () => {
  const skill = textOf(PLAN_SKILL);
  const tier = lineOf(between(skill, '## 4. Draft the plan', '## 5. The critic'), '- **`Runner tier`:**');
  for (const words of [
    "`ate:opus-max` for the hardest phase; `ate:sonnet-builder`, the builder on Sonnet, only in a plan whose Constraints carry the operator's `Sonnet builder` line: there an ordinary phase takes it, and a phase that fixes an interface, a contract or a data shape later phases build on, or touches sign-in, payments or secrets, keeps its Opus tier; `ate:sonnet-high` only for",
    "Never the researcher on a phase that writes, and never the Sonnet builder without the operator's line.",
    '`inline` is a sixth value and names no agent',
  ]) assert.ok(tier.includes(words), words);
  assert.ok(!skill.includes('Never a Sonnet tier on a phase that writes'), 'the old sentence is gone');
});

test("PUB P25: D the plan skill writes the Sonnet builder line only at the operator's ask, a brief's Build with Sonnet yes or their own words, never offered as a default, each phase on it saying Touches none", () => {
  const shape = between(textOf(PLAN_SKILL), 'The shape of a plan:', '## 5. The critic');
  const bullet = lineOf(shape, "- **The Sonnet builder, only on the operator's ask.**");
  for (const words of [
    "Where the operator asked for ordinary phases to be built on Sonnet, in a brief whose `Build with Sonnet` reads `yes` or in their own words in planning, write under Constraints `- Sonnet builder: on (from: <the operator's answer, by its number, or the brief>)`; asked in the goal as typed, its source is the goal as typed.",
    'Never offer it yourself, and never make it a recommended option: with no ask there is no line, and no phase goes to Sonnet.',
    'With the line, each phase on `ate:sonnet-builder` carries `- Touches: none`, its word that it fixes no interface, contract or data shape later phases build on and touches no sign-in, payments or secrets.',
    'The checker refuses the tier in a plan with no line, on Phase 0, with no `Touches: none`, and where the phase\'s block names a word of sign-in, payments, secrets or a schema, even in a file name or a negation: move such a phase to an Opus tier, or rewrite the line where the word means none of these.',
    '`/ate run` refuses a plan with a phase on `ate:sonnet-builder` and no line.',
  ]) assert.ok(bullet.includes(words), words);
  // A brief's yes is the operator's ask, no longer an answer recorded only.
  assert.ok(shape.includes("says so on its head's `Drawn from:` line, with the brief's `Build with Sonnet` answer; a `yes` is the operator's ask for the Sonnet builder (below)."), 'the brief');
  assert.ok(!shape.includes('recorded only: it changes no `Runner tier`'), 'the old words are gone');
});

test("PUB P25: D the plan's critic attacks a Sonnet builder phase that is a foundation or a trust boundary whatever its Touches line says, and a Sonnet builder line the operator did not ask for", () => {
  const critic = between(textOf(PLAN_SKILL), '## 5. The critic', '## 6. The checker');
  const rules = between(critic, 'it assumes the plan is wrong and tries to show where', 'it reads only');
  assert.ok(rules.includes("a phase on `ate:sonnet-builder` that fixes an interface, a contract or a data shape later phases build on, or touches sign-in, payments or secrets, whatever its `Touches:` line says, and a `Sonnet builder` line the operator did not ask for; a credential's value anywhere)"), 'the clause');
});
