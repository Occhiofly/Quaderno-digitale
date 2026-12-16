// Quaderni di esempio creati al primo avvio.
import { uid } from './storage.js';

const text = (t, marks) => (marks ? { type: 'text', text: t, marks } : { type: 'text', text: t });
const bold = (t) => text(t, [{ type: 'bold' }]);
const p = (...content) => ({ type: 'paragraph', content });
const h = (level, t) => ({ type: 'heading', attrs: { level }, content: [text(t)] });
const math = (latex) => ({ type: 'mathInline', attrs: { latex } });
const bullets = (...items) => ({
  type: 'bulletList',
  content: items.map((item) => ({ type: 'listItem', content: [p(...[].concat(item))] })),
});
const steps = (mode, ...latex) => ({
  type: 'expression',
  attrs: { mode, steps: latex.map((l) => ({ id: uid(), latex: l })) },
});

const guida = {
  type: 'doc',
  content: [
    h(1, 'Benvenuto nel tuo quaderno! 👋'),
    p(text('Qui scrivi con la tastiera invece che con la penna. '), bold('Tutto si salva da solo'), text(', non devi premere niente.')),
    h(2, '✏️ Scrivere una formula'),
    p(
      text('Premi '),
      bold('Ctrl + M'),
      text(' (oppure il pulsante ∑ Formula) e scrivi. Esempio: '),
      math('\\frac{3}{4}+2^{5}-\\sqrt{16}'),
      text(' e poi continui a scrivere il testo.'),
    ),
    bullets(
      [bold('/'), text(' fa una frazione')],
      [bold('^'), text(' fa l’esponente (sulla tastiera italiana: Maiusc + ì)')],
      [bold('_'), text(' fa il pedice, utile per V'), math('_{cc}'), text(' o x'), math('_1')],
      [bold('sqrt'), text(' fa la radice, '), bold('pi'), text(' fa π, '), bold('*'), text(' fa il per ·')],
      [bold('Freccia →'), text(' o '), bold('Invio'), text(' per uscire dalla formula')],
    ),
    h(2, '🧮 Svolgere un’espressione passo per passo'),
    p(
      text('Premi '),
      bold('Ctrl + Maiusc + E'),
      text(' (oppure il pulsante 🧮 Svolgimento). Ogni volta che premi '),
      bold('Invio'),
      text(' la riga viene copiata sotto: cambi solo il pezzo che hai calcolato, come sul quaderno!'),
    ),
    steps('espressione', '\\left(3+5\\right)\\cdot2-4^2', '8\\cdot2-16', '16-16', '0'),
    p(text('Anche le equazioni:')),
    steps('equazione', '2x+3=11', '2x=11-3', '2x=8', 'x=4'),
    h(2, '📌 Riassunti e compiti'),
    {
      type: 'blockquote',
      content: [p(text('Usa questo riquadro (pulsante 📌) per le cose importanti da ripassare prima della verifica.'))],
    },
    {
      type: 'approfondimento',
      content: [
        p(text('Qui metti i link a video e siti per studiare (pulsante 🔗 Link, oppure incolla l’indirizzo).')),
        p(text('Esempio: '), text('GeoGebra, calcolatrice grafica', [{ type: 'link', attrs: { href: 'https://www.geogebra.org/calculator' } }])),
      ],
    },
    {
      type: 'taskList',
      content: [
        { type: 'taskItem', attrs: { checked: true }, content: [p(text('Provare il quaderno digitale'))] },
        { type: 'taskItem', attrs: { checked: false }, content: [p(text('Esercizi pag. 45 n. 12-18'))] },
      ],
    },
    p(text('Per esportare una pagina e consegnarla al prof: pulsante '), bold('📄 PDF'), text(' in alto a destra.')),
  ],
};

const ohm = {
  type: 'doc',
  content: [
    h(1, 'Legge di Ohm'),
    p(text('La corrente che passa in un resistore è proporzionale alla tensione:')),
    p(math('V=R\\cdot I'), text('   quindi   '), math('I=\\frac{V}{R}'), text('   e   '), math('R=\\frac{V}{I}')),
    bullets(
      [bold('V'), text(' = tensione, in volt (V)')],
      [bold('R'), text(' = resistenza, in ohm (Ω)')],
      [bold('I'), text(' = corrente, in ampere (A)')],
    ),
    h(2, 'Esercizio'),
    p(text('Calcola la corrente con '), math('V=12\\,\\mathrm{V}'), text(' e '), math('R=4\\,\\Omega'), text(':')),
    steps('equazione', 'I=\\frac{V}{R}', 'I=\\frac{12}{4}', 'I=3\\,\\mathrm{A}'),
  ],
};

const code = (t) => text(t, [{ type: 'code' }]);
const callout = (kind, ...content) => ({ type: 'callout', attrs: { kind }, content });
const codeBlock = (language, src) => ({ type: 'codeEditor', attrs: { language, code: src } });

const variabili = {
  type: 'doc',
  content: [
    h(1, 'JavaScript: variabili e funzioni'),
    p(text('Una variabile è una "scatola" con un nome dove metto un valore. Si crea con '), code('let'), text(' oppure '), code('const'), text('.')),
    codeBlock(
      'javascript',
      [
        "const nome = 'Alessio';   // non cambierà più",
        'let punti = 0;            // può cambiare',
        '',
        'function saluta(chi) {',
        '  return `Ciao ${chi}!`;',
        '}',
        '',
        'punti = punti + 10;',
        'console.log(saluta(nome), punti);',
      ].join('\n'),
    ),
    callout('definizione', p(bold('Funzione'), text(': un pezzo di codice con un nome, che posso richiamare quando serve.'))),
    callout('errore', p(text('Cambiare una '), code('const'), text(': JavaScript dà errore. Se il valore deve cambiare, usa '), code('let'), text('.'))),
    callout('suggerimento', p(text('Scrivi ``` e poi spazio a inizio riga per creare un blocco di codice (es. ```py per Python).'))),
  ],
};

const color = (i) => i;
const node = (id, text, x, y, c) => ({ id, type: 'concept', position: { x, y }, data: { text, color: color(c) } });
const edge = (source, target, label) => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: 'bottom',
  targetHandle: 'top',
  ...(label ? { label } : {}),
  data: { arrow: 'end' },
});

const mappaComponenti = {
  nodes: [
    node('c', 'Componenti elettronici', 230, 20, 1),
    node('r', 'Resistenza\n(si oppone alla corrente)', 0, 180, 2),
    node('k', 'Condensatore\n(accumula carica)', 260, 180, 3),
    node('d', 'Diodo\n(corrente in un solo verso)', 520, 180, 4),
    node('l', 'LED', 560, 330, 5),
  ],
  edges: [edge('c', 'r', 'passivo'), edge('c', 'k', 'passivo'), edge('c', 'd', 'attivo'), edge('d', 'l', 'esempio')],
};

export function createDefaultData() {
  const page = (title, type, content) => ({ id: uid(), title, type, content, updatedAt: Date.now() });
  const matematica = {
    id: uid(),
    name: 'Matematica',
    icon: '📐',
    color: '#2563eb',
    paper: 'quadretti',
    pages: [page('Come si usa', 'testo', guida)],
  };
  const elettronica = {
    id: uid(),
    name: 'Elettronica',
    icon: '⚡',
    color: '#ea580c',
    paper: 'righe',
    pages: [page('Legge di Ohm', 'testo', ohm), page('Mappa dei componenti', 'mappa', mappaComponenti)],
  };
  const programmazione = {
    id: uid(),
    name: 'Programmazione',
    icon: '💻',
    color: '#7c3aed',
    paper: 'bianco',
    pages: [page('Variabili e funzioni', 'testo', variabili)],
  };
  return {
    version: 1,
    notebooks: [matematica, elettronica, programmazione],
    selected: { notebookId: matematica.id, pageId: matematica.pages[0].id },
  };
}
