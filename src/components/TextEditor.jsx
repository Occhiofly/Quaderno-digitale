import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import TextStyle from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import FontFamily from '@tiptap/extension-font-family';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Link from '@tiptap/extension-link';
import { FontSize } from '../editor/FontSize.js';
import { Approfondimento } from '../editor/Approfondimento.js';
import { Callout } from '../editor/Callout.js';
import { CodeBlock } from '../editor/CodeBlock.jsx';
import { MathInline } from '../editor/MathInline.jsx';
import { Expression } from '../editor/Expression.jsx';
import Toolbar from './Toolbar.jsx';

const extensions = [
  StarterKit,
  Underline,
  TextStyle,
  Color,
  Highlight.configure({ multicolor: true }),
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  FontFamily,
  FontSize,
  Placeholder.configure({ placeholder: 'Inizia a scrivere qui… (Ctrl+M per una formula)' }),
  TaskList,
  TaskItem.configure({ nested: true }),
  Superscript,
  Subscript,
  // I link si aprono con Ctrl+clic (come in Word), così un clic normale serve a scriverci dentro.
  Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true, protocols: ['http', 'https'] }),
  Approfondimento,
  Callout,
  CodeBlock,
  MathInline,
  Expression,
];

function openLinkOnCtrlClick(_view, _pos, event) {
  const link = event.target.closest?.('a[href]');
  if (!link || !(event.ctrlKey || event.metaKey)) return false;
  window.open(link.href, '_blank');
  return true;
}

export default function TextEditor({ content, paper, onChange }) {
  const editor = useEditor({
    extensions,
    content: content ?? '',
    autofocus: content ? false : 'end',
    editorProps: { handleClick: openLinkOnCtrlClick },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  });

  return (
    <div className="text-page">
      <Toolbar editor={editor} />
      <div className="sheet-scroll" onMouseDown={(e) => {
        // Clic sotto il testo: porta il cursore alla fine, come su un foglio.
        if (e.target === e.currentTarget) {
          e.preventDefault();
          editor?.commands.focus('end');
        }
      }}>
        <div className={`sheet paper-${paper ?? 'bianco'}`}>
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
