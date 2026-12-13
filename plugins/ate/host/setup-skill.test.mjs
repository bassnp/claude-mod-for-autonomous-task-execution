// The setup skill's text (design note 3, section K; docs/SPEC.md L-152): a file the kit cannot read, so its front matter
// and the sentences a planted bug can cut are held here, as host/plan.test.mjs holds the plan skill's.
// Run with: node --test host/setup-skill.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../skills/ate-setup/SKILL.md', import.meta.url));
// Read inside each test, so a missing file fails each test on its own assertion.
const skillText = () => (existsSync(FILE) ? readFileSync(FILE, 'utf8') : '');
// The front matter: each `key: value` line between the two `---` lines, a quoted value unquoted; and the body after it.
const FRONT = /^---\n([\s\S]*?)\n---\n/;
function frontOf(text) {
  const match = FRONT.exec(text);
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
const bodyOf = (text) => text.slice((FRONT.exec(text) ?? [''])[0].length);
const section = (text, from, to) => {
  const start = text.indexOf(from);
  const end = text.indexOf(to, start + 1);
  assert.ok(start >= 0 && end > start, `"${from}" comes before "${to}"`);
  return text.slice(start, end);
};

// DECISIONS 569: the model may start the skill, so plain words start setup.
test("PUB P7 S7d: the ate-setup skill file is open to the model, named ate-setup, takes the scan's id as its argument, and is UTF-8 with LF line ends and no byte-order mark", () => {
  assert.ok(existsSync(FILE), 'skills/ate-setup/SKILL.md is there');
  const bytes = readFileSync(FILE);
  assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'no byte-order mark');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  assert.ok(!text.includes('\r'), 'LF line ends only');
  const front = frontOf(text);
  assert.deepEqual(Object.keys(front).sort(), ['argument-hint', 'description', 'name']);
  assert.equal(front.name, 'ate-setup');
  assert.ok(/^\[.*scan.*id.*\]$/.test(front['argument-hint']), `the argument hint names the scan's id: ${front['argument-hint']}`);
  assert.ok(typeof front.description === 'string' && front.description.length > 0, 'a description');
  assert.ok(/^description: "/m.test(FRONT.exec(text)[1]), 'the description is quoted');
  // The body opens on its heading, then the id line, then the empty-line rule and the ground rules.
  const paragraphs = bodyOf(text).trim().split(/\n\n+/);
  assert.ok(paragraphs[0].startsWith('# '), 'the body opens on its heading');
  assert.ok(paragraphs[1].includes('$ARGUMENTS'), 'the id ATE sent comes right after the heading');
  assert.ok(paragraphs[2].startsWith('If that line is empty'), 'an empty line ends the turn');
  assert.ok(paragraphs[3].startsWith('Ground rules.'), 'the ground rules follow');
});

test('PUB P7 S7d: the skill says ATE checks every row and takes every hash itself, and that it only proposes', () => {
  const ground = section(bodyOf(skillText()), 'Ground rules.', '## 1.');
  assert.ok(ground.includes('ATE checks every row and takes every hash itself; you propose rows and nothing more.'), 'the hashes are ATE\'s');
});

test('PUB P7 S7d: the skill writes nothing, runs nothing, and reads the draft and the candidates with the Read tool only', () => {
  const ground = section(bodyOf(skillText()), 'Ground rules.', '## 1.');
  assert.ok(ground.includes('You write nothing, run nothing, Read only: the draft and each candidate it lists go through the Read tool, and no shell command runs.'), 'Read only');
});

test('PUB P7 S7d: the skill calls the rows tool once with every row, even none', () => {
  const call = section(bodyOf(skillText()), '## 3.', '## 4.');
  assert.ok(call.includes("Then call the tool once with every row, even none: `mcp__ate__ate_setup_rows` with `draft` the scan's id and `rows` every row you propose, an empty list where you propose none."), 'one call, every row');
});

// Phase 18 fix turn V (validator 108's finding 1): a first call with a refused row takes nothing; the second is taken as it stands.
test('PUB P7 S7d: a refused row of the call ATE takes stays out of the changes, and the skill never makes a third call', () => {
  const call = section(bodyOf(skillText()), '## 3.', '## 4.');
  assert.ok(call.includes('ATE takes that second call as it stands, a row it refuses stays out of the changes, and a third call is refused.'), 'the call taken');
});

test("PUB P7 S7d: the skill never opens setup's backup", () => {
  const read = section(bodyOf(skillText()), '## 1.', '## 2.');
  assert.ok(read.includes("You never open setup's backup, `.pre-ate-archive/`: it is locked, and no path in it is a candidate."), 'the backup stays shut');
});

// DECISIONS 532, 727 (B) (1): the skill ends on one line; ATE's own line after it names the undo (host/setup-plan.test.mjs).
test("PUB P7 S7d: the changes are ATE's, the skill never makes or retypes them, and it ends the turn with one line and no banner", () => {
  const body = bodyOf(skillText());
  assert.ok(body.includes('## 4.'), 'the last section');
  const end = body.slice(body.indexOf('## 4.'));
  assert.ok(end.includes("After the answer, the changes are ATE's: never make or retype them, and end your turn with one line."), 'never made or retyped');
  assert.ok(end.includes('no banner'), 'no banner at the end');
});
