// Central de Volume: liga as quatro mecânicas ao estado único de volume.
//   M1 volante (mouse) e M2 embreagem (teclado) mexem no valor ARMADO;
//   M4 drift (pista) define o teto desse valor (limitador);
//   M3 largada (tempo) é o único caminho do armado para o volume real.
// Mudo, desafios, histórico e reinício falam direto com o estado (state.js).
(function () {
  'use strict';
  const CV = window.CV;
  const Drift = window.Drift;

  const $ = (id) => document.getElementById(id);
  const el = {
    etapa: $('etapa'), startAudio: $('startAudio'), stopAudio: $('stopAudio'), btnMudo: $('btnMudo'), btnReiniciar: $('btnReiniciar'),
    volume: $('currentVolume'), caption: $('levelCaption'), tree: document.querySelector('.tree'),
    notice: $('notice'), noticeText: $('noticeText'), noticeAction: $('noticeAction'),
    mechVolante: $('mechVolante'), volanteEstado: $('volanteEstado'), wheel: $('wheel'), wheelRim: $('wheelRim'), wheelTicks: $('wheelTicks'),
    mechEmbreagem: $('mechEmbreagem'), embreagemEstado: $('embreagemEstado'), dezena: $('armadoDezena'), unidade: $('armadoUnidade'),
    mechLargada: $('mechLargada'), largadaEstado: $('largadaEstado'), armado: $('armado'), launchTree: $('launchTree'), btnLargada: $('btnLargada'),
    desafios: $('desafios'), desafioStatus: $('desafioStatus'), desafioSelect: $('desafioSelect'), btnDesafio: $('btnDesafio'), desafioResultado: $('desafioResultado'),
    mTempo: $('metricaTempo'), mAcoes: $('metricaAcoes'), mMecs: $('metricaMecanicas'),
    slipEmpty: $('slipEmpty'), historico: $('historico'), slip: $('slip'), announce: $('announce'),
  };
  const DEMO = (new URLSearchParams(location.search).get('demo') || '').split(',');
  const AVISO_AUDITIVO = 70;

  // ------------------------------------------------------------ estado
  let estado = CV.criarEstado();
  let armado = estado.volume; // a variável intermediária
  const usadasNoArmado = new Set(); // mecânicas que montaram o valor armado
  const volante = CV.criarVolante();
  const largada = CV.criarLargada();
  const motor = CV.criarMotor();
  const pc = { ok: false, dryRun: false, original: null, busy: false, pending: null };
  let embreagem = false;
  let avisouOuvido = false;
  let ultimoResultado = null;
  const flashes = {}; // estado temporário de cada painel: { state, text, ate }

  const pct = (x) => `${x}%`;
  const seg = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
  const tetoAtual = () => CV.teto(Drift.marcha);

  function say(text) { el.announce.textContent = ''; requestAnimationFrame(() => { el.announce.textContent = text; }); }

  function flash(painel, state, text, ms = 1400) {
    flashes[painel] = { state, text, ate: performance.now() + ms };
    renderPaineis();
  }

  // ------------------------------------------------------------ saída: áudio + Windows
  function sincronizar() {
    motor.definirVolume(estado.volume, estado.mutado);
    sincronizarPC();
  }

  async function sincronizarPC() {
    if (!pc.ok) return;
    const nivel = estado.mutado ? (estado.volumeAntesMudo ?? 0) : estado.volume;
    pc.pending = { nivel, mutado: estado.mutado };
    if (pc.busy) return; // o pedido mais novo sai quando o atual terminar
    pc.busy = true;
    while (pc.pending) {
      const p = pc.pending;
      pc.pending = null;
      try {
        const r = await window.pcVolume.apply(p.nivel, p.mutado);
        if (!r.ok) throw new Error(r.error);
      } catch (e) {
        pc.ok = false;
        aviso('erro', `O volume do Windows parou de responder (${e.message}). O tom do app continua obedecendo.`, null, null, 'red');
        break;
      }
    }
    pc.busy = false;
  }

  // ------------------------------------------------------------ ações centrais
  function aplicar(valor, mecanicas, origem) {
    const de = estado.volume;
    const r = CV.aplicarVolume(estado, valor, { origem, mecanicas, agora: Date.now() });
    usadasNoArmado.clear();
    armado = estado.volume;
    sincronizar();
    contarAte(estado.volume);
    say(`Volume ${pct(estado.volume)} (era ${pct(de)}).`);
    depoisDeMudar(r);
  }

  function depoisDeMudar(resultado) {
    if (resultado) concluirDesafio(resultado);
    if (!avisouOuvido && !estado.mutado && estado.volume >= AVISO_AUDITIVO) {
      avisouOuvido = true;
      aviso('ouvido', `Volume em ${pct(estado.volume)}. De fone? Cuidado com os ouvidos: M silencia na hora.`, 'Entendi', () => esconderAviso('ouvido'));
    }
    render();
  }

  function mudo() {
    CV.contarAcao(estado, null);
    const r = CV.alternarMudo(estado, Date.now());
    if (!estado.mutado && armado === 0) armado = estado.volume;
    sincronizar();
    contarAte(estado.volume);
    say(estado.mutado ? `Mudo. M volta para ${pct(estado.volumeAntesMudo)}.` : `Fim do mudo: ${pct(estado.volume)}.`);
    depoisDeMudar(r);
  }

  function reiniciar() {
    CV.reiniciar(estado, Date.now());
    armado = estado.mutado ? estado.volumeAntesMudo : estado.volume;
    usadasNoArmado.clear();
    CV.desarmar(largada);
    volante.acumulado = 0;
    volante.giro = 0;
    embreagem = false;
    avisouOuvido = false;
    ultimoResultado = null;
    for (const k of Object.keys(flashes)) delete flashes[k];
    motor.parar();
    Drift.reiniciar();
    esconderAviso();
    sincronizar();
    contarAte(estado.volume);
    say(`Experiência reiniciada: volume ${pct(estado.volume)}, 1ª marcha, motor desligado.`);
    render();
  }

  // ------------------------------------------------------------ valor armado (M1, M2) com o limitador (M4)
  function exigirMotor(painel) {
    if (motor.ligado) return true;
    flash(painel, 'erro', 'motor desligado');
    return false;
  }

  function armar(res, mecanica, painel) {
    if (res.limitado) {
      flash(painel, 'erro', `limitador da ${Drift.marcha}ª: até ${tetoAtual()}%`);
      say(`Limitador: a ${Drift.marcha}ª marcha libera até ${tetoAtual()}%. Derrape para subir.`);
    }
    if (res.valor !== armado) {
      armado = res.valor;
      usadasNoArmado.add(mecanica);
      CV.marcarMecanica(estado, mecanica);
      if (res.valor > CV.TETOS[0]) { usadasNoArmado.add('M4'); CV.marcarMecanica(estado, 'M4'); }
    }
    render();
  }

  // M1: volante (pointer events)
  let arrasto = null;
  function anguloDoPonteiro(e) {
    const r = el.wheel.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  }
  el.wheel.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    if (!exigirMotor('volante')) return;
    try { el.wheel.setPointerCapture(e.pointerId); } catch { /* sem captura, o arrasto segue sobre o volante */ }
    arrasto = { ang: anguloDoPonteiro(e), mexeu: false };
    el.mechVolante.dataset.drag = 'on';
    e.preventDefault();
  });
  el.wheel.addEventListener('pointermove', (e) => {
    if (!arrasto) return;
    const a = anguloDoPonteiro(e);
    const n = CV.girar(volante, CV.deltaAngulo(arrasto.ang, a));
    arrasto.ang = a;
    el.wheelRim.style.transform = `rotate(${volante.giro}deg)`;
    if (n !== 0) {
      arrasto.mexeu = true;
      armar(CV.limitar(armado, armado + n, tetoAtual()), 'M1', 'volante');
    }
  });
  const soltarVolante = () => {
    if (!arrasto) return;
    if (arrasto.mexeu) CV.contarAcao(estado, 'M1');
    arrasto = null;
    delete el.mechVolante.dataset.drag;
    render();
  };
  el.wheel.addEventListener('pointerup', soltarVolante);
  el.wheel.addEventListener('pointercancel', soltarVolante);

  // escala fixa de 12 entalhes atrás do volante
  for (let i = 0; i < 12; i++) {
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    const a = (i * 30 * Math.PI) / 180;
    t.setAttribute('x1', 60 + Math.sin(a) * 53);
    t.setAttribute('y1', 60 - Math.cos(a) * 53);
    t.setAttribute('x2', 60 + Math.sin(a) * 58);
    t.setAttribute('y2', 60 - Math.cos(a) * 58);
    el.wheelTicks.appendChild(t);
  }

  // M2: embreagem (C) + dígito
  function digito(e) {
    const m = /^(?:Digit|Numpad)([0-9])$/.exec(e.code);
    return m ? Number(m[1]) : null;
  }

  // M3: largada
  function acionarLargada() {
    if (!exigirMotor('largada')) return;
    const agora = performance.now();
    if (largada.armadaEm == null) {
      if (armado === estado.volume && !estado.mutado) {
        flash('largada', 'erro', 'nada para aplicar');
        say('O valor armado já é o volume atual. Gire o volante ou use a embreagem antes.');
        return;
      }
      CV.armar(largada, agora);
      CV.contarAcao(estado, 'M3');
      render();
      return;
    }
    CV.contarAcao(estado, 'M3');
    resolverLargada(CV.soltar(largada, agora));
  }

  function resolverLargada(r) {
    if (r.resultado === 'ok') {
      const mecs = [...usadasNoArmado, 'M3'];
      if (armado > CV.TETOS[0]) mecs.push('M4');
      const valor = armado;
      aplicar(valor, mecs, 'largada');
      flash('largada', 'sucesso', `aplicado: ${pct(valor)} · reação ${r.reacaoMs} ms`, 2200);
    } else if (r.resultado === 'queimou') {
      flash('largada', 'erro', `queimou: ${r.antecipouMs} ms antes do verde`, 2200);
      say('Largada queimada: apertou antes do verde. O valor continua armado.');
    } else if (r.resultado === 'atrasou') {
      flash('largada', 'erro', 'atrasou: o verde passou', 2200);
      say('Largada perdida: a janela do verde fechou. Arme de novo.');
    }
    render();
  }
  el.btnLargada.addEventListener('click', acionarLargada);

  // ------------------------------------------------------------ teclado do app
  const editando = (t) => t && (t.tagName === 'SELECT' || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  window.addEventListener('keydown', (e) => {
    if (editando(e.target)) return;
    if (e.code === 'KeyC') {
      if (!e.repeat) {
        if (!exigirMotor('embreagem')) return;
        embreagem = true;
        renderPaineis();
      }
      return;
    }
    const d = digito(e);
    if (d != null && !e.repeat) {
      if (!exigirMotor('embreagem')) return;
      if (!embreagem) {
        CV.contarAcao(estado, null);
        flash('embreagem', 'erro', 'sem embreagem: segure C');
        return;
      }
      CV.contarAcao(estado, 'M2');
      armar(CV.trocarDezena(armado, d, tetoAtual()), 'M2', 'embreagem');
      return;
    }
    if (e.code === 'KeyM' && !e.repeat) { mudo(); return; }
    if ((e.code === 'Enter' || e.code === 'NumpadEnter') && !e.repeat && !(e.target && e.target.tagName === 'BUTTON')) {
      e.preventDefault();
      acionarLargada();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyC' && embreagem) { embreagem = false; renderPaineis(); }
  });
  window.addEventListener('blur', () => { if (embreagem) { embreagem = false; renderPaineis(); } });

  // ------------------------------------------------------------ botões do topo
  el.startAudio.addEventListener('click', async () => {
    if (motor.ligado) return;
    try {
      await motor.ligar(estado.volume, estado.mutado);
      say(`Motor ligado: tom de teste em ${pct(estado.volume)}${estado.mutado ? ', no mudo' : ''}.`);
    } catch (e) {
      aviso('erro', `Não deu para ligar o tom de teste (${e.message}).`, null, null, 'red');
    }
    render();
  });
  el.stopAudio.addEventListener('click', () => {
    motor.parar();
    CV.desarmar(largada);
    // um "sucesso" ou "erro" ainda na tela não pode esconder o bloqueio
    for (const k of Object.keys(flashes)) delete flashes[k];
    say('Som parado. Os controles travam até o motor ligar de novo.');
    render();
  });
  el.btnMudo.addEventListener('click', mudo);
  el.btnReiniciar.addEventListener('click', reiniciar);

  // ------------------------------------------------------------ desafios (avaliação cruzada)
  el.btnDesafio.addEventListener('click', () => {
    if (estado.desafio) {
      CV.cancelarDesafio(estado);
      say('Desafio cancelado.');
      render();
      return;
    }
    const d = CV.iniciarDesafio(estado, el.desafioSelect.value, Date.now());
    ultimoResultado = null;
    if (d.partida != null) {
      armado = d.partida;
      usadasNoArmado.clear();
      sincronizar();
      contarAte(estado.volume);
    }
    say(`${d.titulo}: ${d.meta}. Tempo e ações estão contando.`);
    render();
  });

  function concluirDesafio(r) {
    ultimoResultado = r;
    say(`${r.titulo} concluído em ${seg(r.tempoMs)} com ${r.acoes} ações.`);
  }

  Drift.aoMudarMarcha((g, prev, origem) => {
    if (origem === 'drift' && g > prev) {
      CV.marcarMecanica(estado, 'M4');
      say(`${g}ª marcha: o limitador agora libera até ${CV.teto(g)}%.`);
    }
    if (origem === 'usuario') CV.contarAcao(estado, 'M4');
    render();
  });

  // ------------------------------------------------------------ avisos
  let avisoTipo = null;
  function aviso(tipo, texto, rotulo, acao, tom) {
    avisoTipo = tipo;
    el.notice.hidden = false;
    el.notice.dataset.tone = tom || 'amber';
    el.noticeText.textContent = texto;
    el.noticeAction.hidden = !rotulo;
    el.noticeAction.textContent = rotulo || '';
    el.noticeAction.onclick = acao || null;
    say(texto);
  }
  function esconderAviso(tipo) {
    if (tipo && avisoTipo !== tipo) return;
    avisoTipo = null;
    el.notice.hidden = true;
  }

  // ------------------------------------------------------------ desenho
  let mostrado = estado.volume;
  let anim = 0;
  function contarAte(alvo) {
    const de = mostrado;
    const t0 = performance.now();
    const meu = ++anim;
    const tick = (now) => {
      if (meu !== anim) return;
      const k = Math.min(1, (now - t0) / 300);
      mostrado = Math.round(de + (alvo - de) * (1 - Math.pow(1 - k, 3)));
      el.volume.textContent = String(mostrado);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    // o valor final nunca depende só do rAF (janela oculta/ocluída o congela)
    setTimeout(() => {
      if (meu !== anim) return;
      mostrado = alvo;
      el.volume.textContent = String(alvo);
    }, 340);
  }

  const ROTULOS = { bloqueado: 'bloqueado', liberado: 'liberado', ativo: 'ativo', erro: 'erro', sucesso: 'sucesso', concluido: 'concluído' };

  function pintar(painel, node, stateNode, base, texto) {
    const f = flashes[painel];
    const vivo = f && f.ate > performance.now();
    if (f && !vivo) delete flashes[painel];
    const st = vivo ? f.state : base;
    const txt = vivo ? `${ROTULOS[st]}: ${f.text}` : texto;
    if (node.dataset.state !== st) node.dataset.state = st;
    if (stateNode.textContent !== txt) stateNode.textContent = txt;
  }

  function renderPaineis() {
    const ligado = motor.ligado;
    pintar('volante', el.mechVolante, el.volanteEstado,
      !ligado ? 'bloqueado' : arrasto ? 'ativo' : 'liberado',
      !ligado ? 'bloqueado: motor desligado' : arrasto ? 'girando' : 'liberado');
    pintar('embreagem', el.mechEmbreagem, el.embreagemEstado,
      !ligado ? 'bloqueado' : embreagem ? 'ativo' : 'liberado',
      !ligado ? 'bloqueado: motor desligado' : embreagem ? 'pedal no fundo: tecle a dezena' : 'pedal solto');
    const f = CV.fase(largada, performance.now());
    const armadaJa = f.nome === 'ambar' || f.nome === 'verde';
    pintar('largada', el.mechLargada, el.largadaEstado,
      !ligado ? 'bloqueado' : armadaJa ? 'ativo' : 'liberado',
      !ligado ? 'bloqueado: motor desligado' : f.nome === 'verde' ? 'VERDE: aperte agora' : f.nome === 'ambar' ? 'armada: espere o verde' : 'pronta');
    el.mechLargada.dataset.phase = f.nome;
    const bulbs = el.launchTree.children;
    for (let i = 0; i < bulbs.length; i++) {
      const aceso = i < CV.AMBARES ? armadaJa && i < f.ambares : f.nome === 'verde';
      bulbs[i].classList.toggle('is-lit', aceso);
    }
    el.mechEmbreagem.dataset.clutch = embreagem ? 'in' : 'out';
    el.btnLargada.disabled = !ligado;
    el.btnLargada.firstChild.textContent = armadaJa ? 'Soltar ' : 'Armar largada ';
  }

  function renderVolume() {
    el.tree.dataset.muted = String(estado.mutado);
    if (anim === 0 || mostrado === estado.volume) el.volume.textContent = String(estado.volume);
    const base = pc.ok
      ? (pc.dryRun ? `simulação: o Windows não muda (estava em ${pct(pc.original.percent)})` : `tom do app + volume do Windows (era ${pct(pc.original.percent)})`)
      : 'tom de teste do app';
    el.caption.textContent = estado.mutado ? `MUDO · M volta para ${pct(estado.volumeAntesMudo)}` : base;
    el.btnMudo.setAttribute('aria-pressed', String(estado.mutado));
    el.btnMudo.firstChild.textContent = estado.mutado ? 'Sair do mudo ' : 'Mudo ';
    el.startAudio.disabled = motor.ligado;
    el.startAudio.firstChild.textContent = motor.ligado ? 'Motor ligado ' : 'Ligar motor ';
    el.startAudio.setAttribute('aria-pressed', String(motor.ligado));
    el.stopAudio.disabled = !motor.ligado;
  }

  function renderArmado() {
    el.armado.textContent = pct(armado);
    el.dezena.textContent = armado === 100 ? '10' : String(Math.floor(armado / 10));
    el.unidade.textContent = String(armado % 10);
    el.mechLargada.dataset.pending = String(armado !== estado.volume || estado.mutado);
  }

  function renderEtapa() {
    const t = tetoAtual();
    let txt;
    if (!motor.ligado) txt = 'Etapa 1 de 3 · Ligue o motor (tom de teste) para destravar volante, embreagem e largada.';
    else if (largada.armadaEm != null) txt = 'Etapa 3 de 3 · Largada armada: aperte de novo assim que o verde acender.';
    else if (estado.mutado && armado === estado.volumeAntesMudo) txt = `Mudo ativo · M volta para ${pct(estado.volumeAntesMudo)}, ou arme outro valor e dê a largada.`;
    else if (armado !== estado.volume || estado.mutado) txt = `Etapa 3 de 3 · ${pct(armado)} armado. Arme a largada (Enter) e solte no verde para aplicar.`;
    else txt = `Etapa 2 de 3 · Arme um valor: gire o volante ou segure C + dígito. A ${Drift.marcha}ª marcha libera até ${t}%.`;
    if (el.etapa.textContent !== txt) el.etapa.textContent = txt;
  }

  function nomesMecs(set) {
    const l = [...set].sort();
    return l.length ? l.join(' · ') : 'nenhuma';
  }

  function renderDesafio() {
    const ativo = estado.desafio;
    el.btnDesafio.textContent = ativo ? 'Desistir' : 'Começar';
    el.desafioSelect.disabled = !!ativo;
    if (ativo) {
      const d = CV.DESAFIOS[ativo.id];
      el.desafios.dataset.state = 'ativo';
      el.desafioStatus.textContent = `${d.titulo}: ${d.meta.toLowerCase()}`;
      el.mTempo.textContent = seg(Date.now() - ativo.inicio);
      el.mAcoes.textContent = String(ativo.acoes);
      el.mMecs.textContent = nomesMecs(ativo.mecanicas);
      el.desafioResultado.hidden = true;
    } else if (ultimoResultado) {
      const r = ultimoResultado;
      el.desafios.dataset.state = 'concluido';
      el.desafioStatus.textContent = `${r.titulo} concluído`;
      el.mTempo.textContent = seg(r.tempoMs);
      el.mAcoes.textContent = String(r.acoes);
      el.mMecs.textContent = nomesMecs(r.mecanicas);
      el.desafioResultado.hidden = false;
      el.desafioResultado.textContent = `Concluído: ${pct(r.volume)} em ${seg(r.tempoMs)}, ${r.acoes} ações.`;
    } else {
      el.desafios.dataset.state = 'livre';
      el.desafioStatus.textContent = 'modo livre · sessão';
      el.mTempo.textContent = seg(Date.now() - estado.inicio);
      el.mAcoes.textContent = String(estado.acoes);
      el.mMecs.textContent = '—';
      el.desafioResultado.hidden = true;
    }
  }

  let historicoDesenhado = null;
  function renderHistorico() {
    const topo = estado.historico[0] || null;
    if (topo === historicoDesenhado && el.historico.childElementCount === Math.min(estado.historico.length, 8)) return;
    historicoDesenhado = topo;
    el.historico.textContent = '';
    for (const h of estado.historico.slice(0, 8)) {
      const li = document.createElement('li');
      const hora = new Date(h.instante).toLocaleTimeString('pt-BR');
      const t = document.createElement('span'); t.className = 'slip__time'; t.textContent = hora;
      const v = document.createElement('span'); v.className = 'slip__change'; v.textContent = `${h.de}→${h.para}`;
      const o = document.createElement('span'); o.className = 'slip__origin'; o.textContent = h.origem;
      li.append(t, v, o);
      el.historico.appendChild(li);
    }
    const vazio = estado.historico.length === 0;
    el.historico.hidden = vazio;
    el.slipEmpty.hidden = !vazio;
    if (!vazio) {
      el.slip.classList.remove('is-printing');
      void el.slip.offsetWidth;
      el.slip.classList.add('is-printing');
    }
  }

  function render() {
    renderVolume();
    renderArmado();
    renderPaineis();
    renderEtapa();
    renderDesafio();
    renderHistorico();
  }

  // ------------------------------------------------------------ relógio
  let relogio = 0;
  function quadro(now) {
    // a largada passa do tempo sozinha: o verde fechou sem aperto
    if (CV.fase(largada, now).nome === 'atrasou') resolverLargada(CV.soltar(largada, now));
    renderPaineis();
    if (now - relogio > 100) {
      relogio = now;
      renderEtapa();
      renderDesafio();
      motor.definirRotacao(Drift.rotacao);
    }
    requestAnimationFrame(quadro);
  }

  // ------------------------------------------------------------ início
  async function iniciar() {
    if (window.pcVolume) {
      try {
        const r = await window.pcVolume.init();
        if (!r.ok) throw new Error(r.error);
        pc.ok = true;
        pc.dryRun = !!r.dryRun;
        pc.original = r.state.original ? { percent: Math.round(r.state.original.level * 100), muted: r.state.original.muted } : { percent: r.state.percent, muted: r.state.muted };
        // começa no volume do PC, mas nunca acima de 50% (segurança do áudio)
        estado = CV.criarEstado({ inicial: Math.min(pc.original.percent, 50), mutado: pc.original.muted });
        armado = estado.mutado ? estado.volumeAntesMudo : estado.volume;
        mostrado = estado.volume;
        sincronizarPC();
      } catch (e) {
        aviso('erro', `Sem acesso ao volume do Windows (${e.message}). O app segue controlando o tom de teste.`, null, null, 'red');
      }
    }
    if (DEMO.includes('motor')) await motor.ligar(estado.volume, estado.mutado).catch(() => {});
    if (DEMO.includes('armar')) { armado = Math.min(47, tetoAtual()); usadasNoArmado.add('M1'); CV.armar(largada, performance.now() + 400); }
    if (DEMO.includes('desafio')) { CV.iniciarDesafio(estado, 'A', Date.now() - 18400); estado.desafio.acoes = 9; estado.desafio.mecanicas.add('M1').add('M2'); }
    if (DEMO.includes('historico')) {
      const t = Date.now();
      CV.aplicarVolume(estado, 38, { origem: 'largada', agora: t - 61000 });
      CV.aplicarVolume(estado, 24, { origem: 'largada', agora: t - 32000 });
      CV.alternarMudo(estado, t - 9000);
      CV.alternarMudo(estado, t - 4000);
      armado = estado.volume;
      mostrado = estado.volume;
    }
    render();
    requestAnimationFrame(quadro);
  }

  document.fonts.ready.then(iniciar);
})();
