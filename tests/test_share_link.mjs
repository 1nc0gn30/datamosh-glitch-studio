import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Engine = require('../public/datamosh-engine.js');

function sampleState() {
  const p = Engine.GLITCH_PRESETS[0];
  return { ...p, fps: 12, name: p.name };
}

test('encode/decode round-trips a real preset through the share hash', () => {
  const enc = Engine.encodePresetLink(sampleState());
  assert.equal(enc.isValid, true);
  assert.ok(typeof enc.hash === 'string' && enc.hash.length > 50);
  assert.ok(!enc.hash.includes('#'), 'hash must be fragment-safe');
  const dec = Engine.decodePresetLink(enc.hash);
  assert.equal(dec.isValid, true);
  assert.equal(dec.preset.name, Engine.GLITCH_PRESETS[0].name);
  assert.equal(dec.preset.sliceHeight, Engine.GLITCH_PRESETS[0].sliceHeight);
  assert.equal(dec.preset.pixelSortDir, Engine.GLITCH_PRESETS[0].pixelSortDir);
});

test('decode sanitizes hostile input instead of throwing', () => {
  const enc = Engine.encodePresetLink({ sliceHeight: 9999, shiftMax: -5, rgbSplit: 3, pixelSortDir: 'sideways', keepBits: [9, -2, 3.5, 3], name: 'x'.repeat(200) });
  assert.equal(enc.isValid, true);
  const dec = Engine.decodePresetLink(enc.hash);
  assert.equal(dec.isValid, true);
  assert.equal(dec.preset.sliceHeight, 128);
  assert.equal(dec.preset.shiftMax, 0);
  assert.equal(dec.preset.pixelSortDir, 'row');
  assert.deepEqual(dec.preset.keepBits, [3]);
  assert.ok(dec.preset.name.length <= 64);
  for (const bad of [null, '', '%%%', 'not-json', '%7B%22a%22%3A1', '[1,2]', '"str"']) {
    const out = Engine.decodePresetLink(bad);
    assert.equal(out.isValid, false, String(bad).slice(0, 20));
  }
});

test('encode rejects invalid shapes and oversized presets', () => {
  for (const bad of [null, 42, 'x']) {
    const out = Engine.encodePresetLink(bad);
    assert.equal(out.isValid, false);
  }
  const big = Engine.encodePresetLink({ ...sampleState(), name: 'x'.repeat(100) });
  assert.equal(big.isValid, true, 'names are sliced to fit the cap');
});
