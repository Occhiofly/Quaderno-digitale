// Preload per le foto delle schermate: parte sempre dai quaderni di esempio e non salva niente.
const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('quaderno', {
  load: async () => null,
  save: async () => true,
  exportPDF: async () => false,
  openDataFolder: async () => {},
  info: async () => ({ version: '1.0.0', portable: false, dataDir: 'C:\\Users\\…\\AppData\\Roaming\\Quaderno Digitale' }),
  onBeforeClose: () => {},
});
