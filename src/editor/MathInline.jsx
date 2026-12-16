// Formula dentro una riga di testo (Ctrl+M).
import { useEffect, useRef } from 'react';
import { Node, NodeViewWrapper, ReactNodeViewRenderer, mergeAttributes } from '@tiptap/react';
import MathField, { consumeFocus, focusAtEnd, requestFocus } from './MathField.jsx';

function MathInlineView({ node, updateAttributes, editor, getPos, deleteNode }) {
  const mf = useRef(null);
  const mounted = useRef(true);

  useEffect(() => {
    if (consumeFocus()) setTimeout(() => focusAtEnd(mf.current));
    return () => {
      mounted.current = false;
    };
  }, []);

  // Una formula lasciata vuota sparisce da sola quando si esce.
  const removeIfEmpty = () =>
    setTimeout(() => {
      if (!mounted.current || mf.current?.value || document.activeElement === mf.current) return;
      deleteNode();
    }, 100);

  // Aspetta che MathLive finisca di gestire il tasto, poi riporta il cursore nel testo.
  const exit = (backward) =>
    setTimeout(() => {
      // Il campo formula sta dentro l'editor: se non lo togliamo, l'editor crede di avere già il cursore.
      mf.current?.blur();
      const pos = backward || !mf.current?.value ? getPos() : getPos() + node.nodeSize;
      editor.commands.focus(pos);
      editor.view.focus();
    });

  return (
    <NodeViewWrapper as="span" className="math-inline">
      <MathField
        ref={mf}
        value={node.attrs.latex}
        placeholder="\text{formula}"
        onBlur={removeIfEmpty}
        onInput={(latex) => updateAttributes({ latex })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === 'Escape' || e.key === 'Tab') {
            e.preventDefault();
            e.stopPropagation();
            exit(false);
          }
        }}
        onMoveOut={(dir) => exit(dir === 'backward' || dir === 'upward')}
      />
    </NodeViewWrapper>
  );
}

export const MathInline = Node.create({
  name: 'mathInline',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      latex: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-latex') ?? '',
        renderHTML: (attrs) => ({ 'data-latex': attrs.latex }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-math-inline]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes, { 'data-math-inline': '' })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MathInlineView, { stopEvent: () => true });
  },

  addCommands() {
    return {
      insertMath:
        (latex = '') =>
        ({ commands }) => {
          requestFocus();
          return commands.insertContent({ type: this.name, attrs: { latex } });
        },
    };
  },

  addKeyboardShortcuts() {
    return { 'Mod-m': () => this.editor.commands.insertMath() };
  },
});
