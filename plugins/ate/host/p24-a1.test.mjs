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
