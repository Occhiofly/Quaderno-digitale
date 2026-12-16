// Ponte sicuro tra la finestra (React) e il processo principale (disco, PDF).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('quaderno', {
  load: () => ipcRenderer.invoke('quaderno:load'),
  save: (json) => ipcRenderer.invoke('quaderno:save', json),
  exportPDF: (title, options) => ipcRenderer.invoke('quaderno:export-pdf', title, options),
  openDataFolder: () => ipcRenderer.invoke('quaderno:open-data-folder'),
  info: () => ipcRenderer.invoke('quaderno:info'),
  arduino: {
    status: () => ipcRenderer.invoke('arduino:status'),
    setup: () => ipcRenderer.invoke('arduino:setup'),
    boards: () => ipcRenderer.invoke('arduino:boards'),
    allBoards: () => ipcRenderer.invoke('arduino:all-boards'),
    compile: (options) => ipcRenderer.invoke('arduino:compile', options),
    buildHex: (options) => ipcRenderer.invoke('arduino:build-hex', options),
    stop: () => ipcRenderer.invoke('arduino:stop'),
    monitorStart: (options) => ipcRenderer.invoke('arduino:monitor-start', options),
    monitorSend: (text) => ipcRenderer.invoke('arduino:monitor-send', text),
    monitorStop: () => ipcRenderer.invoke('arduino:monitor-stop'),
    libSearch: (query) => ipcRenderer.invoke('arduino:lib-search', query),
    libInstall: (name) => ipcRenderer.invoke('arduino:lib-install', name),
    libList: () => ipcRenderer.invoke('arduino:lib-list'),
    // Restituiscono una funzione per smettere di ascoltare.
    onLog: (callback) => {
      const handler = (_e, data) => callback(data);
      ipcRenderer.on('arduino:log', handler);
      return () => ipcRenderer.removeListener('arduino:log', handler);
    },
    onSerial: (callback) => {
      const handler = (_e, data) => callback(data);
      ipcRenderer.on('arduino:serial', handler);
      return () => ipcRenderer.removeListener('arduino:serial', handler);
    },
  },
  onBeforeClose: (callback) => {
    ipcRenderer.on('quaderno:before-close', async () => {
      try {
        await callback();
      } finally {
        ipcRenderer.send('quaderno:ready-to-close');
      }
    });
  },
});
