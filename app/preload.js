'use strict';
// Ponte mínima entre a página e o processo principal: só estas quatro
// chamadas existem, e o processo principal valida cada argumento.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pcVolume', {
  init: () => ipcRenderer.invoke('volume:init'),
  setGear: (gear) => ipcRenderer.invoke('volume:setGear', gear),
  setBase: (level) => ipcRenderer.invoke('volume:setBase', level),
  restore: () => ipcRenderer.invoke('volume:restore'),
});
