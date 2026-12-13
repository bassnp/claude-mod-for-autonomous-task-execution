// Phase 17 slice F, §7 (DECISIONS 666, 710 (D)): the typed `/ate arm` is gone for the operator and the session; the kit
// alone arms by typing, through `kitArm`, an option the manifest never declares. The manifest's settings stay `yolo`
// alone, so no setting the operator sees turns the old command back on.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const MANIFEST = JSON.parse(readFileSync(fileURLToPath(new URL('../.claude-plugin/plugin.json', import.meta.url)), 'utf8'));

test("PUB P17: F the kit's arm option: the manifest's userConfig declares yolo alone", () => {
  assert.deepEqual(Object.keys(MANIFEST.userConfig ?? {}), ['yolo']);
});
