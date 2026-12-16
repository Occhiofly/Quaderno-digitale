// Riquadri per gli appunti di programmazione (e non solo): Errore comune, Suggerimento, Definizione.
import { Node, mergeAttributes } from '@tiptap/react';

export const CALLOUTS = {
  errore: { label: '⚠️ Errore comune' },
  suggerimento: { label: '💡 Suggerimento' },
  definizione: { label: '📘 Definizione' },
};

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,

  addAttributes() {
    return {
      kind: {
        default: 'suggerimento',
        parseHTML: (el) => el.getAttribute('data-kind') ?? 'suggerimento',
        renderHTML: (attrs) => ({ 'data-kind': attrs.kind }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-callout]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-callout': '', class: 'callout' }), 0];
  },

  addCommands() {
    return {
      // Stesso tipo già attivo: lo toglie. Tipo diverso: lo cambia. Nessuno: avvolge il testo.
      toggleCallout:
        (kind) =>
        ({ editor, commands }) => {
          if (editor.isActive(this.name, { kind })) return commands.lift(this.name);
          if (editor.isActive(this.name)) return commands.updateAttributes(this.name, { kind });
          return commands.wrapIn(this.name, { kind });
        },
    };
  },
});
