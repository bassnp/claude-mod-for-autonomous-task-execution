// The add-on's agent team and its rulebook, as files (docs/SPEC.md L-114). A kit test reads no file of the
// real disk (a test file there may import only its own code files and "claude-code"), and `claude plugin validate`
// does not check an agent's `model` or `effort`, so this suite reads the files themselves.
// Run with: node --test host/agents.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ADDON = fileURLToPath(new URL('..', import.meta.url));
const AGENTS = `${ADDON}agents`;

// The front matter of an agent file: each `key: value` line between the two `---` lines, a quoted value unquoted.
function frontOf(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(match, 'the file opens with front matter');
  const fields = {};
  for (const line of match[1].split('\n')) {
    const at = line.indexOf(': ');
    assert.ok(at > 0, `a front-matter line is "key: value": ${line}`);
    const value = line.slice(at + 2);
    fields[line.slice(0, at)] = value.startsWith('"') ? JSON.parse(value) : value;
  }
  return fields;
}

test("PUB P4: the agent team is exactly five files, each name its file's, each model and effort as declared, the researcher's tools exactly the five", () => {
  const names = readdirSync(AGENTS).sort();
  // Phase 25 slice D: the fifth, the builder on Sonnet.
  assert.deepEqual(names, ['opus-high.md', 'opus-max.md', 'opus-xhigh.md', 'sonnet-builder.md', 'sonnet-high.md']);
  const declared = {
    'opus-max': ['opus', 'max'], 'opus-xhigh': ['opus', 'xhigh'], 'opus-high': ['opus', 'high'], 'sonnet-high': ['sonnet', 'high'], 'sonnet-builder': ['sonnet', 'high'],
  };
  for (const file of names) {
    const text = readFileSync(`${AGENTS}/${file}`, 'utf8');
    assert.ok(!text.includes('\r'), `${file} has LF line ends only`);
    const front = frontOf(text);
    const stem = file.replace(/\.md$/, '');
    assert.equal(front.name, stem, `${file}: name`);
    assert.deepEqual([front.model, front.effort], declared[stem], `${file}: model and effort`);
    assert.ok(typeof front.description === 'string' && front.description.length > 0, `${file}: a description`);
    const allowed = stem === 'sonnet-high' ? ['name', 'description', 'model', 'effort', 'tools'] : ['name', 'description', 'model', 'effort'];
    assert.deepEqual(Object.keys(front).sort(), allowed.sort(), `${file}: its fields`);
  }
  const researcher = frontOf(readFileSync(`${AGENTS}/sonnet-high.md`, 'utf8'));
  assert.deepEqual(researcher.tools.split(',').map(tool => tool.trim()), ['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch']);
});

// Settings' fixed rows (DECISIONS 2026-10-28): `ROLES` in hooks/dash.ts, read as text, each row its agent file's model and
// effort, so an edit to an agent file fails here until Settings follows, and an edit to `ROLES` until the file follows.
test("PUB P10 S10ab-2 agent files: Settings' nine fixed rows, dash.ts's ROLES, are their agent files' model and effort, opus-max.md for all three of its rows", () => {
  const dash = readFileSync(`${ADDON}hooks/dash.ts`, 'utf8');
  const literal = /^const ROLES: \[string, string, string\]\[\] = \[\n([\s\S]*?)\n\]$/m.exec(dash);
  assert.ok(literal, "dash.ts holds the literal `const ROLES: [string, string, string][] = [` … `]`");
  const rows = [...literal[1].matchAll(/\['([^']*)', '([^']*)', '([^']*)'\]/g)].map(row => row.slice(1));
  // Phase 17 slice N (DECISIONS 732 (B) (6), 727 (B) (3)): the plan's critic and refine's attacker each have a row for a
  // small plan (opus-high) and one for a large plan (opus-max); Phase 25 slice F1 adds the Sonnet builder's row after the
  // three Opus builders (sonnet-builder.md), so the fixed rows are nine.
  assert.equal(rows.length, 9, `ROLES holds exactly nine rows of ['name', 'model', 'effort']: ${JSON.stringify(rows)}`);
  const files = {
    Builder: 'opus-high', 'Builder for design work': 'opus-xhigh', 'Builder for the hardest work': 'opus-max',
    'Sonnet builder, only if asked': 'sonnet-builder',
    'Plan critic, small plan': 'opus-high', 'Plan critic, large plan': 'opus-max', 'Refine attacker, small plan': 'opus-high', 'Refine attacker, large plan': 'opus-max',
    Researcher: 'sonnet-high',
  };
  assert.deepEqual(rows.map(([name]) => name), Object.keys(files), "ROLES names the nine fixed rows in Settings' order");
  for (const [name, model, effort] of rows) {
    const front = frontOf(readFileSync(`${AGENTS}/${files[name]}.md`, 'utf8'));
    assert.deepEqual([model, effort], [front.model, front.effort], `${name}: ${files[name]}.md's model and effort`);
  }
});

test('PUB P4: the rulebook file opens on its title line and is UTF-8 with LF line ends and no byte-order mark, so the text the engine reads is its bytes', () => {
  const bytes = readFileSync(`${ADDON}rulebook/RULEBOOK.md`);
  assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert.equal(Buffer.compare(Buffer.from(text, 'utf8'), bytes), 0);
  assert.equal(text.split('\n')[0], 'Autonomous Task Execution rulebook v1.0');
  assert.ok(!text.includes('\r'));
});

// The phase skill (design note 2, section 7; SPEC L-140): a file the kit cannot read, so its front matter is held here.
test("PUB P6: the ate-phase skill file is hidden from the model and takes ATE's kick line as its argument", () => {
  const text = readFileSync(`${ADDON}skills/ate-phase/SKILL.md`, 'utf8');
  assert.ok(!text.includes('\r'), 'LF line ends only');
  const front = frontOf(text);
  assert.deepEqual(Object.keys(front).sort(), ['argument-hint', 'description', 'disable-model-invocation', 'name']);
  assert.equal(front.name, 'ate-phase');
  assert.equal(front['disable-model-invocation'], 'true');
  assert.equal(front['argument-hint'], "[ATE's kick line: its cause, then Phase <n> of TODO_<NAME>.md, attempt <k> of 5: <heading>]");
  assert.ok(typeof front.description === 'string' && front.description.length > 0, 'a description');
  // The body prints the line first, and ends the phase on the claim in the add-on's own words.
  const paragraphs = text.slice(/^---\n[\s\S]*?\n---\n/.exec(text)[0].length).trim().split(/\n\n+/);
  assert.ok(paragraphs[0].startsWith('# '), 'the body opens on its heading');
  assert.ok(paragraphs[1].includes('$ARGUMENTS'), 'the line ATE sent comes right after the heading');
  assert.ok(text.includes("ATE's checker decides it"), "a 🟡 is the claim ATE's checker decides");
});

// Slice S5a (the S4c2 run's defects): the dispatch is the first act and the main session builds nothing itself; the red
// record is asked of a phase that changes the project's code or tests, and `not applicable` of one that changes only its
// own records.
test("PUB P6 S5a: the ate-phase skill makes the dispatch the first act after reading, names the exact Agent call, and keeps the phase's code and tests from the main session", () => {
  const text = readFileSync(`${ADDON}skills/ate-phase/SKILL.md`, 'utf8');
  const dispatch = text.slice(text.indexOf('## 2. Dispatch the work'), text.indexOf('## 3. Red first, then green'));
  for (const line of [
    'The dispatch is your first act after reading, however small the phase looks.',
    "You never write the phase's code or tests yourself: two commands and one file are still the builder's.",
    // Phase 25 slice F2: the Sonnet builder joins the list, and the call names the builder, the kick line's winning.
    "The builder is the agent the block's `Runner tier` line names: `ate:opus-high`, `ate:opus-xhigh`, `ate:opus-max`, or `ate:sonnet-builder`",
    "the Agent tool with `subagent_type` set to that builder's type as written",
    "ATE notes each Agent call of yours and tells its checker whether this attempt's work went through the builder.",
    'One builder at a time, and you control it',
  ]) assert.ok(dispatch.includes(line), line);
  // First the act, then who the builder is, then the call: the rule is not read as a choice by the phase's size.
  assert.ok(dispatch.indexOf('first act') < dispatch.indexOf('The builder is the agent'), 'the dispatch rule comes first');
});

test("PUB P6 S5a: the ate-phase skill asks the red record of a phase that changes the project's code or tests, and `red: not applicable, nothing built` of one that changes only its own records", () => {
  const text = readFileSync(`${ADDON}skills/ate-phase/SKILL.md`, 'utf8');
  const red = text.slice(text.indexOf('## 3. Red first, then green'), text.indexOf('## 4. End the turn'));
  for (const line of [
    "The red record is required of every phase whose work changes the project's code or tests.",
    "A phase whose attempt changes only its own records (its evidence, handoff and decisions: a phase of prerequisites, say) builds nothing to fail first: its evidence says `red: not applicable, nothing built`, and ATE's checker does not fail it for that.",
  ]) assert.ok(red.includes(line), line);
});
