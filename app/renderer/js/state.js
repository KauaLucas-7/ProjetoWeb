// Central de Volume: o ÚNICO estado de volume do app (RF06). Toda mecânica
// (volante, embreagem, largada, drift), o mudo, os desafios e o reinício
// passam por aqui. Sem DOM: roda no renderer (window.CV) e no Node (testes).
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CV = Object.assign(root.CV || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const VOLUME_INICIAL = 30; // moderado: nunca começa alto (regras de segurança do áudio)
  const HISTORICO_MAX = 20;

  const MECANICAS = {
    M1: 'volante (mouse)',
    M2: 'embreagem (teclado)',
    M3: 'largada (tempo)',
    M4: 'drift (limitador)',
  };

  // Metas da avaliação cruzada (seção 16 do documento).
  const DESAFIOS = {
    A: { id: 'A', titulo: 'Desafio A', meta: 'Chegar a exatamente 67%', alvo: 67 },
    B: { id: 'B', titulo: 'Desafio B', meta: 'Chegar a exatamente 23%', alvo: 23 },
    C: { id: 'C', titulo: 'Desafio C', meta: 'Ativar o mudo e voltar ao volume anterior', alvo: null },
    D: { id: 'D', titulo: 'Desafio D', meta: 'Sair de 10% e chegar a 90% usando pelo menos duas mecânicas', alvo: 90, partida: 10, minMecanicas: 2 },
  };

  // Valida e normaliza um volume: inteiro 0..100 (RF01). Lixo vira erro, não 0.
  function validarVolume(v) {
    if (typeof v !== 'number' || !Number.isFinite(v)) throw new RangeError('volume precisa ser um número');
    return Math.round(Math.max(0, Math.min(100, v)));
  }

  function criarEstado({ inicial = VOLUME_INICIAL, mutado = false, agora = Date.now() } = {}) {
    const volume = validarVolume(inicial);
    return {
      volume: mutado ? 0 : volume,
      volumeAnterior: volume,
      volumeAntesMudo: mutado ? volume : null,
      mutado: !!mutado,
      acoes: 0,
      inicio: agora,
      historico: [],
      desafio: null, // { id, inicio, acoes, mecanicas: Set, passouMudo }
      resultados: [], // desafios concluídos
      inicial: volume,
      inicialMutado: !!mutado,
    };
  }

  function registrar(e, de, para, origem, agora) {
    e.historico.unshift({ de, para, origem, instante: agora });
    if (e.historico.length > HISTORICO_MAX) e.historico.length = HISTORICO_MAX;
  }

  // Uma interação com alguma mecânica (inclusive tentativas que falham).
  function contarAcao(e, mecanica) {
    e.acoes++;
    if (e.desafio) {
      e.desafio.acoes++;
      if (mecanica && MECANICAS[mecanica]) e.desafio.mecanicas.add(mecanica);
    }
  }

  function marcarMecanica(e, mecanica) {
    if (e.desafio && MECANICAS[mecanica]) e.desafio.mecanicas.add(mecanica);
  }

  // A função central: qualquer mecânica que muda o volume chama esta.
  function aplicarVolume(e, novo, { origem = 'ajuste', mecanicas = [], agora = Date.now() } = {}) {
    const valor = validarVolume(novo);
    const de = e.volume;
    e.volumeAnterior = e.mutado ? e.volumeAntesMudo : e.volume;
    e.volume = valor;
    e.mutado = false; // um valor novo aplicado de propósito encerra o mudo
    e.volumeAntesMudo = null;
    for (const m of mecanicas) marcarMecanica(e, m);
    registrar(e, de, valor, origem, agora);
    return verificarDesafio(e, agora);
  }

  // RF03: mudo e retorno ao volume anterior.
  function alternarMudo(e, agora = Date.now()) {
    if (!e.mutado) {
      e.volumeAntesMudo = e.volume;
      e.volumeAnterior = e.volume;
      registrar(e, e.volume, 0, 'mudo', agora);
      e.volume = 0;
      e.mutado = true;
      if (e.desafio) e.desafio.passouMudo = true;
      return null;
    }
    const volta = e.volumeAntesMudo ?? e.volumeAnterior;
    registrar(e, 0, volta, 'fim do mudo', agora);
    e.volumeAnterior = 0;
    e.volume = volta;
    e.mutado = false;
    e.volumeAntesMudo = null;
    if (e.desafio && e.desafio.id === 'C' && e.desafio.passouMudo) {
      e.desafio.voltou = true;
    }
    return verificarDesafio(e, agora);
  }

  function iniciarDesafio(e, id, agora = Date.now()) {
    const d = DESAFIOS[id];
    if (!d) throw new RangeError('desafio desconhecido');
    e.desafio = { id, inicio: agora, acoes: 0, mecanicas: new Set(), passouMudo: false, voltou: false };
    if (d.partida != null) {
      // o ponto de partida é posto pelo sistema: não conta como ação nem mecânica
      const de = e.volume;
      e.volumeAnterior = e.mutado ? e.volumeAntesMudo : e.volume;
      e.volume = d.partida;
      e.mutado = false;
      e.volumeAntesMudo = null;
      registrar(e, de, d.partida, `partida do ${d.titulo}`, agora);
    }
    return d;
  }

  function cancelarDesafio(e) { e.desafio = null; }

  // Devolve o resultado se o desafio em andamento acabou de ser cumprido.
  function verificarDesafio(e, agora = Date.now()) {
    const ativo = e.desafio;
    if (!ativo) return null;
    const d = DESAFIOS[ativo.id];
    let ok = false;
    if (ativo.id === 'C') ok = ativo.voltou && !e.mutado;
    else ok = !e.mutado && e.volume === d.alvo && ativo.mecanicas.size >= (d.minMecanicas || 0);
    if (!ok) return null;
    const r = {
      id: ativo.id,
      titulo: d.titulo,
      tempoMs: agora - ativo.inicio,
      acoes: ativo.acoes,
      mecanicas: [...ativo.mecanicas].sort(),
      volume: e.volume,
    };
    e.resultados.unshift(r);
    e.desafio = null;
    return r;
  }

  // RF10: recomeça tudo sem recarregar a página.
  function reiniciar(e, agora = Date.now()) {
    const novo = criarEstado({ inicial: e.inicial, mutado: e.inicialMutado, agora });
    const de = e.volume;
    Object.assign(e, novo);
    registrar(e, de, e.volume, 'reinício', agora);
    return e;
  }

  return {
    VOLUME_INICIAL,
    MECANICAS,
    DESAFIOS,
    validarVolume,
    criarEstado,
    contarAcao,
    marcarMecanica,
    aplicarVolume,
    alternarMudo,
    iniciarDesafio,
    cancelarDesafio,
    verificarDesafio,
    reiniciar,
  };
});
