// DriftBoost: a pista (mecânica M4). Liga física, pontuação, desenho e a
// árvore de lâmpadas. Não mexe em volume: avisa o app quando a marcha muda
// (window.Drift.aoMudarMarcha) e o app usa a marcha como limitador.
(function () {
  'use strict';
  const DB = window.DB;
  const CV = window.CV;
  const GEARS = DB.CONFIG.gears.count;
  const STEP = 1 / 120;

  const $ = (id) => document.getElementById(id);
  const el = {
    canvas: $('track'), tree: document.querySelector('.tree'),
    lamps: $('lamps'), nitroFill: $('nitroFill'), nitroLabel: $('nitroLabel'),
    kmh: $('kmh'), pause: $('pause'), hint: $('hint'), btnDown: $('btnDown'),
  };

  const params = new URLSearchParams(location.search);
  const DEMO = (params.get('demo') || '').split(','); // uso interno, para capturas de tela

  // ------------------------------------------------------------ estado da pista
  const track = DB.buildTrack();
  let car = DB.createCar(DB.startPose(track));
  let score = DB.createScore();
  const renderer = DB.createRenderer(el.canvas, track);
  const keys = new Set();
  let gear = 1;
  let paused = false;
  let blurred = false;
  let hitFlash = 0;
  let autopilot = false;
  const ouvintes = [];

  // ------------------------------------------------------------ árvore (limitador)
  const lampEls = [];
  for (let g = 1; g <= GEARS; g++) {
    const li = document.createElement('li');
    li.className = 'lamp' + (g === GEARS ? ' is-top' : '');
    const n = document.createElement('span');
    n.className = 'lamp__gear';
    n.textContent = `${g}ª`;
    const pair = document.createElement('span');
    pair.className = 'lamp__pair';
    pair.setAttribute('aria-hidden', 'true');
    pair.append(document.createElement('span'), document.createElement('span'));
    pair.querySelectorAll('span').forEach((b) => { b.className = 'lamp__bulb'; });
    const p = document.createElement('span');
    p.className = 'lamp__pct';
    p.textContent = `${CV.teto(g)}%`;
    li.append(n, pair, p);
    el.lamps.appendChild(li);
    lampEls.push(li);
  }

  const fmt = (n) => Math.round(n).toLocaleString('pt-BR');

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
    }
    el.btnDown.disabled = gear <= 1;
  }

  function paintNitro() {
    const n = DB.nitro(score);
    el.nitroFill.style.width = `${(n * 100).toFixed(1)}%`;
    el.nitroLabel.textContent = '';
    if (gear >= GEARS) {
      el.nitroLabel.append(Object.assign(document.createElement('span'), { textContent: '6ª acesa: limitador em 100%' }));
    } else {
      const a = DB.pointsToReach(gear);
      const b = DB.pointsToReach(gear + 1);
      el.nitroLabel.append(
        Object.assign(document.createElement('span'), { textContent: `nitro para a ${gear + 1}ª (até ${CV.teto(gear + 1)}%)` }),
        Object.assign(document.createElement('span'), { textContent: `${fmt(score.points - a)} / ${fmt(b - a)}` })
      );
    }
  }

  function setGear(next, origem) {
    const prev = gear;
    if (next === prev) return;
    gear = next;
    paintGear(prev);
    paintNitro();
    for (const fn of ouvintes) fn(gear, prev, origem);
  }

  // Descer é sempre ação do usuário; subir só pelo drift.
  function descer() {
    if (gear <= 1) return;
    score.gearEarned = gear - 1;
    score.points = DB.pointsToReach(gear - 1);
    setGear(gear - 1, 'usuario');
  }

  function recolocar() { car = DB.createCar(DB.startPose(track)); renderer.resetWheels(); }

  function setPaused(p) {
    paused = p;
    keys.clear();
    el.pause.hidden = !(paused || blurred);
  }

  // ------------------------------------------------------------ teclado
  const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
  const editing = (t) => t && (t.tagName === 'SELECT' || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
  window.addEventListener('keydown', (e) => {
    if (editing(e.target)) return;
    if (e.code === 'Escape') { setPaused(!paused); e.preventDefault(); return; }
    if (e.code === 'KeyQ' && !e.repeat) { descer(); return; }
    if (e.code === 'KeyR' && !e.repeat) { recolocar(); return; }
    if (GAME_KEYS.has(e.code)) {
      e.preventDefault();
      if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
      keys.add(e.code);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (GAME_KEYS.has(e.code)) { keys.delete(e.code); e.preventDefault(); }
  });
  window.addEventListener('blur', () => { blurred = true; keys.clear(); el.pause.hidden = false; });
  window.addEventListener('focus', () => { blurred = false; el.pause.hidden = !paused; });
  el.pause.addEventListener('click', () => { window.focus(); setPaused(false); });
  el.btnDown.addEventListener('click', descer);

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
    if (ev.runEnded) el.hint.classList.add('is-gone');
    if (score.gearEarned > gear) setGear(score.gearEarned, 'drift');
    return inp;
  }

  let acc = 0;
  let last = performance.now();
  let lastInput = { throttle: 0, steer: 0, handbrake: false };
  let nitroClock = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const running = !paused && !(blurred && !autopilot) && document.visibilityState === 'visible';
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

  // ------------------------------------------------------------ API para o app
  window.Drift = {
    get marcha() { return gear; },
    get rotacao() { return Math.min(1, car.speed / DB.CONFIG.car.maxSpeed); },
    aoMudarMarcha(fn) { ouvintes.push(fn); },
    // RF10: volta à 1ª, zera nitro e recoloca o carro.
    reiniciar() {
      score = DB.createScore();
      recolocar();
      el.hint.classList.remove('is-gone');
      setGear(1, 'reinicio');
      paintGear(null);
      paintNitro();
    },
  };

  function start() {
    renderer.resize();
    window.addEventListener('resize', () => renderer.resize());
    paintGear(null);
    paintNitro();
    if (DEMO.includes('race') || DEMO.includes('gear5')) {
      // pré-roda o piloto automático para a captura mostrar o jogo em andamento
      autopilot = true;
      const secs = DEMO.includes('gear5') ? 75 : 30;
      for (let t = 0; t < secs; t += STEP) step(STEP);
      // depois do pré-aquecimento a pista volta para o jogador (marcha estável)
      if (!DEMO.includes('auto')) autopilot = false;
    }
    requestAnimationFrame((t) => { last = t; loop(t); });
  }

  document.fonts.ready.then(start);
})();
