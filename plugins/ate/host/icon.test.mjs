// Phase 22, slice E (research/carried-items.md row C1): the plugin's icon has an alpha channel, and its four corners are
// transparent, so it sits on any background with no white square around it. Read with node's own zlib, no dependency.
// Run with: node --test host/icon.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ICON = fileURLToPath(new URL('../.claude-plugin/icon.png', import.meta.url));

// The PNG's header and its pixels, unfiltered: 8-bit depth only (the icon's), any colour type.
function decoded(bytes) {
  let at = 8;
  let header = null;
  const data = [];
  while (at < bytes.length) {
    const length = bytes.readUInt32BE(at);
    const type = bytes.toString('latin1', at + 4, at + 8);
    const body = bytes.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') header = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], colour: body[9] };
    if (type === 'IDAT') data.push(body);
    at += 12 + length;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[header.colour];
  const step = channels * (header.depth / 8);
  const stride = header.width * step;
  const raw = inflateSync(Buffer.concat(data));
  const out = Buffer.alloc(stride * header.height);
  for (let y = 0; y < header.height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x];
      const left = x >= step ? out[y * stride + x - step] : 0;
      const up = y > 0 ? out[(y - 1) * stride + x] : 0;
      const corner = x >= step && y > 0 ? out[(y - 1) * stride + x - step] : 0;
      const p = left + up - corner;
      const [pa, pb, pc] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
      const paeth = pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
      const add = [0, left, up, (left + up) >> 1, paeth][filter];
      out[y * stride + x] = (value + add) & 0xff;
    }
  }
  return { ...header, step, pixel: (x, y) => [...out.subarray(y * stride + x * step, y * stride + x * step + step)] };
}

test('PUB P22 C1: the icon has an alpha channel (colour type 6 or 4), and its four corner pixels are transparent (alpha 0)', () => {
  const icon = decoded(readFileSync(ICON));
  assert.ok([4, 6].includes(icon.colour), `the icon's colour type is ${icon.colour}, which has no alpha`);
  const corners = [[0, 0], [icon.width - 1, 0], [0, icon.height - 1], [icon.width - 1, icon.height - 1]];
  assert.deepEqual(corners.map(([x, y]) => icon.pixel(x, y).at(-1)), [0, 0, 0, 0]);
});
