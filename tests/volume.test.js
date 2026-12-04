'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createMemoryBackend } = require('../app/volume/system-volume.js');
const { createVolumeController } = require('../app/volume/controller.js');

const fast = { rampMs: 30, stepMs: 10, sleep: () => Promise.resolve() };

test('init guarda o volume original sem mexer no Windows', async () => {
  const b = createMemoryBackend({ level: 0.3, muted: false });
  const v = createVolumeController(b, fast);
  const s = await v.init();
  assert.deepEqual(s.original, { level: 0.3, muted: false });
  assert.equal(s.percent, 30);
  assert.equal(b.log.length, 0);
});

test('apply leva o Windows ao inteiro pedido em rampa', async () => {
  const b = createMemoryBackend({ level: 0.3, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  await v.apply(67, false);
  const sets = b.log.filter((e) => e[0] === 'set').map((e) => e[1]);
  assert.ok(sets.length >= 3, 'mais de um passo: é rampa, não salto');
  assert.ok(sets.every((x, i) => i === 0 || x >= sets[i - 1]), 'sobe sem voltar');
  assert.equal((await b.get()).level, 0.67);
});

test('apply recusa volume fora de 0..100 ou não inteiro sem tocar no Windows', async () => {
  const b = createMemoryBackend({ level: 0.5, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  for (const p of [-1, 101, 50.5, '50', null, NaN]) await assert.rejects(v.apply(p, false), RangeError);
  await assert.rejects(v.apply(50, 'sim'), TypeError);
  assert.equal(b.log.length, 0);
});

test('mudo usa o mudo do Windows e preserva o nível', async () => {
  const b = createMemoryBackend({ level: 0.4, muted: false });
  const v = createVolumeController(b, fast);
  await v.init();
  await v.apply(40, true);
  assert.deepEqual(await b.get(), { level: 0.4, muted: true });
  await v.apply(40, false);
  assert.deepEqual(await b.get(), { level: 0.4, muted: false });
});

test('restore devolve o volume e o mudo originais', async () => {
  const b = createMemoryBackend({ level: 0.25, muted: true });
  const v = createVolumeController(b, fast);
  await v.init();
  await v.apply(90, false);
  await v.restore();
  assert.deepEqual(await b.get(), { level: 0.25, muted: true });
});

test('o backend recusa nível fora de 0..1 antes de chegar ao Windows', async () => {
  const b = createMemoryBackend();
  for (const x of [-0.01, 1.01, NaN, Infinity, '1']) await assert.rejects(b.set(x), RangeError);
});
