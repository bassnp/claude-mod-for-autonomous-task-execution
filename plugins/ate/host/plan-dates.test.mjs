// Phase 17, slice B (DECISIONS 551, 554): the plan checker's two-dates rule and its check of a plan page's markers. A
// plan tracks two dates only, the final deadline and the current task's, on its head's lines; each phase carries how
// long it takes once started (its `Expected duration:` line), never a date, and the checker sets no bound on that
// length. A page (`todo-ops/<NAME>/plan.html`) carries ATE's two status markers once each, in order.
// Run with: node --test host/plan-dates.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPage, checkPlan, STATUS_CLOSE, STATUS_OPEN } from '../skills/ate-plan/check-plan.mjs';

const CHECKER = fileURLToPath(new URL('../skills/ate-plan/check-plan.mjs', import.meta.url));

// A plan in the skill's format with the two dates on its head's lines and a duration on each phase.
const PLAN = [
  '# TODO_ADD',
  '> Created 2026-11-26 · Records: todo-ops/ADD/ · Run it with: /ate run ADD',
  '',
  '## Deadlines',
  '- Final deadline: 2026-11-29 23:59 Pacific; finish as soon as possible before it',
  '- Current task: Phase 0, due 26 Nov 18:00 UTC',
  '',
  '## Objective',
  'A command that adds two numbers.',
  '',
  '## Phases',
  '',
  '### Phase 0: Prerequisites',
  '- Slice type: horizontal: the environment, before any build',
  '- Expected duration: about 20 minutes once started',
  '- Scope / Why: node is present',
  '- Prerequisites: none',
  '- Approved choice categories: none',
  '- Executable assertions: `node --version` exits 0',
  '- Live behavioral probe: `node add.mjs 1 1` prints an error until Phase 1 builds it',
  '- Runner tier: ate:opus-high',
  '- HITL flags: none',
  '- Needs: none',
  '',
  '### Phase 1: The adder',
  '- Slice type: vertical: the command, its parsing and its tests',
  '- Expected duration: about an hour once started',
  '- Scope / Why:',
  '  - add.mjs takes two numbers and prints their sum',
  '- Executable assertions: `node --test` passes; `node add.mjs 2 3` prints `5`',
  '- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1',
  '- Runner tier: ate:opus-high',
  '- HITL flags: qa: QA sign-off: run `node add.mjs 2 3` and see 5',
  '- Needs: phase 0',
  '',
].join('\n');
const PASS = ['Phase 0: PASS', 'Phase 1: PASS', 'Plan: PASS'];
const lineOf = (text, start) => text.split('\n').findIndex((line) => line.startsWith(start)) + 1;
const changed = (from, to, text = PLAN) => {
  assert.equal(text.split(from).length, 2, `"${from}" stands exactly once in the plan`);
  return text.replace(from, to);
};
const why = (lines, dates) => `${dates.length === 1 ? 'a date stands' : 'dates stand'} in its block (${dates.map(([at, date]) => `line ${at}: ${date}`).join(', ')}): a plan tracks two dates only, the final deadline and the current task's, on the Final deadline: and Current task: lines above the phases; write how long the phase takes once started on its Expected duration: line instead (a date that is data, not a deadline, goes in backticks)`;

test("PUB P17: B the plan checker passes a plan whose two dates, the final deadline and the current task's, stand on its head's lines, with a duration on each phase", () => {
  assert.deepEqual(checkPlan(PLAN), { lines: PASS, pass: true });
  assert.deepEqual(checkPlan(PLAN.replace(/\n/g, '\r\n')), { lines: PASS, pass: true });
});

test('PUB P17: B the plan checker refuses a plan with a date in each phase, saying why and what to write instead', () => {
  const perPhase = changed('- Expected duration: about an hour once started', '- Expected duration: about an hour once started\n- Due: 2026-11-28')
    .replace('- Expected duration: about 20 minutes once started', '- Expected duration: about 20 minutes once started\n- Target: 27 Nov');
  const lines = checkPlan(perPhase).lines;
  assert.deepEqual(lines, [
    `Phase 0: FAIL: ${why(lines, [[lineOf(perPhase, '- Target:'), '27 Nov']])}`,
    `Phase 1: FAIL: ${why(lines, [[lineOf(perPhase, '- Due:'), '2026-11-28']])}`,
    'Plan: FAIL',
  ]);
  // The other ways a phase is given a date: in its heading, in its notes, as a month before its day, as a weekday it is
  // due by, two in one block.
  for (const [from, to, dates] of [
    ['### Phase 1: The adder', '### Phase 1: The adder (by Nov 28)', ['Nov 28']],
    ['  - add.mjs takes two numbers and prints their sum', '  - add.mjs takes two numbers; finish it by 28th November', ['28th November']],
    ['- Expected duration: about an hour once started', '- Expected duration: until Friday', ['until Friday']],
    ['- Expected duration: about an hour once started', '- Expected duration: 2026-11-27 to 2026-11-28', ['2026-11-27', '2026-11-28']],
  ]) {
    const plan = changed(from, to);
    const at = lineOf(plan, to);
    assert.deepEqual([to, checkPlan(plan).lines[1]], [to, `Phase 1: FAIL: ${why([], dates.map((date) => [at, date]))}`]);
  }
});

test('PUB P17: B a date in backticks or in a code fence is data, not a deadline, and the head may hold any date', () => {
  for (const [from, to] of [
    ['- Executable assertions: `node --test` passes; `node add.mjs 2 3` prints `5`', '- Executable assertions: `node --test` passes; `node add.mjs --since 2026-11-28` prints `5`'],
    ['  - add.mjs takes two numbers and prints their sum', '  - add.mjs takes two numbers and prints their sum\n```\nnode add.mjs 2026-11-28 1\n```'],
    ['## Objective', '## Objective\nShip by 1 Dec; the old tool ended on 2026-10-01.\n'],
  ]) {
    assert.deepEqual([to, checkPlan(changed(from, to))], [to, { lines: PASS, pass: true }]);
  }
});

test('PUB P17: B each phase carries its expected duration once started, with real content and no bound on its length', () => {
  for (const duration of ['a few minutes', 'about 40 hours once started', '3 days of work', 'two sittings of the operator and an hour of build']) {
    assert.deepEqual([duration, checkPlan(changed('- Expected duration: about an hour once started', `- Expected duration: ${duration}`)).pass], [duration, true]);
  }
  const none = changed('- Expected duration: about an hour once started\n', '');
  assert.deepEqual(checkPlan(none).lines, ['Phase 0: PASS', 'Phase 1: FAIL: no Expected duration line', 'Plan: FAIL']);
  for (const empty of ['', 'TBD', 'unknown', 'none']) {
    const plan = changed('- Expected duration: about 20 minutes once started', `- Expected duration: ${empty}`);
    assert.deepEqual([empty, checkPlan(plan).lines[0]], [empty, 'Phase 0: FAIL: Expected duration has no real content']);
  }
});

// A page as the template has it: ATE's two status markers once each, in order, and no placeholder left.
const PAGE = ['<title>The adder</title>', '<div class="page">', `  ${STATUS_OPEN}`, '  <p class="txt">The run has not started.</p>', `  ${STATUS_CLOSE}`, '</div>', ''].join('\n');

test("PUB P17: B the page check passes a page with ATE's two status markers once each, in order, and fails one missing, doubled or out of order", () => {
  assert.deepEqual(checkPage(PAGE), { lines: ['Page: PASS'], pass: true });
  for (const [page, reason] of [
    [PAGE.replace(STATUS_OPEN, ''), `no ${STATUS_OPEN} marker`],
    [PAGE.replace(STATUS_CLOSE, ''), `no ${STATUS_CLOSE} marker`],
    [PAGE.replace(STATUS_OPEN, `${STATUS_OPEN}${STATUS_OPEN}`), `the ${STATUS_OPEN} marker stands 2 times`],
    [PAGE.replace(STATUS_CLOSE, `${STATUS_CLOSE}\n${STATUS_CLOSE}`), `the ${STATUS_CLOSE} marker stands 2 times`],
    [PAGE.replace(STATUS_OPEN, 'X').replace(STATUS_CLOSE, STATUS_OPEN).replace('X', STATUS_CLOSE), `the ${STATUS_CLOSE} marker comes before the ${STATUS_OPEN} marker`],
    [PAGE.replace('The adder', '«title»'), 'placeholder at line 1'],
  ]) {
    assert.deepEqual([reason, checkPage(page)], [reason, { lines: [`Page: FAIL: ${reason}`], pass: false }]);
  }
});

test("PUB P17: B the page check's markers are the hooks' markers, one text in two files", () => {
  const hooks = readFileSync(fileURLToPath(new URL('../hooks/page.ts', import.meta.url)), 'utf8');
  const marker = (name) => new RegExp(`^export const ${name} = '([^']+)'$`, 'm').exec(hooks)?.[1];
  assert.deepEqual([marker('STATUS_OPEN'), marker('STATUS_CLOSE')], [STATUS_OPEN, STATUS_CLOSE]);
});

// ATE's one look (DECISIONS 555), shipped in the add-on's page/ folder: the kit's style, its font line, the rules, and
// the template the plan skill draws each page from.
const PAGE_DIR = fileURLToPath(new URL('../page/', import.meta.url));
const pageFile = (name) => readFileSync(join(PAGE_DIR, name), 'utf8');

test("PUB P17: B the shipped page template holds the kit's style whole, its font line, ATE's two markers once each in order, and the five lanes; filled, it passes the page check", () => {
  const template = pageFile('plan.html');
  const css = pageFile('kit.css');
  assert.ok(!template.includes('\r') && !css.includes('\r'), 'LF line ends');
  const [title, meta, style] = template.split('\n');
  assert.deepEqual([/^<title>.+<\/title>$/.test(title), meta, style], [true, '<meta name="claude:viewport-fit-sides" content="cover">', '<style>']);
  assert.equal(template.slice(template.indexOf('<style>\n') + 8, template.indexOf('</style>')), css);
  assert.ok(template.includes(`</style>\n${pageFile('kit-head.html')}<div class="page">`), 'the font line follows the style block, then the page');
  for (const tag of ['<script', '<!doctype', '<html', '<body', '<head>']) assert.ok(!template.toLowerCase().includes(tag), tag);
  assert.deepEqual([...template.matchAll(/<text class="t" x="28" y="\d+">([^<]+)<\/text>/g)].map((found) => found[1]), ['You', 'The session', 'ATE itself', 'Agents', 'Outside']);
  // As shipped, only its placeholders fail it; filled, it passes.
  const shipped = checkPage(template).lines[0];
  assert.ok(shipped.startsWith('Page: FAIL: placeholder at line ') && !shipped.includes('marker'), shipped);
  assert.deepEqual(checkPage(template.replace(/«[^»]*»/g, 'filled')), { lines: ['Page: PASS'], pass: true });
});

test("PUB P17: B the page's look names no project and no person: it is every project's", () => {
  for (const name of ['kit.css', 'kit-head.html', 'plan.html', 'LOOK.md']) {
    const text = pageFile(name).toLowerCase();
    for (const word of ['ate_public', 'control-center', 'control center', 'jaden', 'bassnp', 'drafted schedule']) assert.ok(!text.includes(word), `${name} names ${word}`);
  }
});

test('PUB P17: B the checker run on a page (a file named .html) checks the page and exits 0 only on Page: PASS', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ate-page-check-'));
  try {
    const good = join(dir, 'plan.html');
    const bad = join(dir, 'bad.HTML');
    writeFileSync(good, PAGE);
    writeFileSync(bad, PAGE.replace(STATUS_CLOSE, ''));
    const run = (file) => spawnSync(process.execPath, [CHECKER, file], { encoding: 'utf8' });
    assert.deepEqual([run(good).status, run(good).stdout], [0, 'Page: PASS\n']);
    assert.deepEqual([run(bad).status, run(bad).stdout], [1, `Page: FAIL: no ${STATUS_CLOSE} marker\n`]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
