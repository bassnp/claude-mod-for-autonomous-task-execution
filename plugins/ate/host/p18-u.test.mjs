// Phase 18, fix turn U (validator 107's findings 1 to 3): the skills' words a model reads, files the kit cannot read, so
// the sentences a planted bug can change are held here.
// Run with: node --test host/p18-u.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The phase skill's run's-life branches, the hold among them, moved to RUN_LIFE.md beside it (Phase 22, L3-2).
const skill = (name) => fileURLToPath(new URL(`../skills/${name}/${name === 'ate-phase' ? 'RUN_LIFE' : 'SKILL'}.md`, import.meta.url));
const textOf = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
const lineOf = (name, head) => textOf(skill(name)).split('\n').find((line) => line.includes(head)) ?? '';

test("PUB P18: u the phase skill's hold calls ATE's tool's resume with the operator's words where they ask in chat to complete the run as it stands", () => {
  assert.ok(lineOf('ate-phase', '**The hold.**').includes("Where the operator asks in chat to complete the run as it stands, call ATE's tool's `resume` with their words at once, in that turn; never ask them to type `resume`."));
});

test("PUB P18: u the setup skill's judging makes a line that does one of the four a row wherever it stands, the root rule files included", () => {
  const text = textOf(skill('ate-setup'));
  const judge = text.slice(text.indexOf('## 2.'), text.indexOf('## 3.'));
  assert.ok(judge.includes('A line that does one of these four is a row wherever it stands, the root `CLAUDE.md` and `AGENTS.md` included, though the project wrote it: setup\'s commit is taken back whole by `/ate setup undo`, so such a row is never held back for the operator\'s say-so.'));
  assert.ok(judge.includes('is about text that fights none of the four'));
});

test("PUB P18: u the plan skill's publish names the Claude Artifacts server's publish beside the Artifact tool", () => {
  assert.ok(lineOf('ate-plan', '**Publish it, deciding at that moment.**').includes("Where that tool is not there, the Claude Artifacts server's publish (`publish_files`, its `files` naming the page by its absolute `path`) stands for it, here and below."));
});
