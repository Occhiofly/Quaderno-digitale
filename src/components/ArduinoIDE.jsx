// Pagina "Arduino": un IDE di Arduino dentro il quaderno (verifica, carica, monitor seriale, esempi, librerie).
import { useEffect, useRef, useState } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { setDiagnostics } from '@codemirror/lint';
import { arduinoLook } from '../arduino/editorTheme.js';
import { DEFAULT_SKETCH, EXAMPLES } from '../arduino/examples.js';
import { REFERENCE } from '../arduino/reference.js';
import CircuitView from '../arduino/sim/CircuitView.jsx';
import { Simulator, FREQ } from '../arduino/sim/engine.js';
import { solve } from '../arduino/sim/solver.js';
import { EMPTY_CIRCUIT } from '../arduino/sim/circuits.js';

const api = window.quaderno?.arduino;

const COMMON_BOARDS = [
  { name: 'Arduino Uno', fqbn: 'arduino:avr:uno' },
  { name: 'Arduino Nano', fqbn: 'arduino:avr:nano' },
  { name: 'Arduino Nano (vecchio bootloader, molti cloni)', fqbn: 'arduino:avr:nano:cpu=atmega328old' },
  { name: 'Arduino Mega 2560', fqbn: 'arduino:avr:mega' },
  { name: 'Arduino Leonardo', fqbn: 'arduino:avr:leonardo' },
  { name: 'Arduino Micro', fqbn: 'arduino:avr:micro' },
];
const BAUDS = [300, 1200, 2400, 4800, 9600, 19200, 38400, 57600, 74880, 115200];
const LINE_ENDINGS = [
  { id: '', label: 'Nessun fine riga' },
  { id: '\n', label: 'A capo (NL)' },
  { id: '\r', label: 'Ritorno carrello (CR)' },
  { id: '\r\n', label: 'Entrambi NL e CR' },
];
const DEFAULTS = { code: DEFAULT_SKETCH, fqbn: 'arduino:avr:uno', port: '', baud: 9600, lineEnding: '\n', circuit: EMPTY_CIRCUIT };

// Messaggi del compilatore più leggibili, in italiano dove possibile. null = riga tecnica da nascondere.
const TECHNICAL = /^(Used platform|Used library|\S+:\S+\s+\d+\.\d+\.\d+\s|[\w ]+\s+\d+\.\d+\.\d+\s+[A-Za-z]:\\)/;
function pretty(text) {
  if (TECHNICAL.test(text)) return null;
  return text
    .replace(/^Error during build: exit status \d+/, 'Errore durante la compilazione.')
    .replace(/^Failed uploading: uploading error: exit status \d+/, 'Caricamento sulla scheda non riuscito.')
    .replace(/^New upload port: (\S+).*/, 'Porta di caricamento: $1')
    .replace(/[A-Za-z]:\\[^\s:]*?\\sketch\.ino/g, 'sketch.ino')
    .replace(
      /^Sketch uses (\d+) bytes \((\d+)%\) of program storage space\. Maximum is (\d+) bytes\./,
      'Lo sketch usa $1 byte ($2%) della memoria programma. Il massimo è $3 byte.',
    )
    .replace(
      /^Global variables use (\d+) bytes \((\d+)%\) of dynamic memory, leaving (\d+) bytes for local variables\. Maximum is (\d+) bytes\./,
      'Le variabili globali usano $1 byte ($2%) della memoria dinamica, restano $3 byte per le variabili locali. Il massimo è $4 byte.',
    );
}

const HINTS = [
  [/'(\w+)' was not declared in this scope/, (m) => `"${m[1]}" non esiste: controlla come l’hai scritto (maiuscole comprese) o se hai dimenticato di dichiarare la variabile.`],
  [/expected constructor, destructor, or type conversion/, () => 'Questa istruzione è fuori da setup() o loop(): le istruzioni vanno scritte dentro le parentesi graffe { } di una funzione.'],
  [/expected ';' before/, () => 'Manca un punto e virgola ; alla fine di una riga (di solito quella prima di quella segnata).'],
  [/expected '\}' at end of input/, () => 'Manca una parentesi graffa } di chiusura.'],
  [/expected '\)' before|expected primary-expression/, () => 'Controlla le parentesi tonde ( ) e le virgole.'],
  [/No such file or directory/, () => 'Libreria mancante: installala da 📚 Librerie (a sinistra).'],
  [/'(\w+)' does not name a type/, (m) => `"${m[1]}" non è un tipo conosciuto: controlla le maiuscole o se manca l’#include della libreria.`],
  [/redefinition of/, () => 'Hai scritto due volte la stessa cosa (es. due setup() o due variabili con lo stesso nome).'],
  [/invalid conversion|cannot convert/, () => 'Stai mettendo un valore del tipo sbagliato in una variabile.'],
  [/can't open device|Access is denied|could not open port|cannot open port|Accesso negato/i, () => 'La porta è occupata o la scheda non è collegata: chiudi gli altri programmi che la usano (es. un altro IDE) e ricollega il cavo USB.'],
  [/not in sync|programmer is not responding|stk500_recv|stk500_getsync/, () => 'La scheda non risponde: controlla di aver scelto la scheda giusta. Per molti Arduino Nano “cloni” scegli “Nano (vecchio bootloader)”.'],
];
function hintFor(text) {
  const suggestion = text.match(/suggested alternative: '(\w+)'/);
  for (const [re, make] of HINTS) {
    const m = text.match(re);
    if (m) return make(m) + (suggestion ? ` Forse volevi scrivere ${suggestion[1]}?` : '');
  }
  return null;
}

const time = () => {
  const d = new Date();
  return `${d.toLocaleTimeString('it-IT')}.${String(d.getMilliseconds()).padStart(3, '0')} -> `;
};

export default function ArduinoIDE({ pageId, content: saved, onChange }) {
  const content = { ...DEFAULTS, ...(saved ?? {}) };
  const contentRef = useRef(content);
  contentRef.current = content;
  // Aggiorna subito anche il ref: due modifiche di fila (es. codice + circuito di un esempio) non si cancellano a vicenda.
  const patch = (p) => {
    contentRef.current = { ...contentRef.current, ...p };
    onChange(contentRef.current);
  };

  const host = useRef(null);
  const view = useRef(null);
  const outputBox = useRef(null);
  const serialBox = useRef(null);

  const [status, setStatus] = useState(null);
  const [ports, setPorts] = useState([]);
  const [allBoards, setAllBoards] = useState([]);
  const [output, setOutput] = useState([]);
  const [busy, setBusy] = useState(null);
  const [panel, setPanel] = useState(null);
  const [bottom, setBottom] = useState('output');
  const [serial, setSerial] = useState('');
  const [monitorOn, setMonitorOn] = useState(false);
  const [serialInput, setSerialInput] = useState('');
  const [autoscroll, setAutoscroll] = useState(true);
  const [timestamps, setTimestamps] = useState(false);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [boardMenu, setBoardMenu] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [openRef, setOpenRef] = useState(null);
  const [libQuery, setLibQuery] = useState('');
  const [libResults, setLibResults] = useState(null);
  const [libInstalled, setLibInstalled] = useState([]);
  const [libMessage, setLibMessage] = useState('');
  const [simOpen, setSimOpen] = useState(false);
  const [simRunning, setSimRunning] = useState(false);
  const [simInfo, setSimInfo] = useState({ time: 0, speed: 100 });
  const [codeChanged, setCodeChanged] = useState(false);
  const simRef = useRef(null);
  const circuitApi = useRef(null);
  const rafRef = useRef(0);

  const timestampsRef = useRef(timestamps);
  timestampsRef.current = timestamps;
  const lineStart = useRef(true);
  const addOutput = (text, kind = 'out') => setOutput((o) => [...o, { text, kind }].slice(-1500));

  const boardName =
    [...COMMON_BOARDS, ...allBoards, ...ports.flatMap((p) => p.boards)].find((b) => b.fqbn === content.fqbn)?.name ?? content.fqbn;
  const connected = ports.some((p) => p.port === content.port);

  // Le funzioni usate dalle scorciatoie dell'editor cambiano a ogni render.
  const actions = useRef({});

  // ---------- Editor ----------
  useEffect(() => {
    view.current = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: content.code,
        extensions: [
          keymap.of([
            { key: 'Mod-r', run: () => (actions.current.compile(false), true) },
            { key: 'Mod-u', run: () => (actions.current.compile(true), true) },
            { key: 'Mod-Shift-m', run: () => (actions.current.toggleMonitor(), true) },
            indentWithTab,
          ]),
          basicSetup,
          cpp(),
          arduinoLook,
          EditorView.updateListener.of((u) => {
            if (u.docChanged) {
              patch({ code: u.state.doc.toString() });
              if (simRef.current) setCodeChanged(true);
            }
            if (u.selectionSet || u.docChanged) {
              const head = u.state.selection.main.head;
              const line = u.state.doc.lineAt(head);
              setCursor({ line: line.number, col: head - line.from + 1 });
            }
          }),
        ],
      }),
    });
    return () => view.current.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- Collegamento con arduino-cli (solo nell'app per PC) ----------
  useEffect(() => {
    if (!api) return undefined;
    api.status().then(setStatus);
    const offLog = api.onLog((d) => addOutput(d.text, d.kind));
    const offSerial = api.onSerial((d) => {
      if (d.event === 'data') appendSerial(d.text);
      else if (d.event === 'error') appendSerial(`\n[errore] ${d.text}\n`);
      else if (d.event === 'closed') setMonitorOn(false);
    });
    return () => {
      offLog();
      offSerial();
      api.monitorStop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cerca le schede collegate ogni 3 secondi, come l'IDE di Arduino.
  useEffect(() => {
    if (!api || !status?.cli) return undefined;
    let alive = true;
    const poll = () => api.boards().then((p) => alive && setPorts(p));
    poll();
    const id = setInterval(poll, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [status?.cli]);

  // Scheda collegata e riconosciuta: la scegliamo da soli.
  useEffect(() => {
    if (!ports.length || ports.some((p) => p.port === contentRef.current.port)) return;
    const known = ports.find((p) => p.boards.length) ?? (ports.length === 1 ? ports[0] : null);
    if (known) patch({ port: known.port, ...(known.boards[0] ? { fqbn: known.boards[0].fqbn } : {}) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ports]);

  useEffect(() => {
    if (showAll && status?.core && !allBoards.length) api.allBoards().then(setAllBoards);
  }, [showAll, status?.core, allBoards.length]);

  useEffect(() => {
    if (outputBox.current) outputBox.current.scrollTop = outputBox.current.scrollHeight;
  }, [output]);
  useEffect(() => {
    if (autoscroll && serialBox.current) serialBox.current.scrollTop = serialBox.current.scrollHeight;
  }, [serial, autoscroll]);

  useEffect(() => {
    if (panel === 'libraries' && api && status?.cli) api.libList().then(setLibInstalled);
  }, [panel, status?.cli]);

  function appendSerial(raw) {
    let text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '');
    if (timestampsRef.current) {
      let out = '';
      for (const ch of text) {
        if (lineStart.current) {
          out += time();
          lineStart.current = false;
        }
        out += ch;
        if (ch === '\n') lineStart.current = true;
      }
      text = out;
    } else if (text) {
      lineStart.current = text.endsWith('\n');
    }
    setSerial((s) => (s + text).slice(-100000));
  }

  // ---------- Azioni ----------
  async function installTools() {
    setBusy('setup');
    setBottom('output');
    setOutput([{ text: 'Installo gli strumenti Arduino: serve internet solo questa volta.', kind: 'info' }]);
    await api.setup();
    setBusy(null);
    setStatus(await api.status());
  }

  async function compile(upload) {
    if (!api || busy) return;
    if (!status?.core) {
      setBottom('output');
      addOutput('Prima installa gli strumenti Arduino (pulsante in alto).', 'err');
      return;
    }
    const c = contentRef.current;
    if (upload && !c.port) {
      setBottom('output');
      addOutput('Collega la scheda con il cavo USB e scegli la porta dal menu della scheda (in alto).', 'err');
      setBoardMenu(true);
      return;
    }
    const v = view.current;
    v.dispatch(setDiagnostics(v.state, []));
    setBusy(upload ? 'upload' : 'verify');
    setBottom('output');
    setOutput([
      { text: upload ? `Compilo e carico lo sketch su ${boardName} (${c.port})…` : `Verifico lo sketch per ${boardName}…`, kind: 'info' },
    ]);
    const res = await api.compile({ pageId, code: v.state.doc.toString(), fqbn: c.fqbn, port: c.port, upload });
    setBusy(null);
    if (res.error) {
      addOutput(res.error, 'err');
      return;
    }
    showProblems(res.problems);
    const final = res.ok
      ? { text: upload ? '✓ Caricamento completato! Lo sketch ora gira sulla scheda.' : '✓ Verifica completata: nessun errore.', kind: 'ok' }
      : {
          text: upload ? '✗ Caricamento non riuscito.' : '✗ Ci sono errori: le righe sono evidenziate in rosso nel codice.',
          kind: 'err',
        };
    setOutput((o) => {
      const hint = res.ok ? null : hintFor(o.map((l) => l.text).join('\n'));
      return hint ? [...o, final, { text: hint, kind: 'hint' }] : [...o, final];
    });
    if (res.reopenMonitor) startMonitor();
  }

  // Sottolinea in rosso nel codice le righe con errori del compilatore.
  function showProblems(problems) {
    const v = view.current;
    const doc = v.state.doc;
    const diagnostics = (problems ?? []).map((p) => {
      const line = doc.line(Math.min(Math.max(p.line, 1), doc.lines));
      const from = Math.min(line.from + Math.max(p.col - 1, 0), line.to);
      return { from, to: Math.max(from, line.to), severity: p.severity, message: p.message };
    });
    v.dispatch(setDiagnostics(v.state, diagnostics));
  }

  // ---------- Simulatore ----------
  async function startSimulation() {
    if (!api || busy) return;
    if (!status?.core) {
      setBottom('output');
      addOutput('Per simulare serve compilare lo sketch: prima installa gli strumenti Arduino (pulsante in alto).', 'err');
      return;
    }
    const v = view.current;
    v.dispatch(setDiagnostics(v.state, []));
    setBusy('sim');
    setBottom('output');
    setOutput([{ text: 'Compilo lo sketch per il simulatore (Arduino Uno)…', kind: 'info' }]);
    const res = await api.buildHex({ pageId, code: v.state.doc.toString() });
    setBusy(null);
    if (res.error) {
      addOutput(res.error, 'err');
      return;
    }
    showProblems(res.problems);
    if (!res.ok) {
      setOutput((o) => {
        const hint = hintFor(o.map((l) => l.text).join('\n'));
        const final = { text: '✗ Lo sketch ha errori: correggili e riprova.', kind: 'err' };
        return hint ? [...o, final, { text: hint, kind: 'hint' }] : [...o, final];
      });
      return;
    }
    addOutput('▶ Simulazione avviata: il programma gira su un Arduino Uno virtuale.', 'ok');
    if (monitorOn) await stopMonitor();

    const sim = new Simulator(res.hex);
    sim.onSerial = (text) => appendSerial(text);
    simRef.current = sim;
    setSerial('');
    lineStart.current = true;
    setSimRunning(true);
    setCodeChanged(false);
    setBottom('serial');

    // Ciclo della simulazione: a ogni fotogramma esegue il tempo passato e aggiorna il circuito.
    const inputs = new Array(20).fill(null);
    // Prima di partire: ingressi già "giusti" (es. un potenziometro a metà legge 512 fin dalla prima lettura).
    if (circuitApi.current) {
      const first = solve(contentRef.current.circuit, circuitApi.current.getAutoLinks(), circuitApi.current.getLive(), sim.takeStats());
      first.inputs.forEach((value, pin) => {
        inputs[pin] = value;
        sim.setInput(pin, value);
      });
      first.analog.forEach((volts, ch) => sim.setAnalog(ch, volts));
    }
    let last = performance.now();
    let realAcc = 0;
    let simAcc = 0;
    let lastInfo = last;
    // Un timer a ritmo fisso (non requestAnimationFrame): così la simulazione non si ferma se la finestra è coperta.
    const frame = () => {
      if (simRef.current !== sim) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = dt * FREQ;
      const start = performance.now();
      let done = 0;
      // Al massimo ~12 ms di calcolo per fotogramma: se il PC è lento la simulazione rallenta, ma non si blocca.
      while (done < target && performance.now() - start < 12) {
        const n = Math.min(target - done, FREQ / 500);
        sim.run(n);
        done += n;
      }
      realAcc += dt;
      simAcc += done / FREQ;
      const stats = sim.takeStats();
      const api2 = circuitApi.current;
      if (api2) {
        const result = solve(contentRef.current.circuit, api2.getAutoLinks(), api2.getLive(), stats);
        result.inputs.forEach((value, pin) => {
          if (!stats[pin].output && value !== inputs[pin]) {
            inputs[pin] = value;
            sim.setInput(pin, value);
          }
        });
        result.analog.forEach((volts, ch) => sim.setAnalog(ch, volts));
        api2.applyOutputs(result);
      }
      if (now - lastInfo > 500) {
        setSimInfo({ time: sim.seconds, speed: realAcc ? Math.round((simAcc / realAcc) * 100) : 100 });
        realAcc = simAcc = 0;
        lastInfo = now;
      }
      rafRef.current = setTimeout(frame, 16);
    };
    rafRef.current = setTimeout(frame, 0);
  }

  function stopSimulation() {
    clearTimeout(rafRef.current);
    simRef.current = null;
    circuitApi.current?.resetOutputs();
    setSimRunning(false);
    setCodeChanged(false);
  }

  function toggleSimulation() {
    setSimOpen(true);
    if (simRef.current) stopSimulation();
    else startSimulation();
  }

  // Chiudendo la pagina si ferma la simulazione.
  useEffect(() => () => clearTimeout(rafRef.current), []);

  async function startMonitor(baud = contentRef.current.baud) {
    const port = contentRef.current.port;
    setBottom('serial');
    if (!port) {
      appendSerial('Collega la scheda e scegli la porta dal menu della scheda.\n');
      return;
    }
    lineStart.current = true;
    const r = await api.monitorStart({ port, baud });
    if (r.ok) setMonitorOn(true);
    else appendSerial(`${r.error}\n`);
  }

  async function stopMonitor() {
    await api.monitorStop();
    setMonitorOn(false);
  }

  function toggleMonitor() {
    if (!api) return;
    if (monitorOn) stopMonitor();
    else startMonitor();
  }

  function sendSerial(e) {
    e.preventDefault();
    const text = serialInput + contentRef.current.lineEnding;
    if (simRef.current) simRef.current.sendSerial(text);
    else if (monitorOn) api.monitorSend(text);
    else return;
    setSerialInput('');
  }

  function goToLine(line, col = 1) {
    const v = view.current;
    const l = v.state.doc.line(Math.min(Math.max(line, 1), v.state.doc.lines));
    v.dispatch({ selection: { anchor: Math.min(l.from + col - 1, l.to) }, scrollIntoView: true });
    v.focus();
  }

  function openExample(ex) {
    const v = view.current;
    const current = v.state.doc.toString();
    if (current.trim() && current !== DEFAULT_SKETCH && !window.confirm(`Sostituire il codice con l’esempio “${ex.name}”?\n(Puoi tornare indietro con Ctrl+Z)`)) {
      return;
    }
    if (simRef.current) stopSimulation();
    v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: ex.code } });
    // Insieme al codice arriva anche il circuito già montato per il simulatore.
    if (ex.circuit) {
      patch({ circuit: structuredClone(ex.circuit) });
      setSimOpen(true);
      setPanel(null); // più spazio per codice e circuito
    }
    v.focus();
  }

  function insertSnippet(text) {
    const v = view.current;
    v.dispatch(v.state.replaceSelection(text));
    v.focus();
  }

  async function searchLibraries(e) {
    e.preventDefault();
    if (!libQuery.trim()) return;
    setLibMessage('Cerco… (la prima volta scarica l’elenco delle librerie)');
    setLibResults(null);
    const r = await api.libSearch(libQuery.trim());
    setLibMessage(r.ok ? '' : r.error);
    setLibResults(r.ok ? r.libraries : []);
  }

  async function installLibrary(name) {
    setBusy('lib');
    setBottom('output');
    setOutput([{ text: `Installo la libreria ${name}…`, kind: 'info' }]);
    const r = await api.libInstall(name);
    setBusy(null);
    addOutput(r.ok ? `✓ Libreria ${name} installata: ora puoi usarla con #include.` : `✗ Installazione di ${name} non riuscita.`, r.ok ? 'ok' : 'err');
    setLibInstalled(await api.libList());
  }

  actions.current = { compile, toggleMonitor, toggleSimulation };

  const installed = new Set(libInstalled.map((l) => l.name));
  const toolsReady = Boolean(status?.core);

  return (
    <div className="arduino-ide">
      {/* Barra in alto, come nell'IDE di Arduino */}
      <div className="ard-toolbar">
        <button
          className="ard-round"
          title="Verifica (Ctrl+R): controlla e compila lo sketch"
          disabled={!api || Boolean(busy)}
          onClick={() => compile(false)}
        >
          {busy === 'verify' ? <span className="ard-spin" /> : <svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </button>
        <button
          className="ard-round"
          title="Carica (Ctrl+U): compila e manda lo sketch alla scheda"
          disabled={!api || Boolean(busy)}
          onClick={() => compile(true)}
        >
          {busy === 'upload' ? <span className="ard-spin" /> : <svg viewBox="0 0 24 24" width="20" height="20"><path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}
        </button>

        {simOpen && (
          <button
            className={`ard-round sim ${simRunning ? 'running' : ''}`}
            title={simRunning ? 'Ferma la simulazione' : 'Avvia la simulazione: il programma gira sul circuito virtuale'}
            disabled={!api || (Boolean(busy) && !simRunning)}
            onClick={toggleSimulation}
          >
            {busy === 'sim' ? (
              <span className="ard-spin" />
            ) : simRunning ? (
              <svg viewBox="0 0 24 24" width="18" height="18"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="20" height="20"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            )}
          </button>
        )}

        <div className="ard-board">
          <button className="ard-board-btn" onClick={() => setBoardMenu((o) => !o)} title="Scegli la scheda e la porta">
            <span className={`ard-dot ${connected ? 'on' : ''}`} />
            <span className="ard-board-name">{boardName}</span>
            <span className="ard-board-port">{content.port || 'nessuna porta'}</span>
            <span className="ard-caret">▾</span>
          </button>
          {boardMenu && (
            <div className="ard-menu" onMouseLeave={() => setBoardMenu(false)}>
              <div className="ard-menu-title">Porte collegate</div>
              {!api && <div className="ard-menu-empty">Disponibile nell’app per PC.</div>}
              {api && ports.length === 0 && <div className="ard-menu-empty">Nessuna scheda trovata: collega Arduino con il cavo USB.</div>}
              {ports.map((p) => (
                <button
                  key={p.port}
                  className={`ard-menu-item ${p.port === content.port ? 'on' : ''}`}
                  onClick={() => {
                    patch({ port: p.port, ...(p.boards[0] ? { fqbn: p.boards[0].fqbn } : {}) });
                    setBoardMenu(false);
                  }}
                >
                  <strong>{p.port}</strong> {p.boards[0]?.name ?? 'scheda non riconosciuta: scegli il tipo qui sotto'}
                </button>
              ))}
              <div className="ard-menu-title">Tipo di scheda</div>
              {(showAll && allBoards.length ? allBoards : COMMON_BOARDS).map((b) => (
                <button
                  key={b.fqbn}
                  className={`ard-menu-item ${b.fqbn === content.fqbn ? 'on' : ''}`}
                  onClick={() => {
                    patch({ fqbn: b.fqbn });
                    setBoardMenu(false);
                  }}
                >
                  {b.name}
                </button>
              ))}
              {toolsReady && (
                <button className="ard-menu-more" onClick={() => setShowAll((s) => !s)}>
                  {showAll ? 'Mostra solo le più comuni' : 'Mostra tutte le schede…'}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="ard-spacer" />
        {api && !toolsReady && status && (
          <button className="ard-install" onClick={installTools} disabled={Boolean(busy)}>
            {busy === 'setup' ? 'Installazione in corso…' : '⬇ Installa strumenti Arduino'}
          </button>
        )}
        <button
          className={`ard-sim-toggle ${simOpen ? 'on' : ''}`}
          title="Mostra il circuito simulato (Arduino Uno, breadboard, LED…)"
          onClick={() => {
            if (simOpen && simRef.current) stopSimulation();
            setSimOpen((o) => !o);
          }}
        >
          🔌 Simulatore
        </button>
        <button className={`ard-icon ${monitorOn ? 'on' : ''}`} title="Monitor seriale (Ctrl+Maiusc+M)" disabled={!api} onClick={toggleMonitor}>
          <svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M15 15l5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </div>

      {!api && <div className="ard-banner">Verifica, Carica e Monitor seriale funzionano nell’app per PC (qui puoi scrivere e studiare il codice).</div>}
      {api && status && !toolsReady && busy !== 'setup' && (
        <div className="ard-banner">
          Per verificare e caricare gli sketch servono gli <b>strumenti Arduino</b> (circa 350 MB). Si scaricano una volta sola con il pulsante
          “Installa strumenti Arduino”: serve internet solo per questo.
        </div>
      )}

      <div className="ard-body">
        {/* Barra laterale con le icone, come nell'IDE 2 */}
        <div className="ard-rail">
          {[
            ['examples', '📂', 'Esempi'],
            ['libraries', '📚', 'Librerie'],
            ['reference', '❓', 'Riferimento'],
          ].map(([id, icon, label]) => (
            <button key={id} className={`ard-rail-btn ${panel === id ? 'on' : ''}`} title={label} onClick={() => setPanel((p) => (p === id ? null : id))}>
              <span>{icon}</span>
              <small>{label}</small>
            </button>
          ))}
        </div>

        {panel && (
          <aside className="ard-panel">
            {panel === 'examples' && (
              <>
                <h3>Esempi</h3>
                {[...new Set(EXAMPLES.map((e) => e.group))].map((g) => (
                  <div key={g} className="ard-group">
                    <div className="ard-group-title">{g}</div>
                    {EXAMPLES.filter((e) => e.group === g).map((ex) => (
                      <button key={ex.name} className="ard-list-item" onClick={() => openExample(ex)}>
                        {ex.name}
                      </button>
                    ))}
                  </div>
                ))}
              </>
            )}

            {panel === 'libraries' && (
              <>
                <h3>Gestione librerie</h3>
                {!api || !status?.cli ? (
                  <p className="ard-muted">Prima installa gli strumenti Arduino.</p>
                ) : (
                  <>
                    <form onSubmit={searchLibraries} className="ard-search">
                      <input value={libQuery} onChange={(e) => setLibQuery(e.target.value)} placeholder="Cerca (es. Servo, DHT, LiquidCrystal)" />
                    </form>
                    {libMessage && <p className="ard-muted">{libMessage}</p>}
                    {libResults?.length === 0 && !libMessage && <p className="ard-muted">Nessuna libreria trovata.</p>}
                    {libResults?.map((l) => (
                      <div key={l.name} className="ard-lib">
                        <div className="ard-lib-name">
                          {l.name} <span className="ard-muted">{l.version}</span>
                        </div>
                        <div className="ard-lib-author">di {l.author}</div>
                        <div className="ard-lib-desc">{l.sentence}</div>
                        {installed.has(l.name) ? (
                          <span className="ard-installed">✓ Installata</span>
                        ) : (
                          <button className="ard-small-btn" disabled={Boolean(busy)} onClick={() => installLibrary(l.name)}>
                            Installa
                          </button>
                        )}
                      </div>
                    ))}
                    {libInstalled.length > 0 && (
                      <div className="ard-group">
                        <div className="ard-group-title">Installate</div>
                        {libInstalled.map((l) => (
                          <div key={l.name} className="ard-list-item static">
                            {l.name} <span className="ard-muted">{l.version}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {panel === 'reference' && (
              <>
                <h3>Riferimento rapido</h3>
                {REFERENCE.map((g) => (
                  <div key={g.group} className="ard-group">
                    <div className="ard-group-title">{g.group}</div>
                    {g.items.map((it) => (
                      <div key={it.name} className={`ard-ref ${openRef === it.name ? 'open' : ''}`}>
                        <button className="ard-list-item" onClick={() => setOpenRef((o) => (o === it.name ? null : it.name))}>
                          <code>{it.name}</code>
                        </button>
                        {openRef === it.name && (
                          <div className="ard-ref-body">
                            <code className="ard-ref-syntax">{it.syntax}</code>
                            <p>{it.desc}</p>
                            {it.insert && (
                              <button className="ard-small-btn" onClick={() => insertSnippet(it.insert)}>
                                Inserisci nel codice
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
                <a className="ard-link" href="https://docs.arduino.cc/language-reference/" target="_blank" rel="noreferrer">
                  Riferimento completo su arduino.cc ↗
                </a>
              </>
            )}
          </aside>
        )}

        <div className="ard-editor-area">
          <div className="ard-tabs">
            <span className="ard-tab">sketch.ino</span>
          </div>
          <div className="ard-editor" ref={host} />
        </div>

        {simOpen && (
          <div className="ard-sim">
            {!api && <div className="ard-sim-note">Puoi montare il circuito anche qui; per simularlo serve l’app per PC.</div>}
            {codeChanged && <div className="ard-sim-note">Hai cambiato il codice: ferma ■ e riavvia ▶ la simulazione per provarlo.</div>}
            <CircuitView ref={circuitApi} circuit={content.circuit} onChange={(circuit) => patch({ circuit })} running={simRunning} />
          </div>
        )}
      </div>

      {/* Pannello in basso: Output e Monitor seriale */}
      <div className="ard-bottom">
        <div className="ard-bottom-tabs">
          <button className={bottom === 'output' ? 'on' : ''} onClick={() => setBottom('output')}>
            Output
          </button>
          <button className={bottom === 'serial' ? 'on' : ''} onClick={() => setBottom('serial')}>
            Monitor seriale {simRunning ? '(simulazione)' : ''} {(monitorOn || simRunning) && <span className="ard-live">●</span>}
          </button>
          <div className="ard-spacer" />
          {bottom === 'output' && (
            <button className="ard-small-link" onClick={() => setOutput([])}>
              Pulisci
            </button>
          )}
        </div>

        {bottom === 'output' ? (
          <div className="ard-output" ref={outputBox}>
            {output.length === 0 && <div className="ard-muted">Premi ✓ per verificare lo sketch o → per caricarlo sulla scheda.</div>}
            {output.map((l, i) => {
              const text = pretty(l.text);
              if (text === null) return null;
              const where = text.match(/sketch\.ino:(\d+):(\d+)/);
              return (
                <div
                  key={i}
                  className={`ard-out ard-out-${l.kind} ${where ? 'link' : ''}`}
                  onClick={where ? () => goToLine(Number(where[1]), Number(where[2])) : undefined}
                  title={where ? 'Vai a questa riga' : undefined}
                >
                  {l.kind === 'hint' ? `💡 ${text}` : text || ' '}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="ard-serial">
            <div className="ard-serial-bar">
              <form onSubmit={sendSerial} className="ard-serial-send">
                <input
                  value={serialInput}
                  disabled={!monitorOn && !simRunning}
                  onChange={(e) => setSerialInput(e.target.value)}
                  placeholder={
                    simRunning
                      ? 'Messaggio (Invio per mandarlo all’Arduino simulato)'
                      : monitorOn
                        ? `Messaggio (Invio per mandarlo a ${boardName} su ${content.port})`
                        : 'Apri il monitor per mandare messaggi'
                  }
                />
              </form>
              <select value={content.lineEnding} onChange={(e) => patch({ lineEnding: e.target.value })} title="Cosa aggiungere alla fine del messaggio">
                {LINE_ENDINGS.map((l) => (
                  <option key={l.label} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
              <select
                value={content.baud}
                title="Velocità (deve essere uguale a Serial.begin)"
                onChange={(e) => {
                  const baud = Number(e.target.value);
                  patch({ baud });
                  if (monitorOn) startMonitor(baud);
                }}
              >
                {BAUDS.map((b) => (
                  <option key={b} value={b}>
                    {b} baud
                  </option>
                ))}
              </select>
              <label className="ard-check" title="Scorri automaticamente in fondo">
                <input type="checkbox" checked={autoscroll} onChange={(e) => setAutoscroll(e.target.checked)} /> Scorri
              </label>
              <label className="ard-check" title="Mostra l’ora di arrivo di ogni riga">
                <input type="checkbox" checked={timestamps} onChange={(e) => setTimestamps(e.target.checked)} /> Ora
              </label>
              <button className="ard-small-link" onClick={() => setSerial('')}>
                Pulisci
              </button>
              <button className="ard-small-btn" disabled={!api} onClick={toggleMonitor}>
                {monitorOn ? 'Chiudi' : 'Apri'}
              </button>
            </div>
            <pre className="ard-serial-out" ref={serialBox}>
              {serial || (monitorOn ? '' : 'Monitor seriale chiuso. Premi “Apri” (o la lente in alto a destra).')}
            </pre>
          </div>
        )}
      </div>

      <div className="ard-status">
        <span>
          Riga {cursor.line}, Col {cursor.col}
        </span>
        {simRunning && (
          <span>
            ▶ Simulazione: {simInfo.time.toFixed(1)} s · velocità {Math.min(simInfo.speed, 100)}%
          </span>
        )}
        <span className="ard-spacer" />
        <span>
          {boardName} {content.port ? `su ${content.port}` : ''} {content.port && (connected ? '· collegata' : '· non collegata')}
        </span>
      </div>
    </div>
  );
}
