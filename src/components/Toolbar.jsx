import { useEffect, useRef, useState } from 'react';
import { CALLOUTS } from '../editor/Callout.js';

const TEXT_COLORS = ['#1f2937', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777', '#6b7280'];
const HIGHLIGHTS = ['#fef08a', '#bbf7d0', '#bae6fd', '#fbcfe8', '#fed7aa', '#ddd6fe'];
const SIZES = ['12px', '14px', '16px', '18px', '20px', '24px', '28px', '32px', '40px', '48px'];
const FONTS = [
  { label: 'Normale', value: '' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Times', value: '"Times New Roman", serif' },
  { label: 'Comic', value: '"Comic Sans MS", cursive' },
  { label: 'Verdana', value: 'Verdana, sans-serif' },
  { label: 'Codice', value: 'Consolas, monospace' },
];

// I pulsanti non rubano il cursore all'editor.
const keepFocus = (e) => e.preventDefault();

function Btn({ active, title, onClick, children, wide }) {
  return (
    <button
      type="button"
      className={`tb-btn ${active ? 'on' : ''} ${wide ? 'wide' : ''}`}
      title={title}
      onMouseDown={keepFocus}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function ColorMenu({ title, label, current, colors, onPick, onClear, clearLabel }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="tb-menu" ref={ref}>
      <button type="button" className="tb-btn" title={title} onMouseDown={keepFocus} onClick={() => setOpen((o) => !o)}>
        {label}
        <span className="color-bar" style={{ background: current || 'transparent' }} />
      </button>
      {open && (
        <div className="tb-popover" onMouseDown={keepFocus}>
          <div className="swatches">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                className="swatch"
                style={{ background: c }}
                aria-label={c}
                onClick={() => {
                  onPick(c);
                  setOpen(false);
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="link-btn small"
            onClick={() => {
              onClear();
              setOpen(false);
            }}
          >
            {clearLabel}
          </button>
        </div>
      )}
    </div>
  );
}

// Menu con gli altri riquadri (Errore comune, Suggerimento, Definizione).
function CalloutMenu({ editor }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div className="tb-menu" ref={ref}>
      <button
        type="button"
        className={`tb-btn wide ${editor.isActive('callout') ? 'on' : ''}`}
        title="Altri riquadri: errore comune, suggerimento, definizione"
        onMouseDown={keepFocus}
        onClick={() => setOpen((o) => !o)}
      >
        🧩 Riquadri ▾
      </button>
      {open && (
        <div className="tb-popover callout-menu" onMouseDown={keepFocus}>
          {Object.entries(CALLOUTS).map(([kind, c]) => (
            <button
              key={kind}
              type="button"
              className={`callout-item callout-${kind} ${editor.isActive('callout', { kind }) ? 'on' : ''}`}
              onClick={() => {
                editor.chain().focus().toggleCallout(kind).run();
                setOpen(false);
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Aggiunge o modifica un link. Se c'è del testo selezionato diventa il link,
// altrimenti si scrive il testo da mostrare (o resta l'indirizzo).
function LinkMenu({ editor }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const ref = useRef(null);
  const hasSelection = !editor.state.selection.empty;
  const isLink = editor.isActive('link');

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const toggle = () => {
    if (!open) {
      setUrl(editor.getAttributes('link').href ?? '');
      setLabel('');
    }
    setOpen((o) => !o);
  };

  const apply = (e) => {
    e.preventDefault();
    let href = url.trim();
    const chain = editor.chain().focus().extendMarkRange('link');
    if (!href) {
      chain.unsetLink().run();
    } else {
      if (!/^https?:\/\//i.test(href)) href = `https://${href}`;
      if (hasSelection || isLink) {
        chain.setLink({ href }).run();
      } else {
        chain
          .insertContent([
            { type: 'text', text: label.trim() || href, marks: [{ type: 'link', attrs: { href } }] },
            { type: 'text', text: ' ' },
          ])
          .run();
      }
    }
    setOpen(false);
  };

  return (
    <div className="tb-menu" ref={ref}>
      <button type="button" className={`tb-btn wide ${isLink ? 'on' : ''}`} title="Inserisci un link a un video o a un sito" onMouseDown={keepFocus} onClick={toggle}>
        🔗 Link
      </button>
      {open && (
        <form className="tb-popover link-form" onSubmit={apply}>
          <label>
            Indirizzo (copia e incolla dal browser)
            <input autoFocus value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.youtube.com/…" />
          </label>
          {!hasSelection && !isLink && (
            <label>
              Testo da mostrare (facoltativo)
              <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Es. Video sulla Rivoluzione francese" />
            </label>
          )}
          <div className="link-actions">
            {isLink && (
              <button type="button" className="link-btn small" onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); setOpen(false); }}>
                Togli link
              </button>
            )}
            <button type="submit" className="btn primary">
              OK
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default function Toolbar({ editor }) {
  if (!editor) return <div className="toolbar" />;
  const chain = () => editor.chain().focus();
  const style = editor.getAttributes('textStyle');

  const block = editor.isActive('heading', { level: 1 })
    ? 'h1'
    : editor.isActive('heading', { level: 2 })
      ? 'h2'
      : editor.isActive('heading', { level: 3 })
        ? 'h3'
        : 'p';

  const setBlock = (v) => (v === 'p' ? chain().setParagraph().run() : chain().setHeading({ level: Number(v[1]) }).run());

  return (
    <div className="toolbar">
      <div className="tb-group">
        <Btn title="Annulla (Ctrl+Z)" onClick={() => chain().undo().run()}>↶</Btn>
        <Btn title="Ripeti (Ctrl+Y)" onClick={() => chain().redo().run()}>↷</Btn>
      </div>

      <div className="tb-group">
        <select className="tb-select" value={block} onChange={(e) => setBlock(e.target.value)} title="Stile del paragrafo">
          <option value="p">Testo</option>
          <option value="h1">Titolo grande</option>
          <option value="h2">Titolo medio</option>
          <option value="h3">Titoletto</option>
        </select>
        <select
          className="tb-select"
          value={style.fontFamily ?? ''}
          title="Carattere"
          onChange={(e) => (e.target.value ? chain().setFontFamily(e.target.value).run() : chain().unsetFontFamily().run())}
        >
          {FONTS.map((f) => (
            <option key={f.label} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
        <select
          className="tb-select narrow"
          value={style.fontSize ?? ''}
          title="Dimensione"
          onChange={(e) => (e.target.value ? chain().setFontSize(e.target.value).run() : chain().unsetFontSize().run())}
        >
          <option value="">Dim.</option>
          {SIZES.map((s) => (
            <option key={s} value={s}>
              {parseInt(s, 10)}
            </option>
          ))}
        </select>
      </div>

      <div className="tb-group">
        <Btn title="Grassetto (Ctrl+B)" active={editor.isActive('bold')} onClick={() => chain().toggleBold().run()}>
          <b>G</b>
        </Btn>
        <Btn title="Corsivo (Ctrl+I)" active={editor.isActive('italic')} onClick={() => chain().toggleItalic().run()}>
          <i>C</i>
        </Btn>
        <Btn title="Sottolineato (Ctrl+U)" active={editor.isActive('underline')} onClick={() => chain().toggleUnderline().run()}>
          <u>S</u>
        </Btn>
        <Btn title="Barrato" active={editor.isActive('strike')} onClick={() => chain().toggleStrike().run()}>
          <s>ab</s>
        </Btn>
        <Btn title="Apice (es. m²)" active={editor.isActive('superscript')} onClick={() => chain().toggleSuperscript().run()}>
          x²
        </Btn>
        <Btn title="Pedice (es. H₂O)" active={editor.isActive('subscript')} onClick={() => chain().toggleSubscript().run()}>
          x₂
        </Btn>
        <ColorMenu
          title="Colore del testo"
          label={<span className="tb-a">A</span>}
          current={style.color}
          colors={TEXT_COLORS}
          onPick={(c) => chain().setColor(c).run()}
          onClear={() => chain().unsetColor().run()}
          clearLabel="Colore normale"
        />
        <ColorMenu
          title="Evidenziatore"
          label="🖍️"
          current={editor.getAttributes('highlight').color}
          colors={HIGHLIGHTS}
          onPick={(c) => chain().setHighlight({ color: c }).run()}
          onClear={() => chain().unsetHighlight().run()}
          clearLabel="Togli evidenziatore"
        />
      </div>

      <div className="tb-group">
        <Btn title="Elenco puntato" active={editor.isActive('bulletList')} onClick={() => chain().toggleBulletList().run()}>
          • ≡
        </Btn>
        <Btn title="Elenco numerato" active={editor.isActive('orderedList')} onClick={() => chain().toggleOrderedList().run()}>
          1. ≡
        </Btn>
        <Btn title="Lista di compiti con caselle" active={editor.isActive('taskList')} onClick={() => chain().toggleTaskList().run()}>
          ☑
        </Btn>
        <Btn title="Allinea a sinistra" active={editor.isActive({ textAlign: 'left' })} onClick={() => chain().setTextAlign('left').run()}>
          ⫷
        </Btn>
        <Btn title="Centra" active={editor.isActive({ textAlign: 'center' })} onClick={() => chain().setTextAlign('center').run()}>
          ≡
        </Btn>
        <Btn title="Allinea a destra" active={editor.isActive({ textAlign: 'right' })} onClick={() => chain().setTextAlign('right').run()}>
          ⫸
        </Btn>
      </div>

      <div className="tb-group">
        <Btn wide title="Riquadro riassunto / cosa importante" active={editor.isActive('blockquote')} onClick={() => chain().toggleBlockquote().run()}>
          📌 Riassunto
        </Btn>
        <Btn
          wide
          title="Riquadro approfondimento: link a video e siti per studiare"
          active={editor.isActive('approfondimento')}
          onClick={() => chain().toggleApprofondimento().run()}
        >
          🔎 Approfondimento
        </Btn>
        <CalloutMenu editor={editor} />
        <LinkMenu editor={editor} />
        <Btn title="Linea di separazione" onClick={() => chain().setHorizontalRule().run()}>
          ―
        </Btn>
      </div>

      <div className="tb-group math-group">
        <Btn wide title="Formula nel testo (Ctrl+M)" onClick={() => editor.commands.insertMath()}>
          ∑ Formula
        </Btn>
        <Btn wide title="Svolgimento passo per passo (Ctrl+Maiusc+E)" onClick={() => editor.commands.insertExpression()}>
          🧮 Svolgimento
        </Btn>
      </div>

      <div className="tb-group code-group">
        <Btn wide title="Blocco di codice con i colori (Ctrl+Maiusc+C, oppure scrivi ``` e spazio)" onClick={() => editor.commands.insertCodeBlock()}>
          💻 Codice
        </Btn>
        <Btn title="Codice dentro la frase (es. una variabile)" active={editor.isActive('code')} onClick={() => chain().toggleCode().run()}>
          {'</>'}
        </Btn>
      </div>
    </div>
  );
}
