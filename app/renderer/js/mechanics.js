// Central de Volume: as regras das quatro mecânicas, sem DOM.
//   M1 volante   (mouse)   gira o volante: cada entalhe de 30° = ±1 no valor armado
//   M2 embreagem (teclado) segurando C, um dígito troca a dezena do valor armado
//   M3 largada   (tempo)   arma a árvore; só aplica quem apertar na janela do verde
//   M4 drift     (livre)   a marcha conquistada na pista é o teto do valor armado
// O valor armado é a variável intermediária: só a largada o leva ao volume.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CV = Object.assign(root.CV || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ------------------------------------------------------------ M4 limitador
  // Teto do valor armado por marcha. 6ª = 100%: todo inteiro 0..100 é alcançável.
  const TETOS = [25, 40, 55, 70, 90, 100];

  function teto(marcha) {
    if (!Number.isInteger(marcha) || marcha < 1 || marcha > TETOS.length) {
      throw new RangeError('marcha precisa ser um inteiro 1..6');
    }
    return TETOS[marcha - 1];
  }

  // Menor marcha que libera um valor.
  function marchaPara(valor) {
    const i = TETOS.findIndex((t) => valor <= t);
    return i < 0 ? TETOS.length : i + 1;
  }

  // Subir esbarra no teto; descer é sempre livre. Um valor já acima do teto
  // (marcha descida depois) fica onde está, mas não sobe mais.
  function limitar(atual, desejado, limite) {
    if (desejado <= atual) return { valor: Math.max(0, desejado), limitado: false };
    const max = Math.max(atual, limite);
    return { valor: Math.min(desejado, max), limitado: desejado > max };
  }

  // ------------------------------------------------------------ M1 volante
  const GRAUS_POR_ENTALHE = 30;

  // Diferença entre dois ângulos (graus), sempre no caminho curto: -180..180.
  function deltaAngulo(de, para) {
    let d = para - de;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  }

  function criarVolante() { return { acumulado: 0, giro: 0 }; }

  // Soma o giro e devolve quantos entalhes inteiros passaram (+ horário).
  function girar(v, graus) {
    v.giro += graus;
    v.acumulado += graus;
    const n = Math.trunc(v.acumulado / GRAUS_POR_ENTALHE);
    v.acumulado -= n * GRAUS_POR_ENTALHE;
    return n;
  }

  // ------------------------------------------------------------ M2 embreagem
  // Troca a dezena e mantém a unidade: 47 + "2" = 27. Só 0..9; o 100 vem do volante.
  function trocarDezena(atual, digito, limite) {
    if (!Number.isInteger(digito) || digito < 0 || digito > 9) throw new RangeError('dígito 0..9');
    return limitar(atual, digito * 10 + (atual % 10), limite);
  }

  // ------------------------------------------------------------ M3 largada
  // Três âmbares de 500 ms, depois o verde. Aperte de novo entre 0 e 600 ms do
  // verde. Antes do verde = queimou; depois da janela = atrasou.
  const AMBAR_MS = 500;
  const AMBARES = 3;
  const JANELA_MS = 600;
  const VERDE_MS = AMBAR_MS * AMBARES;

  function criarLargada() { return { armadaEm: null }; }

  function armar(l, agora) {
    if (l.armadaEm != null) return false;
    l.armadaEm = agora;
    return true;
  }

  // Fase atual para desenhar: ocioso | ambar (com quantas acesas) | verde | atrasou.
  function fase(l, agora) {
    if (l.armadaEm == null) return { nome: 'ocioso', ambares: 0 };
    const t = agora - l.armadaEm;
    if (t < VERDE_MS) return { nome: 'ambar', ambares: Math.min(AMBARES, Math.floor(t / AMBAR_MS) + 1) };
    if (t <= VERDE_MS + JANELA_MS) return { nome: 'verde', ambares: AMBARES };
    return { nome: 'atrasou', ambares: AMBARES };
  }

  // Segundo aperto: decide e desarma.
  function soltar(l, agora) {
    if (l.armadaEm == null) return { resultado: 'desarmada' };
    const t = agora - l.armadaEm;
    l.armadaEm = null;
    if (t < VERDE_MS) return { resultado: 'queimou', antecipouMs: Math.round(VERDE_MS - t) };
    if (t <= VERDE_MS + JANELA_MS) return { resultado: 'ok', reacaoMs: Math.round(t - VERDE_MS) };
    return { resultado: 'atrasou', atrasoMs: Math.round(t - VERDE_MS - JANELA_MS) };
  }

  function desarmar(l) { l.armadaEm = null; }

  return {
    TETOS,
    teto,
    marchaPara,
    limitar,
    GRAUS_POR_ENTALHE,
    deltaAngulo,
    criarVolante,
    girar,
    trocarDezena,
    AMBAR_MS,
    AMBARES,
    JANELA_MS,
    VERDE_MS,
    criarLargada,
    armar,
    fase,
    soltar,
    desarmar,
  };
});
