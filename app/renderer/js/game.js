// DriftBoost: o jogo na janela. Liga física, pontuação, desenho e a árvore
// de lâmpadas ao volume do PC (window.pcVolume, exposto pelo preload).
(function () {
  'use strict';
  const DB = window.DB;
  const C = DB.CONFIG;
  const GEARS = C.gears.count;
  const STEP = 1 / 120;
  const HIGH_BASE = 0.95; // acima disso as marchas não têm o que subir
  const SUGGESTED_BASE = 0.3;

  const $ = (id) => document.getElementById(id);
  const el = {
    canvas: $('track'), tree: document.querySelector('.tree'), level: $('level'), caption: $('levelCaption'),
    lamps: $('lamps'), nitroFill: $('nitroFill'), nitroLabel: $('nitroLabel'),
    notice: $('notice'), noticeText: $('noticeText'), noticeAction: $('noticeAction'),
    slip: $('slip'), slipEmpty: $('slipEmpty'), slipRows: $('slipRows'),
    kmh: $('kmh'), direct: $('direct'), directGears: $('directGears'), directBack: $('directBack'),
    pause: $('pause'), hint: $('hint'), btnDown: $('btnDown'), btnDirect: $('btnDirect'), btnStop: $('btnStop'), announce: $('announce'),
  };

  const params = new URLSearchParams(location.search);
  const DEMO = params.get('demo'); // uso interno, para capturas de tela

  // ------------------------------------------------------------ estado
  const track = DB.buildTrack();
  let car = DB.createCar(DB.startPose(track));
  const score = DB.createScore();
  const renderer = DB.createRenderer(el.canvas, track);
  const keys = new Set();
  const vol = { ok: false, levels: null, base: null, original: null, level: null, dryRun: false, error: null };
  let gear = 1; // marcha aplicada ao PC (= score.gearEarned)
  let shown = null; // número exibido no numeral grande (anima até o alvo)
  let warnedHearing = false;
  let directOpen = false;
  let blurred = false;
  let hitFlash = 0;
  let runNo = 0;
  let autopilot = false;
  let noticeKind = null;

  // ------------------------------------------------------------ árvore
  const lampEls = [];
  for (let g = 1; g <= GEARS; g++) {
    const li = document.createElement('li');
    li.className = 'lamp' + (g === GEARS ? ' is-top' : '');
    li.innerHTML =
      `<span class="lamp__gear">${g}ª</span>` +
      '<span class="lamp__pair" aria-hidden="true"><span class="lamp__bulb"></span><span class="lamp__bulb"></span></span>' +
      '<span class="lamp__pct">--%</span>';
    el.lamps.appendChild(li);
    lampEls.push(li);
  }

  const directBtns = [];
  for (let g = 1; g <= GEARS; g++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gearpick' + (g === GEARS ? ' is-top' : '');
    b.innerHTML = `<span class="lamp__bulb" aria-hidden="true"></span><span class="gearpick__n">${g}ª</span><span class="gearpick__pct">--%</span>`;
    b.addEventListener('click', () => setGearByUser(g));
    el.directGears.appendChild(b);
    directBtns.push(b);
  }

  const pct = (x) => `${Math.round(x * 100)}%`;
  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');

  function say(text) { el.announce.textContent = ''; requestAnimationFrame(() => { el.announce.textContent = text; }); }

  function paintLevels() {
    for (let g = 1; g <= GEARS; g++) {
      const label = vol.levels ? pct(vol.levels[g - 1]) : '--';
      lampEls[g - 1].querySelector('.lamp__pct').textContent = label;
      directBtns[g - 1].querySelector('.gearpick__pct').textContent = label;
    }
  }

  function paintGear(prev) {
    el.tree.dataset.gear = String(gear);
    for (let g = 1; g <= GEARS; g++) {
      const li = lampEls[g - 1];
      li.classList.toggle('is-lit', g <= gear);
      li.classList.toggle('is-current', g === gear);
      if (prev != null && g > prev && g <= gear) {
        li.classList.remove('is-warming');
        void li.offsetWidth;
        li.classList.add('is-warming');
      }
      directBtns[g - 1].setAttribute('aria-pressed', String(g === gear));
      directBtns[g - 1].classList.toggle('is-lit', g <= gear);
    }
    el.btnDown.disabled = gear <= 1;
  }

  // O numeral conta junto com a rampa do volume (300 ms).
  let countAnim = 0;
  function showLevel(target) {
    if (target == null) { el.level.textContent = '--%'; return; }
    const from = shown == null ? target : shown;
    const t0 = performance.now();
    const my = ++countAnim;
    const tick = (now) => {
      if (my !== countAnim) return;
      const k = Math.min(1, (now - t0) / 300);
      const e = 1 - Math.pow(1 - k, 3);
      shown = from + (target - from) * e;
      el.level.textContent = pct(shown);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function caption() {
    if (!vol.ok) return 'o volume do PC não está sendo controlado';
    if (vol.dryRun) return `simulação: o volume do PC não muda (começou em ${pct(vol.original.level)})`;
    return `volume do Windows · começou em ${pct(vol.original.level)}`;
  }

  function paintNitro() {
    const n = DB.nitro(score);
    el.nitroFill.style.width = `${(n * 100).toFixed(1)}%`;
    if (gear >= GEARS) {
      el.nitroLabel.innerHTML = '<span>6ª acesa: volume máximo</span>';
    } else {
      const a = DB.pointsToReach(gear);
      const b = DB.pointsToReach(gear + 1);
      el.nitroLabel.innerHTML = `<span>nitro para a ${gear + 1}ª</span><span>${fmt(score.points - a)} / ${fmt(b - a)}</span>`;
    }
  }

  // ------------------------------------------------------------ avisos
  function showNotice(kind, text, actionLabel, onAction, tone) {
    noticeKind = kind;
    el.notice.hidden = false;
    el.notice.dataset.tone = tone || 'amber';
    el.noticeText.textContent = text;
    if (actionLabel) {
      el.noticeAction.hidden = false;
      el.noticeAction.textContent = actionLabel;
      el.noticeAction.onclick = onAction;
    } else {
      el.noticeAction.hidden = true;
      el.noticeAction.onclick = null;
    }
    say(text);
  }
  function hideNotice(kind) {
    if (kind && noticeKind !== kind) return;
    noticeKind = null;
    el.notice.hidden = true;
  }

  function checkHighBase() {
    if (!vol.ok || vol.base < HIGH_BASE) { hideNotice('high'); return; }
    showNotice(
      'high',
      `PC já em ${pct(vol.base)}: as marchas não têm o que subir. Comece mais baixo e ganhe o volume no drift.`,
      `Começar de ${pct(SUGGESTED_BASE)}`,
      async () => {
        const r = await window.pcVolume.setBase(SUGGESTED_BASE);
        if (!r.ok) return volumeFailed(r.error);
        takeState(r.state);
        resetProgress(1);
        hideNotice('high');
        say(`Começando de ${pct(SUGGESTED_BASE)}.`);
      }
    );
  }

  function volumeFailed(msg) {
    showNotice('error', `O volume do PC não respondeu (${msg}). O jogo continua, mas o volume não muda.`, null, null, 'red');
  }

  // ------------------------------------------------------------ volume
  function takeState(s) {
    vol.base = s.base;
    vol.levels = s.levels;
    vol.original = s.original;
    vol.level = s.level;
    paintLevels();
  }

  async function applyGear(next, reason) {
    const prev = gear;
    gear = next;
    paintGear(prev);
    paintNitro();
    if (vol.ok) showLevel(vol.levels[gear - 1]);
    if (next > prev) say(`${gear}ª marcha${vol.ok ? `: PC em ${pct(vol.levels[gear - 1])}` : ''}.`);
    if (vol.ok) {
      const r = await window.pcVolume.setGear(gear);
      if (!r.ok) return volumeFailed(r.error);
      takeState(r.state);
    }
    if (gear >= 4 && !warnedHearing && reason !== 'restore') {
      warnedHearing = true;
      showNotice(
        'hearing',
        `PC em ${vol.ok ? pct(vol.levels[gear - 1]) : 'volume alto'}. De fone? Cuidado com os ouvidos. Q desce uma marcha.`,
        'Entendi',
        () => hideNotice('hearing')
      );
    }
  }

  function resetProgress(g) {
    score.gearEarned = g;
    score.points = DB.pointsToReach(g);
    score.combo = 1;
    score.run = null;
    const prev = gear;
    gear = g;
    paintGear(prev > g ? null : prev);
    paintNitro();
    if (vol.ok) showLevel(vol.levels[g - 1]);
  }

  // Descer ou escolher marcha é sempre ação do usuário.
  function setGearByUser(g) {
    if (g < 1 || g > GEARS || g === gear) return;
    score.gearEarned = g;
    score.points = DB.pointsToReach(g);
    applyGear(g, 'user');
  }

  async function stopAndRestore() {
    if (!vol.ok) { resetProgress(1); return; }
    el.btnStop.disabled = true;
    const r = await window.pcVolume.restore();
    el.btnStop.disabled = false;
    if (!r.ok) return volumeFailed(r.error);
    takeState(r.state);
    resetProgress(1);
    showLevel(r.state.original.level);
    hideNotice();
    checkHighBase();
    say(`Volume devolvido: ${pct(r.state.original.level)}.`);
  }

  // ------------------------------------------------------------ timeslip
  function printSlip(run) {
    runNo += 1;
    const now = new Date();
    const hh = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const rows = [
      ['Pontos', fmt(run.points)],
      ['Ângulo máx.', `${Math.round(run.maxAngle)}°`],
      ['Vel. máx.', `${Math.round(run.topKmh)} km/h`],
      ['Combo máx.', `${run.maxCombo}×`, true],
      ['Tempo', `${run.time.toFixed(1).replace('.', ',')} s`, true],
      ['Batida', run.crashed ? 'sim, −30% nitro' : 'não', true],
    ];
    const level = vol.ok ? pct(vol.levels[gear - 1]) : '--';
    el.slipRows.innerHTML =
      `<div class="slip__head"><span>DRIFT Nº ${String(runNo).padStart(2, '0')}</span><span>${hh}</span></div>` +
      rows.map(([k, v, extra]) => { const x = extra ? ' class="is-extra"' : ''; return `<dt${x}>${k}</dt><dd${x}>${v}</dd>`; }).join('') +
      `<div class="slip__total"><span>${gear}ª MARCHA</span><span>PC ${level}</span></div>`;
    el.slipRows.hidden = false;
    el.slipEmpty.hidden = true;
    el.slip.classList.remove('is-printing');
    void el.slip.offsetWidth;
    el.slip.classList.add('is-printing');
  }

  // ------------------------------------------------------------ modo direto / pausa
  function openDirect(open) {
    directOpen = open;
    el.direct.hidden = !open;
    el.hint.hidden = open;
    keys.clear();
    if (open) directBtns[gear - 1].focus();
    else el.canvas.focus?.();
  }

  // ------------------------------------------------------------ teclado
  const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') { openDirect(!directOpen); e.preventDefault(); return; }
    if (directOpen) return;
    if (e.code === 'KeyQ' && !e.repeat) { setGearByUser(gear - 1); return; }
    if (e.code === 'KeyR' && !e.repeat) { car = DB.createCar(DB.startPose(track)); renderer.resetWheels(); return; }
    if (GAME_KEYS.has(e.code)) {
      e.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (GAME_KEYS.has(e.code)) { keys.delete(e.code); e.preventDefault(); }
  });
  window.addEventListener('blur', () => { blurred = true; keys.clear(); el.pause.hidden = directOpen; });
  el.pause.addEventListener('click', () => window.focus());
  window.addEventListener('focus', () => { blurred = false; el.pause.hidden = true; });

  el.btnDown.addEventListener('click', () => setGearByUser(gear - 1));
  el.btnDirect.addEventListener('click', () => openDirect(true));
  el.directBack.addEventListener('click', () => openDirect(false));
  el.btnStop.addEventListener('click', stopAndRestore);

  function input() {
    if (autopilot) return DB.autopilot(car, track);
    const k = (a, b) => keys.has(a) || keys.has(b);
    return {
      throttle: (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0),
      steer: (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0),
      handbrake: keys.has('Space'),
    };
  }

  // ------------------------------------------------------------ loop
  function step(dt) {
    const inp = input();
    DB.stepCar(car, inp, dt);
    const hit = DB.collideWalls(car, track);
    if (hit.hit) hitFlash = 1;
    const ev = DB.stepScore(score, car, dt, hit.hit);
    renderer.update(car, score.drifting, inp.handbrake, dt);
    if (ev.runEnded) { printSlip(ev.runEnded); el.hint.classList.add('is-gone'); }
    if (score.gearEarned > gear) applyGear(score.gearEarned, 'drift');
    return inp;
  }

  let acc = 0;
  let last = performance.now();
  let lastInput = { throttle: 0, steer: 0, handbrake: false };
  let nitroClock = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const running = !directOpen && !(blurred && !autopilot) && document.visibilityState === 'visible';
    if (running) {
      acc += dt;
      while (acc >= STEP) { lastInput = step(STEP); acc -= STEP; }
      hitFlash = Math.max(0, hitFlash - dt * 3);
      nitroClock += dt;
      if (nitroClock > 0.1) { nitroClock = 0; paintNitro(); el.kmh.textContent = Math.round(DB.kmh(car.speed)); }
    }
    renderer.frame(car, score, { braking: lastInput.throttle < 0 || lastInput.handbrake, hitFlash });
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------ início
  async function start() {
    renderer.resize();
    window.addEventListener('resize', () => renderer.resize());
    paintGear(null);
    paintNitro();

    if (window.pcVolume) {
      try {
        const r = await window.pcVolume.init();
        if (r.ok) {
          vol.ok = true;
          vol.dryRun = !!r.dryRun;
          takeState(r.state);
          shown = r.state.level;
          el.level.textContent = pct(r.state.level);
          el.tree.dataset.state = 'on';
          checkHighBase();
        } else {
          vol.error = r.error;
        }
      } catch (e) {
        vol.error = e.message;
      }
    } else {
      vol.error = 'app aberto fora do DriftBoost Desktop';
    }
    if (!vol.ok) {
      el.tree.dataset.state = 'off';
      showNotice('error', `Sem acesso ao volume do Windows (${vol.error}). O jogo funciona, mas o volume do PC não muda.`, null, null, 'red');
    }
    el.caption.textContent = caption();

    if (DEMO === 'race' || DEMO === 'warn') {
      // pré-roda o piloto automático para a captura mostrar o jogo em andamento
      autopilot = true;
      const secs = DEMO === 'warn' ? 78 : 42;
      for (let t = 0; t < secs; t += STEP) step(STEP);
    } else if (DEMO === 'direct') {
      setGearByUser(3);
      openDirect(true);
    }
    requestAnimationFrame((t) => { last = t; loop(t); });
  }

  document.fonts.ready.then(start);
})();
