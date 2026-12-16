// Esegue il codice dei blocchi (JavaScript e Python) in un "Web Worker": un processo a parte,
// senza accesso alla pagina, ai file o alla rete. Se il codice non finisce (es. ciclo infinito)
// il worker viene chiuso dopo un limite di tempo.

export const RUNNABLE = { javascript: 'JavaScript', python: 'Python' };

const JS_LIMIT_MS = 5000;
const PY_LIMIT_MS = 10000;
const MAX_LINES = 500;

// Toglie al codice la possibilità di usare la rete: il quaderno funziona tutto offline.
const NO_NETWORK = `for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts']) {
  try { Object.defineProperty(self, k, { value: undefined }); } catch {}
}`;

const JS_WORKER = `
${NO_NETWORK}
function fmt(v, d = 0, seen = new WeakSet()) {
  if (typeof v === 'string') return d ? JSON.stringify(v) : v;
  if (typeof v === 'function') return '[Funzione ' + (v.name || 'anonima') + ']';
  if (typeof v === 'bigint') return v + 'n';
  if (typeof v === 'symbol') return v.toString();
  if (v === null || typeof v !== 'object') return String(v);
  if (v instanceof Error) return v.name + ': ' + v.message;
  if (seen.has(v)) return '[circolare]';
  seen.add(v);
  if (d > 3) return Array.isArray(v) ? '[…]' : '{…}';
  if (Array.isArray(v)) return '[ ' + v.slice(0, 100).map((x) => fmt(x, d + 1, seen)).join(', ') + (v.length > 100 ? ', …' : '') + ' ]';
  if (v instanceof Map) return 'Map(' + v.size + ') { ' + [...v].slice(0, 50).map(([k, x]) => fmt(k, d + 1, seen) + ' => ' + fmt(x, d + 1, seen)).join(', ') + ' }';
  if (v instanceof Set) return 'Set(' + v.size + ') { ' + [...v].slice(0, 50).map((x) => fmt(x, d + 1, seen)).join(', ') + ' }';
  if (v instanceof Date) return v.toISOString();
  const name = v.constructor && v.constructor !== Object ? v.constructor.name + ' ' : '';
  return name + '{ ' + Object.entries(v).slice(0, 50).map(([k, x]) => k + ': ' + fmt(x, d + 1, seen)).join(', ') + ' }';
}
const post = (level, args) => self.postMessage({ type: 'out', level, text: args.map((a) => fmt(a)).join(' ') });
for (const level of ['log', 'info', 'warn', 'error', 'debug']) console[level] = (...a) => post(level === 'debug' ? 'log' : level, a);
console.table = (d) => post('log', [d]);

// Errore con il numero di riga del codice dell'utente (il codice è avvolto in una funzione: -1 riga).
function describe(err) {
  const m = String(err && err.stack || '').match(/codice\\.js:(\\d+):(\\d+)/);
  const where = m ? ' (riga ' + (Number(m[1]) - 1) + ')' : '';
  return (err && err.name ? err.name + ': ' + err.message : String(err)) + where;
}
self.addEventListener('unhandledrejection', (e) => post('error', [describe(e.reason)]));

// Timer contati: il codice è "finito" quando non restano setTimeout/setInterval attivi.
let pending = 0, bodyDone = false;
const maybeDone = () => { if (bodyDone && pending === 0) self.postMessage({ type: 'done' }); };
const _setTimeout = self.setTimeout, _clearTimeout = self.clearTimeout, _setInterval = self.setInterval, _clearInterval = self.clearInterval;
const timers = new Set();
self.setTimeout = (fn, ms, ...a) => { pending++; const id = _setTimeout(() => { timers.delete(id); pending--; try { typeof fn === 'function' && fn(...a); } catch (e) { post('error', [describe(e)]); } maybeDone(); }, ms); timers.add(id); return id; };
self.clearTimeout = (id) => { if (timers.delete(id)) { pending--; _clearTimeout(id); maybeDone(); } };
self.setInterval = (fn, ms, ...a) => { pending++; const id = _setInterval(() => { try { fn(...a); } catch (e) { post('error', [describe(e)]); } }, ms); timers.add(id); return id; };
self.clearInterval = (id) => { if (timers.delete(id)) { pending--; _clearInterval(id); maybeDone(); } };

self.onmessage = async (e) => {
  const lines = e.data.stdin ? e.data.stdin.split('\\n') : [];
  let i = 0;
  self.prompt = (q) => {
    const v = i < lines.length ? lines[i++] : null;
    if (q || v !== null) post('log', [String(q ?? '') + (v ?? '')]);
    return v;
  };
  try {
    await (0, eval)('(async () => {\\n' + e.data.code + '\\n})()\\n//# sourceURL=codice.js');
  } catch (err) {
    post('error', [describe(err)]);
  }
  bodyDone = true;
  maybeDone();
};
`;

const pyWorkerSource = (indexURL) => `
import { loadPyodide } from '${indexURL}pyodide.mjs';
let py = null, lines = [], li = 0;
const send = (level, text) => self.postMessage({ type: 'out', level, text });
// stdout arriva byte per byte: componiamo le righe, così la domanda di input() e la risposta stanno sulla stessa riga.
let bytes = [];
const dec = new TextDecoder();
const takeLine = () => { const s = dec.decode(new Uint8Array(bytes)); bytes = []; return s; };
const ready = (async () => {
  py = await loadPyodide({ indexURL: '${indexURL}' });
  py.setStdout({ raw: (c) => { if (c === 10) send('log', takeLine()); else bytes.push(c); } });
  py.setStderr({ batched: (s) => send('error', s) });
  py.setStdin({ stdin: () => {
    const v = li < lines.length ? lines[li++] : null;
    if (v !== null) send('log', takeLine() + v);
    return v;
  } });
  ${NO_NETWORK}
  self.postMessage({ type: 'ready' });
})();

// Del traceback teniamo solo la parte che riguarda il codice dell'utente.
function clean(t) {
  const all = String(t).trim().split('\\n');
  const i = all.findIndex((l) => l.includes('File "codice.py"'));
  return (i >= 0 ? ['Traceback (le ultime chiamate):', ...all.slice(i)] : all).join('\\n');
}

self.onmessage = async (e) => {
  try {
    await ready;
  } catch (err) {
    send('error', 'Impossibile avviare Python: ' + err.message);
    self.postMessage({ type: 'done' });
    return;
  }
  lines = e.data.stdin ? e.data.stdin.split('\\n') : [];
  li = 0;
  bytes = [];
  self.postMessage({ type: 'start' });
  const globals = py.globals.get('dict')();
  try {
    await py.runPythonAsync(e.data.code, { globals, filename: 'codice.py' });
  } catch (err) {
    send('error', clean(err.message ?? err));
  } finally {
    globals.destroy();
    if (bytes.length) send('log', takeLine());
  }
  self.postMessage({ type: 'done' });
};
`;

// Spiegazioni in italiano per gli errori più comuni.
const HINTS = [
  [
    /(fetch|XMLHttpRequest|WebSocket|EventSource) is not a (function|constructor)|No module named 'pyodide.http'|Network is unreachable/,
    () => 'Nel quaderno internet è disattivato per sicurezza: il codice che usa la rete (fetch, API, bot) va provato fuori, ad esempio in VS Code con Node.js o Python.',
  ],
  [/ReferenceError: (\S+) is not defined/, (m) => `"${m[1]}" non esiste: controlla di averlo creato e di averlo scritto uguale (maiuscole comprese).`],
  [/Assignment to constant variable/, () => 'Hai provato a cambiare una const: se il valore deve cambiare usa let.'],
  [/TypeError: (\S+) is not a function/, (m) => `"${m[1]}" non è una funzione: controlla il nome o le parentesi.`],
  [/Cannot read properties of (undefined|null)/, (m) => `Stai usando qualcosa che vale ${m[1]}: forse una variabile non è ancora stata riempita.`],
  [/SyntaxError/, () => 'Errore di scrittura: controlla parentesi, virgolette e virgole.'],
  [/NameError: name '(\S+)' is not defined/, (m) => `"${m[1]}" non esiste: controlla di averlo creato e di averlo scritto uguale.`],
  [/IndentationError/, () => 'Rientri sbagliati: in Python gli spazi a inizio riga contano (usa Tab in modo uguale).'],
  [/ZeroDivisionError/, () => 'Stai dividendo per zero.'],
  [/IndexError/, () => 'Stai chiedendo una posizione che nella lista non c’è (si conta da 0).'],
  [/KeyError/, () => 'Questa chiave non è nel dizionario.'],
  [/EOFError/, () => 'input() non ha più dati: scrivili nel riquadro "Dati per input()", uno per riga.'],
  [/ValueError: invalid literal for int/, () => 'Stai trasformando in numero un testo che non è un numero.'],
  [/TypeError: (can only concatenate|unsupported operand)/, () => 'Stai mescolando tipi diversi (es. testo + numero): usa str() o int().'],
];
export function hintFor(text) {
  for (const [re, make] of HINTS) {
    const m = text.match(re);
    if (m) return make(m);
  }
  return null;
}

const blobUrl = (src) => URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));

// Python resta caricato tra un'esecuzione e l'altra (avviarlo costa qualche secondo).
let pyWorker = null;
let pyReady = false;
function getPyWorker() {
  if (!pyWorker) {
    const indexURL = new URL('./pyodide/', document.baseURI).href;
    pyWorker = new Worker(blobUrl(pyWorkerSource(indexURL)), { type: 'module' });
    pyReady = false;
    pyWorker.addEventListener('message', (e) => {
      if (e.data.type === 'ready') pyReady = true;
    });
  }
  return pyWorker;
}

// Prepara Python in anticipo (es. quando compare un blocco Python), così la prima esecuzione è più veloce.
export function warmUpPython() {
  getPyWorker();
}

/**
 * Esegue il codice. onEvent riceve { type: 'out', level, text } | { type: 'status', text } | { type: 'done', reason }.
 * Restituisce una funzione per fermare l'esecuzione.
 */
export function runCode(language, code, stdin, onEvent) {
  let lines = 0;
  let finished = false;
  let timer = null;
  const out = (level, text) => {
    if (lines >= MAX_LINES) return;
    lines++;
    onEvent({ type: 'out', level, text });
    if (lines === MAX_LINES) onEvent({ type: 'out', level: 'warn', text: `… mostrate solo le prime ${MAX_LINES} righe.` });
  };

  const finish = (reason) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    onEvent({ type: 'done', reason });
  };

  if (language === 'python') {
    const worker = getPyWorker();
    if (!pyReady) onEvent({ type: 'status', text: '⏳ Avvio di Python… (solo la prima volta, qualche secondo)' });
    const kill = (reason) => {
      worker.terminate();
      if (pyWorker === worker) pyWorker = null;
      finish(reason);
    };
    const onMessage = (e) => {
      const d = e.data;
      if (d.type === 'start') {
        onEvent({ type: 'status', text: '' });
        timer = setTimeout(() => {
          out('error', `⏱ Fermato dopo ${PY_LIMIT_MS / 1000} secondi: forse c’è un ciclo infinito?`);
          kill('timeout');
        }, PY_LIMIT_MS);
      } else if (d.type === 'out') {
        // stdout arriva riga per riga: niente righe vuote finali doppie.
        out(d.level, d.text);
      } else if (d.type === 'done') {
        worker.removeEventListener('message', onMessage);
        finish('ok');
      }
    };
    worker.addEventListener('message', onMessage);
    worker.postMessage({ code, stdin });
    return () => {
      out('warn', '■ Fermato.');
      kill('stopped');
    };
  }

  const worker = new Worker(blobUrl(JS_WORKER));
  const stop = (reason) => {
    worker.terminate();
    finish(reason);
  };
  worker.onmessage = (e) => {
    if (e.data.type === 'out') out(e.data.level, e.data.text);
    else if (e.data.type === 'done') stop('ok');
  };
  worker.onerror = (e) => {
    out('error', e.message || 'Errore');
    stop('error');
  };
  timer = setTimeout(() => {
    out('error', `⏱ Fermato dopo ${JS_LIMIT_MS / 1000} secondi: forse c’è un ciclo infinito (o un setInterval mai fermato)?`);
    stop('timeout');
  }, JS_LIMIT_MS);
  worker.postMessage({ code, stdin });
  return () => {
    out('warn', '■ Fermato.');
    stop('stopped');
  };
}
