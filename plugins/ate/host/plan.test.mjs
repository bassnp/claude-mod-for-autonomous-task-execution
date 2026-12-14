// The ate-plan skill's files and its shipped contract checker (docs/SPEC.md L-116, L-117). A kit test reads no file of
// the real disk and loads no module that imports node:fs, so this suite, in the host suite, reads the templates and
// runs the checker; the kit holds the add-on's own reading of the filled ledger template (host/plan.cases.mjs).
// Run with: node --test host/plan.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPlan } from '../skills/ate-plan/check-plan.mjs';
import cases from './plan.cases.mjs';

const SKILL = fileURLToPath(new URL('../skills/ate-plan/', import.meta.url));
const CHECKER = join(SKILL, 'check-plan.mjs');
const TODO_TEMPLATE = readFileSync(join(SKILL, 'templates', 'TODO.md'), 'utf8');

// The skill's TODO template, filled as the skill fills it, for a plan of three phases: every «...» replaced with real
// text (or its line deleted), Phase 0 with two items, and the generic phase block written out as Phases 1 and 2. The
// last phase ends its HITL flags line with the QA sign-off item.
function filledPlan(template = TODO_TEMPLATE) {
  const at = template.indexOf('### Phase «n»');
  assert.ok(at > 0, 'the template has its generic phase block');
  const head = template.slice(0, at);
  const block = template.slice(at);
  const fill = (text, valueOf) => text.split('\n')
    .filter((line) => !line.includes('«one line per item'))
    .map((line) => line.replace(/«([^»]*)»/g, (_, hint) => valueOf(hint, /^- ([^:]+):/.exec(line)?.[1], line)))
    .join('\n');
  const headValue = (hint, label, line) => {
    if (hint === 'NAME') return 'ADD';
    if (hint === 'date') return '2026-10-13';
    if (/^\s+- P0\.1 /.test(line)) return 'the npm registry login, by name';
    if (/^\s+- P0\.2 /.test(line)) return 'whether the command is called add';
    if (label === 'Approved choice categories') return 'names and wording, file layout, test layout';
    // Phase 17 slice B: the head's two dates, and Phase 0's duration once started (DECISIONS 551).
    if (label === 'Final deadline') return '2026-10-20 18:00 UTC';
    if (label === 'Current task') return 'Phase 0, due 2026-10-13 18:00 UTC';
    if (label === 'Expected duration') return 'about 20 minutes once started';
    if (label === 'Executable assertions') return '`node --version` prints a version and exits 0';
    if (label === 'Live behavioral probe') return '`node -e "console.log(1 + 1)"` prints 2';
    return 'a small command-line tool that adds two numbers, with tests';
  };
  const phase = (n, last) => fill(block, (hint, label) => {
    if (hint === 'n') return String(n);
    if (hint === 'title') return n === 1 ? 'The adder' : 'The tests';
    if (label === 'Slice type') return 'vertical: the command, its parsing and its tests';
    if (label === 'Runner tier') return 'ate:opus-high';
    if (label === 'Expected duration') return n === 1 ? 'about an hour once started' : 'about two hours once started';
    if (label === 'HITL flags') return last ? 'qa: QA sign-off: run `node add.mjs 2 3` and see 5' : 'none';
    if (label === 'Needs') return n === 1 ? 'phase 0, P0.1' : 'phase 0, phase 1, P0.2';
    if (label === 'Executable assertions') return '`node --test` passes with 0 failures; `node add.mjs 2 3` prints `5`';
    if (label === 'Live behavioral probe') return '`node add.mjs 2 x` prints an error and exits 1';
    return 'add.mjs takes two numbers and prints their sum';
  });
  return `${fill(head, headValue)}${phase(1, false)}\n${phase(2, true)}`;
}

const GOOD = filledPlan();
const linesOf = (text) => checkPlan(text).lines;
// The good plan with one text replaced; the replacement must change it, or the test would prove nothing.
const changed = (from, to, text = GOOD) => {
  assert.equal(text.split(from).length, 2, `"${from}" stands exactly once in the plan`);
  return text.replace(from, to);
};
const PHASE_1_PROBE = '- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1\n- Runner tier: ate:opus-high\n- HITL flags: none';

test("PUB P5: the skill's ledger template file is the text the kit test reads, UTF-8 with LF line ends and no byte-order mark", () => {
  const bytes = readFileSync(join(SKILL, 'templates', 'LEDGER.md'));
  assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert.equal(text, cases.LEDGER_TEMPLATE);
  assert.ok(!text.includes('\r'));
  // Filled for three phases: the name in place, row 0 kept, rows 1 and 2 in place of the «n» row, no placeholder left.
  const filled = cases.filledLedger(text, 'ADD', 3);
  assert.ok(!/[«»]/.test(filled));
  assert.deepEqual(filled.split('\n').filter((line) => /^\| \d/.test(line)), [
    '| 0 | pending | 0 | — | — |', '| 1 | pending | 0 | — | — |', '| 2 | pending | 0 | — | — |',
  ]);
});

test("PUB P5: the checker passes a good plan built from the skill's TODO template, filled, with LF or CRLF line ends", () => {
  assert.ok(!/[«»]/.test(GOOD), 'the filled plan holds no placeholder');
  const pass = ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: PASS'];
  assert.deepEqual(checkPlan(GOOD), { lines: pass, pass: true });
  assert.deepEqual(checkPlan(GOOD.replace(/\n/g, '\r\n')), { lines: pass, pass: true });
  // The format's own minimal plan: no Phase 0 items, its Prerequisites line "none".
  const minimal = changed('- Prerequisites:\n  - P0.1 credential: the npm registry login, by name\n  - P0.2 goal: whether the command is called add\n', '- Prerequisites: none\n')
    .replace('- Needs: phase 0, P0.1', '- Needs: phase 0').replace('- Needs: phase 0, phase 1, P0.2', '- Needs: phase 0, phase 1');
  assert.deepEqual(linesOf(minimal), pass);
});

test('PUB P5: the checker fails a plan with a missing contract line, or one that holds no real content', () => {
  const noProbe = changed(PHASE_1_PROBE, '- Runner tier: ate:opus-high\n- HITL flags: none');
  assert.deepEqual(linesOf(noProbe), ['Phase 0: PASS', 'Phase 1: FAIL: no Live behavioral probe line', 'Phase 2: PASS', 'Plan: FAIL']);
  assert.equal(checkPlan(noProbe).pass, false);
  const noAssertions = changed('- Executable assertions: `node --version` prints a version and exits 0\n', '');
  assert.equal(linesOf(noAssertions)[0], 'Phase 0: FAIL: no Executable assertions line');
  for (const empty of ['', 'none', 'TBD', ' n/a ', '—', 'Unknown']) {
    const plan = changed('- Executable assertions: `node --version` prints a version and exits 0', `- Executable assertions: ${empty}`);
    assert.deepEqual([empty, linesOf(plan)[0]], [empty, 'Phase 0: FAIL: Executable assertions has no real content']);
  }
  const probeTodo = changed(PHASE_1_PROBE, PHASE_1_PROBE.replace('`node add.mjs 2 x` prints an error and exits 1', 'todo'));
  assert.equal(linesOf(probeTodo)[1], 'Phase 1: FAIL: Live behavioral probe has no real content');
  const twice = changed(PHASE_1_PROBE, `${PHASE_1_PROBE.split('\n')[0]}\n${PHASE_1_PROBE}`);
  assert.equal(linesOf(twice)[1], 'Phase 1: FAIL: Live behavioral probe line appears 2 times');
});

test('PUB P5: the checker fails a plan with a placeholder left, on the phase whose block holds it', () => {
  const inPhase = changed('### Phase 2: The tests', '### Phase 2: «title»');
  const at = inPhase.split('\n').findIndex((line) => line.includes('«title»')) + 1;
  assert.deepEqual(linesOf(inPhase), ['Phase 0: PASS', 'Phase 1: PASS', `Phase 2: FAIL: placeholder at line ${at}`, 'Plan: FAIL']);
  const above = changed('# TODO_ADD\n', '# TODO_«NAME»\n');
  assert.deepEqual(linesOf(above).slice(0, 2), ['Phase 0: FAIL: placeholder at line 1', 'Phase 1: PASS']);
  // One glyph alone is a placeholder too.
  const half = changed('- Scope / Why:\n  - add.mjs takes two numbers and prints their sum\n- Executable assertions: `node --test` passes with 0 failures; `node add.mjs 2 3` prints `5`\n- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1\n- Runner tier: ate:opus-high\n- HITL flags: none',
    '- Scope / Why:\n  - add.mjs takes two » numbers\n- Executable assertions: `node --test` passes with 0 failures; `node add.mjs 2 3` prints `5`\n- Live behavioral probe: `node add.mjs 2 x` prints an error and exits 1\n- Runner tier: ate:opus-high\n- HITL flags: none');
  assert.match(linesOf(half)[1], /^Phase 1: FAIL: placeholder at line \d+$/);
});

test('PUB P5: the checker fails a forward Needs:, and one that is malformed or names what does not exist', () => {
  const forward = changed('- Needs: phase 0, P0.1', '- Needs: phase 0, phase 2, P0.1');
  assert.deepEqual(linesOf(forward), ['Phase 0: PASS', 'Phase 1: FAIL: Needs names phase 2, which is not before Phase 1', 'Phase 2: PASS', 'Plan: FAIL']);
  const cases = [
    ['- Needs: phase 0, phase 1, P0.1', 'Needs names phase 1, which is not before Phase 1'],
    ['- Needs: phase 0, P0.3', 'Needs names P0.3, which Phase 0 does not list'],
    ['- Needs: phase 0, phase 0', 'Needs names phase 0 twice'],
    ['- Needs: phase0', 'Needs item "phase0" is not phase <m> or P0.<k>'],
    ['- Needs: phase 0,P0.1', 'Needs item "phase 0,P0.1" is not phase <m> or P0.<k>'],
    ['- Needs: earlier phases', 'Needs item "earlier phases" is not phase <m> or P0.<k>'],
    ['- Needs:', 'Needs item "" is not phase <m> or P0.<k>'],
  ];
  for (const [line, reason] of cases) {
    assert.deepEqual([line, linesOf(changed('- Needs: phase 0, P0.1', line))[1]], [line, `Phase 1: FAIL: ${reason}`]);
  }
  assert.equal(linesOf(changed('- Needs: phase 0, P0.1', '- Needs: none'))[1], 'Phase 1: PASS');
  const zero = changed('- HITL flags: none\n- Needs: none\n\n### Phase 1', '- HITL flags: none\n- Needs: P0.1\n\n### Phase 1');
  assert.equal(linesOf(zero)[0], "Phase 0: FAIL: Phase 0's Needs must be none");
});

test('PUB P5: the checker fails a plan whose last phase has no QA sign-off item', () => {
  const qa = '- HITL flags: qa: QA sign-off: run `node add.mjs 2 3` and see 5';
  const none = changed(qa, '- HITL flags: none');
  assert.deepEqual(linesOf(none), ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: FAIL: no QA sign-off item', 'Plan: FAIL']);
  for (const flags of [
    'qa: QA sign-off: run it; goal: the name', 'qa: run `node add.mjs 2 3`', 'qa: QA sign-off: ', 'goal: the name', 'credential: the npm login',
  ]) {
    assert.deepEqual([flags, linesOf(changed(qa, `- HITL flags: ${flags}`))[2]], [flags, 'Phase 2: FAIL: no QA sign-off item']);
  }
  assert.equal(linesOf(changed(qa, '- HITL flags: goal: the name; qa: QA sign-off: run it'))[2], 'Phase 2: PASS');
  // The item is the last phase's: one in an earlier phase only does not count.
  const early = changed('- HITL flags: none\n- Needs: phase 0, P0.1', '- HITL flags: qa: QA sign-off: run it\n- Needs: phase 0, P0.1', none);
  assert.deepEqual(linesOf(early).slice(1, 3), ['Phase 1: PASS', 'Phase 2: FAIL: no QA sign-off item']);
});

test("PUB P5: the checker fails the other field lines' forms: Slice type, Runner tier, HITL flags and Phase 0's fields", () => {
  const phase1 = (from, to) => linesOf(changed(from, to))[1];
  const slice = '### Phase 1: The adder\n- Slice type: vertical: the command, its parsing and its tests';
  for (const type of ['diagonal', 'verticalish', '', 'Vertical: the command']) {
    assert.deepEqual([type, phase1(slice, `### Phase 1: The adder\n- Slice type: ${type}`)], [type, 'Phase 1: FAIL: Slice type must begin with vertical or horizontal']);
  }
  assert.equal(phase1(slice, '### Phase 1: The adder\n- Slice type: horizontal'), 'Phase 1: PASS');
  for (const tier of ['opus-high', 'ate:opus-high, ate:sonnet-high', 'ate:haiku', '']) {
    assert.deepEqual([tier, phase1(PHASE_1_PROBE, PHASE_1_PROBE.replace('ate:opus-high', tier))],
      // Rewritten for Phase 21 slice A (DECISIONS 885 (1)): the refusal's list of allowed values names inline too; and for
      // Phase 25 slice D: the Sonnet builder.
      [tier, 'Phase 1: FAIL: Runner tier must be one of ate:opus-max, ate:opus-xhigh, ate:opus-high, ate:sonnet-high, ate:sonnet-builder, inline']);
  }
  for (const tier of ['ate:opus-max', 'ate:opus-xhigh', 'ate:sonnet-high']) {
    assert.equal(phase1(PHASE_1_PROBE, PHASE_1_PROBE.replace('ate:opus-high', tier)), 'Phase 1: PASS');
  }
  for (const [flags, item] of [['approval: deploy', 'approval: deploy'], ['goal:', 'goal:'], ['note: a; goal: b', 'note: a'], ['None', 'None'], ['', '']]) {
    assert.deepEqual([flags, phase1(PHASE_1_PROBE, PHASE_1_PROBE.replace('- HITL flags: none', `- HITL flags: ${flags}`))],
      [flags, `Phase 1: FAIL: HITL flags item "${item}" is not goal:, credential: or qa: with its text`]);
  }
  assert.equal(phase1(PHASE_1_PROBE, PHASE_1_PROBE.replace('- HITL flags: none', '- HITL flags: goal: the name; credential: the npm login')), 'Phase 1: PASS');
  assert.equal(phase1(PHASE_1_PROBE, PHASE_1_PROBE.replace('- Runner tier: ate:opus-high\n', '')), 'Phase 1: FAIL: no Runner tier line');
  // Phase 0's own lines.
  const phase0 = (from, to) => linesOf(changed(from, to))[0];
  const items = '- Prerequisites:\n  - P0.1 credential: the npm registry login, by name\n  - P0.2 goal: whether the command is called add\n';
  assert.equal(phase0(items, items.replace('- Prerequisites:', '- Prerequisites: none')), 'Phase 0: FAIL: Prerequisites: none with item lines below it');
  assert.equal(linesOf(changed(items, '- Prerequisites:\n').replace(', P0.1', '').replace(', P0.2', ''))[0], 'Phase 0: FAIL: Prerequisites: with no item line');
  assert.equal(phase0(items, items.replace('- Prerequisites:', '- Prerequisites: TBD')), 'Phase 0: FAIL: Prerequisites must be none, or empty with item lines');
  assert.equal(linesOf(changed(items, items.replace('P0.2 goal', 'P0.3 goal')).replace('P0.2', 'P0.3'))[0], 'Phase 0: FAIL: P0 item ids must run 1, 2, ... in order: found P0.3 where P0.2 was expected');
  assert.equal(phase0(items, ''), 'Phase 0: FAIL: no Prerequisites line');
  const categories = '- Approved choice categories: names and wording, file layout, test layout';
  assert.equal(phase0(categories, '- Approved choice categories:'), 'Phase 0: FAIL: Approved choice categories is empty');
  assert.equal(phase0(categories, '- Approved choice categories: names, , tests'), 'Phase 0: FAIL: Approved choice categories has an empty category');
  assert.equal(phase0(categories, '- Approved choice categories: none'), 'Phase 0: PASS');
  assert.equal(phase0(categories, ''), 'Phase 0: FAIL: no Approved choice categories line');
});

test('PUB P5: the checker splits HITL flags only at a "; " before goal:, credential: or qa: (amendment 2): a QA sign-off text that holds "; " passes, and an item of an unknown kind still fails', () => {
  const qa = '- HITL flags: qa: QA sign-off: run `node add.mjs 2 3` and see 5';
  const pass = ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: PASS'];
  for (const flags of [
    'qa: QA sign-off: run `node add.mjs 2 3`; see 5; then run `node add.mjs 2 x`',
    'goal: the name; we pick add; credential: the npm login; qa: QA sign-off: run it; see 5',
    'goal: a; b; qa: QA sign-off: run it',
  ]) {
    assert.deepEqual([flags, checkPlan(changed(qa, `- HITL flags: ${flags}`))], [flags, { lines: pass, pass: true }]);
  }
  for (const [flags, item] of [
    ['note: a; qa: QA sign-off: run it; see 5', 'note: a'],
    ['approval: deploy; qa: QA sign-off: run it', 'approval: deploy'],
  ]) {
    assert.deepEqual([flags, linesOf(changed(qa, `- HITL flags: ${flags}`))[2]],
      [flags, `Phase 2: FAIL: HITL flags item "${item}" is not goal:, credential: or qa: with its text`]);
  }
});

test('PUB P5: the checker fails missing, out-of-order and repeated phase headings, and a plan of one phase', () => {
  const noHeading = GOOD.replace(/^### Phase (\d+): /gm, '### Step $1: ');
  // C69: each ### Step heading is named, by its line, as a heading the add-on does not read as a phase's.
  const steps = noHeading.split('\n').flatMap((line, i) => (line.startsWith('### Step ') ? [`heading at line ${i + 1} is not read as a phase heading`] : []));
  assert.equal(steps.length, 3);
  assert.deepEqual(checkPlan(noHeading), { lines: [['Phase 0: FAIL: no "### Phase" heading', ...steps].join('; '), 'Plan: FAIL'], pass: false });
  const gap = changed('### Phase 2: The tests', '### Phase 3: The tests').replace('- Needs: phase 0, phase 1, P0.2', '- Needs: phase 0, P0.2');
  assert.deepEqual(linesOf(gap), ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 3: FAIL: expected Phase 2 before it', 'Plan: FAIL']);
  const again = changed('### Phase 2: The tests', '### Phase 1: The tests').replace('- Needs: phase 0, phase 1, P0.2', '- Needs: phase 0, P0.2');
  assert.deepEqual(linesOf(again), ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 1: FAIL: Phase 1 again; expected Phase 2 here', 'Plan: FAIL']);
  const one = GOOD.slice(0, GOOD.indexOf('### Phase 1'));
  assert.deepEqual(linesOf(one), ['Phase 0: FAIL: a plan needs a Phase 1', 'Plan: FAIL']);
});

// C69: the checker reads fences as the add-on does, and names each heading the add-on cannot read as a phase's.
test('PUB P13: the checker fails a fence left open and a phase heading it cannot read, naming each line', () => {
  const lineOf = (text, start) => text.split('\n').findIndex((line) => line.startsWith(start)) + 1;
  const open = changed('### Phase 2: The tests', '```\n### Phase 2: The tests');
  const opened = linesOf(open);
  assert.equal(opened.length, 3, 'the open fence hides Phase 2');
  assert.equal(opened[0], 'Phase 0: PASS');
  assert.ok(opened[1].startsWith(`Phase 1: FAIL: code fence left open at line ${lineOf(open, '```')}; `), opened[1]);
  assert.equal(opened[2], 'Plan: FAIL');
  const step = changed('### Phase 2: The tests', '```\nnode add.mjs 2 3\n```\n### Step 2: The tests');
  assert.deepEqual(linesOf(step), [
    'Phase 0: PASS',
    `Phase 1: FAIL: heading at line ${lineOf(step, '### Step 2')} is not read as a phase heading; no QA sign-off item`,
    'Plan: FAIL',
  ]);
  const form = changed('### Phase 2: The tests', '## Phase 2: The tests');
  assert.deepEqual(linesOf(form), [
    'Phase 0: PASS',
    `Phase 1: FAIL: phase heading at line ${lineOf(form, '## Phase 2')} is not in the form ### Phase <n>: <title>; no QA sign-off item`,
    'Plan: FAIL',
  ]);
  const sub = changed('### Phase 2: The tests', '```\n### Phase 9: x\n```\n#### Step 1\n### Phase 2: The tests');
  assert.deepEqual(linesOf(sub), ['Phase 0: PASS', 'Phase 1: PASS', 'Phase 2: PASS', 'Plan: PASS']);
});

test('PUB P5: the checker as a program prints its lines and exits 0 only on Plan: PASS; no file is exit 2', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ate-plan-check-'));
  try {
    const good = join(dir, 'TODO_ADD.md');
    const bad = join(dir, 'TODO_BAD.md');
    writeFileSync(good, GOOD);
    writeFileSync(bad, changed('- HITL flags: qa: QA sign-off: run `node add.mjs 2 3` and see 5', '- HITL flags: none'));
    const run = (...args) => spawnSync(process.execPath, [CHECKER, ...args], { encoding: 'utf8' });
    const passed = run(good);
    assert.deepEqual([passed.status, passed.stdout], [0, 'Phase 0: PASS\nPhase 1: PASS\nPhase 2: PASS\nPlan: PASS\n']);
    const failed = run(bad);
    assert.deepEqual([failed.status, failed.stdout], [1, 'Phase 0: PASS\nPhase 1: PASS\nPhase 2: FAIL: no QA sign-off item\nPlan: FAIL\n']);
    const none = run();
    assert.deepEqual([none.status, none.stdout], [2, '']);
    assert.match(none.stderr, /^usage: node check-plan\.mjs <TODO file>/);
    const missing = run(join(dir, 'TODO_NONE.md'));
    assert.deepEqual([missing.status, missing.stdout], [2, '']);
    assert.match(missing.stderr, /cannot read/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Phase 7 slice S7p (the S5c run's planner gap and validator 2's F2; docs/SPEC.md L-116): the planner runs Phase 0's
// commands before the critic, a plan's Constraints name their source, and the critic's brief checks both. The skill's
// words are read from the real file, as the ate-phase skill's are (host/agents.test.mjs).
const SKILL_TEXT = readFileSync(join(SKILL, 'SKILL.md'), 'utf8');
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};

test("PUB P7 S7p: the ate-plan skill runs Phase 0's commands before the critic, rewrites one its tool refuses, keeps an expected red, checks an install or a write by its usage text, and records each in PLANNING.md", () => {
  const draft = section(SKILL_TEXT, '## 4. Draft the plan', '## 5. The critic');
  for (const line of [
    "**Phase 0's commands run before the critic.**",
    "Run each command the plan writes into Phase 0's `Executable assertions:` line and each in its `Live behavioral probe:`, from the project root as it stands.",
    "One its tool refuses (a usage error, an unknown option, the tool's own refusal text) is rewritten until it runs.",
    'One that is red only because nothing is built yet is expected and stays.',
    "A command that would install, write or run the project's own code is not run before the operator approves the plan: check its form against its tool's own usage text instead",
    'Record each under Phase 0 commands in `PLANNING.md`: the command, how it was checked (run, or its usage text read), the exit code or what the usage text says, the expected result, and kept or fixed.',
  ]) assert.ok(draft.includes(line), line);
  // After the shape list: the commands are run on the drafted plan, before anything of §5.
  assert.ok(draft.indexOf("**Phase 0's commands run before the critic.**") > draft.indexOf('**Out of scope is the definition of done:**'), 'the rule follows the shape list');
  // A Phase 0 line changed after the critic's pass goes through the run and the record again (the S7p live run: a
  // probe item the critic proposed was added with no row).
  const critic = section(SKILL_TEXT, '## 5. The critic', '## 6. The checker');
  assert.ok(critic.includes("a change to Phase 0's `Executable assertions:` or `Live behavioral probe:` line runs its commands again, recorded as §4 says"), 'a changed Phase 0 line is run and recorded again');
  // The PLANNING template has the heading the record goes under, between the answers and the critic.
  const planning = readFileSync(join(SKILL, 'templates', 'PLANNING.md'), 'utf8');
  assert.deepEqual(planning.split('\n').filter((line) => line.startsWith('## ')),
    ['## Triage', '## Research', '## Questions and answers', '## Phase 0 commands', '## Critic', '## Checker', '## Plan page']);
  assert.ok(section(planning, '## Phase 0 commands', '## Critic').includes('kept or fixed'), 'the heading asks the verdict of each command');
});

test("PUB P7 S7p: a plan's Constraints name their source: the goal as typed, an operator's answer by its number or a project rule file by its path, and behaviour read in the project's code is a fact for a phase's notes, never a rule", () => {
  const shape = section(SKILL_TEXT, 'The shape of a plan:', '## 5. The critic');
  for (const line of [
    '- **Constraints name their source.**',
    "Each Constraint says where it comes from: the goal as typed, an operator's answer (its number), or a project rule file (its path).",
    "Behaviour you read in the project's code (a script's switch, a retry its code makes) is a fact for a phase's `Scope / Why` notes, never a rule of the plan.",
  ]) assert.ok(shape.includes(line), line);
  // The TODO template asks the source beside each rule, and the template, filled, still passes the checker: the
  // Constraints section is no field of the checker's.
  const constraints = section(TODO_TEMPLATE, '## Constraints', '## Out of scope');
  assert.ok(constraints.includes("(from: «the goal as typed; the operator's answer, by its number; or a project rule file, by its path»)"), 'the template asks the source');
  assert.equal(checkPlan(GOOD).pass, true);
});

test("PUB P7 S7p: the critic's brief lists a Phase 0 command that cannot run as written and a Constraint not traced to the goal, an answer or a rule file", () => {
  const critic = section(SKILL_TEXT, '## 5. The critic', '## 6. The checker');
  const rules = section(critic, 'it assumes the plan is wrong and tries to show where', 'it reads only');
  for (const line of [
    'a Phase 0 command that cannot run as written',
    'a Constraint not traced to the goal, an answer or a rule file',
  ]) assert.ok(rules.includes(line), line);
});

// Phase 7 slice S7p2 (the S7p live plan's notes; docs/SPEC.md L-116): what the builder or the checker must do about a
// behaviour read in the code is a rule, so it comes only from the goal, an answer or a rule file and sits under
// Constraints with its source; the critic's check of an untraced rule reaches a phase's notes; a finding whose fix
// would add such a rule is declined.
test("PUB P7 S7p2: a phase's notes say what the code does, as a fact, and what the builder or the checker must do about it comes only from the goal, an answer or a rule file and is written under Constraints with its source", () => {
  const shape = section(SKILL_TEXT, 'The shape of a plan:', '## 5. The critic');
  const bullet = shape.split('\n').find((line) => line.startsWith('- **Constraints name their source.**'));
  assert.ok(bullet, 'the Constraints bullet');
  const rule = "What the builder or the checker must do about it (a retry, a stop, a skipped commit, a step to take) comes only from the goal as typed, an operator's answer or a project rule file, and is written under Constraints with its source: a phase's notes say what the code does, never what to do about it.";
  assert.ok(bullet.includes(rule), rule);
  // In the same bullet, after the fact's sentence: the planner reads the fact and what it may do with it together.
  assert.ok(bullet.indexOf(rule) > bullet.indexOf("is a fact for a phase's `Scope / Why` notes, never a rule of the plan."), 'the rule follows the fact');
});

test("PUB P7 S7p2: the critic's check of a rule not traced to the goal, an answer or a rule file covers a phase's Scope / Why notes as well as the Constraints", () => {
  const critic = section(SKILL_TEXT, '## 5. The critic', '## 6. The checker');
  const rules = section(critic, 'it assumes the plan is wrong and tries to show where', 'it reads only');
  assert.ok(rules.includes("a Constraint not traced to the goal, an answer or a rule file, and the same of a rule in a phase's `Scope / Why` notes (a retry, a stop, a skipped commit, a step to take): the check covers every rule in the plan, wherever it is written;"), "the check reaches a phase's notes");
});

test("PUB P7 S7p2: a finding whose fix would add a rule not traced to the goal, an answer or a rule file is declined, whatever its severity, with that reason under Critic in PLANNING.md", () => {
  const critic = section(SKILL_TEXT, '## 5. The critic', '## 6. The checker');
  const response = section(critic, 'Address each blocker and major in the plan', 'Record every finding and your response under Critic');
  assert.ok(response.includes("A finding whose fix would add a rule not traced to the goal, an answer or a rule file, under Constraints or in a phase's notes, is declined whatever its severity, with that reason under Critic in `PLANNING.md`."), 'the decline and its reason');
});

test("PUB P15: L4-O1 the plan checker's tier names are the loop's shipped tiers: one set of five, in two files", () => {
  // Both lists are read as text: the checker does not export its list, and Node loads no hooks module.
  const namesIn = (file, pattern) => {
    const list = pattern.exec(readFileSync(file, 'utf8'));
    assert.ok(list, `${file} holds its list of tier names`);
    return [...list[1].matchAll(/'([^']+)'/g)].map((found) => found[1]).sort();
  };
  const checker = namesIn(CHECKER, /^const TIERS = \[([^\]]*)\];$/m);
  const loop = namesIn(fileURLToPath(new URL('../hooks/loop.ts', import.meta.url)), /^export const SHIPPED_TIERS = \[([^\]]*)\]$/m);
  assert.equal(checker.length, 5);
  assert.deepEqual(checker, loop);
});

test('PUB P21: A the plan check accepts Runner tier inline beside the five agent types, and still refuses any other value, its list naming inline', () => {
  const phase1 = (tier) => linesOf(changed(PHASE_1_PROBE, PHASE_1_PROBE.replace('ate:opus-high', tier)))[1];
  assert.equal(phase1('inline'), 'Phase 1: PASS');
  // Only the exact word: inline is no agent type, and no other spelling of it is a tier.
  for (const tier of ['Inline', 'inline-ish', 'ate:inline', 'inline, ate:opus-high', 'opus-high']) {
    assert.deepEqual([tier, phase1(tier)], [tier, 'Phase 1: FAIL: Runner tier must be one of ate:opus-max, ate:opus-xhigh, ate:opus-high, ate:sonnet-high, ate:sonnet-builder, inline']);
  }
  // The checker's list of agent types stays five (PUB P15: L4-O1); inline is its own name beside them.
  assert.match(readFileSync(CHECKER, 'utf8'), /^const INLINE_TIER = 'inline';$/m);
});

// Phase 17 slice B (DECISIONS 529, 537, 538, 541, 550 to 554, 569): the plan skill's words a test can hold. What only a
// model's turn shows (the rounds, the page drawn and published, the checkers run) is the live probe's steps 2 and 3.
const frontOf = (text) => Object.fromEntries(/^---\n([\s\S]*?)\n---\n/.exec(text)[1].split('\n').map((line) => [line.slice(0, line.indexOf(':')), line.slice(line.indexOf(':') + 1).trim()]));

test('PUB P17: B the plan skill is started by plain words too: its front matter has no disable-model-invocation, and its description says when to use it', () => {
  const front = frontOf(SKILL_TEXT);
  assert.deepEqual(Object.keys(front).sort(), ['argument-hint', 'description', 'name']);
  assert.equal(front.name, 'ate-plan');
  assert.ok(front.description.includes('Use on /ate plan, or when the operator asks to plan'), front.description);
});

test('PUB P17: B the plan skill reads first, says back what it understood, then talks in rounds with free chat between them, and asks the deadline, the hours to be reached in, the choice categories and the QA look', () => {
  const read = section(SKILL_TEXT, '## 1. Read first', '## 2. Say back what you understood');
  assert.ok(read.includes('Read before you ask'), 'read first');
  const back = section(SKILL_TEXT, '## 2. Say back what you understood', '## 3. The talk, in rounds');
  assert.ok(back.includes('never ask the operator to fill in fields or a form'), 'no fields');
  const talk = section(SKILL_TEXT, '## 3. The talk, in rounds', '## 4. Draft the plan');
  for (const line of [
    '**A round is one question.**', '**Free chat is welcome between rounds.**', 'never record an option the operator did not give',
    '**The final deadline**', 'never propose a comfortable date of your own', '**When the operator wants to be reached**',
    "Set ATE's office hours from the answer with ATE's settings tool", "before ATE's quiet timer runs out", '**What the operator will try at the final QA sign-off.**',
  ]) assert.ok(talk.includes(line), line);
});

test('PUB P17: B the plan skill tracks two dates only and sets no count to reach: no phase gets a date, and no number is a quota', () => {
  const shape = section(SKILL_TEXT, 'The shape of a plan:', '## 5. The critic');
  for (const line of ['- **Two dates only.**', 'never padded to feel safe and never a date', 'as soon as possible before the final deadline']) assert.ok(shape.includes(line), line);
  assert.ok(SKILL_TEXT.includes('No rule here sets a count to reach'), 'the guardrails line');
  // The old counts are gone (DECISIONS 554): phases per size, researchers per message, critic passes per size.
  for (const old of ['two or three phases', 'at most four', 'at most three', 'a small plan gets one']) assert.ok(!SKILL_TEXT.includes(old), old);
});

// Rebased for Phase 17 fix turn T4 (DECISIONS 773 (3)): the host's refusal is never retried; ATE's is followed, as
// host/rounds.test.mjs holds.
test("PUB P17: B the plan skill draws the page from ATE's template, publishes it with the Artifact tool or as the file alone, decided then, a publish the host refused never retried, keeps one link, and sends four checkers before the operator sees it", () => {
  const page = section(SKILL_TEXT, '## 7. The plan page', '## 8. The four checkers');
  for (const line of [
    '${CLAUDE_SKILL_DIR}/../../page/LOOK.md', '${CLAUDE_SKILL_DIR}/../../page/plan.html', 'todo-ops/<NAME>/plan.html',
    '**Publish it, deciding at that moment.**', 'deferred tools included, for the Artifact tool', 'never retry a publish the host refused',
    '**One link the whole way.**', '`Plan page:` line of `todo-ops/<NAME>/RESUME.md`', '**Keep it in git.**',
  ]) assert.ok(page.includes(line), line);
  const checkers = section(SKILL_TEXT, '## 8. The four checkers', '## 9. Show it, then refine');
  // Rebased for Phase 17 fix turn Q (DECISIONS 748 (D) (1)): §8's render once more is now its last look at the fixed file.
  for (const line of ['**The facts against the plan**', '**The facts against the design answers**', '**The pictures** in light, in dark and at phone width', 'says first that it could not render', '**A read as the operator**', 'one more look at the fixed file']) {
    assert.ok(checkers.includes(line), line);
  }
  assert.ok(readFileSync(join(SKILL, 'templates', 'RESUME.md'), 'utf8').includes('Plan page: `todo-ops/«NAME»/plan.html`'), "the RESUME template's page line");
});

test("PUB P17: B on the operator's yes to the page, the plan skill hands on to ate-refine-plan, and never starts the run", () => {
  const end = SKILL_TEXT.slice(SKILL_TEXT.indexOf('## 9. Show it, then refine'));
  assert.ok(end.includes("**On the operator's yes, refine starts at once:** invoke the `ate-refine-plan` skill in the same turn."), 'the hand-on');
  assert.ok(end.includes('The run starts only on the operator\'s own words after that, never from this skill.'), 'no run');
  assert.ok(!SKILL_TEXT.includes('to approve the plan and start it'), "the old hand-off line is gone");
});
