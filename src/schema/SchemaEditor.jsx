// Pagina "Schema": editor di schemi elettrici disegnati dallo studente (simboli, fili a squadra, etichette).
import '@fontsource/caveat/500.css';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { GRID, SYMBOLS, SYMBOL_GROUPS, partBox, partPins, partShape, partTransform } from './symbols.jsx';
import { junctions, key, movePart, onWire, route, simplify, snap } from './geometry.js';
import { SCHEMA_EXAMPLES } from './examples.js';
import { uid } from '../storage.js';

const WORLD_W = 2400;
const WORLD_H = 1600;

export const STYLES = {
  tecnico: {
    label: 'Tecnico',
    stroke: '#111827',
    width: 2,
    font: 'Arial, Helvetica, sans-serif',
    fontSize: 13,
    fontWeight: 700,
    ledFill: '#111827',
    ledCircle: true,
    background: '#ffffff',
    blockFill: '#f2d7d9',
    paper: 'dots',
  },
  mano: {
    label: 'A mano (quadretti)',
    stroke: '#1f2937',
    width: 2.6,
    font: "'Caveat', 'Comic Sans MS', cursive",
    fontSize: 22,
    fontWeight: 500,
    ledFill: '#e11d48',
    ledCircle: false,
    background: '#ffffff',
    blockFill: '#ffffff',
    paper: 'grid',
  },
};

export const EMPTY_SCHEMA = { style: 'tecnico', parts: [], wires: [], texts: [] };

// Nome automatico: R1, R2, LED1…
function nextName(parts, prefix) {
  if (!prefix) return '';
  const used = parts.map((p) => (p.name ?? '').match(new RegExp(`^${prefix}(\\d+)$`))).filter(Boolean).map((m) => Number(m[1]));
  return `${prefix}${used.length ? Math.max(...used) + 1 : 1}`;
}

// Etichette (nome e valore) sempre dritte, accanto al componente.
function PartLabels({ part, st }) {
  const box = partBox(part);
  const fs = st.fontSize;
  const t = (x, y, text, anchor = 'middle', extra = {}) =>
    text ? (
      <text key={`${x},${y},${text}`} x={x} y={y} textAnchor={anchor} {...extra}>
        {text}
      </text>
    ) : null;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const sym = SYMBOLS[part.type];
  const out = [];
  if (sym.glyph) out.push(t(cx, cy + fs * 0.36, sym.glyph, 'middle', { fontSize: fs * 1.05 }));
  if (part.type === 'vcc') return [...out, t(cx, box.y - 5, part.value)];
  if (part.type === 'gnd') return [...out, t(cx, box.y + box.h + fs + 2, part.value)];
  if (part.type === 'arduino') {
    const shape = partShape(part);
    // Il nome della scheda va al centro, ma se un pin laterale è proprio lì accanto scende di mezza riga.
    const crowded = shape.pins.some(([, , py, side]) => (side === 'left' || side === 'right') && Math.abs(part.y + py - cy) < fs);
    out.push(t(box.x, box.y - 7, part.name, 'start'));
    out.push(t(cx, cy + (crowded ? 20 : 0) + fs * 0.35, part.value));
    for (const [name, px, py, side] of shape.pins) {
      const x = part.x + px;
      const y = part.y + py;
      if (side === 'left') out.push(t(x + 7, y + fs * 0.35, name, 'start'));
      else if (side === 'right') out.push(t(x - 7, y + fs * 0.35, name, 'end'));
      else if (side === 'top') out.push(t(x, y + fs + 5, name));
      else out.push(t(x, y - 8, name));
    }
    return out;
  }
  const lines = [part.name, part.value].filter(Boolean);
  if (!lines.length) return out;
  const flipSide = part.labelSide === 'b';
  const extraUp = ['led', 'ldr'].includes(part.type) && !flipSide && box.w >= box.h ? 12 : 0;
  if (box.w >= box.h) {
    // componente orizzontale: etichette sopra (o sotto)
    lines.forEach((text, i) => {
      const y = flipSide ? box.y + box.h + fs + 3 + i * (fs + 2) : box.y - 6 - extraUp - (lines.length - 1 - i) * (fs + 2);
      out.push(t(cx, y, text));
    });
  } else {
    // componente verticale: etichette a sinistra (o a destra)
    lines.forEach((text, i) => {
      const y = cy - ((lines.length - 1) * (fs + 2)) / 2 + i * (fs + 2) + fs * 0.35;
      out.push(flipSide ? t(box.x + box.w + 6, y, text, 'start') : t(box.x - 6, y, text, 'end'));
    });
  }
  return out;
}

function PartDrawing({ part, st, ghost }) {
  const sym = SYMBOLS[part.type];
  if (part.type === 'arduino') {
    const { w, h } = partShape(part);
    return (
      <g opacity={ghost ? 0.5 : 1}>
        <rect x={part.x} y={part.y} width={w} height={h} fill={st.blockFill} />
        <g fill={st.stroke} stroke="none">
          <PartLabels part={part} st={st} />
        </g>
      </g>
    );
  }
  return (
    <g opacity={ghost ? 0.5 : 1}>
      <g transform={partTransform(part)}>{sym.draw(st, part)}</g>
      {/* le scritte sono piene (il gruppo esterno disegna solo linee) */}
      <g fill={st.stroke} stroke="none">
        <PartLabels part={part} st={st} />
      </g>
    </g>
  );
}

// Piccola anteprima del simbolo per la tavolozza.
function SymbolPreview({ type, st }) {
  if (type === 'arduino') {
    return (
      <svg width="54" height="34" viewBox="0 0 54 34">
        <rect x="8" y="4" width="38" height="26" fill={st.blockFill} stroke={st.stroke} strokeWidth="1.5" />
        <path d="M2,12 H8 M2,22 H8 M46,12 H52 M46,22 H52" stroke={st.stroke} strokeWidth="1.5" />
      </svg>
    );
  }
  const s = SYMBOLS[type];
  const pad = 22;
  const vb = `${-pad / 2} ${-pad / 2 - 6} ${s.w + pad} ${s.h + pad + 6}`;
  return (
    <svg width="54" height="34" viewBox={vb} preserveAspectRatio="xMidYMid meet">
      <g fill="none" stroke={st.stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ color: st.stroke }}>
        {s.draw({ ...st, ledFill: st.ledFill }, { props: {} })}
      </g>
    </svg>
  );
}

const SchemaEditor = forwardRef(function SchemaEditor({ content: saved, onChange }, ref) {
  const content = useMemo(() => ({ ...EMPTY_SCHEMA, ...(saved ?? {}) }), [saved]);
  const contentRef = useRef(content);
  contentRef.current = content;
  const st = STYLES[content.style] ?? STYLES.tecnico;

  const [tool, setTool] = useState('select'); // select | wire | text
  const [placing, setPlacing] = useState(null); // { type, rot, flip }
  const [sel, setSel] = useState(null); // { kind: 'part'|'wire'|'text', id }
  const [draft, setDraft] = useState(null); // filo in disegno: { points }
  const [verticalFirst, setVerticalFirst] = useState(false);
  const [mouse, setMouse] = useState(null);
  const [drag, setDrag] = useState(null); // { kind, id, start, dx, dy }
  const [zoom, setZoom] = useState(1);
  const [hoverPin, setHoverPin] = useState(null);
  const [examplesOpen, setExamplesOpen] = useState(false);
  const svgRef = useRef(null);
  const wrapRef = useRef(null);
  const past = useRef([]);
  const future = useRef([]);

  // Ogni modifica passa da qui: così si può annullare.
  const commit = (next) => {
    past.current.push(contentRef.current);
    if (past.current.length > 100) past.current.shift();
    future.current = [];
    contentRef.current = next;
    onChange(next);
  };
  const undo = () => {
    const prev = past.current.pop();
    if (!prev) return;
    future.current.push(contentRef.current);
    contentRef.current = prev;
    onChange(prev);
    setSel(null);
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    past.current.push(contentRef.current);
    contentRef.current = next;
    onChange(next);
    setSel(null);
  };

  // Mentre si trascina si mostra il risultato senza salvarlo ad ogni pixel.
  const shown = useMemo(() => {
    if (!drag || (!drag.dx && !drag.dy)) return content;
    if (drag.kind === 'part') return movePart(content, drag.id, drag.dx, drag.dy);
    if (drag.kind === 'text') return { ...content, texts: content.texts.map((t) => (t.id === drag.id ? { ...t, x: t.x + drag.dx, y: t.y + drag.dy } : t)) };
    return content;
  }, [content, drag]);

  const dots = useMemo(() => junctions(shown), [shown]);
  const allPins = useMemo(() => shown.parts.flatMap((p) => partPins(p).map((pin) => ({ ...pin, part: p.id }))), [shown]);

  const toWorld = (e) => {
    const svg = svgRef.current;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  };
  const snapped = (e) => {
    const p = toWorld(e);
    return { x: snap(p.x), y: snap(p.y) };
  };

  const ghost = placing && mouse ? (() => {
    const base = { id: 'ghost', type: placing.type, rot: placing.rot, flip: placing.flip, props: { ...(SYMBOLS[placing.type].props ?? {}) }, x: 0, y: 0 };
    const box = partBox(base);
    return { ...base, x: snap(mouse.x - box.w / 2), y: snap(mouse.y - box.h / 2), name: '', value: '' };
  })() : null;

  // ---------- Azioni ----------
  const startPlacing = (type) => {
    setPlacing({ type, rot: 0, flip: false });
    setTool('select');
    setDraft(null);
    setSel(null);
  };

  const placePart = () => {
    const sym = SYMBOLS[ghost.type];
    const part = {
      id: uid(),
      type: ghost.type,
      x: ghost.x,
      y: ghost.y,
      rot: ghost.rot,
      flip: ghost.flip,
      name: nextName(content.parts, sym.prefix),
      value: sym.value ?? '',
      props: { ...(sym.props ?? {}) },
    };
    commit({ ...content, parts: [...content.parts, part] });
    setSel({ kind: 'part', id: part.id });
    setPlacing(null);
  };

  const finishWire = (points) => {
    const pts = simplify(points);
    if (pts.length >= 2) {
      const wire = { id: uid(), points: pts };
      commit({ ...content, wires: [...content.wires, wire] });
    }
    setDraft(null);
  };

  const ends = (p) => allPins.some((pin) => pin.x === p.x && pin.y === p.y) || content.wires.some((w) => onWire(p, w));

  const clickWirePoint = (p) => {
    if (!draft) {
      setDraft({ points: [p] });
      return;
    }
    const last = draft.points[draft.points.length - 1];
    if (last.x === p.x && last.y === p.y) {
      finishWire(draft.points);
      return;
    }
    const points = [...draft.points, ...route(last, p, verticalFirst)];
    // Il filo finisce da solo quando arriva su un pin o su un altro filo.
    if (ends(p) && draft.points.length >= 1) finishWire(points);
    else setDraft({ points });
  };

  const deleteSelection = () => {
    if (!sel) return;
    const key2 = { part: 'parts', wire: 'wires', text: 'texts' }[sel.kind];
    commit({ ...content, [key2]: content[key2].filter((x) => x.id !== sel.id) });
    setSel(null);
  };

  const updateSelected = (patch) => {
    if (!sel) return;
    const key2 = { part: 'parts', wire: 'wires', text: 'texts' }[sel.kind];
    commit({ ...content, [key2]: content[key2].map((x) => (x.id === sel.id ? { ...x, ...patch } : x)) });
  };

  const rotate = () => {
    if (placing) return setPlacing({ ...placing, rot: (placing.rot + 1) % 4 });
    const p = sel?.kind === 'part' && content.parts.find((x) => x.id === sel.id);
    if (p && p.type !== 'arduino') updateSelected({ rot: ((p.rot ?? 0) + 1) % 4 });
  };
  const mirror = () => {
    if (placing) return setPlacing({ ...placing, flip: !placing.flip });
    const p = sel?.kind === 'part' && content.parts.find((x) => x.id === sel.id);
    if (p && p.type !== 'arduino') updateSelected({ flip: !p.flip });
  };
  const duplicate = () => {
    const p = sel?.kind === 'part' && content.parts.find((x) => x.id === sel.id);
    if (!p) return;
    const copy = { ...p, id: uid(), x: p.x + 40, y: p.y + 40, name: nextName(content.parts, SYMBOLS[p.type].prefix) };
    commit({ ...content, parts: [...content.parts, copy] });
    setSel({ kind: 'part', id: copy.id });
  };

  // ---------- Mouse ----------
  const onBackgroundDown = (e) => {
    if (e.button !== 0) return;
    wrapRef.current.focus();
    const p = snapped(e);
    if (placing) return placePart();
    if (tool === 'wire' || draft) return clickWirePoint(p);
    if (tool === 'text') {
      const text = { id: uid(), x: p.x, y: p.y, text: 'Testo', size: 1 };
      commit({ ...content, texts: [...content.texts, text] });
      setSel({ kind: 'text', id: text.id });
      setTool('select');
      return;
    }
    setSel(null);
  };

  const onItemDown = (e, kind, id) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    wrapRef.current.focus();
    if (placing) return placePart();
    if (tool === 'wire' || draft) return clickWirePoint(snapped(e));
    setSel({ kind, id });
    if (kind === 'part' || kind === 'text') {
      setDrag({ kind, id, start: snapped(e), dx: 0, dy: 0 });
      svgRef.current.setPointerCapture(e.pointerId);
    }
  };

  const onPinDown = (e, pin) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    wrapRef.current.focus();
    if (placing) return placePart();
    clickWirePoint({ x: pin.x, y: pin.y });
  };

  const onMove = (e) => {
    const p = toWorld(e);
    setMouse(p);
    if (drag) {
      const s = { x: snap(p.x), y: snap(p.y) };
      const dx = s.x - drag.start.x;
      const dy = s.y - drag.start.y;
      if (dx !== drag.dx || dy !== drag.dy) setDrag({ ...drag, dx, dy });
    }
  };

  const onUp = () => {
    if (!drag) return;
    if (drag.dx || drag.dy) commit(shown);
    setDrag(null);
  };

  const onKeyDown = (e) => {
    if (e.target.closest('input, textarea, select')) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      return e.shiftKey ? redo() : undo();
    }
    if ((e.ctrlKey || e.metaKey) && k === 'y') {
      e.preventDefault();
      return redo();
    }
    if ((e.ctrlKey || e.metaKey) && k === 'd') {
      e.preventDefault();
      return duplicate();
    }
    if (e.key === 'Escape') {
      setDraft(null);
      setPlacing(null);
      setSel(null);
    } else if (e.key === 'Enter' && draft) {
      finishWire(draft.points);
    } else if (e.key === ' ' && (draft || tool === 'wire')) {
      e.preventDefault();
      setVerticalFirst((v) => !v);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && draft) {
      e.preventDefault();
      setDraft(draft.points.length > 1 ? { points: draft.points.slice(0, -1) } : null);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      deleteSelection();
    } else if (k === 'r') rotate();
    else if (k === 'm') mirror();
    else if (k === 'w') setTool('wire');
    else if (k === 'v') setTool('select');
    else if (k === 't') setTool('text');
  };

  // ---------- PDF ----------
  useImperativeHandle(ref, () => ({
    async snapshot() {
      const c = contentRef.current;
      if (!c.parts.length && !c.wires.length && !c.texts.length) return null;
      setSel(null);
      setDraft(null);
      setPlacing(null);
      await new Promise((r) => setTimeout(r, 80));
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      const grow = (x, y) => {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      };
      for (const p of c.parts) {
        const b = partBox(p);
        grow(b.x, b.y);
        grow(b.x + b.w, b.y + b.h);
      }
      for (const w of c.wires) for (const pt of w.points) grow(pt.x, pt.y);
      for (const t of c.texts) grow(t.x, t.y);
      const m = 70; // spazio per le etichette
      const vb = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
      const clone = svgRef.current.cloneNode(true);
      clone.querySelectorAll('.ui').forEach((el) => el.remove());
      if (st.paper !== 'grid') clone.querySelectorAll('.paper').forEach((el) => el.remove());
      clone.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      clone.setAttribute('width', '100%');
      clone.setAttribute('height', '100%');
      clone.setAttribute('preserveAspectRatio', 'xMidYMin meet');
      return { svg: clone.outerHTML, landscape: vb.w >= vb.h };
    },
  }));

  // ---------- Disegno ----------
  const selectedPart = sel?.kind === 'part' ? content.parts.find((p) => p.id === sel.id) : null;
  const selectedText = sel?.kind === 'text' ? content.texts.find((t) => t.id === sel.id) : null;
  const draftPreview =
    draft && mouse ? [...draft.points, ...route(draft.points[draft.points.length - 1], { x: snap(mouse.x), y: snap(mouse.y) }, verticalFirst)] : null;
  const pointsAttr = (pts) => pts.map((p) => `${p.x},${p.y}`).join(' ');
  const showPins = tool === 'wire' || draft || placing === null;

  return (
    <div className="sch">
      <div className="toolbar sch-bar">
        <div className="tb-group">
          <button className={`tb-btn wide ${tool === 'select' && !placing ? 'on' : ''}`} onClick={() => (setTool('select'), setPlacing(null))} title="Seleziona e sposta (V)">
            ↖ Seleziona
          </button>
          <button className={`tb-btn wide ${tool === 'wire' ? 'on' : ''}`} onClick={() => (setTool('wire'), setPlacing(null))} title="Disegna un filo (W)">
            ✏️ Filo
          </button>
          <button className={`tb-btn wide ${tool === 'text' ? 'on' : ''}`} onClick={() => (setTool('text'), setPlacing(null))} title="Scrivi un testo (T)">
            T Testo
          </button>
        </div>
        <div className="tb-group">
          <button className="tb-btn" onClick={undo} title="Annulla (Ctrl+Z)">
            ↶
          </button>
          <button className="tb-btn" onClick={redo} title="Ripeti (Ctrl+Y)">
            ↷
          </button>
        </div>
        <div className="tb-group">
          <span className="tb-label">Stile</span>
          <select className="tb-select" value={content.style} onChange={(e) => commit({ ...content, style: e.target.value })}>
            {Object.entries(STYLES).map(([id, s]) => (
              <option key={id} value={id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="tb-group tb-menu">
          <button className="tb-btn wide" onClick={() => setExamplesOpen((o) => !o)}>
            📂 Esempi ▾
          </button>
          {examplesOpen && (
            <div className="tb-popover sch-examples">
              {SCHEMA_EXAMPLES.map((ex) => (
                <button
                  key={ex.name}
                  className="sch-example"
                  onClick={() => {
                    setExamplesOpen(false);
                    if ((content.parts.length || content.wires.length) && !window.confirm(`Sostituire lo schema con l’esempio “${ex.name}”?\n(Puoi tornare indietro con Ctrl+Z)`)) return;
                    commit(structuredClone(ex.content));
                    setSel(null);
                  }}
                >
                  {ex.name}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="tb-group">
          <button className="tb-btn" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))} title="Rimpicciolisci">
            −
          </button>
          <span className="sch-zoom">{Math.round(zoom * 100)}%</span>
          <button className="tb-btn" onClick={() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)))} title="Ingrandisci">
            +
          </button>
        </div>
      </div>

      {/* Riga delle proprietà: sempre alta uguale, così il foglio non si sposta quando selezioni qualcosa. */}
      <div className="sch-propbar">
        {selectedPart && (
          <div className="tb-group sch-props">
            <strong>{SYMBOLS[selectedPart.type].label}</strong>
            {selectedPart.type !== 'vcc' && selectedPart.type !== 'gnd' && (
              <input className="sch-input short" value={selectedPart.name ?? ''} placeholder="Nome" title="Nome (es. R1)" onChange={(e) => updateSelected({ name: e.target.value })} />
            )}
            <input className="sch-input" value={selectedPart.value ?? ''} placeholder="Valore" title="Valore (es. 10K, 220 Ω)" onChange={(e) => updateSelected({ value: e.target.value })} />
            {SYMBOLS[selectedPart.type].variants && (
              <select className="tb-select" value={selectedPart.props?.variant ?? SYMBOLS[selectedPart.type].variants[0][0]} onChange={(e) => updateSelected({ props: { ...selectedPart.props, variant: e.target.value } })}>
                {SYMBOLS[selectedPart.type].variants.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            )}
            {selectedPart.type === 'arduino' ? (
              ['left', 'right', 'top', 'bottom'].map((side) => (
                <input
                  key={side}
                  className="sch-input"
                  title={`Pin ${{ left: 'a sinistra', right: 'a destra', top: 'in alto', bottom: 'in basso' }[side]}, separati da virgola`}
                  placeholder={{ left: 'Pin sinistra', right: 'Pin destra', top: 'Pin sopra', bottom: 'Pin sotto' }[side]}
                  value={selectedPart.props?.[side] ?? ''}
                  onChange={(e) => updateSelected({ props: { ...selectedPart.props, [side]: e.target.value } })}
                />
              ))
            ) : (
              <>
                <button className="tb-btn" onClick={rotate} title="Ruota (R)">
                  ↻
                </button>
                <button className="tb-btn" onClick={mirror} title="Specchia (M)">
                  ⇋
                </button>
                {!['vcc', 'gnd'].includes(selectedPart.type) && (
                  <button className="tb-btn" onClick={() => updateSelected({ labelSide: selectedPart.labelSide === 'b' ? 'a' : 'b' })} title="Sposta le scritte dall'altra parte">
                    ⇅ Scritte
                  </button>
                )}
              </>
            )}
            <button className="tb-btn" onClick={duplicate} title="Duplica (Ctrl+D)">
              ⧉
            </button>
            <button className="tb-btn" onClick={deleteSelection} title="Elimina (Canc)">
              🗑️
            </button>
          </div>
        )}
        {selectedText && (
          <div className="tb-group sch-props">
            <input autoFocus className="sch-input long" value={selectedText.text} onChange={(e) => updateSelected({ text: e.target.value })} />
            <select className="tb-select" value={selectedText.size ?? 1} onChange={(e) => updateSelected({ size: Number(e.target.value) })}>
              <option value={0.8}>Piccolo</option>
              <option value={1}>Normale</option>
              <option value={1.5}>Grande</option>
            </select>
            <button className="tb-btn" onClick={deleteSelection} title="Elimina (Canc)">
              🗑️
            </button>
          </div>
        )}
        {sel?.kind === 'wire' && (
          <div className="tb-group sch-props">
            <strong>Filo</strong>
            <button className="tb-btn" onClick={deleteSelection} title="Elimina (Canc)">
              🗑️
            </button>
          </div>
        )}
        {!sel && !placing && <span className="sch-propbar-hint">Seleziona un componente per cambiarne nome, valore, rotazione…</span>}
        {placing && <span className="sch-propbar-hint">Posa: {SYMBOLS[placing.type].label} · R ruota · M specchia · Esc annulla</span>}
      </div>

      <div className="sch-body">
        <aside className="sch-palette">
          {SYMBOL_GROUPS.map((g) => (
            <div key={g}>
              <div className="sch-group">{g}</div>
              <div className="sch-grid">
                {Object.entries(SYMBOLS)
                  .filter(([, s]) => s.group === g)
                  .map(([type, s]) => (
                    <button key={type} className={`sch-sym ${placing?.type === type ? 'on' : ''}`} title={s.label} onClick={() => startPlacing(type)}>
                      <SymbolPreview type={type} st={st} />
                      <span>{s.label}</span>
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </aside>

        <div className={`sch-wrap tool-${placing ? 'place' : tool}`} ref={wrapRef} tabIndex={0} onKeyDown={onKeyDown}>
          <svg
            ref={svgRef}
            className="sch-svg"
            width={WORLD_W * zoom}
            height={WORLD_H * zoom}
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            onPointerDown={onBackgroundDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onDoubleClick={() => draft && finishWire(draft.points)}
            onContextMenu={(e) => {
              if (draft || placing) {
                e.preventDefault();
                setDraft(null);
                setPlacing(null);
              }
            }}
          >
            <defs>
              <pattern id="sch-dots" width={GRID * 2} height={GRID * 2} patternUnits="userSpaceOnUse">
                <circle cx="0.8" cy="0.8" r="0.9" fill="#cbd5e1" />
              </pattern>
              <pattern id="sch-grid" width={GRID * 2} height={GRID * 2} patternUnits="userSpaceOnUse">
                <path d={`M${GRID * 2},0 H0 V${GRID * 2}`} fill="none" stroke="#c9d6ea" strokeWidth="1" />
              </pattern>
            </defs>
            <rect className="paper" x="-5000" y="-5000" width="15000" height="15000" fill={st.background} />
            <rect className="paper" x="-5000" y="-5000" width="15000" height="15000" fill={`url(#${st.paper === 'grid' ? 'sch-grid' : 'sch-dots'})`} />

            <g
              fill="none"
              stroke={st.stroke}
              strokeWidth={st.width}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: st.stroke, fontFamily: st.font, fontSize: st.fontSize, fontWeight: st.fontWeight }}
            >
              {shown.wires.map((w) => (
                <g key={w.id}>
                  <polyline points={pointsAttr(w.points)} />
                  <polyline className="ui sch-hit" points={pointsAttr(w.points)} onPointerDown={(e) => onItemDown(e, 'wire', w.id)} />
                  {sel?.kind === 'wire' && sel.id === w.id && <polyline className="ui sch-sel-wire" points={pointsAttr(w.points)} />}
                </g>
              ))}

              {shown.parts.map((p) => {
                const box = partBox(p);
                return (
                  <g key={p.id}>
                    <g className="sch-part">
                      <PartDrawing part={p} st={st} />
                    </g>
                    <rect className="ui sch-hit-part" x={box.x - 4} y={box.y - 4} width={box.w + 8} height={box.h + 8} onPointerDown={(e) => onItemDown(e, 'part', p.id)} />
                    {sel?.kind === 'part' && sel.id === p.id && (
                      <rect className="ui sch-sel" x={box.x - 6} y={box.y - 6} width={box.w + 12} height={box.h + 12} />
                    )}
                  </g>
                );
              })}

              {dots.map((d) => (
                <circle key={key(d)} cx={d.x} cy={d.y} r={st.width * 2} fill={st.stroke} stroke="none" />
              ))}

              {shown.texts.map((t) => (
                <g key={t.id}>
                  <text
                    x={t.x}
                    y={t.y}
                    fill={st.stroke}
                    stroke="none"
                    fontSize={st.fontSize * (t.size ?? 1)}
                    className="sch-text"
                    onPointerDown={(e) => onItemDown(e, 'text', t.id)}
                  >
                    {t.text}
                  </text>
                  {sel?.kind === 'text' && sel.id === t.id && (
                    <rect className="ui sch-sel" x={t.x - 4} y={t.y - st.fontSize * (t.size ?? 1)} width={Math.max(20, t.text.length * st.fontSize * 0.55 * (t.size ?? 1)) + 8} height={st.fontSize * (t.size ?? 1) + 8} />
                  )}
                </g>
              ))}

              {ghost && (
                <g className="ui">
                  <PartDrawing part={ghost} st={st} ghost />
                </g>
              )}

              {draftPreview && <polyline className="ui sch-draft" points={pointsAttr(draftPreview)} />}

              {showPins &&
                allPins.map((pin) => (
                  <circle
                    key={`${pin.part}-${pin.name}-${pin.x}-${pin.y}`}
                    className={`ui sch-pin ${hoverPin === `${pin.x},${pin.y}` ? 'hover' : ''}`}
                    cx={pin.x}
                    cy={pin.y}
                    r="5"
                    onPointerDown={(e) => onPinDown(e, pin)}
                    onPointerEnter={() => setHoverPin(`${pin.x},${pin.y}`)}
                    onPointerLeave={() => setHoverPin(null)}
                  />
                ))}

              {(tool === 'wire' || draft) && mouse && <circle className="ui sch-cursor" cx={snap(mouse.x)} cy={snap(mouse.y)} r="3" />}
            </g>
          </svg>
        </div>
      </div>

      <div className="sch-hint">
        {placing
          ? 'Clicca sul foglio per posare il componente · R = ruota · M = specchia · Esc = annulla'
          : draft
            ? 'Clicca per piegare il filo · finisce da solo su un pin o su un altro filo · doppio clic o Invio = fine · Spazio = gira il gomito · Canc = togli l’ultimo pezzo · Esc = annulla'
            : tool === 'wire'
              ? 'Clicca su un pin (o su un punto) per iniziare il filo'
              : 'Scegli un simbolo a sinistra · clic su un pin = nuovo filo · trascina per spostare · R ruota · Canc elimina · Ctrl+Z annulla · Ctrl+D duplica'}
      </div>
    </div>
  );
});


export default SchemaEditor;
