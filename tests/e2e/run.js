'use strict';
// Teste de ponta a ponta: abre a página do app no Electron (modo web, sem a
// ponte do Windows), dispara eventos reais de DOM e confere a interface.
// Uso: npm run test:e2e   (sai com código 1 se alguma verificação falhar)
const { app, BrowserWindow } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const PAGE = path.join(__dirname, '..', '..', 'app', 'renderer', 'index.html');
const SCRIPT = fs.readFileSync(path.join(__dirname, 'fluxo.js'), 'utf8');

setTimeout(() => { console.error('e2e: tempo esgotado'); app.exit(2); }, 60000);

app.whenReady().then(async () => {
  // offscreen: o requestAnimationFrame roda (numa janela oculta ou fora da tela ele congela)
  const win = new BrowserWindow({
    width: 1280, height: 800, show: false,
    webPreferences: { offscreen: true, backgroundThrottling: false, contextIsolation: true, sandbox: true },
  });
  // gear5: o piloto automático pré-roda a pista até a 4ª marcha (teto 70%)
  await win.loadFile(PAGE, { query: { demo: 'gear5' } });
  const r = await win.webContents.executeJavaScript(SCRIPT);
  for (const l of r.log) console.log(l);
  console.log(r.falhas.length ? `\n${r.falhas.length} falha(s):\n- ${r.falhas.join('\n- ')}` : `\ne2e: ${r.ok} verificações, todas ok`);
  app.exit(r.falhas.length ? 1 : 0);
});
