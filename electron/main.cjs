// Processo principale di Electron: apre la finestra e salva i quaderni su disco.
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { registerScheme, serveFolder, APP_URL } = require('./protocol.cjs');
const arduino = require('./arduino.cjs');

app.setName('Quaderno Digitale');
registerScheme();

// Versione portatile (da chiavetta USB): i quaderni si salvano in una cartella accanto al programma,
// così viaggiano con la chiavetta. Versione installata: nella cartella dati dell'utente di Windows.
const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
const dataDir = () => (portableDir ? path.join(portableDir, 'Quaderno Digitale - i miei quaderni') : app.getPath('userData'));
const dataFile = () => path.join(dataDir(), 'quaderni.json');
const backupFile = () => path.join(dataDir(), 'quaderni.backup.json');

let lastBackup = 0;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

ipcMain.handle('quaderno:load', () => readJson(dataFile()) ?? readJson(backupFile()));

ipcMain.handle('quaderno:save', (_e, json) => {
  fs.mkdirSync(dataDir(), { recursive: true });
  // Scrive prima su un file temporaneo: se il PC si spegne a metà, il vecchio file resta integro.
  const tmp = dataFile() + '.tmp';
  fs.writeFileSync(tmp, json, 'utf8');
  fs.renameSync(tmp, dataFile());
  // Una copia di sicurezza ogni 5 minuti.
  if (Date.now() - lastBackup > 5 * 60 * 1000) {
    fs.copyFileSync(dataFile(), backupFile());
    lastBackup = Date.now();
  }
  return true;
});

const APP_BACKGROUND = '#f4f1ea';

// I margini del PDF prendono il colore di fondo della finestra: durante la stampa lo mettiamo bianco.
async function makePdf(win, options) {
  win.setBackgroundColor('#ffffff');
  try {
    return await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', landscape: Boolean(options?.landscape) });
  } finally {
    win.setBackgroundColor(APP_BACKGROUND);
  }
}

ipcMain.handle('quaderno:export-pdf', async (e, title, options = {}) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  // Solo per le prove automatiche: salva direttamente qui, senza finestra "Salva con nome".
  const testOut = process.env.QUADERNO_TEST_PDF;
  if (testOut) {
    fs.writeFileSync(testOut, await makePdf(win, options));
    return true;
  }
  const safeName = String(title || 'pagina').replace(/[\\/:*?"<>|]/g, '-');
  const { canceled, filePath } = await dialog.showSaveDialog(win, {
    title: 'Salva la pagina come PDF',
    defaultPath: path.join(app.getPath('documents'), `${safeName}.pdf`),
    filters: [{ name: 'PDF', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return false;
  const pdf = await makePdf(win, options);
  fs.writeFileSync(filePath, pdf);
  shell.openPath(filePath);
  return true;
});

ipcMain.handle('quaderno:open-data-folder', () => {
  fs.mkdirSync(dataDir(), { recursive: true });
  return shell.openPath(dataDir());
});

ipcMain.handle('quaderno:info', () => ({ version: app.getVersion(), portable: Boolean(portableDir), dataDir: dataDir() }));

function createWindow() {
  const win = new BrowserWindow({
    width: 1300,
    height: 850,
    minWidth: 800,
    minHeight: 500,
    title: 'Quaderno Digitale',
    backgroundColor: APP_BACKGROUND,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      spellcheck: true,
      // Il simulatore di Arduino deve continuare anche se la finestra è coperta da un'altra.
      backgroundThrottling: false,
    },
  });
  win.webContents.session.setSpellCheckerLanguages(['it-IT']);

  // Prima di chiudere chiede alla pagina di salvare le ultime modifiche.
  let closing = false;
  win.on('close', (ev) => {
    if (closing) return;
    ev.preventDefault();
    closing = true;
    win.webContents.send('quaderno:before-close');
    setTimeout(() => !win.isDestroyed() && win.destroy(), 2000);
  });
  ipcMain.once('quaderno:ready-to-close', () => !win.isDestroyed() && win.destroy());

  // Link esterni (solo siti web) nel browser, mai dentro la finestra dell'app.
  const openInBrowser = (url) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
  };
  win.webContents.setWindowOpenHandler(({ url }) => {
    openInBrowser(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (ev, url) => {
    if (url === win.webContents.getURL()) return;
    ev.preventDefault();
    openInBrowser(url);
  });

  win.loadURL(process.env.VITE_DEV_SERVER_URL || APP_URL);
}

Menu.setApplicationMenu(null);

app.whenReady().then(() => {
  serveFolder(path.join(__dirname, '..', 'dist'));
  arduino.register();
  createWindow();
});
app.on('window-all-closed', () => app.quit());
