// Banco di lavoro del simulatore: componenti da trascinare, fili tra i pin, breadboard.
// Quando la simulazione è ferma si monta il circuito; quando è in corso si usano pulsanti, manopole e sensori.
import '@wokwi/elements';
import { createElement, forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { PARTS, PART_GROUPS } from './parts.js';
import { HOLES, BB_WIDTH, BB_HEIGHT, PITCH } from './breadboard.js';
import BreadboardView from './BreadboardView.jsx';
import { uid } from '../../storage.js';

const CANVAS_W = 1500;
const CANVAS_H = 1000;
const GRID = PITCH / 2;
const WIRE_COLORS = ['#16a34a', '#2563eb', '#ea580c', '#ca8a04', '#9333ea', '#0891b2'];
const SNAP_DISTANCE = 6;
const LINK_DISTANCE = 4;

const snap = (v) => Math.round(v / GRID) * GRID;

// Posizione di un pin sul banco, tenendo conto della rotazione del componente.
export function pinWorld(part, geo, pinName, at = part) {
  const g = geo[part.id];
  const pin = g?.pins.find((p) => p.name === pinName);
  if (!pin) return null;
  const cx = g.w / 2;
  const cy = g.h / 2;
  const a = ((part.rotate ?? 0) * Math.PI) / 180;
  const dx = pin.x - cx;
  const dy = pin.y - cy;
  return { x: at.x + cx + dx * Math.cos(a) - dy * Math.sin(a), y: at.y + cy + dx * Math.sin(a) + dy * Math.cos(a) };
}

function pinLabel(part, pinName) {
  const def = PARTS[part.type];
  if (part.type === 'uno') {
    if (/^\d+$/.test(pinName)) return `Arduino · pin ${pinName}${['3', '5', '6', '9', '10', '11'].includes(pinName) ? ' (~ PWM)' : ''}`;
    return `Arduino · ${pinName.replace(/\.\d$/, '')}`;
  }
  if (part.type === 'breadboard') {
    const rail = { tn: 'linea −', tp: 'linea +', bn: 'linea −', bp: 'linea +' }[pinName.replace(/\d+$/, '')];
    return `Breadboard · ${rail ?? pinName}`;
  }
  const desc = def?.pins?.[pinName];
  return `${def?.label ?? part.type} · ${pinName}${desc ? ` — ${desc}` : ''}`;
}

function defaultWireColor(a, b, count) {
  const names = [a.pin, b.pin];
  if (names.some((n) => /^GND/.test(n) || /^[tb]n\d/.test(n))) return '#1f2937';
  if (names.some((n) => /^(5V|3\.3V|VIN)$/.test(n) || /^[tb]p\d/.test(n))) return '#dc2626';
  return WIRE_COLORS[count % WIRE_COLORS.length];
}

// Avvia/ferma il suono dei buzzer.
function useBuzzerSound() {
  const ctx = useRef(null);
  const osc = useRef(null);
  return useCallback((freq, muted) => {
    if (!freq || muted) {
      if (osc.current) {
        osc.current.stop();
        osc.current = null;
      }
      return;
    }
    ctx.current ??= new AudioContext();
    if (!osc.current) {
      const gain = ctx.current.createGain();
      gain.gain.value = 0.04;
      gain.connect(ctx.current.destination);
      osc.current = ctx.current.createOscillator();
      osc.current.type = 'square';
      osc.current.connect(gain);
      osc.current.start();
    }
    osc.current.frequency.setTargetAtTime(freq, ctx.current.currentTime, 0.01);
  }, []);
}

const CircuitView = forwardRef(function CircuitView({ circuit, onChange, running }, ref) {
  const [geo, setGeo] = useState({});
  const [sel, setSel] = useState(null); // { kind: 'part' | 'wire', id }
  const [draft, setDraft] = useState(null); // filo che si sta disegnando
  const [mouse, setMouse] = useState(null);
  const [drag, setDrag] = useState(null);
  const [zoom, setZoom] = useState(0.9);
  const [hover, setHover] = useState(null);
  const [palette, setPalette] = useState(false);
  const [warnings, setWarnings] = useState([]);
  const [muted, setMuted] = useState(false);
  const [luxShown, setLuxShown] = useState({});
  const wrap = useRef(null);
  const canvas = useRef(null);
  const elements = useRef({});
  const refCallbacks = useRef(new Map());
  const live = useRef({});
  const lastWarnings = useRef('');
  const playBuzzer = useBuzzerSound();
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const parts = circuit.parts.map((p) => (drag?.id === p.id ? { ...p, x: drag.x, y: drag.y } : p));
  const partById = useMemo(() => Object.fromEntries(parts.map((p) => [p.id, p])), [parts]);

  // ---------- Misura dei componenti (dimensioni e posizione dei pin) ----------
  const measure = useCallback(async (id, type, el) => {
    if (type === 'breadboard') {
      setGeo((g) => (g[id] ? g : { ...g, [id]: { w: BB_WIDTH, h: BB_HEIGHT, pins: HOLES.map((h) => ({ name: h.name, x: h.x, y: h.y })) } }));
      return;
    }
    await el.updateComplete;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const pins = (el.pinInfo ?? []).map((p) => ({ name: p.name, x: p.x, y: p.y }));
    setGeo((g) => {
      const old = g[id];
      if (old && old.w === w && old.h === h && old.pins.length === pins.length) return g;
      return { ...g, [id]: { w, h, pins } };
    });
  }, []);

  const elementRef = (part) => {
    if (!refCallbacks.current.has(part.id)) {
      refCallbacks.current.set(part.id, (el) => {
        if (!el) {
          delete elements.current[part.id];
          return;
        }
        if (elements.current[part.id] === el) return;
        elements.current[part.id] = el;
        measure(part.id, part.type, el);
        // Componenti interattivi: ascoltiamo pulsanti, interruttori e manopole.
        const state = (live.current[part.id] ??= {});
        if (part.type === 'button') {
          el.addEventListener('button-press', () => (state.pressed = true));
          el.addEventListener('button-release', () => (state.pressed = false));
        } else if (part.type === 'switch' || part.type === 'pot') {
          el.addEventListener('input', (e) => (state.value = e.detail ?? el.value));
          if (part.type === 'pot') {
            state.value ??= 512;
            el.max = 1023;
            el.value = state.value;
          }
        } else if (part.type === 'uno') {
          el.ledPower = true;
        }
      });
    }
    return refCallbacks.current.get(part.id);
  };

  // ---------- Pin infilati nella breadboard ----------
  const autoLinks = useMemo(() => {
    const links = [];
    const boards = parts.filter((p) => p.type === 'breadboard' && geo[p.id]);
    for (const p of parts) {
      if (p.type === 'breadboard' || !geo[p.id]) continue;
      for (const pin of geo[p.id].pins) {
        const pos = pinWorld(p, geo, pin.name);
        for (const bb of boards) {
          const hole = HOLES.find((h) => Math.abs(bb.x + h.x - pos.x) < LINK_DISTANCE && Math.abs(bb.y + h.y - pos.y) < LINK_DISTANCE);
          if (hole) links.push([p.id, pin.name, bb.id, hole.name]);
        }
      }
    }
    return links;
  }, [parts, geo]);
  const autoLinksRef = useRef(autoLinks);
  autoLinksRef.current = autoLinks;

  // Componenti degli esempi posizionati "con il pin X nel foro Y": li sistemiamo appena conosciamo le misure.
  useEffect(() => {
    const pending = circuit.parts.filter((p) => p.at && geo[p.id] && geo[p.at.bb]);
    if (!pending.length) return;
    const next = circuit.parts.map((p) => {
      if (!pending.includes(p)) return p;
      const bb = circuit.parts.find((b) => b.id === p.at.bb);
      const hole = HOLES.find((h) => h.name === p.at.hole);
      const offset = pinWorld(p, geo, p.at.pin, { x: 0, y: 0 });
      const { at, ...rest } = p;
      return { ...rest, x: bb.x + hole.x - offset.x, y: bb.y + hole.y - offset.y };
    });
    onChange({ ...circuit, parts: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo, circuit]);

  // ---------- Interfaccia per la simulazione ----------
  useImperativeHandle(
    ref,
    () => ({
      getAutoLinks: () => autoLinksRef.current,
      getLive: () => live.current,
      applyOutputs(result) {
        let freq = 0;
        for (const [id, out] of Object.entries(result.outputs)) {
          const el = elements.current[id];
          const type = partById[id]?.type;
          if (!el) continue;
          if (type === 'uno') {
            el.led13 = out.led13;
          } else if (type === 'led') {
            el.value = out.brightness > 0.01;
            el.brightness = Math.max(0.15, out.brightness);
          } else if (type === 'rgbled') {
            el.ledRed = out.r;
            el.ledGreen = out.g;
            el.ledBlue = out.b;
          } else if (type === 'seg7') {
            el.values = out.values;
          } else if (type === 'buzzer') {
            el.hasSignal = out.freq > 0;
            freq = freq || out.freq;
          } else if (type === 'servo') {
            if (out.angle !== null) el.angle = out.angle;
          } else if (type === 'ldr') {
            el.ledPower = out.power;
            el.ledDO = out.doLed;
          }
        }
        playBuzzer(freq, mutedRef.current);
        const json = JSON.stringify(result.warnings);
        if (json !== lastWarnings.current) {
          lastWarnings.current = json;
          setWarnings(result.warnings);
        }
      },
      resetOutputs() {
        for (const [id, el] of Object.entries(elements.current)) {
          const type = partById[id]?.type;
          if (type === 'uno') el.led13 = false;
          else if (type === 'led') el.value = false;
          else if (type === 'rgbled') el.ledRed = el.ledGreen = el.ledBlue = 0;
          else if (type === 'seg7') el.values = [0, 0, 0, 0, 0, 0, 0, 0];
          else if (type === 'buzzer') el.hasSignal = false;
          else if (type === 'ldr') el.ledPower = el.ledDO = false;
        }
        playBuzzer(0);
        lastWarnings.current = '';
        setWarnings([]);
      },
    }),
    [partById, playBuzzer],
  );

  useEffect(() => () => playBuzzer(0), [playBuzzer]);

  // ---------- Modifiche al circuito ----------
  const update = (patch) => onChange({ ...circuit, ...patch });
  const updatePart = (id, patch) => update({ parts: circuit.parts.map((p) => (p.id === id ? { ...p, ...patch } : p)) });

  const toWorld = (e) => {
    const r = canvas.current.getBoundingClientRect();
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
  };

  const addPart = (type) => {
    const def = PARTS[type];
    const w = wrap.current;
    const x = snap((w.scrollLeft + w.clientWidth / 2) / zoom - 40);
    const y = snap((w.scrollTop + w.clientHeight / 3) / zoom - 30);
    const part = { id: `${type}-${uid().slice(0, 6)}`, type, x, y, rotate: 0, props: { ...(def.props ?? {}) } };
    update({ parts: [...circuit.parts, part] });
    setSel({ kind: 'part', id: part.id });
    setPalette(false);
  };

  const deleteSelection = () => {
    if (!sel) return;
    if (sel.kind === 'wire') update({ wires: circuit.wires.filter((w) => w.id !== sel.id) });
    else if (partById[sel.id]?.type !== 'uno') {
      update({
        parts: circuit.parts.filter((p) => p.id !== sel.id),
        wires: circuit.wires.filter((w) => w.a.part !== sel.id && w.b.part !== sel.id),
      });
    }
    setSel(null);
  };

  const rotateSelection = () => {
    const p = sel?.kind === 'part' && partById[sel.id];
    if (!p || p.type === 'breadboard' || p.type === 'uno') return;
    updatePart(p.id, { rotate: ((p.rotate ?? 0) + 90) % 360 });
  };

  // Rilasciando un componente vicino ai fori della breadboard, lo "infiliamo" esattamente nei fori.
  const snapToBreadboard = (part) => {
    if (part.type === 'breadboard' || !geo[part.id]) return part;
    const boards = circuit.parts.filter((b) => b.type === 'breadboard');
    for (const pin of geo[part.id].pins) {
      const pos = pinWorld(part, geo, pin.name);
      for (const bb of boards) {
        const hole = HOLES.find((h) => Math.abs(bb.x + h.x - pos.x) < SNAP_DISTANCE && Math.abs(bb.y + h.y - pos.y) < SNAP_DISTANCE);
        if (hole) return { ...part, x: part.x + (bb.x + hole.x - pos.x), y: part.y + (bb.y + hole.y - pos.y) };
      }
    }
    return part;
  };

  const onPartPointerDown = (e, part) => {
    if (running || e.button !== 0) return;
    e.stopPropagation();
    wrap.current.focus();
    setSel({ kind: 'part', id: part.id });
    if (draft) return;
    const w = toWorld(e);
    setDrag({ id: part.id, ox: w.x - part.x, oy: w.y - part.y, x: part.x, y: part.y, moved: false });
    wrap.current.setPointerCapture(e.pointerId);
  };

  const onPinPointerDown = (e, part, pin) => {
    if (running || e.button !== 0) return;
    e.stopPropagation();
    wrap.current.focus();
    if (!draft) {
      setDraft({ from: { part: part.id, pin }, points: [] });
      setMouse(toWorld(e));
      return;
    }
    if (draft.from.part === part.id && draft.from.pin === pin) {
      setDraft(null);
      return;
    }
    const wire = { id: `w-${uid().slice(0, 8)}`, a: draft.from, b: { part: part.id, pin }, points: draft.points };
    wire.color = defaultWireColor(wire.a, wire.b, circuit.wires.length);
    update({ wires: [...circuit.wires, wire] });
    setDraft(null);
    setSel({ kind: 'wire', id: wire.id });
  };

  const onBackgroundPointerDown = (e) => {
    if (e.button !== 0) return;
    wrap.current.focus();
    if (draft) {
      const w = toWorld(e);
      setDraft({ ...draft, points: [...draft.points, { x: snap(w.x), y: snap(w.y) }] });
      return;
    }
    setSel(null);
    setPalette(false);
  };

  const onPointerMove = (e) => {
    if (drag) {
      const w = toWorld(e);
      const x = snap(w.x - drag.ox);
      const y = snap(w.y - drag.oy);
      if (x !== drag.x || y !== drag.y) setDrag({ ...drag, x, y, moved: true });
    } else if (draft) {
      setMouse(toWorld(e));
    }
  };

  const onPointerUp = () => {
    if (!drag) return;
    const part = circuit.parts.find((p) => p.id === drag.id);
    if (drag.moved && part) updatePart(part.id, snapToBreadboard({ ...part, x: drag.x, y: drag.y }));
    setDrag(null);
  };

  const onKeyDown = (e) => {
    if (e.target.closest('input, select')) return;
    if (e.key === 'Escape') {
      setDraft(null);
      setSel(null);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && !running) {
      e.preventDefault();
      deleteSelection();
    } else if ((e.key === 'r' || e.key === 'R') && !running) {
      rotateSelection();
    }
  };

  // ---------- Disegno ----------
  const wirePoints = (w) => {
    const a = partById[w.a.part] && pinWorld(partById[w.a.part], geo, w.a.pin);
    const b = partById[w.b.part] && pinWorld(partById[w.b.part], geo, w.b.pin);
    if (!a || !b) return null;
    return [a, ...(w.points ?? []), b];
  };
  const selectedPart = sel?.kind === 'part' ? partById[sel.id] : null;
  const selectedWire = sel?.kind === 'wire' ? circuit.wires.find((w) => w.id === sel.id) : null;
  const draftStart = draft && partById[draft.from.part] && pinWorld(partById[draft.from.part], geo, draft.from.pin);

  return (
    <div className="circ">
      <div className="circ-bar">
        {!running && (
          <div className="circ-add">
            <button className="circ-btn primary" onClick={() => setPalette((o) => !o)}>
              ➕ Componenti
            </button>
            {palette && (
              <div className="circ-palette">
                {PART_GROUPS.map((g) => (
                  <div key={g}>
                    <div className="circ-palette-group">{g}</div>
                    {Object.entries(PARTS)
                      .filter(([, d]) => d.group === g)
                      .map(([type, d]) => (
                        <button key={type} className="circ-palette-item" onClick={() => addPart(type)}>
                          <span>{d.icon}</span> {d.label}
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        {!running && selectedPart && selectedPart.type !== 'uno' && (
          <div className="circ-props">
            <strong>{PARTS[selectedPart.type]?.label}</strong>
            {(PARTS[selectedPart.type]?.options ?? []).map((o) => (
              <select
                key={o.key}
                value={selectedPart.props?.[o.key] ?? ''}
                title={o.label}
                onChange={(e) => updatePart(selectedPart.id, { props: { ...selectedPart.props, [o.key]: e.target.value } })}
              >
                {o.choices.map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </select>
            ))}
            {selectedPart.type !== 'breadboard' && (
              <button className="circ-btn" onClick={rotateSelection} title="Ruota (tasto R)">
                ↻ Ruota
              </button>
            )}
            <button className="circ-btn" onClick={deleteSelection} title="Elimina (tasto Canc)">
              🗑️
            </button>
          </div>
        )}
        {!running && selectedWire && (
          <div className="circ-props">
            <strong>Filo</strong>
            {['#1f2937', '#dc2626', ...WIRE_COLORS].map((c) => (
              <button
                key={c}
                className={`circ-swatch ${selectedWire.color === c ? 'on' : ''}`}
                style={{ background: c }}
                aria-label={c}
                onClick={() => update({ wires: circuit.wires.map((w) => (w.id === selectedWire.id ? { ...w, color: c } : w)) })}
              />
            ))}
            <button className="circ-btn" onClick={deleteSelection} title="Elimina (tasto Canc)">
              🗑️
            </button>
          </div>
        )}
        {running && <span className="circ-running">Simulazione in corso: premi i pulsanti, gira le manopole… Ferma ■ per modificare il circuito.</span>}
        <div className="circ-spacer" />
        <button className="circ-btn" title={muted ? 'Riattiva il suono' : 'Togli il suono'} onClick={() => setMuted((m) => !m)}>
          {muted ? '🔇' : '🔊'}
        </button>
        <button className="circ-btn" onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))} title="Rimpicciolisci">
          −
        </button>
        <span className="circ-zoom">{Math.round(zoom * 100)}%</span>
        <button className="circ-btn" onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))} title="Ingrandisci">
          +
        </button>
      </div>

      <div
        className={`circ-wrap ${running ? 'run' : 'edit'} ${draft ? 'drawing' : ''}`}
        ref={wrap}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={(e) => {
          if (draft) {
            e.preventDefault();
            setDraft(null);
          }
        }}
      >
        <div
          className="circ-canvas"
          ref={canvas}
          style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${zoom})` }}
          onPointerDown={onBackgroundPointerDown}
        >
          {parts.map((p) => {
            const def = PARTS[p.type];
            const g = geo[p.id];
            const { lux, ...attrs } = { ...(def?.attrs ?? {}), ...(p.props ?? {}) };
            return (
              <div
                key={p.id}
                className={`circ-part type-${p.type} ${sel?.kind === 'part' && sel.id === p.id ? 'selected' : ''}`}
                data-part={p.id}
                style={{ left: p.x, top: p.y, transform: `rotate(${p.rotate ?? 0}deg)`, width: g?.w, height: g?.h }}
                onPointerDown={(e) => onPartPointerDown(e, p)}
              >
                {p.type === 'breadboard' ? (
                  <div ref={elementRef(p)}>
                    <BreadboardView />
                  </div>
                ) : (
                  createElement(def.tag, { ref: elementRef(p), className: 'circ-el', ...attrs })
                )}
              </div>
            );
          })}

          {/* Regolazione della luce per i sensori di luce */}
          {parts
            .filter((p) => p.type === 'ldr' && geo[p.id])
            .map((p) => {
              const value = luxShown[p.id] ?? p.props?.lux ?? 500;
              return (
                <label key={`lux-${p.id}`} className="circ-lux" style={{ left: p.x, top: p.y + geo[p.id].h + 4 }} onPointerDown={(e) => e.stopPropagation()}>
                  ☀️ {value} lux
                  <input
                    type="range"
                    min="1"
                    max="1000"
                    value={value}
                    onChange={(e) => {
                      const lux = Number(e.target.value);
                      (live.current[p.id] ??= {}).lux = lux;
                      setLuxShown((s) => ({ ...s, [p.id]: lux }));
                    }}
                    onPointerUp={() => updatePart(p.id, { props: { ...p.props, lux: luxShown[p.id] ?? p.props?.lux } })}
                  />
                </label>
              );
            })}

          <svg className="circ-wires" width={CANVAS_W} height={CANVAS_H}>
            {circuit.wires.map((w) => {
              const pts = wirePoints(w);
              if (!pts) return null;
              const d = pts.map((pt, i) => `${i ? 'L' : 'M'}${pt.x},${pt.y}`).join(' ');
              const selected = sel?.kind === 'wire' && sel.id === w.id;
              return (
                <g key={w.id}>
                  {selected && <path d={d} className="circ-wire-halo" />}
                  <path d={d} className="circ-wire" style={{ stroke: w.color }} />
                  <path
                    d={d}
                    className="circ-wire-hit"
                    onPointerDown={(e) => {
                      if (running || draft) return;
                      e.stopPropagation();
                      wrap.current.focus();
                      setSel({ kind: 'wire', id: w.id });
                    }}
                  />
                  {[pts[0], pts[pts.length - 1]].map((pt, i) => (
                    <circle key={i} cx={pt.x} cy={pt.y} r="2.6" fill={w.color} />
                  ))}
                </g>
              );
            })}

            {draft && draftStart && mouse && (
              <path
                className="circ-wire draft"
                d={[draftStart, ...draft.points, mouse].map((pt, i) => `${i ? 'L' : 'M'}${pt.x},${pt.y}`).join(' ')}
              />
            )}

            {/* Pin cliccabili (solo mentre si monta il circuito) */}
            {!running &&
              parts.map((p) =>
                (geo[p.id]?.pins ?? []).map((pin) => {
                  const pos = pinWorld(p, geo, pin.name);
                  const isDraftStart = draft?.from.part === p.id && draft.from.pin === pin.name;
                  return (
                    <circle
                      key={`${p.id}-${pin.name}`}
                      cx={pos.x}
                      cy={pos.y}
                      r={p.type === 'breadboard' ? 3.2 : 4}
                      className={`circ-pin ${isDraftStart ? 'active' : ''}`}
                      data-pin={`${p.id}:${pin.name}`}
                      onPointerDown={(e) => onPinPointerDown(e, p, pin.name)}
                      onPointerEnter={() => setHover({ x: pos.x, y: pos.y, text: pinLabel(p, pin.name) })}
                      onPointerLeave={() => setHover(null)}
                    />
                  );
                }),
              )}
          </svg>

          {warnings
            .filter((w) => w.part && partById[w.part])
            .map((w, i) => (
              <div key={i} className="circ-badge" style={{ left: partById[w.part].x - 8, top: partById[w.part].y - 8 }} title={w.text}>
                ⚠️
              </div>
            ))}

          {hover && (
            <div className="circ-tip" style={{ left: hover.x + 8, top: hover.y - 26 }}>
              {hover.text}
            </div>
          )}
        </div>
      </div>

      <div className="circ-foot">
        {warnings.length ? (
          warnings.map((w, i) => (
            <div key={i} className="circ-warning">
              ⚠️ {w.text}
            </div>
          ))
        ) : running ? (
          <span>Nessun problema nel circuito.</span>
        ) : draft ? (
          <span>
            Clicca un altro pin per finire il filo · clic sullo sfondo = piega il filo · <b>Esc</b> = annulla
          </span>
        ) : (
          <span>
            Trascina i componenti · clic su un pin per iniziare un filo · <b>R</b> = ruota · <b>Canc</b> = elimina · avvicina un componente
            alla breadboard per infilarlo
          </span>
        )}
      </div>
    </div>
  );
});

export default CircuitView;
