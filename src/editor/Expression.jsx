// Blocco "Svolgimento": un'espressione o equazione risolta riga per riga.
// Invio copia la riga sotto, così si riscrive solo il pezzo calcolato.
import { useEffect, useRef } from 'react';
import { Node, NodeViewWrapper, ReactNodeViewRenderer, mergeAttributes } from '@tiptap/react';
import MathField, { consumeFocus, focusAtEnd, requestFocus } from './MathField.jsx';
import { uid } from '../storage.js';

const MODES = {
  espressione: { label: 'Espressione', sign: '=' },
  equazione: { label: 'Equazione', sign: '⇒' },
  libero: { label: 'Libero', sign: '' },
};

function ExpressionView({ node, updateAttributes, editor, getPos, deleteNode }) {
  const { steps, mode } = node.attrs;
  const fields = useRef({});
  const focusNext = useRef(null);

  useEffect(() => {
    if (consumeFocus()) setTimeout(() => focusAtEnd(fields.current[steps[steps.length - 1]?.id]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dopo aver aggiunto o tolto una riga, sposta il cursore dove serve.
  useEffect(() => {
    if (!focusNext.current) return;
    const id = focusNext.current;
    focusNext.current = null;
    focusAtEnd(fields.current[id]);
  });

  // Ogni riga dello svolgimento è alta un numero intero di righe del quaderno:
  // una riga normale ne occupa una, una con le frazioni due, così il testo sotto resta allineato.
  const stepsBox = useRef(null);
  useEffect(() => {
    const box = stepsBox.current;
    if (!box) return;
    const row = parseFloat(getComputedStyle(box).getPropertyValue('--row')) || 32;
    const ro = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        // Qualche pixel di "sforamento" è tollerato: solo frazioni ed esponenti alti prendono due righe.
        const rows = Math.max(1, Math.ceil((target.offsetHeight - 8) / row));
        target.parentElement.style.height = `${rows * row}px`;
      }
    });
    box.querySelectorAll('math-field').forEach((mf) => ro.observe(mf));
    return () => ro.disconnect();
  });

  const setSteps = (next) => updateAttributes({ steps: next });

  // I campi formula stanno dentro l'editor: se non li togliamo, l'editor crede di avere già il cursore.
  const blurFields = () => Object.values(fields.current).forEach((mf) => mf.blur());

  // setTimeout: aspetta che MathLive finisca di gestire il tasto premuto.
  const exitAfter = () => setTimeout(() => {
    blurFields();
    const pos = getPos() + node.nodeSize;
    const after = editor.state.doc.resolve(pos).nodeAfter;
    if (after?.isTextblock) {
      editor.commands.focus(pos + 1);
      editor.view.focus();
    } else {
      editor.chain().insertContentAt(pos, { type: 'paragraph' }).focus(pos + 1).run();
      editor.view.focus();
    }
  });

  const exitBefore = () => setTimeout(() => {
    blurFields();
    const pos = getPos();
    if (pos > 0) {
      editor.commands.focus(pos - 1);
      editor.view.focus();
    }
  });

  const addStepAfter = (i) => {
    const current = fields.current[steps[i].id]?.value ?? steps[i].latex;
    const step = { id: uid(), latex: current };
    const next = [...steps];
    next.splice(i + 1, 0, step);
    focusNext.current = step.id;
    setSteps(next);
  };

  const removeStep = (i) => {
    if (steps.length === 1) {
      blurFields();
      deleteNode();
      editor.commands.focus();
      editor.view.focus();
      return;
    }
    focusNext.current = steps[Math.max(0, i - 1)].id;
    setSteps(steps.filter((_, j) => j !== i));
  };

  const onKeyDown = (i, e) => {
    const empty = !fields.current[steps[i].id]?.value;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      exitAfter();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      addStepAfter(i);
    } else if (e.key === 'Backspace' && empty) {
      e.preventDefault();
      e.stopPropagation();
      removeStep(i);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      exitAfter();
    }
  };

  const onMoveOut = (i, dir) => {
    if (dir === 'upward' && i > 0) focusAtEnd(fields.current[steps[i - 1].id]);
    else if (dir === 'downward' && i < steps.length - 1) focusAtEnd(fields.current[steps[i + 1].id]);
    else if (dir === 'forward' || dir === 'downward') exitAfter();
    else exitBefore();
  };

  const sign = MODES[mode]?.sign ?? '=';

  return (
    <NodeViewWrapper className="expression" contentEditable={false}>
      <div className="expr-head">
        <span className="expr-label">🧮 Svolgimento</span>
        <select value={mode} onChange={(e) => updateAttributes({ mode: e.target.value })} title="Che simbolo mettere tra le righe">
          {Object.entries(MODES).map(([id, m]) => (
            <option key={id} value={id}>
              {m.label} {m.sign && `(${m.sign})`}
            </option>
          ))}
        </select>
        <span className="expr-hint">Invio = nuova riga copiata · Ctrl+Invio = esci</span>
        <button className="icon-btn" title="Elimina svolgimento" onClick={() => deleteNode()}>
          🗑️
        </button>
      </div>
      <div className="expr-steps" ref={stepsBox}>
        {steps.map((step, i) => (
          <div className="expr-step" key={step.id}>
            <span className="expr-sign">{i > 0 ? sign : ''}</span>
            <MathField
              ref={(el) => {
                if (el) fields.current[step.id] = el;
                else delete fields.current[step.id];
              }}
              value={step.latex}
              placeholder={i === 0 ? '\\text{scrivi qui l’espressione}' : ''}
              onInput={(latex) => setSteps(steps.map((s) => (s.id === step.id ? { ...s, latex } : s)))}
              onKeyDown={(e) => onKeyDown(i, e)}
              onMoveOut={(dir) => onMoveOut(i, dir)}
            />
          </div>
        ))}
      </div>
      <button className="link-btn small add-step" onClick={() => addStepAfter(steps.length - 1)}>
        + passaggio
      </button>
    </NodeViewWrapper>
  );
}

export const Expression = Node.create({
  name: 'expression',
  group: 'block',
  atom: true,
  draggable: false,

  addAttributes() {
    return {
      mode: {
        default: 'espressione',
        parseHTML: (el) => el.getAttribute('data-mode') ?? 'espressione',
        renderHTML: (attrs) => ({ 'data-mode': attrs.mode }),
      },
      steps: {
        default: [],
        parseHTML: (el) => {
          try {
            return JSON.parse(el.getAttribute('data-steps') ?? '[]');
          } catch {
            return [];
          }
        },
        renderHTML: (attrs) => ({ 'data-steps': JSON.stringify(attrs.steps) }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-expression]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-expression': '' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ExpressionView, { stopEvent: () => true });
  },

  addCommands() {
    return {
      insertExpression:
        () =>
        ({ commands }) => {
          requestFocus();
          return commands.insertContent([
            { type: this.name, attrs: { mode: 'espressione', steps: [{ id: uid(), latex: '' }] } },
            { type: 'paragraph' },
          ]);
        },
    };
  },

  addKeyboardShortcuts() {
    return { 'Mod-Shift-e': () => this.editor.commands.insertExpression() };
  },
});
