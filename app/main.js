'use strict';
// Central de Volume / DriftBoost Desktop: processo principal do Electron.
// Abre a janela e é o único lugar que fala com o volume do Windows (nível
// avançado do projeto). Ao fechar, devolve o volume original do PC.
const { app, BrowserWindow, ipcMain, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { createSystemBackend, createMemoryBackend } = require('./volume/system-volume.js');
const { createVolumeController } = require('./volume/controller.js');

const args = process.argv.slice(1);
const flag = (name) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const flagValue = (name) => { const f = flag(name); return f && f.includes('=') ? f.split('=').slice(1).join('=') : null; };

const DRY_RUN = !!flag('dry-run') || process.env.DRIFTBOOST_DRY_RUN === '1';
const SNAPSHOT = flagValue('snapshot'); // uso interno: captura a janela e sai
const DEMO = flagValue('demo'); // uso interno: estado de demonstração para capturas
const SIZE = (flagValue('size') || '').match(/^(\d{3,4})x(\d{3,4})$/)?.slice(1).map(Number) || null; // uso interno
const DRY_LEVEL = Number(flagValue('dry-level') ?? 0.4);

const INDEX = path.join(__dirname, 'renderer', 'index.html');
const INDEX_URL = pathToFileURL(INDEX).href;

let backend;
let volume;
let initError = null;

async function setupVolume() {
  try {
    backend = DRY_RUN ? createMemoryBackend({ level: DRY_LEVEL, muted: false }) : createSystemBackend();
    volume = createVolumeController(backend);
    const s = await volume.init();
    console.log(`[driftboost] volume do PC: ${s.percent}%${s.muted ? ' (mudo)' : ''} (${s.backend})`);
  } catch (e) {
    initError = e.message;
    console.error(`[driftboost] sem acesso ao volume do PC: ${e.message}`);
  }
}

// Só a página do próprio app pode pedir troca de volume.
function fromApp(event) {
  const url = event.senderFrame && event.senderFrame.url;
  return typeof url === 'string' && url.split(/[?#]/)[0] === INDEX_URL;
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...a) => {
    if (!fromApp(event)) throw new Error('forbidden');
    if (!volume) return { ok: false, error: initError || 'volume indisponível' };
    try {
      return { ok: true, state: await fn(...a) };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  });
}

function registerIpc() {
  ipcMain.handle('volume:init', async (event) => {
    if (!fromApp(event)) throw new Error('forbidden');
    if (!volume) return { ok: false, error: initError || 'volume indisponível' };
    return { ok: true, state: volume.state(), dryRun: DRY_RUN };
  });
  // o controlador valida de novo: inteiro 0..100 e mudo booleano
  handle('volume:apply', (percent, muted) => volume.apply(percent, muted));
  handle('volume:restore', () => volume.restore());
}

function createWindow() {
  const win = new BrowserWindow({
    width: SIZE ? SIZE[0] : 1280,
    height: SIZE ? SIZE[1] : 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0c1013',
    title: 'Central de Volume · DriftBoost',
    autoHideMenuBar: true,
    // capturas: janela visível fora da tela (escondida, o requestAnimationFrame para)
    ...(SNAPSHOT ? { x: -5000, y: 0, skipTaskbar: true } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      webSecurity: true,
      spellcheck: false,
      // capturas: a janela fica invisível, então não pode ter o loop congelado
      backgroundThrottling: !SNAPSHOT,
    },
  });

  // Nada de navegar para fora nem abrir janelas novas.
  win.webContents.on('will-navigate', (e, url) => { if (url.split(/[?#]/)[0] !== INDEX_URL) e.preventDefault(); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  const query = {};
  if (DEMO) query.demo = DEMO;
  win.loadFile(INDEX, { query });

  if (SNAPSHOT) {
    win.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(SNAPSHOT, img.toPNG());
        console.log(`[driftboost] captura salva em ${SNAPSHOT}`);
        app.quit();
      }, Number(flagValue('snapshot-delay') ?? 2500));
    });
  }
  return win;
}

app.whenReady().then(async () => {
  // Nenhuma permissão do navegador (câmera, microfone, notificações...).
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  registerIpc();
  await setupVolume();
  createWindow();
});

// Regra de segurança do áudio: ao encerrar, devolve o volume e o mudo que o
// PC tinha ao abrir o app (com limite de tempo para nunca travar a saída).
let restored = false;
app.on('before-quit', (e) => {
  if (restored || !volume) { if (backend) backend.close(); return; }
  e.preventDefault();
  const done = () => { restored = true; if (backend) backend.close(); app.quit(); };
  Promise.race([
    volume.restore().then((s) => console.log(`[driftboost] volume devolvido ao sair: ${s.percent}%${s.muted ? ' (mudo)' : ''}`)),
    new Promise((r) => setTimeout(r, 2000)),
  ])
    .catch((err) => console.error(`[driftboost] não deu para devolver o volume: ${err.message}`))
    .finally(done);
});

app.on('window-all-closed', () => app.quit());
