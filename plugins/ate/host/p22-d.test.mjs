// Phase 22 slice D (research/carried-items.md row 28, with L1-4): one wording of the `gates` notification level, true to
// its rule (an approval, a new question's pop-up and a halt the run reached on its own go; a pause asked for stays
// quiet), in the setting's hover help (hooks/config.ts) and ATE's tool's description (hooks/register.tsx).
// Run with: node --test host/p22-d.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const textOf = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const GATES = "only an approval, a new question's pop-up and a halt the run reached on its own; a pause asked for stays quiet";

test("P22 28: the hover help's words for gates in config.ts and ATE's tool's description hold the same phrase", () => {
  const help = textOf('../hooks/config.ts').split('\n').find((line) => line.startsWith('  notify: "Notifications: '));
  assert.ok(help !== undefined && help.includes(`\\"gates\\" (${GATES})`), `config.ts's notify help: ${help}`);
  const tool = textOf('../hooks/register.tsx').split('\n').find((line) => line.includes("notify (which of ATE's own notices reach the operator: "));
  assert.ok(tool !== undefined && tool.includes(`gates (${GATES})`), `the tool's description: ${tool}`);
});
