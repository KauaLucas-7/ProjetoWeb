// DriftBoost: desenho da pista em canvas (camadas: pista fixa, marcas de
// pneu que se apagam, fumaça, carro e o placar preso ao carro).
(function (root) {
  'use strict';
  const DB = root.DB;
  const C = DB.CONFIG;

  const COLORS = {
    night: '#0a0d10',
    asphalt: '#1a2127',
    asphaltEdge: '#161c21',
    paint: '#ebe6d8',
    kerbRed: '#c9332a',
    kerbWhite: '#e9e3d4',
    skid: 'rgba(4, 6, 8, 0.42)',
    car: '#efe9dc',
    carShade: '#cfc7b6',
    glass: '#141a1f',
    amber: '#ffb31a',
    green: '#36d26e',
    red: '#e8392b',
  };

  function makeLayer(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function strokeLoop(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.stroke();
  }

  function normalAt(pts, i) {
    const a = pts[(i - 1 + pts.length) % pts.length];
    const b = pts[(i + 1) % pts.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l };
  }

  function drawStatic(layer, track) {
    const { w, h } = C.world;
    const ctx = layer.getContext('2d');
    const pts = track.pts;
    const hw = track.halfWidth;
    ctx.fillStyle = COLORS.night;
    ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // zebras nas pontas dos laços (onde a curva aperta), por fora da faixa
    const tr = C.track;
    for (const side of [1, -1]) {
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (Math.abs(p.x - tr.cx) < tr.ax * 0.7) continue;
        const n = normalAt(pts, i);
        const q = pts[(i + 1) % pts.length];
        const off = (hw + 4) * side;
        ctx.strokeStyle = Math.floor(i / 3) % 2 ? COLORS.kerbRed : COLORS.kerbWhite;
        ctx.lineWidth = 9;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(p.x + n.x * off, p.y + n.y * off);
        ctx.lineTo(q.x + n.x * off, q.y + n.y * off);
        ctx.stroke();
      }
    }
    ctx.lineCap = 'round';

    // faixa branca de borda: pinta largo, depois o asfalto por cima
    ctx.strokeStyle = COLORS.paint;
    ctx.lineWidth = hw * 2 + 6;
    strokeLoop(ctx, pts);
    ctx.strokeStyle = COLORS.asphalt;
    ctx.lineWidth = hw * 2;
    strokeLoop(ctx, pts);

    // leve escurecimento perto das bordas (borracha acumulada fora do traçado)
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = hw * 2 - 10;
    strokeLoop(ctx, pts);
    ctx.strokeStyle = COLORS.asphalt;
    ctx.lineWidth = hw * 2 - 26;
    strokeLoop(ctx, pts);

    // largada: quadriculado atravessando a pista
    const start = DB.startPose(track);
    const k = Math.floor(pts.length * 0.02);
    const n = normalAt(pts, k);
    const t = { x: n.y, y: -n.x };
    const cell = 9;
    for (let row = 0; row < 2; row++) {
      for (let j = -Math.floor(hw / cell); j < Math.floor(hw / cell); j++) {
        ctx.fillStyle = (j + row) % 2 === 0 ? COLORS.paint : '#0e1316';
        const cx = start.x + n.x * (j * cell) - t.x * (row * cell + 26);
        const cy = start.y + n.y * (j * cell) - t.y * (row * cell + 26);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(Math.atan2(n.y, n.x));
        ctx.fillRect(0, 0, cell, cell);
        ctx.restore();
      }
    }
  }

  function createRenderer(canvas, track) {
    const { w, h } = C.world;
    const stat = makeLayer(w, h);
    drawStatic(stat, track);
    const skids = makeLayer(w * 2, h * 2); // marcas em 2× para ficarem nítidas
    const sctx = skids.getContext('2d');
    sctx.scale(2, 2);
    const ctx = canvas.getContext('2d');
    const smoke = [];
    let view = { scale: 1, ox: 0, oy: 0 };
    let lastWheels = null;
    let fadeClock = 0;

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      const scale = Math.min(canvas.width / w, canvas.height / h);
      view = { scale, ox: (canvas.width - w * scale) / 2, oy: (canvas.height - h * scale) / 2 };
    }

    function rearWheels(car) {
      const fx = Math.cos(car.heading);
      const fy = Math.sin(car.heading);
      const back = -C.car.length * 0.32;
      const side = C.car.width * 0.42;
      return [
        { x: car.x + fx * back - fy * side, y: car.y + fy * back + fx * side },
        { x: car.x + fx * back + fy * side, y: car.y + fy * back - fx * side },
      ];
    }

    function update(car, drifting, handbrake, dt) {
      // marcas de pneu
      const wheels = rearWheels(car);
      if ((drifting || handbrake) && car.speed > 40 && lastWheels) {
        sctx.strokeStyle = COLORS.skid;
        sctx.lineWidth = 4.5;
        sctx.lineCap = 'round';
        for (let i = 0; i < 2; i++) {
          sctx.beginPath();
          sctx.moveTo(lastWheels[i].x, lastWheels[i].y);
          sctx.lineTo(wheels[i].x, wheels[i].y);
          sctx.stroke();
        }
        // fumaça
        if (drifting && Math.random() < 0.85) {
          for (const p of wheels) {
            smoke.push({
              x: p.x, y: p.y,
              vx: -car.vx * 0.08 + (Math.random() - 0.5) * 30,
              vy: -car.vy * 0.08 + (Math.random() - 0.5) * 30,
              r: 6 + Math.random() * 6, life: 0, max: 0.9 + Math.random() * 0.7,
            });
          }
        }
      }
      lastWheels = wheels;

      // as marcas se apagam devagar: a pista guarda só a história recente
      fadeClock += dt;
      if (fadeClock > 0.25) {
        fadeClock = 0;
        sctx.save();
        sctx.setTransform(1, 0, 0, 1, 0, 0);
        sctx.globalCompositeOperation = 'destination-out';
        sctx.fillStyle = 'rgba(0,0,0,0.035)';
        sctx.fillRect(0, 0, skids.width, skids.height);
        sctx.restore();
      }

      for (let i = smoke.length - 1; i >= 0; i--) {
        const p = smoke[i];
        p.life += dt;
        if (p.life > p.max) { smoke.splice(i, 1); continue; }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.r += 26 * dt;
      }
      if (smoke.length > 260) smoke.splice(0, smoke.length - 260);
    }

    function drawCar(car, braking) {
      const L = C.car.length;
      const W = C.car.width;
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.heading);
      // sombra
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.roundRect(-L / 2 + 2, -W / 2 + 3, L, W, 5);
      ctx.fill();
      // carroceria
      ctx.fillStyle = COLORS.car;
      ctx.beginPath();
      ctx.roundRect(-L / 2, -W / 2, L, W, 5);
      ctx.fill();
      ctx.fillStyle = COLORS.carShade;
      ctx.fillRect(-L / 2 + 4, -W / 2 + 2, L - 8, 2);
      ctx.fillRect(-L / 2 + 4, W / 2 - 4, L - 8, 2);
      // vidros
      ctx.fillStyle = COLORS.glass;
      ctx.beginPath();
      ctx.roundRect(L * 0.06, -W / 2 + 2.5, L * 0.2, W - 5, 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-L * 0.34, -W / 2 + 3, L * 0.13, W - 6, 2);
      ctx.fill();
      // faróis e lanternas
      ctx.fillStyle = COLORS.amber;
      ctx.fillRect(L / 2 - 2, -W / 2 + 2, 2, 4);
      ctx.fillRect(L / 2 - 2, W / 2 - 6, 2, 4);
      ctx.fillStyle = braking ? '#ff4433' : '#7a1d17';
      ctx.fillRect(-L / 2, -W / 2 + 2, 2, 4);
      ctx.fillRect(-L / 2, W / 2 - 6, 2, 4);
      if (braking) {
        ctx.fillStyle = 'rgba(255,60,40,0.25)';
        ctx.fillRect(-L / 2 - 10, -W / 2, 10, W);
      }
      ctx.restore();
    }

    function drawTag(car, score) {
      if (!score.run || score.run.points < 1) return;
      const pts = Math.round(score.run.points).toLocaleString('pt-BR');
      const x = car.x + 26;
      const y = car.y - 30;
      ctx.save();
      ctx.font = '800 30px "Barlow Condensed", sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = 5;
      ctx.strokeStyle = COLORS.night;
      ctx.strokeText(`+${pts}`, x, y);
      ctx.fillStyle = COLORS.paint;
      ctx.fillText(`+${pts}`, x, y);
      const wPts = ctx.measureText(`+${pts}`).width;
      ctx.font = '800 22px "Barlow Condensed", sans-serif';
      ctx.fillStyle = score.combo >= 5 ? COLORS.green : COLORS.amber;
      ctx.strokeText(`×${score.combo}`, x + wPts + 8, y);
      ctx.fillText(`×${score.combo}`, x + wPts + 8, y);
      ctx.restore();
    }

    function frame(car, score, flags) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = COLORS.night;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
      ctx.drawImage(stat, 0, 0, w, h);
      ctx.drawImage(skids, 0, 0, w, h);
      for (const p of smoke) {
        const a = 0.22 * (1 - p.life / p.max);
        ctx.fillStyle = `rgba(214, 214, 206, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      drawCar(car, flags.braking);
      drawTag(car, score);
      if (flags.hitFlash > 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = `rgba(232, 57, 43, ${(flags.hitFlash * 0.22).toFixed(3)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }

    function clearSkids() {
      sctx.save();
      sctx.setTransform(1, 0, 0, 1, 0, 0);
      sctx.clearRect(0, 0, skids.width, skids.height);
      sctx.restore();
      smoke.length = 0;
      lastWheels = null;
    }

    return { resize, update, frame, clearSkids, resetWheels: () => { lastWheels = null; } };
  }

  DB.createRenderer = createRenderer;
})(self);
