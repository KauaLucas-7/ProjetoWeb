'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const DB = require('../app/renderer/js/core.js');

const dt = 1 / 60;

function drive(seconds, inputFn, car = DB.createCar({ x: 600, y: 360, heading: 0 }), score = DB.createScore()) {
  let drifted = 0;
  for (let i = 0; i < seconds * 60; i++) {
    DB.stepCar(car, inputFn(i * dt, car), dt);
    if (DB.isDrifting(car)) drifted += dt;
    DB.stepScore(score, car, dt, false);
  }
  return { car, score, drifted };
}

test('marchas vão do volume inicial até 100% em passos iguais', () => {
  assert.deepEqual(DB.gearLevels(0.3), [0.3, 0.44, 0.58, 0.72, 0.86, 1]);
  assert.deepEqual(DB.gearLevels(1), [1, 1, 1, 1, 1, 1]);
  assert.equal(DB.gearLevel(1, 0.55), 0.55);
  assert.equal(DB.gearLevel(6, 0), 1);
});

test('gearLevel recusa marcha ou base fora da faixa', () => {
  for (const g of [0, 7, 2.5, '3', NaN, null]) assert.throws(() => DB.gearLevel(g, 0.5), RangeError);
  for (const b of [-0.1, 1.1, NaN, '0.5']) assert.throws(() => DB.gearLevel(2, b), RangeError);
});

test('custo das marchas: 1000 × n pontos por marcha, 15000 até a 6ª', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(DB.pointsToReach), [0, 1000, 3000, 6000, 10000, 15000]);
  assert.equal(DB.gearForPoints(999), 1);
  assert.equal(DB.gearForPoints(1000), 2);
  assert.equal(DB.gearForPoints(14999), 5);
  assert.equal(DB.gearForPoints(1e9), 6);
});

test('drift só conta acima de 15° e 40% da velocidade máxima', () => {
  const max = DB.CONFIG.car.maxSpeed;
  const car = DB.createCar({ x: 0, y: 0, heading: 0 });
  const set = (deg, ratio) => { car.driftAngle = (deg * Math.PI) / 180; car.speed = max * ratio; };
  set(14.9, 0.9); assert.equal(DB.isDrifting(car), false);
  set(30, 0.39); assert.equal(DB.isDrifting(car), false);
  set(15.1, 0.41); assert.equal(DB.isDrifting(car), true);
});

test('curva normal sem freio de mão não vira drift', () => {
  const r = drive(5, (t) => ({ throttle: 1, steer: t > 1.5 ? 1 : 0, handbrake: false }));
  assert.equal(r.drifted, 0);
});

test('freio de mão inicia o drift e o acelerador segura', () => {
  const r = drive(5, (t) => ({ throttle: 1, steer: t > 1.5 ? 1 : 0, handbrake: t > 1.5 && t < 1.8 }));
  assert.ok(r.drifted > 2, `drift durou ${r.drifted.toFixed(2)} s`);
  assert.ok(r.score.points > 0);
});

test('soltar o acelerador devolve a aderência', () => {
  const r = drive(5, (t) => ({ throttle: t > 2 ? 0 : 1, steer: t > 1.5 ? 1 : 0, handbrake: t > 1.5 && t < 1.8 }));
  assert.ok(r.drifted < 1, `drift durou ${r.drifted.toFixed(2)} s`);
});

test('combo sobe 1 a cada 2 s de drift e volta a 1× depois de 1 s parado', () => {
  const s = DB.createScore();
  const car = { driftAngle: (30 * Math.PI) / 180, speed: DB.CONFIG.car.maxSpeed * 0.8 };
  for (let i = 0; i < 60 * 4.1; i++) DB.stepScore(s, car, dt, false);
  assert.equal(s.combo, 3);
  for (let i = 0; i < 60 * 20; i++) DB.stepScore(s, car, dt, false);
  assert.equal(s.combo, 5);
  car.driftAngle = 0;
  for (let i = 0; i < 60 * 1.2; i++) DB.stepScore(s, car, dt, false);
  assert.equal(s.combo, 1);
  assert.ok(s.lastRun && s.lastRun.points > 0, 'o drift terminado vira o último timeslip');
});

test('bater na parede zera o combo e tira 30% do nitro, mas não a marcha', () => {
  const s = DB.createScore();
  s.points = 3000 + 2000; // 3ª marcha + 2000 de 3000 do nitro
  s.gearEarned = 3;
  s.combo = 4;
  const still = { driftAngle: 0, speed: 0 };
  DB.stepScore(s, still, dt, true);
  assert.equal(s.combo, 1);
  assert.equal(s.gearEarned, 3);
  assert.equal(Math.round(s.points), 3000 + 1400);
});

test('a pista em 8 tem a largura do documento e o carro começa nela', () => {
  const tr = DB.buildTrack();
  const pose = DB.startPose(tr);
  assert.ok(DB.nearestOnTrack(tr, pose.x, pose.y).dist < 1);
  assert.equal(tr.halfWidth, DB.CONFIG.track.halfWidth);
});

test('parede segura o carro dentro da faixa', () => {
  const tr = DB.buildTrack();
  const car = DB.createCar({ x: 600, y: 360, heading: 0 });
  car.x = 600; car.y = 20; car.vy = -300;
  const r = DB.collideWalls(car, tr);
  assert.ok(DB.nearestOnTrack(tr, car.x, car.y).dist <= tr.halfWidth);
  assert.ok(r.hit);
});
