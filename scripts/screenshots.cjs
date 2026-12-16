// Fotografa le schermate principali del programma (per la presentazione).
// Uso: npx vite build && npx electron scripts/screenshots.cjs <cartella-di-uscita>
const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');
const { registerScheme, serveFolder, APP_URL } = require('../electron/protocol.cjs');

registerScheme();
const out = path.resolve(process.argv[process.argv.length - 1]);
fs.mkdirSync(out, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  serveFolder(path.join(__dirname, '..', 'dist'));
  const win = new BrowserWindow({
    width: 1366,
    height: 820,
    useContentSize: true,
    webPreferences: { preload: path.join(__dirname, 'screenshot-preload.cjs'), contextIsolation: true, sandbox: true },
  });
  win.setMenuBarVisibility(false);
  await win.loadURL(APP_URL);
  await wait(2000);

  const js = (code) => win.webContents.executeJavaScript(code);
  const shot = async (name) => {
    await wait(1200);
    const img = await win.webContents.capturePage();
    fs.writeFileSync(path.join(out, name), img.toPNG());
    console.log('salvata', name);
  };
  const openPage = (title) =>
    js(`[...document.querySelectorAll('.page-row')].find((r) => r.textContent.includes(${JSON.stringify(title)})).click()`);
  const scrollTo = (selector) => js(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: 'start' })`);
  const press = (key) => js(`window.dispatchEvent(new KeyboardEvent('keydown', { key: ${JSON.stringify(key)} }))`);

  await openPage('Come si usa');
  await shot('01-pagina-matematica.png');

  await scrollTo('.ProseMirror h2:nth-of-type(2)');
  await shot('02-svolgimento.png');

  await scrollTo('.ProseMirror blockquote');
  await js(`document.querySelector('.sheet-scroll').scrollBy(0, -120)`);
  await shot('03-riassunto-approfondimento.png');

  await openPage('Legge di Ohm');
  await shot('04-elettronica.png');

  await openPage('Mappa dei componenti');
  await wait(800);
  await shot('05-mappa.png');

  await js(`document.querySelector('.new-notebook').click()`);
  await js(`document.querySelector('.modal input').value = ''`);
  await shot('06-nuovo-quaderno.png');
  await press('Escape');

  await js(`document.querySelector('[title="Informazioni sul programma"]').click()`);
  await shot('07-informazioni.png');

  app.quit();
});
