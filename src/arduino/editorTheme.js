// Aspetto dell'editor come nell'IDE di Arduino: colori delle parole chiave, delle funzioni e delle costanti.
import { EditorView, Decoration, MatchDecorator, ViewPlugin } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags } from '@lezer/highlight';

const TEAL = '#00979C'; // tipi e costanti
const ORANGE = '#D35400'; // funzioni di Arduino
const OLIVE = '#5E6D03'; // struttura e parole di controllo
const GREY = '#95A5A6'; // commenti
const STRING = '#005C5F';

const highlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.controlKeyword, tags.operatorKeyword], color: OLIVE },
  { tag: [tags.typeName, tags.standard(tags.typeName), tags.modifier], color: TEAL },
  { tag: [tags.bool, tags.null, tags.atom], color: TEAL },
  { tag: [tags.comment, tags.lineComment, tags.blockComment], color: GREY, fontStyle: 'italic' },
  { tag: [tags.string, tags.character], color: STRING },
  { tag: tags.number, color: '#434F54' },
  { tag: tags.processingInstruction, color: OLIVE },
  { tag: tags.meta, color: OLIVE },
]);

// Parole proprie di Arduino che il linguaggio C++ non conosce.
const FUNCTIONS =
  'pinMode|digitalWrite|digitalRead|analogRead|analogWrite|analogReference|delay|delayMicroseconds|millis|micros|' +
  'tone|noTone|pulseIn|shiftOut|shiftIn|map|constrain|random|randomSeed|min|max|abs|pow|sqrt|attachInterrupt|' +
  'detachInterrupt|begin|end|print|println|available|read|write|peek|flush|parseInt|parseFloat|readString|' +
  'readStringUntil|attach|detach|setCursor|clear|lowByte|highByte|bitRead|bitWrite|bitSet|bitClear';
const CONSTANTS =
  'HIGH|LOW|INPUT|OUTPUT|INPUT_PULLUP|LED_BUILTIN|A0|A1|A2|A3|A4|A5|A6|A7|true|false|DEC|HEX|BIN|OCT|' +
  'Serial|Serial1|Serial2|Serial3|String|byte|word|boolean|uint8_t|uint16_t|uint32_t|int8_t|int16_t|int32_t|size_t';
const STRUCTURE = 'setup|loop';

const decorator = (words, cls) =>
  new MatchDecorator({ regexp: new RegExp(`\\b(${words})\\b`, 'g'), decoration: Decoration.mark({ class: cls }) });

const wordPlugin = (words, cls) => {
  const deco = decorator(words, cls);
  return ViewPlugin.define(
    (view) => ({
      decorations: deco.createDeco(view),
      update(u) {
        this.decorations = deco.updateDeco(u, this.decorations);
      },
    }),
    { decorations: (v) => v.decorations },
  );
};

const theme = EditorView.theme(
  {
    '&': { backgroundColor: '#FFFFFF', color: '#434F54', height: '100%' },
    '.cm-scroller': { fontFamily: "'Cascadia Code', Consolas, 'Courier New', monospace", fontSize: '14px', lineHeight: '1.55' },
    '.cm-content': { caretColor: '#434F54' },
    '.cm-gutters': { backgroundColor: '#F7F9F9', color: '#95A5A6', borderRight: '1px solid #E1E8EA' },
    '.cm-activeLine': { backgroundColor: '#F2FAFA' },
    '.cm-activeLineGutter': { backgroundColor: '#E0F2F1', color: '#434F54' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: '#C5E8E9 !important' },
    '.ard-fn': { color: ORANGE },
    '.ard-const': { color: TEAL },
    '.ard-struct': { color: OLIVE, fontWeight: '600' },
  },
  { dark: false },
);

export const arduinoLook = [
  theme,
  syntaxHighlighting(highlight),
  wordPlugin(FUNCTIONS, 'ard-fn'),
  wordPlugin(CONSTANTS, 'ard-const'),
  wordPlugin(STRUCTURE, 'ard-struct'),
];
