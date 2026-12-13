// Phase 18, fix turn V (validator 108's finding 1): the setup skill's words on the rows call, which the kit cannot read.
// Run with: node --test host/p18-v.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FILE = fileURLToPath(new URL('../skills/ate-setup/SKILL.md', import.meta.url));
const skillText = () => (existsSync(FILE) ? readFileSync(FILE, 'utf8') : '');
const callSection = (text) => {
  const start = text.indexOf('## 3.');
  const end = text.indexOf('## 4.', start + 1);
  assert.ok(start >= 0 && end > start, '"## 3." comes before "## 4."');
  return text.slice(start, end);
};

test("PUB P18: v the setup skill makes one more rows call, at once, only where ATE's answer refused a row, with every row again, and never a third", () => {
  const call = callSection(skillText());
  assert.ok(call.includes("Where ATE refuses a row, it takes nothing from that call and its answer names each refused row's fault: call the tool once more, at once, with every row again, each fault fixed or its row left out. " +
    'ATE takes that second call as it stands, a row it refuses stays out of the changes, and a third call is refused.'), 'the second call');
  assert.ok(!call.includes('never call the tool a second time'), 'no one-call rule');
});
