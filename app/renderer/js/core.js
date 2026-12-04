// DriftBoost: núcleo do jogo (sem DOM). Roda no renderer (script clássico,
// expõe window.DB) e no Node (require), para os testes e para o processo
// principal reaproveitar a regra das marchas.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DB = Object.assign(root.DB || {}, api);
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------------------------------------------------------------- config
  const CONFIG = {
    world: { w: 1200, h: 720 },
    track: { cx: 600, cy: 360, ax: 470, ay: 250, halfWidth: 78, samples: 480 },
    car: {
      accel: 520, // px/s² com acelerador cheio
      brake: 760,
      rollDrag: 0.9, // 1/s
      maxSpeed: 430, // px/s
      steerRate: 3.1, // rad/s na velocidade máxima
      grip: 0.8, // fração da velocidade lateral mantida por frame a 60 fps
      handbrakeGrip: 0.96,
      powerSlideGrip: 0.94, // acelerando com o carro já de lado
      slideHoldDeg: 18, // ângulo a partir do qual o acelerador segura o drift
      length: 34,
      width: 17,
    },
    drift: {
      minAngleDeg: 15,
      minSpeedRatio: 0.4,
      comboStepS: 2,
      comboMax: 5,
      comboGraceS: 1,
      wallNitroLoss: 0.3,
      // Multiplica v·sen(θ)·combo (v em km/h). Com 1×, a 6ª marcha levava ~12 min
      // de drift perfeito; com 4×, 2 a 3 min.
      pointsScale: 4,
    },
    gears: { count: 6, pointsPerGear: 1000 },
    kmhAtMax: 180, // conversão px/s → km/h exibida e usada na pontuação
  };

  // ---------------------------------------------------------------- marchas → volume
  // 1ª = volume com que o PC começou; 6ª = 100%; passos iguais no meio.
  function gearLevel(gear, base) {
    if (!Number.isInteger(gear) || gear < 1 || gear > CONFIG.gears.count) {
      throw new RangeError('gear must be an integer 1..6');
    }
    if (typeof base !== 'number' || !Number.isFinite(base) || base < 0 || base > 1) {
      throw new RangeError('base must be 0..1');
    }
    const t = (gear - 1) / (CONFIG.gears.count - 1);
    return Math.round((base + (1 - base) * t) * 100) / 100;
  }

  function gearLevels(base) {
    const out = [];
    for (let g = 1; g <= CONFIG.gears.count; g++) out.push(gearLevel(g, base));
    return out;
  }

  // Pontos acumulados para chegar a cada marcha: 2ª = 1000, 3ª = 3000 ... 6ª = 15000.
  function pointsToReach(gear) {
    let total = 0;
    for (let n = 1; n < gear; n++) total += CONFIG.gears.pointsPerGear * n;
    return total;
  }

  function gearForPoints(points) {
    let g = 1;
    while (g < CONFIG.gears.count && points >= pointsToReach(g + 1)) g++;
    return g;
  }

  // ---------------------------------------------------------------- pista em "8"
  // Lemniscata de Gerono: x = cx + ax·sin t, y = cy + ay·sin t·cos t.
  function trackPoint(t, tr = CONFIG.track) {
    const s = Math.sin(t);
    return { x: tr.cx + tr.ax * s, y: tr.cy + tr.ay * s * Math.cos(t) };
  }

  function buildTrack(tr = CONFIG.track) {
    const pts = [];
    for (let i = 0; i < tr.samples; i++) {
      const t = (i / tr.samples) * Math.PI * 2;
      pts.push(trackPoint(t, tr));
    }
    return { pts, halfWidth: tr.halfWidth };
  }

  // Ponto mais próximo da linha central (segmentos), com a distância.
  function nearestOnTrack(track, x, y) {
    const pts = track.pts;
    let best = { d2: Infinity, x: 0, y: 0, i: 0 };
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      let u = len2 ? ((x - a.x) * dx + (y - a.y) * dy) / len2 : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const px = a.x + dx * u;
      const py = a.y + dy * u;
      const d2 = (x - px) * (x - px) + (y - py) * (y - py);
      if (d2 < best.d2) best = { d2, x: px, y: py, i };
    }
    return { x: best.x, y: best.y, dist: Math.sqrt(best.d2), index: best.i };
  }

  function startPose(track) {
    // Começa na reta que cruza o centro, apontando para a direita-baixo.
    const n = track.pts.length;
    const a = track.pts[Math.floor(n * 0.02)];
    const b = track.pts[Math.floor(n * 0.02) + 1];
    return { x: a.x, y: a.y, heading: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  // ---------------------------------------------------------------- carro
  function createCar(pose) {
    return { x: pose.x, y: pose.y, heading: pose.heading, vx: 0, vy: 0, driftAngle: 0, speed: 0 };
  }

  // input: { throttle: -1..1, steer: -1..1, handbrake: bool }
  function stepCar(c, input, dt, cfg = CONFIG.car) {
    const fx = Math.cos(c.heading);
    const fy = Math.sin(c.heading);
    let fwd = c.vx * fx + c.vy * fy; // componente frontal
    let lat = -c.vx * fy + c.vy * fx; // componente lateral

    const push = input.throttle > 0 ? cfg.accel : cfg.brake;
    fwd += (input.throttle * push - fwd * cfg.rollDrag) * dt;
    if (fwd > cfg.maxSpeed) fwd = cfg.maxSpeed;
    if (fwd < -cfg.maxSpeed * 0.35) fwd = -cfg.maxSpeed * 0.35;

    // Já de lado e no acelerador, a traseira patina e segura o drift; solte o
    // acelerador e o carro volta a agarrar (grip normal do documento).
    const sliding = Math.abs(lat) > Math.abs(fwd) * Math.tan((cfg.slideHoldDeg * Math.PI) / 180);
    const grip = input.handbrake
      ? cfg.handbrakeGrip
      : sliding && input.throttle > 0
        ? cfg.powerSlideGrip
        : cfg.grip;
    lat *= Math.pow(grip, dt * 60); // independente do fps
    if (input.handbrake) fwd *= Math.pow(0.985, dt * 60); // freio de mão segura um pouco

    const fatorVel = Math.min(Math.abs(fwd) / cfg.maxSpeed, 1);
    const dir = fwd >= 0 ? 1 : -1;
    c.heading += input.steer * cfg.steerRate * fatorVel * dir * dt;

    // A velocidade é recomposta no heading antigo: ao girar, parte dela vira
    // lateral no próximo passo. É isso que cria o ângulo de drift.
    c.vx = fwd * fx - lat * fy;
    c.vy = fwd * fy + lat * fx;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.speed = Math.hypot(c.vx, c.vy);
    const nx = Math.cos(c.heading);
    const ny = Math.sin(c.heading);
    const f2 = c.vx * nx + c.vy * ny;
    const l2 = -c.vx * ny + c.vy * nx;
    c.driftAngle = c.speed > 1 ? Math.atan2(Math.abs(l2), Math.abs(f2)) : 0;
    return c;
  }

  // Parede: se o carro sai da faixa, volta para a borda e perde velocidade.
  function collideWalls(c, track) {
    const near = nearestOnTrack(track, c.x, c.y);
    const limit = track.halfWidth - CONFIG.car.width * 0.5;
    if (near.dist <= limit) return { hit: false, impact: 0, dist: near.dist };
    const nx = (c.x - near.x) / (near.dist || 1);
    const ny = (c.y - near.y) / (near.dist || 1);
    c.x = near.x + nx * limit;
    c.y = near.y + ny * limit;
    const vn = c.vx * nx + c.vy * ny; // velocidade contra a parede
    if (vn > 0) {
      c.vx -= nx * vn * 1.4;
      c.vy -= ny * vn * 1.4;
    }
    c.vx *= 0.7;
    c.vy *= 0.7;
    c.speed = Math.hypot(c.vx, c.vy);
    return { hit: vn > 40, impact: Math.max(vn, 0), dist: near.dist };
  }

  // ---------------------------------------------------------------- pontuação
  function createScore() {
    return {
      points: 0, // pontos totais acumulados (definem a marcha conquistada)
      gearEarned: 1, // marcha mais alta conquistada no jogo (nunca desce sozinha)
      combo: 1,
      driftTime: 0, // tempo de drift contínuo
      sinceDrift: 99, // tempo desde o último quadro em drift
      drifting: false,
      run: null, // drift em andamento: { points, maxAngle, time, maxCombo }
      lastRun: null, // último drift terminado (vira o "timeslip")
    };
  }

  function isDrifting(car, cfg = CONFIG) {
    const angle = (car.driftAngle * 180) / Math.PI;
    return angle > cfg.drift.minAngleDeg && car.speed > cfg.car.maxSpeed * cfg.drift.minSpeedRatio;
  }

  function kmh(speed, cfg = CONFIG) {
    return (speed / cfg.car.maxSpeed) * cfg.kmhAtMax;
  }

  // Avança a pontuação um passo. Retorna eventos: { gearUp, runEnded }.
  function stepScore(s, car, dt, hitWall, cfg = CONFIG) {
    const ev = { gearUp: 0, runEnded: null };
    const drifting = isDrifting(car, cfg);

    if (hitWall) {
      s.combo = 1;
      s.driftTime = 0;
      // Tira 30% da barra de nitro atual, nunca a marcha já conquistada.
      const floor = pointsToReach(s.gearEarned);
      s.points = floor + (s.points - floor) * (1 - cfg.drift.wallNitroLoss);
      if (s.run) { s.run.crashed = true; }
    }

    if (drifting) {
      s.sinceDrift = 0;
      s.driftTime += dt;
      s.combo = Math.min(cfg.drift.comboMax, 1 + Math.floor(s.driftTime / cfg.drift.comboStepS));
      const pts = kmh(car.speed, cfg) * Math.sin(car.driftAngle) * s.combo * cfg.drift.pointsScale * dt;
      s.points += pts;
      if (!s.run) s.run = { points: 0, maxAngle: 0, time: 0, maxCombo: 1, topKmh: 0, crashed: false };
      s.run.points += pts;
      s.run.time += dt;
      s.run.maxAngle = Math.max(s.run.maxAngle, (car.driftAngle * 180) / Math.PI);
      s.run.maxCombo = Math.max(s.run.maxCombo, s.combo);
      s.run.topKmh = Math.max(s.run.topKmh, kmh(car.speed, cfg));
    } else {
      s.sinceDrift += dt;
      if (s.sinceDrift > cfg.drift.comboGraceS) {
        s.combo = 1;
        s.driftTime = 0;
        if (s.run) {
          if (s.run.time >= 0.3) { s.lastRun = s.run; ev.runEnded = s.run; }
          s.run = null;
        }
      }
    }
    s.drifting = drifting;

    const g = gearForPoints(s.points);
    if (g > s.gearEarned) { ev.gearUp = g - s.gearEarned; s.gearEarned = g; }
    return ev;
  }

  // Progresso (0..1) da barra de nitro dentro da marcha conquistada.
  function nitro(s) {
    if (s.gearEarned >= CONFIG.gears.count) return 1;
    const a = pointsToReach(s.gearEarned);
    const b = pointsToReach(s.gearEarned + 1);
    return Math.max(0, Math.min(1, (s.points - a) / (b - a)));
  }

  // Piloto automático: segue a linha central e puxa o freio de mão nas
  // curvas. Usado nas capturas de tela e no teste de ponta a ponta.
  function autopilot(car, track, opts = {}) {
    const near = nearestOnTrack(track, car.x, car.y);
    const n = track.pts.length;
    const ahead = track.pts[(near.index + (opts.lookAhead || 24)) % n];
    let want = Math.atan2(ahead.y - car.y, ahead.x - car.x) - car.heading;
    while (want > Math.PI) want -= Math.PI * 2;
    while (want < -Math.PI) want += Math.PI * 2;
    const steer = Math.max(-1, Math.min(1, want * 1.8));
    const handbrake = Math.abs(want) > 0.2 && car.speed > CONFIG.car.maxSpeed * 0.5 && car.driftAngle < 0.3;
    return { throttle: 1, steer, handbrake };
  }

  return {
    CONFIG,
    autopilot,
    gearLevel,
    gearLevels,
    pointsToReach,
    gearForPoints,
    trackPoint,
    buildTrack,
    nearestOnTrack,
    startPose,
    createCar,
    stepCar,
    collideWalls,
    createScore,
    isDrifting,
    stepScore,
    nitro,
    kmh,
  };
});
