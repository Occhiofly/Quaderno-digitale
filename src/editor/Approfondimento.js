// Riquadro "Approfondimento": come il Riassunto, ma pensato per link a video e siti per studiare.
import { Node, mergeAttributes } from '@tiptap/react';

export const Approfondimento = Node.create({
  name: 'approfondimento',
  group: 'block',
  content: 'block+',
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-approfondimento]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-approfondimento': '', class: 'approfondimento' }), 0];
  },

  addCommands() {
    return {
      toggleApprofondimento:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name),
    };
  },
});
