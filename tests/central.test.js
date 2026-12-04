'use strict';
// Requisitos do documento "Central de Volume": estado único, mudo, histórico,
// métricas, desafios, reinício e as regras das quatro mecânicas.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../app/renderer/js/state.js');
const M = require('../app/renderer/js/mechanics.js');

test('RF01: volume é inteiro 0..100; lixo é recusado', () => {
  assert.equal(S.validarVolume(67.4), 67);
  assert.equal(S.validarVolume(-5), 0);
  assert.equal(S.validarVolume(140), 100);
  for (const x of [NaN, Infinity, '50', null, undefined]) assert.throws(() => S.validarVolume(x), RangeError);
});

test('segurança: começa em volume moderado, nunca alto', () => {
  const e = S.criarEstado();
  assert.equal(e.volume, S.VOLUME_INICIAL);
  assert.ok(e.volume <= 50);
});

test('RF06 + RF09: aplicarVolume é o caminho único e registra o histórico', () => {
  const e = S.criarEstado({ inicial: 30, agora: 0 });
  S.aplicarVolume(e, 47, { origem: 'largada', agora: 1000 });
  S.aplicarVolume(e, 12, { origem: 'largada', agora: 2000 });
  assert.equal(e.volume, 12);
  assert.equal(e.volumeAnterior, 47);
  assert.deepEqual(e.historico.map((h) => [h.de, h.para]), [[47, 12], [30, 47]]);
  for (let i = 0; i < 40; i++) S.aplicarVolume(e, i, { agora: 3000 + i });
  assert.equal(e.historico.length, 20, 'histórico curto, só as últimas');
});

test('RF03: mudo e volta ao volume anterior', () => {
  const e = S.criarEstado({ inicial: 64 });
  S.alternarMudo(e);
  assert.equal(e.mutado, true);
  assert.equal(e.volume, 0);
  S.alternarMudo(e);
  assert.equal(e.mutado, false);
  assert.equal(e.volume, 64);
});

test('aplicar um valor novo durante o mudo encerra o mudo', () => {
  const e = S.criarEstado({ inicial: 40 });
  S.alternarMudo(e);
  S.aplicarVolume(e, 55);
  assert.equal(e.mutado, false);
  assert.equal(e.volume, 55);
  assert.equal(e.volumeAnterior, 40);
});

test('RF08: desafio A mede tempo e ações até o alvo de 67%', () => {
  const e = S.criarEstado({ inicial: 30 });
  S.iniciarDesafio(e, 'A', 1000);
  S.contarAcao(e, 'M1');
  S.contarAcao(e, 'M3');
  assert.equal(S.aplicarVolume(e, 66, { agora: 5000 }), null, '66 não é 67');
  const r = S.aplicarVolume(e, 67, { mecanicas: ['M1', 'M3', 'M4'], agora: 9500 });
  assert.equal(r.id, 'A');
  assert.equal(r.tempoMs, 8500);
  assert.equal(r.acoes, 2);
  assert.deepEqual(r.mecanicas, ['M1', 'M3', 'M4']);
  assert.equal(e.desafio, null);
});

test('desafio C: mudo e depois voltar ao volume anterior', () => {
  const e = S.criarEstado({ inicial: 50 });
  S.iniciarDesafio(e, 'C', 0);
  assert.equal(S.alternarMudo(e, 100), null);
  const r = S.alternarMudo(e, 900);
  assert.equal(r.id, 'C');
  assert.equal(e.volume, 50);
});

test('desafio D: parte de 10% e exige 90% com pelo menos duas mecânicas', () => {
  const e = S.criarEstado({ inicial: 30 });
  S.iniciarDesafio(e, 'D', 0);
  assert.equal(e.volume, 10, 'o sistema põe a partida em 10%');
  assert.equal(S.aplicarVolume(e, 90, { mecanicas: ['M3'], agora: 10 }), null, 'uma mecânica só não vale');
  S.aplicarVolume(e, 10, { agora: 20 });
  const r = S.aplicarVolume(e, 90, { mecanicas: ['M2', 'M3', 'M4'], agora: 30 });
  assert.equal(r.id, 'D');
});

test('RF10: reiniciar volta ao começo sem recarregar', () => {
  const e = S.criarEstado({ inicial: 30 });
  S.aplicarVolume(e, 80);
  S.iniciarDesafio(e, 'B');
  S.contarAcao(e, 'M1');
  S.reiniciar(e);
  assert.equal(e.volume, 30);
  assert.equal(e.acoes, 0);
  assert.equal(e.desafio, null);
  assert.equal(e.historico.length, 1, 'só a linha do reinício');
});

test('M4 limitador: tetos por marcha e 6ª = 100%', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(M.teto), [25, 40, 55, 70, 90, 100]);
  for (const g of [0, 7, 1.5, '3']) assert.throws(() => M.teto(g), RangeError);
  assert.equal(M.marchaPara(23), 1);
  assert.equal(M.marchaPara(67), 4);
  assert.equal(M.marchaPara(90), 5);
  assert.equal(M.marchaPara(91), 6);
});

test('limitador: subir esbarra no teto, descer é sempre livre', () => {
  assert.deepEqual(M.limitar(20, 30, 25), { valor: 25, limitado: true });
  assert.deepEqual(M.limitar(60, 61, 40), { valor: 60, limitado: true }, 'acima do teto não sobe');
  assert.deepEqual(M.limitar(60, 10, 25), { valor: 10, limitado: false });
  assert.deepEqual(M.limitar(0, -1, 25), { valor: 0, limitado: false });
});

test('M1 volante: 30° = 1 entalhe, nos dois sentidos, sem perder fração', () => {
  const v = M.criarVolante();
  assert.equal(M.girar(v, 20), 0);
  assert.equal(M.girar(v, 15), 1, '35° acumulados');
  assert.equal(M.girar(v, 360), 12);
  assert.equal(M.girar(v, -65), -2);
  assert.equal(M.deltaAngulo(170, -170), 20, 'atravessa ±180 pelo caminho curto');
  assert.equal(M.deltaAngulo(-170, 170), -20);
});

test('M2 embreagem: o dígito troca a dezena e mantém a unidade', () => {
  assert.deepEqual(M.trocarDezena(47, 2, 100), { valor: 27, limitado: false });
  assert.deepEqual(M.trocarDezena(7, 6, 100), { valor: 67, limitado: false });
  assert.deepEqual(M.trocarDezena(7, 6, 55), { valor: 55, limitado: true });
  assert.throws(() => M.trocarDezena(7, 10, 100), RangeError);
});

test('M3 largada: queima antes do verde, aplica na janela, atrasa depois', () => {
  const l = M.criarLargada();
  M.armar(l, 0);
  assert.equal(M.fase(l, 100).nome, 'ambar');
  assert.equal(M.fase(l, 1100).ambares, 3);
  assert.equal(M.fase(l, 1600).nome, 'verde');
  assert.equal(M.soltar(l, 1400).resultado, 'queimou');
  M.armar(l, 0);
  assert.deepEqual(M.soltar(l, 1700), { resultado: 'ok', reacaoMs: 200 });
  M.armar(l, 0);
  assert.equal(M.soltar(l, 2101).resultado, 'atrasou');
  assert.equal(M.soltar(l, 3000).resultado, 'desarmada');
});

test('RF02: todo inteiro 0..100 é alcançável pelas regras (com a marcha certa)', () => {
  for (let alvo = 0; alvo <= 100; alvo++) {
    const limite = M.teto(M.marchaPara(alvo));
    let armado = 30;
    // embreagem para a dezena, volante para a unidade
    if (alvo < 100) armado = M.trocarDezena(armado, Math.floor(alvo / 10), limite).valor;
    else armado = M.trocarDezena(armado, 9, limite).valor;
    const v = M.criarVolante();
    let guard = 0;
    while (armado !== alvo && guard++ < 200) {
      const n = M.girar(v, armado < alvo ? 30 : -30);
      armado = M.limitar(armado, armado + n, limite).valor;
    }
    assert.equal(armado, alvo, `não chegou a ${alvo}`);
    const e = S.criarEstado();
    S.aplicarVolume(e, armado);
    assert.equal(e.volume, alvo);
  }
});
