'use strict';
// Ponte mínima entre a página e o processo principal: só estas três
// chamadas existem, e o processo principal valida cada argumento.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pcVolume', {
  init: () => ipcRenderer.invoke('volume:init'),
  apply: (percent, muted) => ipcRenderer.invoke('volume:apply', percent, muted),
  restore: () => ipcRenderer.invoke('volume:restore'),
});
