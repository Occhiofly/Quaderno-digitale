// Arduino: usa arduino-cli (lo strumento ufficiale di Arduino) per compilare, caricare sulla scheda,
// leggere il monitor seriale e gestire le librerie. Gli strumenti si scaricano una volta sola.
const { app, ipcMain, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const CLI_VERSION = '1.5.1';
const CLI_URL = `https://downloads.arduino.cc/arduino-cli/arduino-cli_${CLI_VERSION}_Windows_64bit.zip`;

// Percorso corto e senza spazi: il compilatore avr-gcc su Windows non regge i percorsi lunghi (> 260 caratteri).
const toolsDir = () => {
  const portable = process.env.PORTABLE_EXECUTABLE_DIR;
  if (portable) return path.join(portable, 'QuadernoDigitale-Arduino');
  return path.join(process.env.LOCALAPPDATA || app.getPath('userData'), 'QuadernoDigitale-Arduino');
};
const cliPath = () => path.join(toolsDir(), 'arduino-cli.exe');
const coreInstalled = () => fs.existsSync(path.join(toolsDir(), 'data', 'packages', 'arduino', 'hardware', 'avr'));

const cliEnv = () => ({
  ...process.env,
  ARDUINO_DIRECTORIES_DATA: path.join(toolsDir(), 'data'),
  ARDUINO_DIRECTORIES_DOWNLOADS: path.join(toolsDir(), 'staging'),
  ARDUINO_DIRECTORIES_USER: path.join(toolsDir(), 'user'),
  ARDUINO_UPDATER_ENABLE_NOTIFICATION: 'false',
});

// Controlli sui valori che arrivano dalla pagina prima di passarli ai comandi.
const FQBN_RE = /^[\w.-]+:[\w.-]+:[\w.-]+(:[\w=,.-]+)?$/;
const PORT_RE = /^[\w./\\:-]{1,64}$/;
const ID_RE = /^[0-9a-f-]{36}$/;

let sender = null; // la finestra a cui mandare i messaggi
const send = (channel, data) => sender && !sender.isDestroyed() && sender.send(channel, data);
const log = (text, kind = 'out') => send('arduino:log', { text, kind });

let job = null; // compilazione / caricamento / installazione in corso
let monitor = null; // monitor seriale aperto

// Avvia arduino-cli e manda ogni riga di output alla pagina. Risolve con { code, lines }.
function runCli(args, { stream = true, input } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cliPath(), ['--no-color', ...args], { env: cliEnv(), windowsHide: true });
    const lines = [];
    const onData = (kind) => {
      let buffer = '';
      return (chunk) => {
        buffer += chunk.toString('utf8');
        const parts = buffer.split(/\r?\n/);
        buffer = parts.pop();
        for (const line of parts) {
          lines.push(line);
          if (stream) log(line, kind);
        }
      };
    };
    child.stdout.on('data', onData('out'));
    child.stderr.on('data', onData('err'));
    if (input) child.stdin.end(input);
    child.on('error', (err) => resolve({ code: -1, lines: [...lines, err.message] }));
    child.on('close', (code) => resolve({ code, lines }));
    if (stream) job = child;
  });
}

async function download(url, file) {
  const res = await net.fetch(url);
  if (!res.ok) throw new Error(`download non riuscito (${res.status})`);
  const total = Number(res.headers.get('content-length')) || 0;
  const out = fs.createWriteStream(file);
  let done = 0;
  let lastPct = -1;
  for await (const chunk of res.body) {
    out.write(chunk);
    done += chunk.length;
    const pct = total ? Math.floor((done / total) * 100) : -1;
    if (pct >= 0 && pct % 20 === 0 && pct !== lastPct) {
      lastPct = pct;
      log(`  ${pct}%`);
    }
  }
  await new Promise((r) => out.end(r));
}

function extractZip(zip, dest) {
  // tar.exe è incluso in Windows 10 e 11 e sa aprire i file .zip.
  return new Promise((resolve, reject) => {
    const tar = spawn(path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe'), ['-xf', zip, '-C', dest], {
      windowsHide: true,
    });
    tar.on('error', reject);
    tar.on('close', (code) => (code === 0 ? resolve() : reject(new Error('estrazione non riuscita'))));
  });
}

async function setup() {
  fs.mkdirSync(toolsDir(), { recursive: true });
  if (!fs.existsSync(cliPath())) {
    log(`Scarico arduino-cli ${CLI_VERSION}…`, 'info');
    const zip = path.join(toolsDir(), 'arduino-cli.zip');
    await download(CLI_URL, zip);
    await extractZip(zip, toolsDir());
    fs.rmSync(zip, { force: true });
  }
  log('Aggiorno l’elenco delle schede…', 'info');
  let r = await runCli(['core', 'update-index']);
  if (r.code !== 0) throw new Error('impossibile scaricare l’elenco delle schede (c’è internet?)');
  log('Installo il supporto per Arduino Uno, Nano, Mega e simili (circa 300 MB, qualche minuto)…', 'info');
  r = await runCli(['core', 'install', 'arduino:avr']);
  if (r.code !== 0) throw new Error('installazione del supporto schede non riuscita');
  // I file scaricati servono solo per installare: li togliamo per risparmiare spazio.
  fs.rmSync(path.join(toolsDir(), 'staging'), { recursive: true, force: true });
  log('✓ Strumenti Arduino pronti!', 'ok');
}

// Errori del compilatore riferiti allo sketch: "…sketch.ino:8:3: error: …"
function parseProblems(lines) {
  const out = [];
  for (const line of lines) {
    const m = line.match(/sketch\.ino:(\d+):(\d+): (error|warning|fatal error): (.*)$/);
    if (m) out.push({ line: Number(m[1]), col: Number(m[2]), severity: m[3] === 'warning' ? 'warning' : 'error', message: m[4] });
  }
  return out;
}

async function stopMonitor() {
  if (!monitor) return;
  const m = monitor;
  monitor = null;
  m.kill();
  await new Promise((r) => setTimeout(r, 400)); // la porta impiega un attimo a liberarsi
  send('arduino:serial', { event: 'closed' });
}

function register() {
  const guard = (fn) => async (e, ...args) => {
    sender = e.sender;
    return fn(...args);
  };

  ipcMain.handle(
    'arduino:status',
    guard(() => ({ cli: fs.existsSync(cliPath()), core: coreInstalled(), busy: Boolean(job), dir: toolsDir() })),
  );

  ipcMain.handle(
    'arduino:setup',
    guard(async () => {
      if (job) return { ok: false, error: 'C’è già un’operazione in corso.' };
      try {
        job = true;
        await setup();
        return { ok: true };
      } catch (err) {
        log(`✗ ${err.message}`, 'err');
        return { ok: false, error: err.message };
      } finally {
        job = null;
      }
    }),
  );

  ipcMain.handle(
    'arduino:boards',
    guard(async () => {
      if (!fs.existsSync(cliPath())) return [];
      const r = await runCli(['board', 'list', '--json'], { stream: false });
      try {
        const data = JSON.parse(r.lines.join('\n'));
        return (data.detected_ports ?? [])
          .filter((p) => p.port?.protocol === 'serial')
          .map((p) => ({
            port: p.port.address,
            label: p.port.protocol_label ?? '',
            boards: (p.matching_boards ?? []).map((b) => ({ name: b.name, fqbn: b.fqbn })),
          }));
      } catch {
        return [];
      }
    }),
  );

  ipcMain.handle(
    'arduino:all-boards',
    guard(async () => {
      if (!coreInstalled()) return [];
      const r = await runCli(['board', 'listall', '--json'], { stream: false });
      try {
        return (JSON.parse(r.lines.join('\n')).boards ?? []).map((b) => ({ name: b.name, fqbn: b.fqbn }));
      } catch {
        return [];
      }
    }),
  );

  // Verifica (compila) e, se upload è vero, carica sulla scheda.
  ipcMain.handle(
    'arduino:compile',
    guard(async ({ pageId, code, fqbn, port, upload }) => {
      if (job) return { ok: false, error: 'C’è già un’operazione in corso.' };
      if (!coreInstalled()) return { ok: false, error: 'Prima installa gli strumenti Arduino.' };
      if (!ID_RE.test(pageId) || !FQBN_RE.test(fqbn)) return { ok: false, error: 'Scheda non valida.' };
      if (upload && !PORT_RE.test(port ?? '')) return { ok: false, error: 'Scegli la porta della scheda.' };

      const dir = path.join(toolsDir(), 'sketches', pageId, 'sketch');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'sketch.ino'), String(code), 'utf8');

      const hadMonitor = monitor ? { ...monitor.info } : null;
      if (upload && hadMonitor) await stopMonitor(); // la porta serve libera per caricare

      const args = ['compile', '--fqbn', fqbn];
      if (upload) args.push('--upload', '-p', port);
      args.push(dir);
      try {
        const r = await runCli(args);
        return { ok: r.code === 0, problems: parseProblems(r.lines), reopenMonitor: hadMonitor };
      } finally {
        job = null;
      }
    }),
  );

  // Compila per il simulatore (sempre per Arduino Uno) e restituisce il programma (.hex).
  ipcMain.handle(
    'arduino:build-hex',
    guard(async ({ pageId, code }) => {
      if (job) return { ok: false, error: 'C’è già un’operazione in corso.' };
      if (!coreInstalled()) return { ok: false, error: 'Prima installa gli strumenti Arduino.' };
      if (!ID_RE.test(pageId)) return { ok: false, error: 'Pagina non valida.' };
      const dir = path.join(toolsDir(), 'sketches', pageId, 'sketch');
      const out = path.join(toolsDir(), 'sketches', pageId, 'sim-build');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'sketch.ino'), String(code), 'utf8');
      try {
        const r = await runCli(['compile', '--fqbn', 'arduino:avr:uno', '--output-dir', out, dir]);
        const hexFile = path.join(out, 'sketch.ino.hex');
        const ok = r.code === 0 && fs.existsSync(hexFile);
        return { ok, problems: parseProblems(r.lines), hex: ok ? fs.readFileSync(hexFile, 'utf8') : null };
      } finally {
        job = null;
      }
    }),
  );

  ipcMain.handle(
    'arduino:stop',
    guard(() => {
      if (job && job.kill) job.kill();
      return true;
    }),
  );

  ipcMain.handle(
    'arduino:monitor-start',
    guard(async ({ port, baud }) => {
      if (!fs.existsSync(cliPath())) return { ok: false, error: 'Prima installa gli strumenti Arduino.' };
      if (!PORT_RE.test(port ?? '') || !/^\d{3,7}$/.test(String(baud))) return { ok: false, error: 'Porta non valida.' };
      await stopMonitor();
      const child = spawn(cliPath(), ['--no-color', 'monitor', '-p', port, '--config', `baudrate=${baud}`, '--quiet', '--raw'], {
        env: cliEnv(),
        windowsHide: true,
      });
      child.info = { port, baud };
      monitor = child;
      child.stdout.on('data', (chunk) => send('arduino:serial', { event: 'data', text: chunk.toString('utf8') }));
      child.stderr.on('data', (chunk) => send('arduino:serial', { event: 'error', text: chunk.toString('utf8') }));
      child.on('close', () => {
        if (monitor === child) {
          monitor = null;
          send('arduino:serial', { event: 'closed' });
        }
      });
      return { ok: true };
    }),
  );

  ipcMain.handle(
    'arduino:monitor-send',
    guard((text) => {
      if (!monitor) return false;
      monitor.stdin.write(String(text));
      return true;
    }),
  );

  ipcMain.handle('arduino:monitor-stop', guard(stopMonitor));

  ipcMain.handle(
    'arduino:lib-search',
    guard(async (query) => {
      if (!fs.existsSync(cliPath())) return { ok: false, error: 'Prima installa gli strumenti Arduino.' };
      const index = path.join(toolsDir(), 'data', 'library_index.json');
      if (!fs.existsSync(index)) await runCli(['lib', 'update-index'], { stream: false });
      const r = await runCli(['lib', 'search', String(query).slice(0, 80), '--omit-releases-details', '--json'], {
        stream: false,
      });
      try {
        const libs = JSON.parse(r.lines.join('\n')).libraries ?? [];
        return {
          ok: true,
          libraries: libs.slice(0, 40).map((l) => ({
            name: l.name,
            author: l.latest?.author ?? '',
            sentence: l.latest?.sentence ?? '',
            version: l.latest?.version ?? '',
          })),
        };
      } catch {
        return { ok: false, error: 'Ricerca non riuscita (c’è internet?)' };
      }
    }),
  );

  ipcMain.handle(
    'arduino:lib-install',
    guard(async (name) => {
      if (job) return { ok: false, error: 'C’è già un’operazione in corso.' };
      try {
        const r = await runCli(['lib', 'install', String(name).slice(0, 120)]);
        return { ok: r.code === 0 };
      } finally {
        job = null;
      }
    }),
  );

  ipcMain.handle(
    'arduino:lib-list',
    guard(async () => {
      if (!fs.existsSync(cliPath())) return [];
      const r = await runCli(['lib', 'list', '--json'], { stream: false });
      try {
        return (JSON.parse(r.lines.join('\n')).installed_libraries ?? []).map((l) => ({
          name: l.library?.name,
          version: l.library?.version,
        }));
      } catch {
        return [];
      }
    }),
  );

  // Chiudendo il programma si chiudono anche i processi di arduino-cli (altrimenti la porta USB resterebbe occupata).
  app.on('before-quit', () => {
    if (job && job.kill) job.kill();
    if (monitor) monitor.kill();
  });
}

module.exports = { register };
