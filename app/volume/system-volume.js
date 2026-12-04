'use strict';
// Backends de volume do sistema. Todos têm a mesma interface:
//   get() -> Promise<{ level: 0..1, muted: boolean }>
//   set(level 0..1) -> Promise<void>
//   setMuted(bool) -> Promise<void>
//   close()
// Os valores já chegam validados (ver gear-volume.js); aqui ainda há uma
// segunda checagem antes de qualquer coisa sair para o processo do Windows.
const { spawn } = require('node:child_process');
const path = require('node:path');

function assertLevel(level) {
  if (typeof level !== 'number' || !Number.isFinite(level) || level < 0 || level > 1) {
    throw new RangeError('level must be a number 0..1');
  }
}

function createWindowsBackend({ scriptPath = path.join(__dirname, 'windows-volume.ps1') } = {}) {
  const child = spawn(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] }
  );
  const pending = [];
  let buffer = '';
  let stderr = '';
  let alive = true;
  let readyResolve;
  let readyReject;
  const ready = new Promise((res, rej) => { readyResolve = res; readyReject = rej; });

  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.ready) { readyResolve(); continue; }
      const p = pending.shift();
      if (!p) continue;
      if (msg.ok) p.resolve(msg); else p.reject(new Error(msg.error || 'volume helper error'));
    }
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (c) => { stderr = (stderr + c).slice(-2000); });
  const fail = (why) => {
    if (!alive) return;
    alive = false;
    const err = new Error(`${why}${stderr ? `: ${stderr.trim()}` : ''}`);
    readyReject(err);
    while (pending.length) pending.shift().reject(err);
  };
  child.on('exit', (code) => fail(`volume helper exited (${code})`));
  child.on('error', (e) => fail(`volume helper failed to start (${e.message})`));

  async function send(cmd) {
    await ready;
    if (!alive) throw new Error('volume helper is not running');
    return new Promise((resolve, reject) => {
      pending.push({ resolve, reject });
      child.stdin.write(cmd + '\n');
    });
  }

  return {
    name: 'windows',
    async get() {
      const r = await send('get');
      return { level: r.level, muted: r.muted };
    },
    async set(level) {
      assertLevel(level);
      await send(`set ${level.toFixed(4)}`);
    },
    async setMuted(muted) {
      await send(`mute ${muted ? 1 : 0}`);
    },
    close() {
      if (alive) child.stdin.end();
      alive = false;
    },
  };
}

// Backend em memória: para --dry-run e para os testes. Não toca no Windows.
function createMemoryBackend(initial = { level: 0.4, muted: false }) {
  const state = { ...initial };
  const log = [];
  return {
    name: 'memória (dry-run)',
    log,
    async get() { return { ...state }; },
    async set(level) { assertLevel(level); state.level = level; log.push(['set', level]); },
    async setMuted(m) { state.muted = !!m; log.push(['mute', !!m]); },
    close() {},
  };
}

function createSystemBackend(platform = process.platform) {
  if (platform === 'win32') return createWindowsBackend();
  throw new Error(`controle de volume do sistema não suportado em ${platform} (só Windows nesta versão)`);
}

module.exports = { createSystemBackend, createWindowsBackend, createMemoryBackend, assertLevel };
