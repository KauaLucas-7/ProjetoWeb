'use strict';
// Controlador do volume do PC: guarda o volume original, calcula o nível de
// cada marcha e aplica as trocas em rampa. É a única parte que decide o que
// vai para o Windows; o jogo só pede "marcha N".
const { gearLevel, gearLevels, CONFIG } = require('../renderer/js/core.js');

const RAMP_MS = 300;
const RAMP_STEP_MS = 30;
const MIN_BASE = 0.05;

function createVolumeController(backend, { rampMs = RAMP_MS, stepMs = RAMP_STEP_MS, sleep } = {}) {
  const wait = sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  let original = null; // { level, muted } ao abrir o app
  let base = null; // nível da 1ª marcha
  let current = null; // nível aplicado por último
  let gear = 1;
  let token = 0;
  let unmuted = false;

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
      base = s.level;
      current = s.level;
      gear = 1;
      return this.state();
    },
    state() {
      return {
        backend: backend.name,
        original,
        base,
        gear,
        level: current,
        levels: base == null ? null : gearLevels(base),
        gears: CONFIG.gears.count,
      };
    },
    async setGear(n) {
      if (base == null) throw new Error('volume controller not initialised');
      const target = gearLevel(n, base); // valida 1..6 e lança se não for
      gear = n;
      // PC no mudo ao abrir: subir a marcha tira do mudo uma vez ("Parar" devolve).
      if (original.muted && !unmuted) { await backend.setMuted(false); unmuted = true; }
      await ramp(target);
      return this.state();
    },
    // "Começar de X%": só quando o PC já está alto demais para ter o que subir.
    async setBase(level) {
      if (typeof level !== 'number' || !Number.isFinite(level) || level < MIN_BASE || level > 1) {
        throw new RangeError(`base must be ${MIN_BASE}..1`);
      }
      base = Math.round(level * 100) / 100;
      gear = 1;
      await ramp(base);
      return this.state();
    },
    async restore() {
      if (!original) return this.state();
      await ramp(original.level);
      await backend.setMuted(original.muted);
      unmuted = false;
      base = original.level;
      gear = 1;
      return this.state();
    },
  };
}

module.exports = { createVolumeController, RAMP_MS, MIN_BASE };
