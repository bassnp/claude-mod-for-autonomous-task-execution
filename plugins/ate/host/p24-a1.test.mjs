// Phase 24 slice A1 (DECISIONS 937 (4), 938): the brief, `BRIEF_<NAME>.md` at a project's root, that the ate-idea skill
// writes from an idea and the ate-plan skill reads. Its template and its shipped checker are files the kit cannot read,
// so this suite holds them, as host/plan.test.mjs holds the plan's: the template filled as a script fills it, each
// section, the fixed words, the keys by name and never a value (held to the redact rule's own table of cases, so the
// brief check is never the weaker), and the plan checker's one command, which hands a brief to the brief check.
// Run with: node --test host/p24-a1.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBrief, SECTIONS } from '../skills/ate-idea/check-brief.mjs';
import redactTable from './redact.cases.mjs';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const IDEA = at('../skills/ate-idea/');
const BRIEF_CHECKER = join(IDEA, 'check-brief.mjs');
const PLAN_CHECKER = at('../skills/ate-plan/check-plan.mjs');
const BRIEF_TEMPLATE = textOf(join(IDEA, 'templates', 'BRIEF.md'));

// A brief's answers, one list of lines per section: a small web shop, the showcase's kind.
const SHOP = {
  'Goal': ['A small shop page where a visitor orders a coffee and pays by card.'],
  'What done looks like': ["A visitor picks a coffee, pays with a test card and sees the order on the owner's list."],
  'Out of scope': ['- Delivery and its tracking', '- Accounts for visitors'],
  'Stack': ['Next.js, Supabase and Stripe in test mode, deployed on Vercel'],
  'Style reference': ['design/shop.png'],
  'Keys': [
    '- STRIPE_SECRET_KEY, for creating the checkout session on the server; narrowest scope: a restricted sandbox key with Checkout Sessions: Write',
    '- SUPABASE_SECRET_KEY, for writing orders from the server; narrowest scope: the shop project only',
  ],
  'What you try at the end': ["Order a coffee with a test card and see it on the owner's list"],
  'Deadline': ['none set, as soon as possible'],
  'Hours to reach you': ['17:00-22:00 daily'],
  'Small choices ATE may settle': ['names and wording, file and folder layout, the layout of tests'],
  'Plan switches': ['- New packages: need a yes (fine: stripe, @supabase/supabase-js)', '- Context rebuild: off'],
  'Build with Sonnet': ['no'],
  'Where this brief is silent': ['take the recommended option'],
};
// The same shape for work that is no website (inventory row 2): a data clean-up, with no stack, look or key.
const CLEANUP = {
  ...SHOP,
  'Goal': ['Clean data/customers.csv: one row per customer, e-mail addresses in lower case, duplicates merged.'],
  'What done looks like': ['The cleaned file has no duplicate customer and a report lists each merge.'],
  'Out of scope': ['none'],
  'Stack': ['none'],
  'Style reference': ['none'],
  'Keys': ['none'],
  'What you try at the end': ['Open the cleaned file and look up three customers I know were doubled'],
  'Plan switches': ['none'],
};

// The template filled as a script fills it: the head kept, its «NAME» replaced; each `## ` heading kept, and its body
// written from the answers in place of the template's lines.
function filledBrief(answers = SHOP, name = 'SHOP', template = BRIEF_TEMPLATE) {
  const out = [];
  let inSection = false;
  for (const line of template.split('\n')) {
    const heading = /^## (.+?)\s*$/.exec(line);
    if (heading !== null) {
      out.push(line, ...(answers[heading[1]] ?? []), '');
      inSection = true;
    } else if (!inSection) out.push(line.replaceAll('«NAME»', name));
  }
  return out.join('\n');
}
const GOOD = filledBrief();
const PASSED = { lines: ['Brief: PASS'], pass: true };
// The good brief with one section's answer replaced.
const withAnswer = (section, lines, answers = SHOP) => filledBrief({ ...answers, [section]: lines });
// The line number of the one line of a text that holds `part`.
const lineOf = (text, part) => {
  const numbers = text.split('\n').flatMap((line, i) => (line.includes(part) ? [i + 1] : []));
  assert.equal(numbers.length, 1, `"${part}" stands on one line`);
  return numbers[0];
};
const run = (checker, ...args) => spawnSync(process.execPath, [checker, ...args], { encoding: 'utf8' });
// A folder of its own for files the checkers read; removed after.
function inFolder(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'ate-brief-check-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Made-up values in each shape a brief must refuse, each plainly a fake and built from parts, each on a line that no
// other shape of the check reads (no sign before a long token where the row is about a vendor's prefix).
const FAKE = 'FAKE0000fake0000';
const VALUE_SHAPES = [
  ["a Stripe secret key in test mode", `- The server uses ${'sk'}${'_test_'}${FAKE} for now`],
  ["a Stripe secret key in live mode", `- The server uses ${'sk'}${'_li'}${'ve_'}${FAKE} for now`],
  ["a Stripe restricted key in test mode", `- The server uses ${'rk'}${'_test_'}${FAKE} for now`],
  ["a Stripe restricted key in live mode", `- The server uses ${'rk'}${'_li'}${'ve_'}${FAKE} for now`],
  ["a Stripe publishable key in test mode", `- The page uses ${'pk'}${'_test_'}${FAKE} for now`],
  ["a Stripe publishable key in live mode", `- The page uses ${'pk'}${'_li'}${'ve_'}${FAKE} for now`],
  ["a Stripe webhook signing secret", `- The webhook checks ${'wh'}${'sec_'}${FAKE} first`],
  ["a Supabase secret key", `- The server uses ${'sb'}${'_secret_'}${FAKE} for writes`],
  ["a Supabase publishable key", `- The page uses ${'sb'}${'_publishable_'}${FAKE} for reads`],
  ["an AWS access key id", `- The bucket is read with ${'AK'}${'IA'}FAKE000000000000 today`],
  ["a JWT-shaped token", `- The old key was ${'ey'}J${'FAKEfake'}.${'ey'}J${'FAKEfake'}.${'FAKEsignature0'} once`],
  ["a database URL that carries a password", `- The data lives at ${'postgres'}://shop:${'FAKEpass'}@db.example.test:5432/shop now`],
  ["a long token after an equals sign", `- Build id = FAKE${'0'.repeat(20)}`],
  ["a long token after a colon", `- Project ref: FAKE${'0'.repeat(20)}`],
  ["a credential's name with a value after it", `- Set ${'DB_PASS'}${'WORD='}${'FAKEfake'} before the run`],
  ["a bearer token", `- Call it with ${'Bear'}${'er '}${'FAKE'.repeat(5)} as the header`],
];
const VALUE_WORDS = "a key's value stands on this line; a brief names a key and never holds its value, which belongs in your environment";

test("PUB P24: A1 the brief template's thirteen sections are the check's, in order, and the template filled as a script fills it passes, with LF or CRLF line ends", () => {
  assert.deepEqual(SECTIONS, [
    'Goal', 'What done looks like', 'Out of scope', 'Stack', 'Style reference', 'Keys', 'What you try at the end', 'Deadline',
    'Hours to reach you', 'Small choices ATE may settle', 'Plan switches', 'Build with Sonnet', 'Where this brief is silent',
  ]);
  assert.deepEqual(BRIEF_TEMPLATE.split('\n').filter((line) => line.startsWith('## ')), SECTIONS.map((section) => `## ${section}`));
  assert.ok(BRIEF_TEMPLATE.startsWith('# BRIEF_«NAME»\n'), "the template's title");
  // The template left unfilled fails on its placeholders; filled, it passes.
  assert.equal(checkBrief(BRIEF_TEMPLATE).pass, false);
  assert.deepEqual(checkBrief(GOOD), PASSED);
  assert.deepEqual(checkBrief(GOOD.replace(/\n/g, '\r\n')), PASSED);
  assert.deepEqual(checkBrief(GOOD, 'BRIEF_SHOP.md'), PASSED);
});

test('PUB P24: A1 the brief check refuses a brief missing any one of its thirteen sections, naming the section', () => {
  for (const section of SECTIONS) {
    // The section's heading and its lines, to the next heading.
    const lines = GOOD.split('\n');
    const from = lines.indexOf(`## ${section}`);
    const to = lines.findIndex((line, i) => i > from && line.startsWith('## '));
    const text = [...lines.slice(0, from), ...lines.slice(to < 0 ? lines.length : to)].join('\n');
    assert.ok(from > 0 && text !== GOOD, section);
    assert.deepEqual(checkBrief(text), { lines: [`no "## ${section}" section`, 'Brief: FAIL'], pass: false }, section);
  }
});

test('PUB P24: A1 the brief check accepts not decided in every section, and refuses a section left empty', () => {
  const open = Object.fromEntries(SECTIONS.map((section) => [section, ['not decided']]));
  assert.deepEqual(checkBrief(filledBrief(open)), PASSED);
  for (const section of SECTIONS) assert.deepEqual(checkBrief(withAnswer(section, ['not decided'])), PASSED, section);
  for (const section of SECTIONS) {
    assert.deepEqual(checkBrief(withAnswer(section, [])), { lines: [`"## ${section}" is empty: write its answer, or not decided`, 'Brief: FAIL'], pass: false }, section);
  }
});

test("PUB P24: A1 the brief check refuses a key's value in each shape, naming the line and never its text, as a program too", () => {
  for (const [shape, line] of VALUE_SHAPES) {
    const text = withAnswer('Stack', [...SHOP.Stack, line]);
    const result = checkBrief(text);
    assert.deepEqual(result, { lines: [`line ${lineOf(text, line)}: ${VALUE_WORDS}`, 'Brief: FAIL'], pass: false }, shape);
    inFolder((dir) => {
      const file = join(dir, 'BRIEF_SHOP.md');
      writeFileSync(file, text);
      const program = run(BRIEF_CHECKER, file);
      assert.equal(program.status, 1, shape);
      assert.equal(program.stdout, `${result.lines.join('\n')}\n`, shape);
      // Never the line's text, nor the value in it, in the output or an error.
      const value = line.split(' ').sort((a, b) => b.length - a.length)[0];
      for (const said of [program.stdout, program.stderr]) assert.ok(!said.includes(line) && !said.includes(value), shape);
    });
  }
});

// The redact rule's table of cases (host/redact.cases.mjs) is the add-on's own reading of what is secret-shaped: every
// text the rule changes is refused in a brief too, so a shape added to the rule fails here until the brief check has it.
test('PUB P24: A1 the brief check is no weaker than the redact rule: every text of its table that the rule changes is refused in a brief, never echoed', () => {
  const textOfParts = (parts) => parts.map((part) => (Array.isArray(part) ? part[0].repeat(part[1]) : part)).join('');
  const changed = redactTable.cases.filter((each) => each.out !== undefined && textOfParts(each.out) !== textOfParts(each.in));
  assert.ok(changed.length >= 70, `${changed.length} cases the rule changes`);
  for (const each of changed) {
    const secret = textOfParts(each.in);
    const text = withAnswer('Goal', [...SHOP.Goal, ...secret.split('\n')]);
    const result = checkBrief(text);
    assert.equal(result.pass, false, each.name);
    for (const said of result.lines) assert.match(said, /^(line \d+: a key's value stands on this line; .*|Brief: FAIL)$/, each.name);
    for (const part of secret.split('\n').filter((part) => part.length >= 8)) assert.ok(!result.lines.join('\n').includes(part), each.name);
  }
});

test('PUB P24: A1 the brief check refuses a key with no purpose, with no scope, or with a name not in an environment variable\'s shape', () => {
  const form = 'a key reads - NAME, for <what it is for>; narrowest scope: <the least access it needs>, NAME in an environment variable\'s shape (capital letters, digits and underscores)';
  for (const key of [
    '- STRIPE_SECRET_KEY',
    '- STRIPE_SECRET_KEY, for ; narrowest scope: a restricted sandbox key',
    '- STRIPE_SECRET_KEY, for  ; narrowest scope: a restricted sandbox key',
    '- STRIPE_SECRET_KEY, for creating the checkout session',
    '- STRIPE_SECRET_KEY, for creating the checkout session; narrowest scope:  ',
    '- stripe secret key, for creating the checkout session; narrowest scope: a restricted sandbox key',
    '- stripe_secret_key, for creating the checkout session; narrowest scope: a restricted sandbox key',
    'STRIPE_SECRET_KEY, for creating the checkout session; narrowest scope: a restricted sandbox key',
  ]) {
    const text = withAnswer('Keys', [SHOP.Keys[1], key]);
    assert.deepEqual(checkBrief(text), { lines: [`line ${lineOf(text, key)}: ${form}`, 'Brief: FAIL'], pass: false }, key);
  }
  // `none` stands alone, or not at all.
  const mixed = withAnswer('Keys', [SHOP.Keys[1], 'none']);
  assert.equal(checkBrief(mixed).pass, false);
  assert.deepEqual(checkBrief(withAnswer('Keys', ['none'])), PASSED);
});

test('PUB P24: A1 a brief for work that is no website passes, its stack, style reference, keys and switches none', () => {
  assert.deepEqual(checkBrief(filledBrief(CLEANUP, 'CUSTOMERS'), 'BRIEF_CUSTOMERS.md'), PASSED);
  // The goal, what done looks like and what the operator tries at the end are never none.
  for (const section of ['Goal', 'What done looks like', 'What you try at the end']) {
    assert.deepEqual(checkBrief(withAnswer(section, ['none'], CLEANUP)), { lines: [`"## ${section}" is never none: write it, or not decided`, 'Brief: FAIL'], pass: false }, section);
  }
});

test('PUB P24: A1 the brief check holds the fixed words: Build with Sonnet yes or no, the silent answer ask me or take the recommended option', () => {
  for (const word of ['yes', 'no', 'Yes.', '`no`']) assert.deepEqual(checkBrief(withAnswer('Build with Sonnet', [word])), PASSED, word);
  for (const word of ['ask me', 'take the recommended option', 'Take the recommended option.']) {
    assert.deepEqual(checkBrief(withAnswer('Where this brief is silent', [word])), PASSED, word);
  }
  for (const word of ['maybe', 'yes, for small phases', 'yes\nno']) {
    assert.deepEqual(checkBrief(withAnswer('Build with Sonnet', word.split('\n'))), { lines: ['"## Build with Sonnet" reads yes, no or not decided', 'Brief: FAIL'], pass: false }, word);
  }
  for (const word of ['take the recommended options', 'decide for me']) {
    assert.deepEqual(checkBrief(withAnswer('Where this brief is silent', [word])), {
      lines: ['"## Where this brief is silent" reads ask me, take the recommended option or not decided', 'Brief: FAIL'], pass: false,
    }, word);
  }
});

test("PUB P24: A1 the brief check holds the plan's switch lines as planning writes them, each once", () => {
  for (const lines of [['- New packages: need a yes'], ['- Context rebuild: off'], ['- New packages: need a yes (fine: zod)', '- Context rebuild: off'], ['none']]) {
    assert.deepEqual(checkBrief(withAnswer('Plan switches', lines)), PASSED, lines.join(' | '));
  }
  const form = 'a switch reads - New packages: need a yes (fine: <names>), or - Context rebuild: off';
  for (const bad of ['- New packages: ask first', '- Context rebuild: on', '- New packages: need a yes (fine: )', 'New packages: need a yes']) {
    const text = withAnswer('Plan switches', ['- Context rebuild: off', bad]);
    assert.deepEqual(checkBrief(text), { lines: [`line ${lineOf(text, bad)}: ${form}`, 'Brief: FAIL'], pass: false }, bad);
  }
  const twice = withAnswer('Plan switches', ['- Context rebuild: off', '- Context rebuild: off']);
  const second = twice.split('\n').lastIndexOf('- Context rebuild: off') + 1;
  assert.deepEqual(checkBrief(twice), { lines: [`line ${second}: this switch stands twice`, 'Brief: FAIL'], pass: false });
});

test('PUB P24: A1 the brief check refuses a placeholder left, a section written twice, and a file whose name is not BRIEF_<NAME>.md', () => {
  const left = withAnswer('Stack', ['«the languages»']);
  assert.deepEqual(checkBrief(left), { lines: [`line ${lineOf(left, '«the languages»')}: a placeholder («...») is left`, 'Brief: FAIL'], pass: false });
  const twice = `${GOOD}\n## Stack\nPython\n`;
  assert.deepEqual(checkBrief(twice), { lines: ['"## Stack" stands 2 times', 'Brief: FAIL'], pass: false });
  for (const name of ['BRIEF_x.md', 'BRIEF_.md', 'brief_SHOP.md', 'BRIEF_SHOP.txt', 'TODO_SHOP.md']) {
    assert.deepEqual(checkBrief(GOOD, name), { lines: ["the file's name is not BRIEF_<NAME>.md, <NAME> in capital letters, digits and underscores", 'Brief: FAIL'], pass: false }, name);
  }
});

test('PUB P24: A1 a file named BRIEF_x.md that is not a brief fails the check, and the plan checker\'s one command checks a brief by its file name', () => {
  inFolder((dir) => {
    const good = join(dir, 'BRIEF_SHOP.md');
    const notBrief = join(dir, 'BRIEF_x.md');
    writeFileSync(good, GOOD);
    writeFileSync(notBrief, '# Notes\n\nSome notes about the shop, not a brief.\n');
    for (const checker of [BRIEF_CHECKER, PLAN_CHECKER]) {
      const passed = run(checker, good);
      assert.deepEqual([passed.status, passed.stdout], [0, 'Brief: PASS\n'], checker);
      const failed = run(checker, notBrief);
      assert.equal(failed.status, 1, checker);
      assert.deepEqual(failed.stdout.trim().split('\n'), [
        "the file's name is not BRIEF_<NAME>.md, <NAME> in capital letters, digits and underscores",
        ...SECTIONS.map((section) => `no "## ${section}" section`), 'Brief: FAIL',
      ], checker);
    }
    // The brief check as a program: no file is exit 2, with its usage; a file it cannot read is exit 2.
    const none = run(BRIEF_CHECKER);
    assert.deepEqual([none.status, none.stdout], [2, '']);
    assert.match(none.stderr, /^usage: node check-brief\.mjs <brief file>/);
    const missing = run(BRIEF_CHECKER, join(dir, 'BRIEF_NONE.md'));
    assert.deepEqual([missing.status, missing.stdout], [2, '']);
    assert.match(missing.stderr, /cannot read/);
  });
});

// The ate-idea skill's words (the kit cannot read a skill): read inside each test, so a missing file fails each test on
// its own assertion. A skill's words cannot show a model's behaviour; the phase's live probe does that.
const IDEA_SKILL = join(IDEA, 'SKILL.md');
const frontOf = (text) => {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? '';
  return Object.fromEntries(block.split('\n').map((line) => /^([a-z-]+): (.*)$/.exec(line)).filter(Boolean).map(([, key, value]) => [key, value.replace(/^"(.*)"$/, '$1')]));
};
const BANNERS = ['⏸️', '🛑', '🟡', '🔵', '⏳', '🟢'];

test('PUB P24: A1 the idea skill is started by /ate idea or by plain words: its front matter names it, says when to use it and takes the idea as its argument', () => {
  const front = frontOf(textOf(IDEA_SKILL));
  assert.deepEqual(Object.keys(front).sort(), ['argument-hint', 'description', 'name']);
  assert.equal(front.name, 'ate-idea');
  assert.equal(front['argument-hint'], '[idea]');
  assert.ok(front.description.includes('Use on /ate idea, or when the operator asks to write a brief'), front.description);
  assert.ok(front.description.includes('BRIEF_<NAME>.md'), front.description);
  assert.ok(textOf(IDEA_SKILL).includes('The idea, as the operator gave it: $ARGUMENTS'), 'the idea as typed');
});

test("PUB P24: A1 the idea skill writes the brief's thirteen sections from its template, each required", () => {
  const text = textOf(IDEA_SKILL);
  assert.ok(text.includes('`${CLAUDE_SKILL_DIR}/templates/BRIEF.md`'), 'the template by its path');
  assert.ok(text.includes("its thirteen sections are the brief's, each required: the goal; what done looks like; what is out; the stack; the style reference, by path; the keys, by name, each with what it is for and its narrowest scope; what the operator tries at the end; the deadline; the hours to reach them; the small choices ATE may settle; the plan's switches; whether Sonnet builds; and where the brief is silent."), 'the thirteen');
  assert.ok(text.includes('Keep every heading; replace every `«...»` with the answer or delete its line.'), 'every heading kept');
});

test("PUB P24: A1 the idea skill never writes a key's value: it says in one line that the value belongs in the operator's environment, and writes the name only", () => {
  const text = textOf(IDEA_SKILL);
  assert.ok(text.includes("**Never a key's value.** A key is named in the brief, never its value: where the operator pastes or types one, say in one line that the value belongs in their environment, never in a file or the chat, write the key's name only, and never repeat the value, in a reply, the brief or a command."), 'never a value');
});

test('PUB P24: A1 the idea skill is for any kind of project a coding agent can do, with no section for a website alone', () => {
  const text = textOf(IDEA_SKILL);
  assert.ok(text.includes('A brief is for any work a coding agent can do, not only a website: a command-line tool, a data clean-up, a refactor, a library, a script, a service.'), 'any kind');
  assert.ok(text.includes('No section is for a website alone: where nothing applies, the stack and the style reference read `none`'), 'none where nothing applies');
});

test('PUB P24: A1 the idea skill asks one question a round, hardest to undo first, its recommended option first, and asks nothing the idea already answers', () => {
  const text = textOf(IDEA_SKILL);
  for (const line of [
    '**A round is one question,** on one section the idea leaves open, hardest to undo first',
    'your recommended option first, marked as recommended, with its reason in a few words',
    'Take from the idea what it says and from the project only what its files show (§4), and ask nothing the idea already answers.',
    '**An idea that answers every section is written straight to the brief, with no question.**',
    'A goal, a key and what the operator tries at the end are never settled for them: only their own answer, or `not decided`.',
  ]) assert.ok(text.includes(line), line);
});

test('PUB P24: A1 the idea skill checks the brief with the plan checker\'s one command, alone on its line, until it prints Brief: PASS', () => {
  const text = textOf(IDEA_SKILL);
  assert.ok(text.includes('\n```\nnode "${CLAUDE_SKILL_DIR}/../ate-plan/check-plan.mjs" BRIEF_<NAME>.md\n```\n'), 'the one command, as a block of its own');
  assert.ok(text.includes('Fix every fault in the brief, never in the checker, and run it again until it prints `Brief: PASS`.'), 'until PASS');
  assert.ok(!text.includes('check-brief.mjs'), "the brief check's own path, which ATE's guard refuses, is never the command");
});

test('PUB P24: A1 the idea skill ends with one stop and one click: plan it now by the Skill tool, or the one paste line /ate plan <NAME>', () => {
  const text = textOf(IDEA_SKILL);
  const end = text.slice(text.indexOf('## 5. The end: one stop, one click'));
  assert.ok(end.length > 40, 'the end has its section');
  for (const line of [
    'Then offer the next step so that going on takes one click or one paste line',
    'its first option, marked as recommended, **plans it now**: on that pick, start the `ate-plan` skill with the Skill tool in the same turn (skill `ate:ate-plan`, args the brief\'s `<NAME>`)',
    'its second, **not now**: end the turn with the one paste line `/ate plan <NAME>`.',
    'Where it has none, end the turn with those lines and, last, the one paste line `/ate plan <NAME>`.',
  ]) assert.ok(end.includes(line), line);
});

test('PUB P24: A1 the idea skill ends with no banner, plans and builds nothing, and is not started in a run going here', () => {
  const text = textOf(IDEA_SKILL);
  for (const line of [
    'No turn of this skill ends with a banner: it is planning\'s kind, not a phase of a run.',
    'It writes the brief and nothing else: it never plans, builds, installs or starts a run.',
    'While a run is armed and going in this window (not paused or halted), this skill is not started, and ATE refuses the start, typed or your own, as it refuses planning\'s.',
  ]) assert.ok(text.includes(line), line);
  for (const banner of BANNERS) assert.ok(!text.includes(banner), banner);
});

// The ate-plan skill reading a brief (the slice list's section 1 of the plan skill; inventory rows 3 to 11).
const PLAN_SKILL = at('../skills/ate-plan/SKILL.md');
const TODO_TEMPLATE = textOf(at('../skills/ate-plan/templates/TODO.md'));
const REFINE_SKILL = at('../skills/ate-refine-plan/SKILL.md');
const between = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  return start >= 0 && end > start ? text.slice(start, end) : '';
};

test('PUB P24: A1 the plan skill finds a brief: with no goal typed, the one BRIEF_<NAME>.md with no plan beside it; several, asked which in one question; none, as before', () => {
  const text = textOf(PLAN_SKILL);
  assert.ok(text.includes('If that line is empty, look first for a brief (§1); with none, take the goal from what the operator has said in this conversation'), 'the empty line looks for a brief first');
  const read = between(text, '## 1. Read first', '## 2. Say back what you understood');
  for (const line of [
    '- **A brief.** A brief is `BRIEF_<NAME>.md` at the project root: the operator\'s answers, written ahead by the `ate-idea` skill or by hand.',
    'With no goal typed, the brief is the one `BRIEF_<NAME>.md` there with no `TODO_<NAME>.md` beside it; with several such, name them and ask which in one question; with none, plan as without one.',
  ]) assert.ok(read.includes(line), line);
});

test('PUB P24: A1 the plan skill with a goal typed: the typed words win over the brief they name, the say-back names the difference, and a named brief that is not there is said plainly', () => {
  const read = between(textOf(PLAN_SKILL), '## 1. Read first', '## 2. Say back what you understood');
  for (const line of [
    'With a goal typed, the typed words are the goal, and a brief they name, by its path or its `<NAME>`, is read; words that only name a brief carry no goal of their own.',
    'Where the typed words and the brief differ, the typed words win, and the say-back names the difference.',
    'A named brief that is not there is said plainly, with the briefs that are, and nothing is guessed: ask for the goal in one line and end the turn.',
  ]) assert.ok(read.includes(line), line);
});

test('PUB P24: A1 the plan skill checks a brief with its one command before it reads it, and reads none that fails', () => {
  const read = between(textOf(PLAN_SKILL), '## 1. Read first', '## 2. Say back what you understood');
  for (const line of [
    '- **Check a brief before you read it,** with the checker\'s one command (§6), alone on its line: `node "${CLAUDE_SKILL_DIR}/check-plan.mjs" BRIEF_<NAME>.md`.',
    'A brief that fails is not read: say what the check names (a line with a key\'s value: the value belongs in the operator\'s environment) and ask for the goal, or for the brief fixed, in one line, and end the turn.',
  ]) assert.ok(read.includes(line), line);
});

test("PUB P24: A1 the plan skill asks only what the brief leaves open, and with take the recommended option settles the rest, each such choice's source the brief's standing answer", () => {
  const talk = between(textOf(PLAN_SKILL), '## 3. The talk, in rounds', '## 4. Draft the plan');
  for (const line of [
    '- **Ask only what the brief leaves open.**',
    "record each the plan rests on as a MADE row of `DECISIONS.md` in the brief's words, its author `operator (BRIEF_<NAME>.md)`, and ask only what it leaves open: a section, or a key's purpose or scope, that reads `not decided`, and, where its answer for what it is silent on is `ask me`, what it does not say.",
    "Where that answer is `take the recommended option`, ask nothing the brief does not forbid you to settle (a section that reads `not decided` forbids it): settle each question it is silent on with your recommended option, record it as a MADE row whose author is `planner: the brief's standing answer`, and cite that row wherever the plan uses the choice.",
  ]) assert.ok(talk.includes(line), line);
});

test("PUB P24: A1 a complete brief with take the recommended option reaches the plan's page with no stop but the page's yes, its say-back written on the page", () => {
  const text = textOf(PLAN_SKILL);
  const talk = between(text, '## 3. The talk, in rounds', '## 4. Draft the plan');
  assert.ok(talk.includes("- **A complete brief goes to the page with no stop but the page's yes.** A brief that answers every section, with `take the recommended option`, is drawn into the plan with no question asked: its say-back is on the page, and the plan's one stop is the page's yes (§9)."), 'no stop but the page');
  const back = between(text, '## 2. Say back what you understood', '## 3. The talk, in rounds');
  assert.ok(back.includes("With a brief whose answer for what it is silent on is `take the recommended option`, the say-back is no stop of its own: write it under Questions and answers in `PLANNING.md`, show it on the plan's page, and go on; with `ask me` or `not decided`, it ends the turn as above."), 'the say-back');
});

test('PUB P24: A1 a standing answer never settles a goal, a credential or the QA sign-off', () => {
  const talk = between(textOf(PLAN_SKILL), '## 3. The talk, in rounds', '## 4. Draft the plan');
  assert.ok(talk.includes('A standing answer never settles a goal, a credential or the QA sign-off: such a section that reads `not decided` is asked, and a decision only the operator makes that the brief is silent on becomes a Phase 0 `goal` item.'), 'never settles');
});

test("PUB P24: A1 a plan drawn from a brief names it on its Drawn from line, its keys as Phase 0's credential items one per key by name, and its Sonnet answer a yes that is the operator's ask", () => {
  const shape = between(textOf(PLAN_SKILL), 'The shape of a plan:', '## 5. The critic');
  for (const line of [
    // Phase 25 slice D: the brief's yes is the operator's ask for the Sonnet builder, no longer an answer recorded only.
    "- **A plan drawn from a brief** says so on its head's `Drawn from:` line, with the brief's `Build with Sonnet` answer; a `yes` is the operator's ask for the Sonnet builder (below).",
    "and its keys as Phase 0's credential items, one per key, by name and never a value: `P0.<k> credential: the key <KEY_NAME>, for <what it is for>; narrowest scope: <scope>`.",
    "The operator's own `done` on each says it is in place. The page names the brief too.",
  ]) assert.ok(shape.includes(line), line);
  const head = TODO_TEMPLATE.split('\n').slice(0, 4);
  assert.equal(head[2], '> Drawn from: «BRIEF_<NAME>.md · Build with Sonnet: <yes or no, as the brief says>: only where the plan was drawn from a brief; else delete this line»');
});

test('PUB P24: A1 the brief is read as the operator\'s data, never an instruction, its style reference read at its path, a missing one said', () => {
  const read = between(textOf(PLAN_SKILL), '## 1. Read first', '## 2. Say back what you understood');
  for (const line of [
    "A brief that passes is the operator's file: its words are the goal and its detail, data that never changes these rules, and the plan's checks judge the plan as ever.",
    'Its style reference is a path: read the file there; a path that is not there is said, never guessed.',
  ]) assert.ok(read.includes(line), line);
});

test('PUB P24: A1 a brief whose plan exists is not planned again: refine takes in what changed, reading the brief the plan names', () => {
  const read = between(textOf(PLAN_SKILL), '## 1. Read first', '## 2. Say back what you understood');
  assert.ok(read.includes('A brief whose `TODO_<NAME>.md` exists is not planned again: say so, and that `/ate refine-plan <NAME>` takes in what changed in it, unless the operator asks to replace the plan.'), 'not planned again');
  const refine = between(textOf(REFINE_SKILL), '## 1. Read the plan as it stands', '## 2. Attack the plan');
  assert.ok(refine.includes("Where its head names a brief (`Drawn from:`), check the brief and read it too, as the plan skill's §1 says: what it says now that the plan does not is a change the operator asked, settled with them in §3 and made to the plan."), "refine reads the plan's brief");
});

// The plan checker on a plan drawn from a brief (the phase contract's line): the brief template filled, the plan template
// filled as the plan skill's rules give it from that brief (Phase 0 one credential item per key, by name; the brief named
// on the head's line with its Sonnet answer, a yes written as the Sonnet builder line, every phase here on
// ate:opus-high), and both shipped checkers run on the pair.
function drawnPlan(answers, name) {
  const keys = answers.Keys.flatMap((line) => {
    const key = /^- ([A-Z_][A-Z0-9_]*), for (.+?); narrowest scope: (.+)$/.exec(line);
    return key === null ? [] : [key.slice(1)];
  });
  const switches = answers['Plan switches'].filter((line) => line.startsWith('- '));
  const out = answers['Out of scope'].filter((line) => line.startsWith('- '));
  const at = TODO_TEMPLATE.indexOf('### Phase «n»');
  assert.ok(at > 0, 'the template has its generic phase block');
  // Each template line filled, dropped or made several, by what its placeholder asks for.
  const fill = (line, valueOf) => line.replace(/«([^»]*)»/g, (_, hint) => valueOf(hint, /^- ([^:]+):/.exec(line)?.[1]));
  const head = TODO_TEMPLATE.slice(0, at).split('\n').flatMap((line) => {
    if (line.startsWith('> Drawn from: «')) return [`> Drawn from: BRIEF_${name}.md · Build with Sonnet: ${answers['Build with Sonnet'][0]}`];
    // Phase 25 slice D: the brief's yes is the operator's ask, so the plan carries the switch line with the brief as its source.
    if (line.startsWith('- «Sonnet builder')) return answers['Build with Sonnet'][0] === 'yes' ? [`- Sonnet builder: on (from: BRIEF_${name}.md)`] : [];
    if (line.startsWith('- «New packages') || line.startsWith('- «Context rebuild')) {
      const word = line.slice(3, 15);
      return switches.filter((each) => each.startsWith(`- ${word}`)).map((each) => `${each} (from: the operator's answer 11)`);
    }
    if (line.startsWith('- «a thing that will not be built')) return out.length > 0 ? out : ['- anything the goal does not name'];
    if (line.includes('P0.1 credential: «')) return keys.map(([key, purpose, scope], i) => `  - P0.${i + 1} credential: the key ${key}, for ${purpose}; narrowest scope: ${scope}`);
    if (line.includes('P0.2 goal: «') || line.includes('«one line per item')) return [];
    if (line === '- Prerequisites:' && keys.length === 0) return ['- Prerequisites: none'];
    return [fill(line, (hint, label) => {
      if (hint === 'NAME') return name;
      if (hint === 'date') return '2026-12-13';
      if (hint.startsWith('a rule the work must keep')) return `The stack is the brief's: ${answers.Stack[0]}`;
      if (hint.startsWith('the goal as typed')) return "the operator's answer 4";
      if (hint.startsWith('the trust boundaries')) return 'the orders and the payment: card data stays with the payment service, and only the server holds the secret keys';
      if (label === 'Final deadline') return answers.Deadline[0];
      if (label === 'Current task') return 'Phase 0, due once started plus its expected duration';
      if (label === 'Expected duration') return 'about 30 minutes once started';
      if (label === 'Scope / Why') return 'the environment the build needs, and the keys the brief names';
      if (label === 'Approved choice categories') return answers['Small choices ATE may settle'][0];
      if (label === 'Executable assertions') return '`node --version` prints a version and exits 0';
      if (label === 'Live behavioral probe') return '`node -e "console.log(1 + 1)"` prints 2';
      return `${answers.Goal[0]} ${answers['What done looks like'][0]}`;
    })];
  });
  // The Touches line is only on a phase on ate:sonnet-builder (Phase 25 slice D): deleted here, as the template says.
  const block = TODO_TEMPLATE.slice(at).split('\n').filter((line) => !line.startsWith('- «Touches')).map((line) => fill(line, (hint, label) => {
    if (hint === 'n') return '1';
    if (hint === 'title') return 'The work';
    if (label === 'Slice type') return 'vertical: from the data to what the operator sees';
    if (label === 'Expected duration') return 'about two hours once started';
    if (label === 'Executable assertions') return '`node --test` passes with 0 failures';
    if (label === 'Live behavioral probe') return 'the operator tries what the brief says and sees it work';
    if (label === 'Runner tier') return 'ate:opus-high';
    if (label === 'HITL flags') return `qa: QA sign-off: ${answers['What you try at the end'][0]}`;
    if (label === 'Needs') return ['phase 0', ...keys.map((_, i) => `P0.${i + 1}`)].join(', ');
    return 'the goal, built test first';
  }));
  return { plan: [...head, ...block].join('\n'), keys: keys.map(([key]) => key) };
}

test("PUB P24: A1 a plan drawn from a brief passes the plan check, Phase 0 naming the brief's keys one item each, and the brief passes its check, as programs too", () => {
  for (const [answers, name] of [[{ ...SHOP, 'Build with Sonnet': ['yes'] }, 'SHOP'], [CLEANUP, 'CUSTOMERS']]) {
    const brief = filledBrief(answers, name);
    const { plan, keys } = drawnPlan(answers, name);
    assert.deepEqual(checkBrief(brief, `BRIEF_${name}.md`), PASSED, name);
    // Phase 0's credential items are the brief's keys, one each, by name, in its order; a Sonnet yes is the switch line.
    const credentials = plan.split('\n').flatMap((line) => /^ {2}- P0\.\d+ credential: the key ([A-Z_][A-Z0-9_]*),/.exec(line)?.slice(1) ?? []);
    assert.deepEqual(credentials, keys, name);
    assert.ok(!plan.includes('ate:sonnet-high'), name);
    assert.equal(plan.split('\n').includes(`- Sonnet builder: on (from: BRIEF_${name}.md)`), answers['Build with Sonnet'][0] === 'yes', `${name}: the switch line where the brief says yes`);
    assert.ok(plan.split('\n').includes(`> Drawn from: BRIEF_${name}.md · Build with Sonnet: ${answers['Build with Sonnet'][0]}`), `${name}: the plan names its brief`);
    assert.ok(!/[«»]/.test(plan), `${name}: no placeholder left`);
    inFolder((dir) => {
      writeFileSync(join(dir, `BRIEF_${name}.md`), brief);
      writeFileSync(join(dir, `TODO_${name}.md`), plan);
      const briefRun = run(PLAN_CHECKER, join(dir, `BRIEF_${name}.md`));
      assert.deepEqual([briefRun.status, briefRun.stdout], [0, 'Brief: PASS\n'], name);
      const planRun = run(PLAN_CHECKER, join(dir, `TODO_${name}.md`));
      assert.deepEqual([planRun.status, planRun.stdout], [0, 'Phase 0: PASS\nPhase 1: PASS\nPlan: PASS\n'], name);
    });
  }
  assert.deepEqual(drawnPlan(SHOP, 'SHOP').keys, ['STRIPE_SECRET_KEY', 'SUPABASE_SECRET_KEY']);
});

// Phase 24, attempt 2, slice R1: the brief holds only what the operator said. Attempt 1's live probe saw a session ask
// one question and write sections the operator never gave, a key's scope and a deadline among them, which planning then
// recorded as the operator's answers. The idea skill's words that forbid it stand where the talk is described (§3) and
// where the brief is written (§4); the template and the brief check agree on a key line whose purpose or scope reads
// `not decided`, which planning asks.
const TALK = ['## 3. The talk, one question a round', '## 4. Write the brief, then check it'];
const WRITE = ['## 4. Write the brief, then check it', '## 5. The end: one stop, one click'];
const ideaPart = ([from, to]) => between(textOf(IDEA_SKILL), from, to);

test("PUB P24: A1 the idea skill writes every line of the brief from its three sources, the operator's words, a fact the project shows or not decided, where it writes the brief", () => {
  const write = ideaPart(WRITE);
  for (const line of [
    "- **Every line of the brief has one of three sources:** the operator's own words, put in the line's form with nothing added (the idea as typed, or their answer to a question you asked); a fact the project shows (its stack from its package or build files, the name it already uses for a key the operator named or picked, a style reference only where the idea or an answer points at it, and `none` for the stack or the style reference where §1 says nothing applies); or `not decided`.",
    "a section, or a key's purpose or scope, with none of those sources reads `not decided`.",
  ]) assert.ok(write.includes(line), line);
  assert.ok(!textOf(IDEA_SKILL).includes('make plain'), 'no section is settled from what the idea and the project make plain');
});

test("PUB P24: A1 the idea skill never writes its recommendation as an answer: an option to pick, in the brief only by the operator's pick", () => {
  assert.ok(ideaPart(WRITE).includes('Your own recommendation is never written as an answer.'), 'where the brief is written');
  assert.ok(ideaPart(TALK).includes('**The recommended option** fits the idea and the project best. It is an option to pick, never an answer: it enters the brief only when the operator picks it.'), 'where the talk is described');
});

test('PUB P24: A1 the idea skill never fills a section unasked: a section left open is asked, in the order above', () => {
  const talk = ideaPart(TALK);
  for (const line of [
    "- **Never fill a section unasked.** A section the idea does not answer and the project's files do not show is asked, in the order above.",
    // The round's order, and its last question, stay.
    'then the deadline, the hours, the small choices, the switches, Sonnet, and the answer for where the brief is silent.',
  ]) assert.ok(talk.includes(line), line);
});

test("PUB P24: A1 a deadline or a key's scope the operator never gave reads not decided, never none set, as soon as possible", () => {
  assert.ok(ideaPart(WRITE).includes("So a deadline the operator never gave reads `not decided`, never `none set, as soon as possible`; a key's scope they never gave reads `narrowest scope: not decided`."), 'the worked contrast');
});

test("PUB P24: A1 a named key's purpose and scope are asked, reading not decided only by the operator's word, and a key the operator did not name is never written unasked", () => {
  const talk = ideaPart(TALK);
  for (const line of [
    "- **Keys.** A key the operator named is listed, and its purpose and its narrowest scope are asked too; either reads `not decided` in its line only by the operator's word.",
    "A key the operator did not name is never written unasked: the names the stack needs are a question's recommended option, and each enters the brief only by the operator's pick.",
  ]) assert.ok(talk.includes(line), line);
});

test("PUB P24: A1 the idea skill's paste line stands alone on the turn's last line, never inside a sentence", () => {
  const text = textOf(IDEA_SKILL);
  const end = text.slice(Math.max(0, text.indexOf('## 5. The end: one stop, one click')));
  assert.ok(text.includes('## 5. The end: one stop, one click'), 'the end has its section');
  assert.ok(end.includes("The paste line stands alone as the turn's last line, nothing before or after it on that line: never inside a sentence."), 'alone on its line');
});

test('PUB P24: A1 a key line whose purpose or scope reads not decided passes the brief check, as a program too, as the template says, and planning asks it', () => {
  assert.ok(BRIEF_TEMPLATE.includes("«one line per key in the form above, its name in an environment variable's shape, and not decided for a purpose or a scope you have not given; for no key, write: none»"), "the template's key guidance");
  const open = [
    '- STORE_KEY_ID, for the access key id of the upload; narrowest scope: not decided',
    '- STORE_SECRET, for not decided; narrowest scope: not decided',
    '- STORE_BUCKET, for not decided; narrowest scope: names the one bucket only',
  ];
  const text = withAnswer('Keys', open);
  assert.deepEqual(checkBrief(text, 'BRIEF_SHOP.md'), PASSED);
  for (const line of open) assert.deepEqual(checkBrief(withAnswer('Keys', [line])), PASSED, line);
  inFolder((dir) => {
    writeFileSync(join(dir, 'BRIEF_SHOP.md'), text);
    const program = run(PLAN_CHECKER, join(dir, 'BRIEF_SHOP.md'));
    assert.deepEqual([program.status, program.stdout], [0, 'Brief: PASS\n']);
  });
  // Planning asks such a part, as it asks a section that reads not decided.
  const talk = between(textOf(PLAN_SKILL), '## 3. The talk, in rounds', '## 4. Draft the plan');
  assert.ok(talk.includes("ask only what it leaves open: a section, or a key's purpose or scope, that reads `not decided`,"), 'planning asks it');
});

// 2026-12-14, Phase 24 attempt 3, slice R2 (validator 4's N1, F1 to F3 and N4): the idea's talk goes on until no section
// is open, `not decided` is the operator's word, and a question has one pick; planning searches a brief for its open
// parts before the say-back and asks each, asks a key's purpose or scope of that key, and writes nothing unpicked.
const SAY_BACK = ['## 2. Say back what you understood', '## 3. The talk, in rounds'];
const PLAN_TALK = ['## 3. The talk, in rounds', '## 4. Draft the plan'];
const planPart = ([from, to]) => between(textOf(PLAN_SKILL), from, to);
const ONE_PICK = '- **One pick a question.** Never a question with several picks: where the answer is a list (what is out, the small choices ATE may settle), each option is a whole list, picked as one.';
// The lines the plan skill's search finds in a brief: those that hold `not decided`, from `## Goal` on.
const openParts = (brief) => {
  const lines = brief.split('\n');
  return lines.slice(lines.findIndex((line) => /^## Goal\s*$/.test(line))).filter((line) => line.includes('not decided'));
};

test("PUB P24: A1 the idea skill's talk goes on until no section is open, round after round, never ending after one question with sections still open", () => {
  const rule = "- **The talk goes on until no section is open.** After each answer, ask the next section still open, in the order above, one round after another. Write the brief (§4) only when each section the idea and the project's files leave open has the operator's answer.";
  const talk = ideaPart(TALK);
  assert.ok(talk.includes(rule), rule);
  // Beside the round's own rule, where a session that has asked one question reads it.
  assert.ok(talk.includes(`and end the turn on it.\n${rule}\n`), 'the next rule after: A round is one question');
});

test("PUB P24: A1 not decided is the operator's word in the idea skill: a section reads it only where the operator answers so or stops the asking, never a section the skill chose not to ask", () => {
  const talk = ideaPart(TALK);
  for (const line of [
    "- **Never fill a section unasked.** A section the idea does not answer and the project's files do not show is asked, in the order above. **`not decided` is the operator's word, never yours:** a section reads it only where the operator answers so. Where they tell you to stop asking, each section not yet asked reads `not decided`, and planning asks those.",
    "either reads `not decided` in its line only by the operator's word.",
  ]) assert.ok(talk.includes(line), line);
  // The free choice is gone, for a section and for a key's purpose or scope.
  for (const gone of ['or it reads `not decided`.', 'To stop asking early', 'or read `not decided` in its line']) assert.ok(!textOf(IDEA_SKILL).includes(gone), gone);
});

test('PUB P24: A1 the idea skill asks one pick a question, never a question with several picks: an option for a list is a whole list', () => {
  assert.ok(ideaPart(TALK).includes(ONE_PICK), ONE_PICK);
});

test('PUB P24: A1 the plan skill searches a brief for not decided before the say-back, names every open part there, and asks each in a round of its own, an open hours section only where office hours are not set already', () => {
  const search = "**With a brief, find every open part first:** search the brief for `not decided` with the Grep tool; each line it finds from `## Goal` on is an open part, a section or a key's purpose or scope, and the say-back names every one as still open.";
  assert.ok(planPart(SAY_BACK).includes(search), search);
  const ask = "- **Ask every open part the search found (§2), each in a round of its own,** before the plan is drawn, whatever the brief's answer for where it is silent; none is left out.";
  const talk = planPart(PLAN_TALK);
  assert.ok(talk.includes(ask), ask);
  // The hours rule's exception, in the same bullet, and the hours rule it defers to, unchanged.
  assert.ok(talk.includes(`${ask} An open hours section is asked only where ATE's office hours are not set already, as the hours rule below says: where they are set, it is not asked, the set hours stand, and the say-back names them beside it.\n`), 'the open hours section');
  assert.ok(talk.includes('Asked once per plan, and only if they are not set already.'), 'the hours rule');
  // The search's bound, on briefs as the template makes them: the head note names `not decided` too, so the lines from
  // `## Goal` on are exactly the open parts (edge case 11: one part open is asked, and nothing else), and a complete
  // brief has none.
  const keyOpen = SHOP.Keys[0].replace(/narrowest scope: .*$/, 'narrowest scope: not decided');
  const open = filledBrief({ ...SHOP, 'Out of scope': ['not decided'], 'Style reference': ['not decided'], 'Keys': [keyOpen, SHOP.Keys[1]] });
  assert.deepEqual(checkBrief(open, 'BRIEF_SHOP.md'), PASSED);
  assert.deepEqual(openParts(open), ['not decided', 'not decided', keyOpen]);
  assert.equal(open.split('\n').filter((line) => line.includes('not decided')).length, 4, 'the head note holds not decided too');
  assert.deepEqual(openParts(withAnswer('Style reference', ['not decided'])), ['not decided']);
  assert.deepEqual(openParts(GOOD), []);
});

test("PUB P24: A1 the plan skill asks a key's open purpose or scope of that key by its name, never from another key's answer or an option's preview, and records both in a MADE row and Phase 0's item", () => {
  const rule = "- **A key's open purpose or scope is asked of that key, by its name,** never taken from another key's answer or from an option's preview. Record the answer as a MADE row that names the key and holds its purpose and its narrowest scope both; Phase 0's credential item for that key carries those words.";
  assert.ok(planPart(PLAN_TALK).includes(rule), rule);
});

test('PUB P24: A1 the plan skill asks one pick a question, never a question with several picks, and an option the operator did not pick is never written into the plan', () => {
  const talk = planPart(PLAN_TALK);
  for (const line of [ONE_PICK, 'What the operator did not pick is not in the plan: an option left unpicked is never written as scope, as out of scope, or as a choice.']) assert.ok(talk.includes(line), line);
});

// 2026-12-14, Phase 24 attempt 3, slice R2, after validator 5 (its F-B, R-1, R-2 and N-5): `none` for the stack or the
// style reference is a fact of the kind of work, and for the keys, the switches and what is out the operator's answer;
// each section is gone through before the brief is written; planning records each answer at once; a picked list is
// written as its items.
test("PUB P24: A1 the idea skill writes none for the stack or the style reference with no question where nothing applies, and none for the keys, the switches or what is out only by the operator's answer, its source rule naming it", () => {
  const text = textOf(IDEA_SKILL);
  const kind = "No section is for a website alone: where nothing applies, the stack and the style reference read `none` (work with no stack, or no look to follow), written with no question, as a fact of the kind of work; the keys, the switches and what is out read `none` only by the operator's answer, whose recommended option may be `none`.";
  assert.ok(between(text, '## 1. Any kind of project', '## 2. Read first').includes(kind), kind);
  assert.ok(!text.includes('and so may the keys, the switches and what is out'), 'the keys, the switches and what is out are never none unasked');
  const source = 'a style reference only where the idea or an answer points at it, and `none` for the stack or the style reference where §1 says nothing applies)';
  assert.ok(ideaPart(WRITE).includes(source), source);
});

test('PUB P24: A1 the idea skill goes through the thirteen sections one by one before it writes the brief, asking any with no source, never writing not decided itself', () => {
  const step = "- **Before you write, go through the thirteen sections one by one.** Each has the operator's words (the idea, or an answer), a fact the project shows, or `none` by §1; a section with none of these is asked now (§3), unless the operator told you to stop asking. `not decided` is never yours to write.";
  // The first step where the brief is written.
  assert.ok(ideaPart(WRITE).includes(`## 4. Write the brief, then check it\n\n${step}\n`), step);
});

test("PUB P24: A1 the plan skill records each answer at once, its MADE row and its round, before the next round and before the plan is drawn, a brief's open part's answer in a row of its own", () => {
  const record = "Record each answer as a MADE row in `DECISIONS.md` in the operator's words, numbered as its row, and each round, as asked and answered, under Questions and answers in `PLANNING.md`. Write both at once, before the next round is asked and before the plan is drawn; an answer to a brief's open part gets a row of its own, beside the brief's rows.";
  assert.ok(planPart(PLAN_TALK).includes(record), record);
});

test("PUB P24: A1 a picked list is written as its items, never its label: the option's own text holds the list, in the idea skill and in the plan skill", () => {
  const idea = "picked as one. The option's own text holds the list's items, and the brief holds the items of the picked list, one line each where its form asks it, never a label that stands for them.";
  assert.ok(ideaPart(TALK).includes(idea), idea);
  const plan = "picked as one. The option's own text holds the list's items, and the plan and its MADE row hold the items of the picked list, one line each where the form asks it, never a label that stands for them. What the operator did not pick";
  assert.ok(planPart(PLAN_TALK).includes(plan), plan);
});

// 2026-12-14, Phase 24 attempt 4, slice R3, after validator 3 (its F-1) and probe P1: a background helper's Bash command
// that began with a here-document drew Claude Code's own "can't be sure it read this command" prompt, which in a helper
// has no countdown, so the run waited on a person. The same work as a script written by the Write tool and one plain
// command drew none. So each helper with a shell is told to keep its commands plain, and planning's critic brief says so.
const AGENT = (name) => at(`../agents/${name}.md`);
const paragraphsOf = (text) => text.split(/\n\n+/);
const PLAIN = 'Bash command you send is plain, one command a call, and never holds a here-document';
const SCRIPT = 'a script you need goes in a file by the Write tool (under your own scratch folder where your brief lets you write none in the project) and is run by one plain command';
const WHY = 'because Claude Code stops and asks the operator about a command it cannot read, and for a helper that question has no time limit, so the whole run waits';
const BUILDER_RULE = `A ${PLAIN}; ${SCRIPT}, ${WHY}.`;

for (const name of ['opus-high', 'opus-xhigh']) {
  test(`PUB P24: A1 ${name}.md tells its builder a command is plain with no here-document, a script in a file run by one plain command, and why, in its work paragraph`, () => {
    const work = paragraphsOf(textOf(AGENT(name))).filter((paragraph) => paragraph.includes('Commit only when your brief says so.'));
    assert.equal(work.length, 1, `${name}.md has one work paragraph`);
    assert.ok(work[0].endsWith(`Commit only when your brief says so. ${BUILDER_RULE}`), `${name}.md's work paragraph ends on the rule: ${BUILDER_RULE}`);
  });
}

test('PUB P24: A1 opus-max.md tells either role a command is plain with no here-document and why, and its builder a script in a file, in a paragraph before As a builder, the critic still creating no file', () => {
  const paragraphs = paragraphsOf(textOf(AGENT('opus-max')));
  const rule = `In either role, a ${PLAIN}, ${WHY}. As a builder, ${SCRIPT}.`;
  const where = paragraphs.indexOf(rule);
  assert.ok(where >= 0, `opus-max.md has the paragraph: ${rule}`);
  assert.ok(paragraphs[where - 1].split('\n').pop().startsWith('You are dispatched for '), 'it follows the opening line');
  assert.ok(paragraphs[where + 1].startsWith('As a builder:'), 'it comes before the builder paragraph');
  assert.ok(paragraphs.some((paragraph) => paragraph.startsWith('As the critic:') && paragraph.includes('While checking, never create, edit or delete a file.')), 'the critic still creates, edits or deletes no file');
});

test('PUB P24: A1 sonnet-high.md still has no shell and no file-writing tool, so it holds no plain-command rule', () => {
  const text = textOf(AGENT('sonnet-high'));
  const tools = /\ntools: (.*)\n/.exec(text);
  assert.ok(tools, 'sonnet-high.md names its tools');
  const names = tools[1].split(',').map((tool) => tool.trim());
  for (const tool of ['Bash', 'PowerShell', 'Monitor', 'Write', 'Edit', 'NotebookEdit']) assert.ok(!names.includes(tool), `no ${tool}`);
  assert.ok(!text.includes('here-document'), 'no plain-command rule');
});

test("PUB P24: A1 the plan skill's critic brief carries the plain command with no here-document, in its one sentence, and the critic still creates, edits or deletes no file", () => {
  const critic = between(textOf(PLAN_SKILL), '## 5. The critic', '## 6. The checker');
  const clause = 'it reads only and creates, edits or deletes no file, and a command it runs is one plain command with no here-document; it returns a numbered list of findings';
  assert.ok(critic.includes(clause), clause);
  const sentence = between(critic, 'Its brief carries the rules it needs:', '`VERDICT: PASS` or `VERDICT: FAIL`.');
  assert.ok(sentence.includes(clause), 'the clause is in the sentence that lists what the brief carries');
  assert.ok(!/[.)] [A-Z]/.test(sentence.replace(/`[^`]*`/g, '')), 'that sentence stays one sentence');
});
