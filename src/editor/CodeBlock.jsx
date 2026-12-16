// Blocco di codice: un vero editor (CodeMirror) dentro la pagina, con i colori della sintassi.
import { useEffect, useRef, useState } from 'react';
import { InputRule, Node, NodeViewWrapper, ReactNodeViewRenderer, mergeAttributes } from '@tiptap/react';
import { EditorView, basicSetup } from 'codemirror';
import { keymap } from '@codemirror/view';
import { Compartment, EditorState } from '@codemirror/state';
import { indentWithTab } from '@codemirror/commands';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { python } from '@codemirror/lang-python';
import { html } from '@codemirror/lang-html';
import { css } from '@codemirror/lang-css';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { sql } from '@codemirror/lang-sql';
import { json } from '@codemirror/lang-json';
import { consumeFocus, requestFocus } from './MathField.jsx';
import { RUNNABLE, hintFor, runCode, warmUpPython } from '../runner/runCode.js';

export const LANGUAGES = {
  javascript: { label: 'JavaScript', ext: () => javascript() },
  typescript: { label: 'TypeScript', ext: () => javascript({ typescript: true }) },
  python: { label: 'Python', ext: () => python() },
  html: { label: 'HTML', ext: () => html() },
  css: { label: 'CSS', ext: () => css() },
  c: { label: 'C / C++', ext: () => cpp() },
  java: { label: 'Java', ext: () => java() },
  sql: { label: 'SQL', ext: () => sql() },
  json: { label: 'JSON', ext: () => json() },
  testo: { label: 'Testo semplice', ext: () => [] },
};

// Le abbreviazioni che si possono scrivere dopo ``` (es. ```py).
const ALIASES = { js: 'javascript', ts: 'typescript', py: 'python', cpp: 'c', 'c++': 'c', txt: 'testo', '': 'javascript' };
const languageFrom = (name) => {
  const key = (name ?? '').toLowerCase();
  return LANGUAGES[key] ? key : ALIASES[key] ?? 'testo';
};

function CodeBlockView({ node, updateAttributes, editor, getPos, deleteNode }) {
  const host = useRef(null);
  const view = useRef(null);
  const language = useRef(new Compartment());
  const box = useRef(null);
  const [copied, setCopied] = useState(false);
  // Durante l'esecuzione il risultato vive qui; alla fine viene salvato nel blocco (attrs.output).
  const [live, setLive] = useState(null);
  const [status, setStatus] = useState('');
  const [showInput, setShowInput] = useState(Boolean(node.attrs.stdin));
  const stopRef = useRef(null);
  // Le funzioni cambiano a ogni render: CodeMirror le legge da qui.
  const actions = useRef({});
  const runnable = Boolean(RUNNABLE[node.attrs.language]);
  const running = live !== null;

  const run = () => {
    if (!RUNNABLE[node.attrs.language] || stopRef.current) return;
    const lines = [];
    setLive([]);
    setStatus('');
    stopRef.current = runCode(node.attrs.language, view.current.state.doc.toString(), node.attrs.stdin, (ev) => {
      if (ev.type === 'out') {
        lines.push({ level: ev.level, text: ev.text });
        setLive([...lines]);
      } else if (ev.type === 'status') {
        setStatus(ev.text);
      } else if (ev.type === 'done') {
        stopRef.current = null;
        const hint = hintFor(lines.filter((l) => l.level === 'error').map((l) => l.text).join('\n'));
        if (hint) lines.push({ level: 'hint', text: hint });
        if (ev.reason === 'ok' && lines.length === 0) lines.push({ level: 'info', text: '✓ Eseguito, nessun messaggio stampato.' });
        setLive(null);
        setStatus('');
        updateAttributes({ output: lines });
      }
    });
  };

  // Chiudendo la pagina si ferma un'esecuzione in corso.
  useEffect(() => () => stopRef.current?.(), []);

  // Python ci mette qualche secondo ad avviarsi: lo prepariamo appena compare un blocco Python.
  useEffect(() => {
    if (node.attrs.language === 'python') warmUpPython();
  }, [node.attrs.language]);

  const exit = (after) =>
    setTimeout(() => {
      view.current?.contentDOM.blur();
      const pos = after ? getPos() + node.nodeSize : getPos();
      if (after) {
        const next = editor.state.doc.resolve(pos).nodeAfter;
        if (next?.isTextblock) editor.commands.focus(pos + 1);
        else editor.chain().insertContentAt(pos, { type: 'paragraph' }).focus(pos + 1).run();
      } else if (pos > 0) {
        editor.commands.focus(pos - 1);
      }
      editor.view.focus();
    });
  actions.current = { exit, updateAttributes, run };

  useEffect(() => {
    const atEdge = (first) => (v) => {
      const line = v.state.doc.lineAt(v.state.selection.main.head);
      if (first ? line.number !== 1 : line.number !== v.state.doc.lines) return false;
      actions.current.exit(!first);
      return true;
    };
    view.current = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: node.attrs.code,
        extensions: [
          keymap.of([
            { key: 'Shift-Enter', run: () => (actions.current.run(), true) },
            { key: 'Mod-Enter', run: () => (actions.current.exit(true), true) },
            { key: 'Escape', run: () => (actions.current.exit(true), true) },
            { key: 'ArrowDown', run: atEdge(false) },
            { key: 'ArrowUp', run: atEdge(true) },
            indentWithTab,
          ]),
          basicSetup,
          oneDark,
          language.current.of(LANGUAGES[node.attrs.language]?.ext() ?? []),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) actions.current.updateAttributes({ code: u.state.doc.toString() });
          }),
        ],
      }),
    });
    if (consumeFocus()) setTimeout(() => view.current?.focus());
    return () => view.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cambio di linguaggio dal menu.
  useEffect(() => {
    view.current?.dispatch({ effects: language.current.reconfigure(LANGUAGES[node.attrs.language]?.ext() ?? []) });
  }, [node.attrs.language]);

  // Codice cambiato da fuori (es. Annulla dell'editor): aggiorna CodeMirror.
  useEffect(() => {
    const v = view.current;
    if (v && !v.hasFocus && v.state.doc.toString() !== node.attrs.code) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: node.attrs.code } });
    }
  }, [node.attrs.code]);

  // Altezza totale arrotondata a un numero intero di righe del quaderno, così il testo sotto resta allineato.
  useEffect(() => {
    const el = box.current;
    const row = parseFloat(getComputedStyle(el).getPropertyValue('--row')) || 32;
    const ro = new ResizeObserver(() => {
      const h = el.firstElementChild.offsetHeight;
      el.style.paddingBottom = `${Math.ceil(h / row) * row - h}px`;
    });
    ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  const copy = () => {
    navigator.clipboard.writeText(view.current.state.doc.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <NodeViewWrapper className="code-block-wrap" contentEditable={false} ref={box}>
      <div className="code-block">
        <div className="code-head">
          <span className="code-label">💻 Codice</span>
          <select value={node.attrs.language} onChange={(e) => updateAttributes({ language: e.target.value })} title="Linguaggio">
            {Object.entries(LANGUAGES).map(([id, l]) => (
              <option key={id} value={id}>
                {l.label}
              </option>
            ))}
          </select>
          <span className="code-hint">
            {runnable ? 'Maiusc+Invio = esegui · ' : ''}Tab = rientro · Ctrl+Invio = esci
          </span>
          {runnable && (
            <button
              className={`code-btn ${showInput ? 'on' : ''}`}
              onClick={() => setShowInput((s) => !s)}
              title="Dati da dare al programma quando chiede input() / prompt()"
            >
              ⌨ Input
            </button>
          )}
          {runnable &&
            (running ? (
              <button className="code-btn stop" onClick={() => stopRef.current?.()} title="Ferma l'esecuzione">
                ■ Ferma
              </button>
            ) : (
              <button className="code-btn run" onClick={run} title={`Esegui il codice ${RUNNABLE[node.attrs.language]} (Maiusc+Invio)`}>
                ▶ Esegui
              </button>
            ))}
          <button className="code-btn" onClick={copy} title="Copia tutto il codice">
            {copied ? '✓ Copiato' : '📋 Copia'}
          </button>
          <button className="code-btn" onClick={() => deleteNode()} title="Elimina il blocco di codice">
            🗑️
          </button>
        </div>
        <div ref={host} className="code-editor" />
        {runnable && showInput && (
          <div className="code-stdin">
            <label>Dati per input() — uno per riga, vengono dati al programma in ordine</label>
            <textarea
              value={node.attrs.stdin}
              rows={Math.max(2, node.attrs.stdin.split('\n').length)}
              placeholder={'Alessio\n17'}
              onChange={(e) => updateAttributes({ stdin: e.target.value })}
            />
          </div>
        )}
        {(running || node.attrs.output.length > 0) && (
          <div className="code-output">
            <div className="code-output-head">
              <span>{running ? '⏳ In esecuzione…' : 'Risultato'}</span>
              {!running && (
                <button className="code-btn" onClick={() => updateAttributes({ output: [] })} title="Cancella il risultato">
                  Pulisci
                </button>
              )}
            </div>
            {status && <div className="out-line out-status">{status}</div>}
            {(live ?? node.attrs.output).map((l, i) => (
              <div key={i} className={`out-line out-${l.level}`}>
                {l.level === 'hint' ? `💡 ${l.text}` : l.text || ' '}
              </div>
            ))}
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}

export const CodeBlock = Node.create({
  name: 'codeEditor',
  group: 'block',
  atom: true,
  // Prima del blocco di codice semplice di TipTap, così ``` crea questo editor.
  priority: 200,

  addAttributes() {
    return {
      language: {
        default: 'javascript',
        parseHTML: (el) => languageFrom(el.getAttribute('data-language')),
        renderHTML: (attrs) => ({ 'data-language': attrs.language }),
      },
      code: {
        default: '',
        parseHTML: (el) => el.textContent ?? '',
        renderHTML: () => ({}),
      },
      // Ultimo risultato dell'esecuzione (resta salvato e finisce anche nel PDF).
      output: { default: [], parseHTML: () => [], renderHTML: () => ({}) },
      // Dati per input() / prompt(), uno per riga.
      stdin: { default: '', parseHTML: () => '', renderHTML: () => ({}) },
    };
  },

  parseHTML() {
    return [{ tag: 'pre[data-code-editor]' }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ['pre', mergeAttributes(HTMLAttributes, { 'data-code-editor': '' }), node.attrs.code];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockView, { stopEvent: () => true });
  },

  addCommands() {
    return {
      insertCodeBlock:
        (language = 'javascript') =>
        ({ commands }) => {
          requestFocus();
          return commands.insertContent([{ type: this.name, attrs: { language, code: '' } }, { type: 'paragraph' }]);
        },
    };
  },

  addKeyboardShortcuts() {
    return { 'Mod-Shift-c': () => this.editor.commands.insertCodeBlock() };
  },

  // Scrivendo ```py (o ```js, ```html…) e poi spazio a inizio riga nasce un blocco di codice.
  // (nodeInputRule di TipTap sostituirebbe solo "py" lasciando i ```: qui si sostituisce tutta la riga.)
  addInputRules() {
    return [
      new InputRule({
        find: /^```([a-z+#]*)\s$/,
        handler: ({ state, range, match }) => {
          const $from = state.doc.resolve(range.from);
          const parent = $from.node(-1);
          const isLast = $from.index(-1) === parent.childCount - 1;
          const nodes = [this.type.create({ language: languageFrom(match[1]), code: '' })];
          if (isLast) nodes.push(state.schema.nodes.paragraph.create());
          requestFocus();
          state.tr.replaceWith($from.before(), $from.after(), nodes);
        },
      }),
    ];
  },
});
