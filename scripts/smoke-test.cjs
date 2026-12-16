// Prova veloce dell'app vera (Electron): apre i quaderni di esempio ed esegue codice JavaScript e Python.
// Uso: npx vite build && npx electron scripts/smoke-test.cjs
const { app, BrowserWindow } = require('electron');
const path = require('path');
const { registerScheme, serveFolder, APP_URL } = require('../electron/protocol.cjs');

registerScheme();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

app.whenReady().then(async () => {
  serveFolder(path.join(__dirname, '..', 'dist'));
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'screenshot-preload.cjs'), contextIsolation: true, sandbox: true },
  });
  win.webContents.on('console-message', (e) => {
    if (e.level === 'error') console.log('[console error]', e.message);
  });
  await win.loadURL(APP_URL);
  await wait(1500);
  const js = (code) => win.webContents.executeJavaScript(code);

  const result = await js(`(async () => {
    const page = [...document.querySelectorAll('.page-row')].find((r) => r.textContent.includes('Variabili'));
    page.click();
    await new Promise((r) => setTimeout(r, 1000));
    const ed = document.querySelector('.ProseMirror').editor;
    const run = async (language, code, stdin = '') => {
      ed.commands.insertContentAt(ed.state.doc.content.size, { type: 'codeEditor', attrs: { language, code, stdin } });
      await new Promise((r) => setTimeout(r, 300));
      const b = [...document.querySelectorAll('.code-block')].pop();
      b.querySelector('.code-btn.run').click();
      const t0 = performance.now();
      while (!b.querySelector('.out-line') || b.querySelector('.code-btn.stop')) {
        if (performance.now() - t0 > 30000) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      return { ms: Math.round(performance.now() - t0), out: [...b.querySelectorAll('.out-line')].map((l) => l.textContent) };
    };
    return {
      fonts: document.fonts.check('16px KaTeX_Main'),
      javascript: await run('javascript', "console.log('JS ok', 2 + 3)"),
      python: await run('python', "n = input('Nome? ')\\nprint('Python ok', n)", 'Alessio'),
    };
  })()`);
  console.log(JSON.stringify(result, null, 2));
  app.quit();
});
