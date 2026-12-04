'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createMemoryBackend } = require('../app/volume/system-volume.js');
const { createVolumeController } = require('../app/volume/controller.js');

const fast = { rampMs: 30, stepMs: 10, sleep: () => Promise.resolve() };

test('init guarda o volume original e ele vira a 1ª marcha', async () => {
  const b = createMemoryBackend({ level: 0.3, muted: false });
  const v = createVolumeController(b, fast);
  const s = await v.init();
  assert.equal(s.base, 0.3);
  assert.deepEqual(s.levels, [0.3, 0.44, 0.58, 0.72, 0.86, 1]);
  assert.equal(b.log.length, 0, 'init não mexe no volume');
});

test('setGear sobe em rampa até o nível da marcha', async () => {
  const b = createMemoryBackend({ level: 0.3, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  await v.setGear(6);
  const sets = b.log.filter((e) => e[0] === 'set').map((e) => e[1]);
  assert.ok(sets.length >= 3, 'mais de um passo: é rampa, não salto');
  assert.ok(sets.every((x, i) => i === 0 || x >= sets[i - 1]), 'sobe sem voltar');
  assert.equal(sets.at(-1), 1);
  assert.equal((await b.get()).level, 1);
});

test('setGear recusa marcha inválida sem tocar no volume', async () => {
  const b = createMemoryBackend({ level: 0.5, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  for (const g of [0, 7, 1.5, '6', null, -1]) await assert.rejects(v.setGear(g), RangeError);
  assert.equal(b.log.length, 0);
});

test('restore devolve o volume e o mudo originais', async () => {
  const b = createMemoryBackend({ level: 0.25, muted: true });
  const v = createVolumeController(b, fast);
  await v.init();
  await v.setGear(4);
  assert.equal((await b.get()).muted, false, 'subir a marcha tira do mudo');
  await v.restore();
  const s = await b.get();
  assert.equal(s.level, 0.25);
  assert.equal(s.muted, true);
});

test('setBase só aceita 5%..100% e recomeça na 1ª marcha', async () => {
  const b = createMemoryBackend({ level: 1, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  for (const x of [0, 0.01, 1.2, NaN, '0.3']) await assert.rejects(v.setBase(x), RangeError);
  const s = await v.setBase(0.3);
  assert.equal(s.gear, 1);
  assert.deepEqual(s.levels, [0.3, 0.44, 0.58, 0.72, 0.86, 1]);
  assert.equal((await b.get()).level, 0.3);
});

test('o backend recusa nível fora de 0..1 antes de chegar ao Windows', async () => {
  const b = createMemoryBackend();
  for (const x of [-0.01, 1.01, NaN, Infinity, '1']) await assert.rejects(b.set(x), RangeError);
});
