// Mappa concettuale: riquadri (concetti) collegati da frecce.
import { createContext, forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  NodeResizer,
  MarkerType,
  ConnectionMode,
  useNodesState,
  useEdgesState,
  useReactFlow,
  addEdge,
  getNodesBounds,
  getViewportForBounds,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { uid } from '../storage.js';

export const NODE_COLORS = [
  { bg: '#ffffff', border: '#94a3b8' },
  { bg: '#dbeafe', border: '#2563eb' },
  { bg: '#dcfce7', border: '#16a34a' },
  { bg: '#fef9c3', border: '#ca8a04' },
  { bg: '#ffedd5', border: '#ea580c' },
  { bg: '#fce7f3', border: '#db2777' },
  { bg: '#ede9fe', border: '#7c3aed' },
  { bg: '#fee2e2', border: '#dc2626' },
];
const EDGE_COLORS = ['#475569', '#2563eb', '#16a34a', '#ca8a04', '#ea580c', '#db2777', '#7c3aed', '#dc2626'];
const TEXT_SIZES = { s: 13, m: 15, l: 19 };
const LABEL_SIZES = { s: 12, m: 14, l: 18 };
const LINE_TYPES = { curva: 'default', dritta: 'straight', gomito: 'smoothstep' };

// Nuvoletta disegnata in un riquadro 200×120 e poi allargata alla misura del concetto.
const CLOUD =
  'M52 104 C30 106 14 94 16 78 C2 72 2 50 20 44 C16 26 36 14 56 22 C64 6 92 2 108 16 C120 4 148 6 156 24 ' +
  'C176 20 194 36 186 54 C200 64 196 88 178 92 C178 108 158 116 142 108 C130 120 104 120 94 108 C82 118 60 116 52 104 Z';

// Piccole icone disegnate per i pulsanti.
const Icon = ({ children, w = 26, h = 18, view = '0 0 26 18' }) => (
  <svg width={w} height={h} viewBox={view} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);
const head = (x, dir) => <path d={`M${x} 9 L${x - 6 * dir} 5 L${x - 6 * dir} 13 Z`} fill="currentColor" stroke="none" />;

const SHAPES = [
  { id: 'round', title: 'Rettangolo arrotondato', icon: <rect x="2" y="2" width="22" height="14" rx="4" /> },
  { id: 'square', title: 'Rettangolo', icon: <rect x="2" y="2" width="22" height="14" /> },
  { id: 'pill', title: 'Ovale', icon: <ellipse cx="13" cy="9" rx="11" ry="7" /> },
  {
    id: 'cloud',
    title: 'Nuvoletta',
    icon: <path d={CLOUD} transform="scale(0.125 0.14) translate(4 4)" strokeWidth="13" />,
  },
];
const ARROWS = [
  { id: 'end', title: 'Freccia', icon: <>{<line x1="3" y1="9" x2="18" y2="9" />}{head(23, 1)}</> },
  { id: 'both', title: 'Doppia freccia', icon: <>{<line x1="8" y1="9" x2="18" y2="9" />}{head(23, 1)}{head(3, -1)}</> },
  { id: 'none', title: 'Linea senza punta', icon: <line x1="3" y1="9" x2="23" y2="9" /> },
];
const LINES = [
  { id: 'curva', title: 'Linea curva', icon: <path d="M3 15 C12 15 14 3 23 3" /> },
  { id: 'dritta', title: 'Linea dritta', icon: <line x1="3" y1="15" x2="23" y2="3" /> },
  { id: 'gomito', title: 'Linea a gomito', icon: <path d="M3 15 H13 V3 H23" /> },
];
const WIDTHS = [1.5, 2.5, 4];

const Ctx = createContext(null);

function ConceptNode({ id, data, selected }) {
  const { editing, startEdit, stopEdit, setText, addChild } = useContext(Ctx);
  const isEditing = editing?.id === id;
  const ta = useRef(null);
  const color = NODE_COLORS[data.color ?? 0] ?? NODE_COLORS[0];
  const shape = data.shape ?? 'round';
  const cloud = shape === 'cloud';

  useEffect(() => {
    if (!isEditing) return;
    // React Flow mostra il nodo nuovo solo dopo averlo misurato: aspettiamo un attimo prima di dargli il cursore.
    const t = setTimeout(() => {
      const el = ta.current;
      if (!el) return;
      el.focus();
      if (editing.selectAll) el.select();
      else el.setSelectionRange(el.value.length, el.value.length);
    }, 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing]);

  const textStyle = { fontSize: TEXT_SIZES[data.textSize ?? 'm'], fontWeight: data.bold ? 700 : 400 };

  return (
    <div
      className={`concept shape-${shape} ${selected ? 'selected' : ''}`}
      style={cloud ? undefined : { background: color.bg, borderColor: color.border }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        startEdit(id, true);
      }}
    >
      {cloud && (
        <svg className="cloud-bg" viewBox="0 0 200 120" preserveAspectRatio="none">
          <path d={CLOUD} fill={color.bg} stroke={color.border} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <NodeResizer isVisible={selected && !isEditing} minWidth={90} minHeight={40} color={color.border} />
      {['Top', 'Right', 'Bottom', 'Left'].map((p) => (
        <Handle key={p} id={p.toLowerCase()} type="source" position={Position[p]} />
      ))}
      {isEditing ? (
        <textarea
          ref={ta}
          className="nodrag nowheel concept-input"
          style={textStyle}
          value={data.text}
          rows={Math.max(1, data.text.split('\n').length)}
          onChange={(e) => setText(id, e.target.value)}
          onBlur={stopEdit}
          onKeyDown={(e) => {
            e.stopPropagation();
            if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') {
              e.preventDefault();
              stopEdit();
            } else if (e.key === 'Tab') {
              e.preventDefault();
              stopEdit();
              addChild(id);
            }
          }}
        />
      ) : (
        <div className="concept-text" style={textStyle}>
          {data.text || <span className="muted">Scrivi qui</span>}
        </div>
      )}
    </div>
  );
}

// Pallino in cui una freccia si divide in più rami.
const JUNCTION_SIZE = 14;
function JunctionNode({ data, selected }) {
  return (
    <div
      className={`junction ${selected ? 'selected' : ''}`}
      style={{ background: data.color ?? EDGE_DEFAULTS.color, width: JUNCTION_SIZE, height: JUNCTION_SIZE }}
      title="Punto di divisione: Tab o “+ Ramo” aggiunge un ramo"
    >
      {['Top', 'Right', 'Bottom', 'Left'].map((p) => (
        <Handle key={p} id={p.toLowerCase()} type="source" position={Position[p]} />
      ))}
    </div>
  );
}

const nodeTypes = { concept: ConceptNode, junction: JunctionNode };

// Centro di un nodo e lati da usare per collegare due nodi (in base a dove si trovano).
const nodeCenter = (n) => ({
  x: n.position.x + (n.measured?.width ?? n.width ?? (n.type === 'junction' ? JUNCTION_SIZE : 150)) / 2,
  y: n.position.y + (n.measured?.height ?? n.height ?? (n.type === 'junction' ? JUNCTION_SIZE : 50)) / 2,
});
function bestHandles(a, b) {
  const ca = nodeCenter(a);
  const cb = nodeCenter(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;
  if (Math.abs(dy) > Math.abs(dx)) return dy > 0 ? ['bottom', 'top'] : ['top', 'bottom'];
  return dx > 0 ? ['right', 'left'] : ['left', 'right'];
}

const EDGE_DEFAULTS = { arrow: 'end', line: 'curva', dashed: false, color: EDGE_COLORS[0], width: 2.5, labelSize: 'm', labelBold: false };
const NODE_DEFAULTS = { color: 1, shape: 'round', textSize: 'm', bold: false };
const STYLE_KEY = 'quaderno-stile-mappa';

// Stile dei nuovi concetti e delle nuove frecce: quello salvato nella mappa,
// altrimenti l'ultimo usato in qualsiasi mappa (così anche una mappa nuova parte "come piace a te").
function initialStyle(content) {
  let last = null;
  try {
    last = JSON.parse(localStorage.getItem(STYLE_KEY));
  } catch {
    last = null;
  }
  return {
    node: { ...NODE_DEFAULTS, ...last?.node, ...content?.style?.node },
    edge: { ...EDGE_DEFAULTS, ...last?.edge, ...content?.style?.edge },
  };
}

// Trasforma le scelte salvate (data) nell'aspetto che React Flow sa disegnare.
function withLook(e) {
  const d = { ...EDGE_DEFAULTS, ...e.data };
  const marker = { type: MarkerType.ArrowClosed, width: 16, height: 16, color: d.color };
  return {
    ...e,
    data: d,
    type: LINE_TYPES[d.line] ?? 'default',
    style: { stroke: d.color, strokeWidth: d.width, strokeDasharray: d.dashed ? '8 6' : undefined },
    markerEnd: d.arrow === 'none' ? undefined : marker,
    markerStart: d.arrow === 'both' ? marker : undefined,
    labelStyle: { fontSize: LABEL_SIZES[d.labelSize] ?? 14, fontWeight: d.labelBold ? 700 : 400, fill: d.color },
    labelBgPadding: [6, 3],
    labelBgBorderRadius: 4,
  };
}

// Toglie le informazioni temporanee (selezione, trascinamento) prima di salvare.
const cleanNode = ({ id, type, position, data, width, height }) => ({ id, type, position, data, width, height });
const cleanEdge = ({ id, source, target, sourceHandle, targetHandle, label, data }) => ({
  id,
  source,
  target,
  sourceHandle,
  targetHandle,
  label,
  data,
});

// Cerca, partendo da (x, y) e scendendo, un posto dove il nuovo concetto non copre gli altri.
function overlapsAny(nodes, x, y, w = 170, h = 60) {
  return nodes.some((n) => {
    const nw = n.measured?.width ?? n.width ?? 150;
    const nh = n.measured?.height ?? n.height ?? 50;
    return x < n.position.x + nw + 20 && x + w + 20 > n.position.x && y < n.position.y + nh + 20 && y + h + 20 > n.position.y;
  });
}

function freeSpot(nodes, x, y, w = 170, h = 60) {
  for (let k = 0; k < 30; k++) {
    const cy = y + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 80;
    if (!overlapsAny(nodes, x, cy, w, h)) return { x, y: cy };
  }
  return { x, y };
}

// Posto per un nuovo ramo che esce da un pallino: accanto al ramo "ref", alla sua stessa altezza
// se i rami scendono (o salgono), sopra/sotto se vanno di lato. Così i rami formano un albero ordinato.
// vertical = la mappa "scende" (le frecce entrano dall'alto): rami affiancati; altrimenti rami uno sotto l'altro.
function branchSpot(nodes, ref, vertical) {
  const w = ref.measured?.width ?? ref.width ?? 150;
  const h = ref.measured?.height ?? ref.height ?? 50;
  for (let k = 1; k < 30; k++) {
    const step = (k % 2 ? 1 : -1) * Math.ceil(k / 2);
    const x = vertical ? ref.position.x + step * (w + 40) : ref.position.x;
    const y = vertical ? ref.position.y : ref.position.y + step * (h + 30);
    if (!overlapsAny(nodes, x, y, w, h)) return { x, y };
  }
  return freeSpot(nodes, ref.position.x, ref.position.y + h + 30);
}

// Lati per collegare il pallino a un ramo, coerenti con la direzione della mappa.
function flowHandles(from, to, vertical) {
  const a = nodeCenter(from);
  const b = nodeCenter(to);
  if (vertical) return b.y >= a.y ? ['bottom', 'top'] : ['top', 'bottom'];
  return b.x >= a.x ? ['right', 'left'] : ['left', 'right'];
}
const isVertical = (edge, from, to) => {
  const handle = edge?.targetHandle ?? bestHandles(from, to)[1];
  return handle === 'top' || handle === 'bottom';
};

function ToolBtn({ active, title, onClick, children }) {
  return (
    <button type="button" className={`tb-btn ${active ? 'on' : ''}`} title={title} onClick={onClick}>
      {children}
    </button>
  );
}

// Foglio A4 a circa 190 dpi: abbastanza nitido per la stampa.
const A4_LONG = 2245;
const A4_SHORT = 1587;

const MapCanvas = forwardRef(function MapCanvas({ content, onChange }, ref) {
  const [nodes, setNodes, onNodesChange] = useNodesState(content?.nodes ?? []);
  const [edges, setEdges, onEdgesChange] = useEdgesState((content?.edges ?? []).map(withLook));
  const [editing, setEditing] = useState(null);
  const [style, setStyle] = useState(() => initialStyle(content));
  const { screenToFlowPosition, fitView, getNode, getNodes } = useReactFlow();
  const wrapper = useRef(null);

  // Per il PDF: un'immagine di TUTTA la mappa (non solo la parte visibile), orientata come la mappa.
  useImperativeHandle(ref, () => ({
    async snapshot() {
      const all = getNodes();
      if (!all.length) return null;
      // Niente selezioni o riquadri di modifica nella stampa.
      setEditing(null);
      setNodes((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n)));
      setEdges((es) => es.map((e) => (e.selected ? { ...e, selected: false } : e)));
      await new Promise((r) => setTimeout(r, 120));
      const bounds = getNodesBounds(getNodes());
      const landscape = bounds.width >= bounds.height;
      const [width, height] = landscape ? [A4_LONG, A4_SHORT] : [A4_SHORT, A4_LONG];
      const view = getViewportForBounds(bounds, width, height, 0.05, 2.5, 0.04);
      const dataUrl = await toPng(wrapper.current.querySelector('.react-flow__viewport'), {
        backgroundColor: '#ffffff',
        width,
        height,
        pixelRatio: 1,
        skipFonts: true,
        style: { width: `${width}px`, height: `${height}px`, transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})` },
      });
      return { dataUrl, landscape };
    },
  }));

  // Ogni scelta di stile viene ricordata per i prossimi concetti/frecce.
  const rememberStyle = (kind, patch) =>
    setStyle((s) => {
      const next = { ...s, [kind]: { ...s[kind], ...patch } };
      try {
        localStorage.setItem(STYLE_KEY, JSON.stringify(next));
      } catch {
        // senza localStorage lo stile resta comunque salvato nella mappa
      }
      return next;
    });

  // Salva poco dopo l'ultima modifica (non a ogni pixel di trascinamento).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => onChange({ nodes: nodes.map(cleanNode), edges: edges.map(cleanEdge), style }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges, style]);

  const selectedNodes = nodes.filter((n) => n.selected);
  const selectedEdges = edges.filter((e) => e.selected);
  const nothingSelected = !selectedNodes.length && !selectedEdges.length;
  // Valori mostrati nella barra: quelli dell'elemento selezionato, altrimenti lo stile dei nuovi.
  const selectedConcepts = selectedNodes.filter((n) => n.type !== 'junction');
  const selectedJunction = selectedNodes.length === 1 && selectedNodes[0].type === 'junction' ? selectedNodes[0] : null;
  const nodeShown = { ...style.node, ...selectedConcepts[0]?.data };
  const edgeShown = { ...style.edge, ...selectedEdges[0]?.data };

  const startEdit = useCallback((id, selectAll) => setEditing({ id, selectAll }), []);
  const stopEdit = useCallback(() => setEditing(null), []);

  const addNode = useCallback(
    (position) => {
      const node = {
        id: uid(),
        type: 'concept',
        position,
        data: { text: '', ...style.node },
        selected: true,
      };
      setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), node]);
      startEdit(node.id, true);
      return node;
    },
    [style.node, setNodes, startEdit],
  );

  const addChild = useCallback(
    (parentId) => {
      const parent = getNode(parentId);
      if (!parent) return;
      let position;
      let data = { ...style.edge };
      let handles = ['right', 'left'];
      if (parent.type === 'junction') {
        // Nuovo ramo da un pallino: sotto l'ultimo ramo, con lo stesso stile di freccia.
        const out = edges.filter((e) => e.source === parentId);
        const lastEdge = out[out.length - 1];
        const last = lastEdge && getNode(lastEdge.target);
        if (lastEdge) data = { ...lastEdge.data };
        const vertical = last ? isVertical(lastEdge, parent, last) : true;
        position = last ? branchSpot(nodes, last, vertical) : freeSpot(nodes, parent.position.x + 80, parent.position.y + 40);
        handles = flowHandles(parent, { type: 'concept', position }, vertical);
      } else {
        const width = parent.measured?.width ?? parent.width ?? 150;
        position = freeSpot(nodes, parent.position.x + width + 80, parent.position.y);
      }
      const child = addNode(position);
      setEdges((es) =>
        es.concat(withLook({ id: uid(), source: parentId, target: child.id, sourceHandle: handles[0], targetHandle: handles[1], data })),
      );
    },
    [nodes, edges, getNode, addNode, setEdges, style.edge],
  );

  // Divide una freccia: A → B diventa A → ● → B, più un nuovo ramo ● → (nuovo concetto).
  const splitEdge = (edgeId) => {
    const e = edges.find((x) => x.id === edgeId);
    const s = e && getNode(e.source);
    const t = e && getNode(e.target);
    if (!s || !t) return;
    const cs = nodeCenter(s);
    const ct = nodeCenter(t);
    const junction = {
      id: uid(),
      type: 'junction',
      position: { x: (cs.x + ct.x) / 2 - JUNCTION_SIZE / 2, y: (cs.y + ct.y) / 2 - JUNCTION_SIZE / 2 },
      data: { color: e.data?.color },
    };
    const vertical = isVertical(e, s, t);
    const branch = {
      id: uid(),
      type: 'concept',
      position: branchSpot(nodes, t, vertical),
      data: { text: '', ...style.node },
      selected: true,
    };
    const [a1, b1] = flowHandles(s, junction, vertical);
    const [a2, b2] = flowHandles(junction, t, vertical);
    const [a3, b3] = flowHandles(junction, branch, vertical);
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), junction, branch]);
    setEdges((es) => [
      ...es.filter((x) => x.id !== edgeId),
      // il primo tratto non ha punta: la freccia "vera" parte dal pallino verso i rami
      withLook({ id: uid(), source: e.source, target: junction.id, sourceHandle: e.sourceHandle ?? a1, targetHandle: b1, label: e.label, data: { ...e.data, arrow: 'none' } }),
      withLook({ id: uid(), source: junction.id, target: e.target, sourceHandle: a2, targetHandle: e.targetHandle ?? b2, data: { ...e.data } }),
      withLook({ id: uid(), source: junction.id, target: branch.id, sourceHandle: a3, targetHandle: b3, data: { ...e.data } }),
    ]);
    startEdit(branch.id, true);
  };

  const setText = useCallback(
    (id, text) => setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, text } } : n))),
    [setNodes],
  );

  const appendText = (id, char) =>
    setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, data: { ...n.data, text: (n.data.text ?? '') + char } } : n)));

  const ctx = useMemo(() => ({ editing, startEdit, stopEdit, setText, addChild }), [editing, startEdit, stopEdit, setText, addChild]);

  const addAtCenter = () => {
    const rect = wrapper.current.getBoundingClientRect();
    const pos = screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    addNode({ x: pos.x - 75 + Math.random() * 40, y: pos.y - 20 + Math.random() * 40 });
  };

  // Cambia lo stile degli elementi selezionati e lo ricorda per i prossimi.
  const patchSelectedNodes = (patch) => {
    setNodes((ns) => ns.map((n) => (n.selected && n.type !== 'junction' ? { ...n, data: { ...n.data, ...patch } } : n)));
    rememberStyle('node', patch);
  };

  const patchSelectedEdges = (patch) => {
    setEdges((es) => es.map((e) => (e.selected ? withLook({ ...e, data: { ...e.data, ...patch } }) : e)));
    // Il pallino di divisione prende il colore delle sue frecce.
    if (patch.color) {
      const touched = new Set(selectedEdges.flatMap((e) => [e.source, e.target]));
      setNodes((ns) => ns.map((n) => (n.type === 'junction' && touched.has(n.id) ? { ...n, data: { ...n.data, color: patch.color } } : n)));
    }
    rememberStyle('edge', patch);
  };

  const deleteSelected = () => {
    const removed = new Set(selectedNodes.map((n) => n.id));
    setNodes((ns) => ns.filter((n) => !n.selected));
    setEdges((es) => es.filter((e) => !e.selected && !removed.has(e.source) && !removed.has(e.target)));
  };

  const onKeyDown = (e) => {
    const printable = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;
    const inField = e.target.closest('input, textarea, select');
    if (editing) {
      // Lettere premute prima che il riquadro di scrittura sia pronto: non le perdiamo.
      if (printable && !inField) {
        e.preventDefault();
        appendText(editing.id, e.key);
      }
      return;
    }
    if (inField || selectedNodes.length !== 1) return;
    const id = selectedNodes[0].id;
    // Sul pallino di divisione si può solo aggiungere un ramo (Tab): non ha testo.
    if (selectedNodes[0].type === 'junction' && e.key !== 'Tab') return;
    if (e.key === 'Tab') {
      e.preventDefault();
      addChild(id);
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      startEdit(id, true);
    } else if (printable) {
      // Basta iniziare a scrivere sul concetto selezionato.
      e.preventDefault();
      appendText(id, e.key);
      startEdit(id, false);
    }
  };

  return (
    <Ctx.Provider value={ctx}>
      <div className="map-page">
        <div className="toolbar">
          <div className="tb-group">
            <button className="tb-btn wide" onClick={addAtCenter} title="Aggiungi un concetto">
              + Concetto
            </button>
          </div>
          {nothingSelected && (
            <span className="tb-label tb-style-hint" title="Senza niente selezionato, i pulsanti scelgono lo stile dei prossimi concetti e frecce">
              Stile dei nuovi:
            </span>
          )}

          {(nothingSelected || selectedConcepts.length > 0) && (
            <>
              <div className="tb-group" title="Colore del concetto (e dei prossimi)">
                {NODE_COLORS.map((c, i) => (
                  <button
                    key={i}
                    className={`swatch ${nodeShown.color === i ? 'on' : ''}`}
                    style={{ background: c.bg, borderColor: c.border }}
                    aria-label={`Colore ${i + 1}`}
                    onClick={() => patchSelectedNodes({ color: i })}
                  />
                ))}
              </div>
              <div className="tb-group">
                <span className="tb-label">Forma</span>
                {SHAPES.map((s) => (
                  <ToolBtn key={s.id} title={s.title} active={nodeShown.shape === s.id} onClick={() => patchSelectedNodes({ shape: s.id })}>
                    <Icon>{s.icon}</Icon>
                  </ToolBtn>
                ))}
              </div>
              <div className="tb-group">
                <span className="tb-label">Testo</span>
                {Object.entries(TEXT_SIZES).map(([id, px]) => (
                  <ToolBtn key={id} title={`Testo ${{ s: 'piccolo', m: 'medio', l: 'grande' }[id]}`} active={nodeShown.textSize === id} onClick={() => patchSelectedNodes({ textSize: id })}>
                    <span style={{ fontSize: px - 1, fontWeight: 600 }}>A</span>
                  </ToolBtn>
                ))}
                <ToolBtn title="Grassetto" active={nodeShown.bold} onClick={() => patchSelectedNodes({ bold: !nodeShown.bold })}>
                  <b>G</b>
                </ToolBtn>
              </div>
            </>
          )}

          {(nothingSelected || selectedEdges.length > 0) && (
            <>
              <div className="tb-group">
                <span className="tb-label">Freccia</span>
                {ARROWS.map((a) => (
                  <ToolBtn key={a.id} title={a.title} active={edgeShown.arrow === a.id} onClick={() => patchSelectedEdges({ arrow: a.id })}>
                    <Icon>{a.icon}</Icon>
                  </ToolBtn>
                ))}
                {LINES.map((l) => (
                  <ToolBtn key={l.id} title={l.title} active={edgeShown.line === l.id} onClick={() => patchSelectedEdges({ line: l.id })}>
                    <Icon>{l.icon}</Icon>
                  </ToolBtn>
                ))}
                <ToolBtn title="Tratteggiata" active={edgeShown.dashed} onClick={() => patchSelectedEdges({ dashed: !edgeShown.dashed })}>
                  <Icon>
                    <line x1="3" y1="9" x2="23" y2="9" strokeDasharray="4 3" />
                  </Icon>
                </ToolBtn>
                {WIDTHS.map((w) => (
                  <ToolBtn key={w} title={`Spessore ${w}`} active={edgeShown.width === w} onClick={() => patchSelectedEdges({ width: w })}>
                    <Icon>
                      <line x1="4" y1="9" x2="22" y2="9" strokeWidth={w * 1.2} />
                    </Icon>
                  </ToolBtn>
                ))}
              </div>
              <div className="tb-group" title="Colore della freccia (e delle prossime)">
                {EDGE_COLORS.map((c) => (
                  <button
                    key={c}
                    className={`swatch small ${edgeShown.color === c ? 'on' : ''}`}
                    style={{ background: c }}
                    aria-label={c}
                    onClick={() => patchSelectedEdges({ color: c })}
                  />
                ))}
              </div>
              <div className="tb-group">
                {selectedEdges.length > 0 && (
                  <input
                    className="edge-label-input"
                    placeholder="Scritta sulla freccia"
                    value={selectedEdges[0].label ?? ''}
                    onChange={(ev) => setEdges((es) => es.map((e) => (e.selected ? { ...e, label: ev.target.value } : e)))}
                  />
                )}
                {nothingSelected && <span className="tb-label">Scritta</span>}
                {Object.entries(LABEL_SIZES).map(([id, px]) => (
                  <ToolBtn key={id} title={`Scritta ${{ s: 'piccola', m: 'media', l: 'grande' }[id]}`} active={edgeShown.labelSize === id} onClick={() => patchSelectedEdges({ labelSize: id })}>
                    <span style={{ fontSize: px - 1, fontWeight: 600 }}>A</span>
                  </ToolBtn>
                ))}
                <ToolBtn title="Scritta in grassetto" active={edgeShown.labelBold} onClick={() => patchSelectedEdges({ labelBold: !edgeShown.labelBold })}>
                  <b>G</b>
                </ToolBtn>
              </div>
            </>
          )}

          {selectedEdges.length === 1 && selectedNodes.length === 0 && (
            <div className="tb-group">
              <button className="tb-btn wide" onClick={() => splitEdge(selectedEdges[0].id)} title="Apri la freccia in più rami">
                ⑂ Dividi
              </button>
            </div>
          )}
          {selectedJunction && (
            <div className="tb-group">
              <button className="tb-btn wide" onClick={() => addChild(selectedJunction.id)} title="Aggiungi un altro ramo (tasto Tab)">
                + Ramo
              </button>
            </div>
          )}
          {(selectedNodes.length > 0 || selectedEdges.length > 0) && (
            <div className="tb-group">
              <button className="tb-btn wide" onClick={deleteSelected} title="Elimina (tasto Canc)">
                🗑️ Elimina
              </button>
            </div>
          )}
          <div className="tb-group">
            <button className="tb-btn wide" onClick={() => fitView({ padding: 0.2, duration: 300 })} title="Mostra tutta la mappa">
              ⤢ Vedi tutto
            </button>
          </div>
        </div>

        <div
          className="map-canvas"
          ref={wrapper}
          onKeyDown={onKeyDown}
          onDoubleClick={(e) => {
            if (!e.target.classList.contains('react-flow__pane')) return;
            const pos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
            addNode({ x: pos.x - 75, y: pos.y - 20 });
          }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={(c) => setEdges((es) => addEdge(withLook({ ...c, id: uid(), data: { ...style.edge } }), es))}
            connectionMode={ConnectionMode.Loose}
            deleteKeyCode={['Delete', 'Backspace']}
            zoomOnDoubleClick={false}
            fitView
            fitViewOptions={{ padding: 0.3, maxZoom: 1 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={24} color="#d6dbe3" />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable position="top-right" className="no-print" style={{ width: 140, height: 90 }} />
          </ReactFlow>
          <div className="map-hint no-print">
            Doppio clic sullo sfondo = nuovo concetto · seleziona un concetto e scrivi · <b>Tab</b> = concetto figlio · trascina dai
            pallini per collegare · clic su una freccia per cambiarla o <b>⑂ Dividerla</b> in più rami · <b>Canc</b> = elimina
          </div>
        </div>
      </div>
    </Ctx.Provider>
  );
});

const MapEditor = forwardRef(function MapEditor(props, ref) {
  return (
    <ReactFlowProvider>
      <MapCanvas ref={ref} {...props} />
    </ReactFlowProvider>
  );
});

export default MapEditor;
