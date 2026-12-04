// Roda dentro da página (executeJavaScript). Devolve { ok, falhas, log }.
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const $ = (id) => document.getElementById(id);
  const log = [];
  const falhas = [];
  let ok = 0;
  const confere = (nome, cond, detalhe = '') => {
    if (cond) { ok++; log.push(`ok   ${nome}`); } else { falhas.push(`${nome} ${detalhe}`); log.push(`FALHA ${nome} ${detalhe}`); }
  };
  const vol = () => Number($('currentVolume').textContent);
  const armado = () => Number($('armado').textContent.replace('%', ''));
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const tecla = (code) => { key('keydown', code); key('keyup', code); };

  // o volante recebe ponteiro sintético em volta do centro
  const wheel = $('wheel');
  const pe = (type, deg) => {
    const r = wheel.getBoundingClientRect();
    const a = (deg * Math.PI) / 180;
    wheel.dispatchEvent(new PointerEvent(type, {
      bubbles: true, pointerId: 1, button: 0,
      clientX: r.left + r.width / 2 + Math.cos(a) * 40, clientY: r.top + r.height / 2 + Math.sin(a) * 40,
    }));
  };
  const girar = (graus) => {
    pe('pointerdown', 0);
    const passo = graus > 0 ? 5 : -5;
    for (let a = passo; Math.abs(a) <= Math.abs(graus) + 2; a += passo) pe('pointermove', a);
    pe('pointerup', graus);
  };
  // gira de entalhe em entalhe até o valor armado chegar ao alvo, como quem olha o número
  const girarAte = (alvo) => {
    let ang = 0;
    pe('pointerdown', ang);
    for (let i = 0; i < 400 && armado() !== alvo; i++) { ang += armado() < alvo ? 5 : -5; pe('pointermove', ang); }
    pe('pointerup', ang);
  };
  const largada = async (esperaMs) => { tecla('Enter'); await sleep(esperaMs); tecla('Enter'); await sleep(400); };

  await document.fonts.ready;
  await sleep(700);

  confere('começa em volume moderado (30%)', vol() === 30, `vol=${vol()}`);
  confere('motor começa desligado', $('startAudio').getAttribute('aria-pressed') === 'false');

  // bloqueios com regra identificável
  pe('pointerdown', 0);
  confere('volante bloqueado sem motor', /bloqueado|motor desligado/.test($('volanteEstado').textContent), $('volanteEstado').textContent);

  // desafio A
  $('desafioSelect').value = 'A';
  $('btnDesafio').click();
  confere('desafio A começa', $('desafios').dataset.state === 'ativo');

  $('startAudio').click();
  await sleep(300);
  confere('motor liga', $('startAudio').getAttribute('aria-pressed') === 'true');
  confere('pista chegou à 4ª marcha (teto 70%)', document.querySelector('.tree').dataset.gear === '4');

  tecla('Digit6');
  confere('dígito sem embreagem não engata', armado() === 30, `armado=${armado()}`);
  key('keydown', 'KeyC'); key('keydown', 'Digit9'); key('keyup', 'Digit9'); key('keyup', 'KeyC');
  confere('limitador: C+9 para no teto da 4ª (70)', armado() === 70, `armado=${armado()}`);
  key('keydown', 'KeyC'); key('keydown', 'Digit6'); key('keyup', 'Digit6'); key('keyup', 'KeyC');
  confere('embreagem: C+6 põe a dezena (60)', armado() === 60, `armado=${armado()}`);

  girar(215);
  confere('volante: 7 entalhes de 30° (67)', armado() === 67, `armado=${armado()}`);
  girar(-35);
  confere('volante anti-horário tira 1 (66)', armado() === 66, `armado=${armado()}`);
  girar(35);
  confere('volume não muda só de armar', vol() === 30, `vol=${vol()}`);

  await largada(500);
  confere('largada antes do verde queima', /queimou/.test($('largadaEstado').textContent) && vol() === 30, $('largadaEstado').textContent);
  await largada(1700);
  confere('largada no verde aplica 67%', vol() === 67, `vol=${vol()}`);
  confere('desafio A concluído', $('desafios').dataset.state === 'concluido', $('desafioStatus').textContent);
  confere('métricas: tempo e ações registrados', /s$/.test($('metricaTempo').textContent) && Number($('metricaAcoes').textContent) > 0, `${$('metricaTempo').textContent} / ${$('metricaAcoes').textContent}`);
  confere('quatro mecânicas usadas', $('metricaMecanicas').textContent === 'M1 · M2 · M3 · M4', $('metricaMecanicas').textContent);
  log.push(`     resultado: ${$('desafioResultado').textContent}`);

  // desafio B: 23%
  $('desafioSelect').value = 'B';
  $('btnDesafio').click();
  key('keydown', 'KeyC'); key('keydown', 'Digit2'); key('keyup', 'Digit2'); key('keyup', 'KeyC');
  girarAte(23);
  confere('desafio B: C+2 e volante armam 23', armado() === 23, `armado=${armado()}`);
  await largada(1700);
  confere('desafio B concluído em 23%', vol() === 23 && $('desafios').dataset.state === 'concluido', `vol=${vol()}`);
  log.push(`     resultado: ${$('desafioResultado').textContent}`);

  // desafio D: parte de 10%; na 4ª o limitador segura em 70 (90 exige a 5ª, no drift)
  $('desafioSelect').value = 'D';
  $('btnDesafio').click();
  await sleep(400);
  confere('desafio D põe a partida em 10%', vol() === 10, `vol=${vol()}`);
  key('keydown', 'KeyC'); key('keydown', 'Digit9'); key('keyup', 'Digit9'); key('keyup', 'KeyC');
  confere('desafio D: na 4ª o limitador segura 90 em 70', armado() === 70 && /limitador/.test($('embreagemEstado').textContent), `armado=${armado()} ${$('embreagemEstado').textContent}`);
  $('btnDesafio').click(); // desistir
  confere('desistir encerra o desafio', $('desafios').dataset.state === 'livre');
  key('keydown', 'KeyC'); key('keydown', 'Digit6'); key('keyup', 'Digit6'); key('keyup', 'KeyC');
  girarAte(67);
  await largada(1700);
  confere('volta a 67% para o desafio C', vol() === 67, `vol=${vol()}`);

  // desafio C: mudo e voltar
  $('desafioSelect').value = 'C';
  $('btnDesafio').click();
  tecla('KeyM'); await sleep(400);
  confere('mudo leva a 0%', vol() === 0 && /MUDO/.test($('levelCaption').textContent), `vol=${vol()}`);
  tecla('KeyM'); await sleep(400);
  confere('fim do mudo volta ao anterior (67%)', vol() === 67, `vol=${vol()}`);
  confere('desafio C concluído', $('desafios').dataset.state === 'concluido');

  // histórico
  const linhas = [...$('historico').children].map((li) => `${li.children[1].textContent} ${li.children[2].textContent}`);
  confere('histórico registra as alterações', linhas[0] === '0→67 fim do mudo' && linhas[1] === '67→0 mudo' && linhas[2] === '10→67 largada' && linhas[3] === '23→10 partida do Desafio D' && linhas.at(-1) === '30→67 largada', linhas.join(' | '));

  // parar som: corta e trava
  $('stopAudio').click(); await sleep(100);
  confere('parar som desliga o motor e trava os controles', $('startAudio').getAttribute('aria-pressed') === 'false' && $('mechLargada').dataset.state === 'bloqueado');

  // reiniciar sem recarregar
  $('btnReiniciar').click(); await sleep(450);
  confere('reiniciar volta a 30%, 1ª marcha, histórico só com o reinício', vol() === 30 && document.querySelector('.tree').dataset.gear === '1' && $('historico').children.length === 1,
    `vol=${vol()} marcha=${document.querySelector('.tree').dataset.gear} hist=${$('historico').children.length}`);

  return { ok, falhas, log };
})();
