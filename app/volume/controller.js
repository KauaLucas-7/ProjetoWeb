'use strict';
// Controlador do volume do PC (nível avançado, só no Electron): espelha o
// estado global do app (0..100 + mudo) no volume master do Windows, em rampa,
// e guarda o volume original para devolver ao fechar.
const RAMP_MS = 300;
const RAMP_STEP_MS = 30;

function assertPercent(p) {
  if (!Number.isInteger(p) || p < 0 || p > 100) throw new RangeError('volume precisa ser um inteiro 0..100');
}

function createVolumeController(backend, { rampMs = RAMP_MS, stepMs = RAMP_STEP_MS, sleep } = {}) {
  const wait = sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  let original = null; // { level, muted } ao abrir o app
  let current = null; // nível (0..1) aplicado por último
  let muted = false;
  let token = 0;

  async function ramp(target) {
    const my = ++token;
    const from = current ?? target;
    const steps = Math.max(1, Math.round(rampMs / stepMs));
    for (let i = 1; i <= steps; i++) {
      if (my !== token) return false; // um pedido mais novo assumiu
      const v = from + (target - from) * (i / steps);
      await backend.set(Math.round(v * 10000) / 10000);
      current = v;
      if (i < steps) await wait(stepMs);
    }
    current = target;
    return true;
  }

  return {
    async init() {
      const s = await backend.get();
      original = { level: s.level, muted: s.muted };
      current = s.level;
      muted = s.muted;
      return this.state();
    },
    state() {
      return {
        backend: backend.name,
        original,
        level: current,
        percent: current == null ? null : Math.round(current * 100),
        muted,
      };
    },
    // Aplica o estado do app: volume inteiro 0..100 e mudo.
    async apply(percent, wantMuted) {
      if (original == null) throw new Error('volume controller not initialised');
      assertPercent(percent);
      if (typeof wantMuted !== 'boolean') throw new TypeError('mudo precisa ser booleano');
      if (wantMuted !== muted) { await backend.setMuted(wantMuted); muted = wantMuted; }
      // no mudo o nível fica parado: ao sair do mudo o Windows volta para ele
      if (!wantMuted) await ramp(percent / 100);
      return this.state();
    },
    // Devolve o volume e o mudo que o PC tinha ao abrir o app.
    async restore() {
      if (!original) return this.state();
      await ramp(original.level);
      await backend.setMuted(original.muted);
      muted = original.muted;
      return this.state();
    },
  };
}

module.exports = { createVolumeController, assertPercent, RAMP_MS };
