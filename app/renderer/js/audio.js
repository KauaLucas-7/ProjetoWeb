// Central de Volume: o tom de teste (RF04), um "motor" feito com Web Audio.
// Oscilador triangular grave → passa-baixa → GainNode. O ganho segue o
// estado de volume; a altura do tom segue a velocidade do carro.
(function () {
  'use strict';

  const GANHO_MAX = 0.22; // conservador: 100% do app ainda é um tom moderado
  const HZ_PARADO = 92; // grave e confortável (nada de tom agudo)
  const HZ_MAX = 196;
  const SUAVE = 0.04; // constante de tempo das rampas (s): sem estalos

  function criarMotor() {
    let ctx = null;
    let osc = null;
    let ganho = null;
    let ligado = false;
    let alvo = 0;

    function alvoGanho(volume, mutado) {
      return mutado ? 0 : GANHO_MAX * (volume / 100);
    }

    return {
      get ligado() { return ligado; },
      get disponivel() { return typeof (window.AudioContext || window.webkitAudioContext) === 'function'; },

      // Precisa de um gesto do usuário (política de autoplay do navegador).
      async ligar(volume, mutado) {
        if (ligado) return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) throw new Error('este navegador não tem Web Audio');
        ctx = ctx || new AC();
        if (ctx.state === 'suspended') await ctx.resume();
        osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = HZ_PARADO;
        const filtro = ctx.createBiquadFilter();
        filtro.type = 'lowpass';
        filtro.frequency.value = 900;
        ganho = ctx.createGain();
        ganho.gain.value = 0; // entra do silêncio até o volume atual
        osc.connect(filtro).connect(ganho).connect(ctx.destination);
        osc.start();
        ligado = true;
        alvo = alvoGanho(volume, mutado);
        ganho.gain.setTargetAtTime(alvo, ctx.currentTime, SUAVE * 2);
      },

      // Corta o som na hora (saída de segurança sempre disponível).
      parar() {
        if (!ligado) return;
        const t = ctx.currentTime;
        ganho.gain.cancelScheduledValues(t);
        ganho.gain.setValueAtTime(ganho.gain.value, t);
        ganho.gain.linearRampToValueAtTime(0, t + 0.03);
        osc.stop(t + 0.05);
        ligado = false;
      },

      definirVolume(volume, mutado) {
        alvo = alvoGanho(volume, mutado);
        if (!ligado) return;
        ganho.gain.setTargetAtTime(alvo, ctx.currentTime, SUAVE);
      },

      // 0..1: o motor sobe de giro com a velocidade do carro.
      definirRotacao(r) {
        if (!ligado) return;
        const k = Math.max(0, Math.min(1, r));
        osc.frequency.setTargetAtTime(HZ_PARADO + (HZ_MAX - HZ_PARADO) * k, ctx.currentTime, 0.08);
      },
    };
  }

  window.CV = Object.assign(window.CV || {}, { criarMotor, GANHO_MAX });
})();
