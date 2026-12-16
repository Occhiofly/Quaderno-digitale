// Calcoli sui fili degli schemi: percorsi a squadra, punti di giunzione, spostamenti con i fili "elastici".
import { GRID, partPins } from './symbols.jsx';

export const snap = (v) => Math.round(v / GRID) * GRID;
export const key = (p) => `${p.x},${p.y}`;
const same = (a, b) => a.x === b.x && a.y === b.y;

// Da a a b solo con tratti orizzontali e verticali (gomito automatico).
export function route(a, b, verticalFirst = false) {
  if (a.x === b.x || a.y === b.y) return [b];
  return verticalFirst ? [{ x: a.x, y: b.y }, b] : [{ x: b.x, y: a.y }, b];
}

// Toglie punti doppi e punti in mezzo a un tratto dritto.
export function simplify(points) {
  const out = [];
  for (const p of points) {
    if (out.length && same(out[out.length - 1], p)) continue;
    out.push({ x: p.x, y: p.y });
    while (out.length >= 3) {
      const [a, b, c] = out.slice(-3);
      if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) out.splice(out.length - 2, 1);
      else break;
    }
  }
  return out;
}

// Il punto p sta sul tratto a–b (estremi compresi)?
export function onSegment(p, a, b) {
  if (a.x === b.x) return p.x === a.x && p.y >= Math.min(a.y, b.y) && p.y <= Math.max(a.y, b.y);
  if (a.y === b.y) return p.y === a.y && p.x >= Math.min(a.x, b.x) && p.x <= Math.max(a.x, b.x);
  return false;
}

export function onWire(p, wire) {
  const pts = wire.points;
  for (let i = 0; i < pts.length - 1; i++) if (onSegment(p, pts[i], pts[i + 1])) return true;
  return false;
}

// Pallini di giunzione: dove si incontrano almeno 3 collegamenti (estremi di fili, fili che passano, pin).
export function junctions(content) {
  const count = new Map();
  const add = (p, n) => count.set(key(p), (count.get(key(p)) ?? 0) + n);
  const ends = [];
  for (const w of content.wires) {
    if (w.points.length < 2) continue;
    ends.push([w, w.points[0]], [w, w.points[w.points.length - 1]]);
  }
  for (const [, p] of ends) add(p, 1);
  // un estremo che cade a metà di un altro filo vale come 2 collegamenti in più (il filo che passa)
  for (const [w, p] of ends) {
    for (const o of content.wires) {
      if (o === w) continue;
      const first = o.points[0];
      const last = o.points[o.points.length - 1];
      if (same(p, first) || same(p, last)) continue;
      if (onWire(p, o)) {
        add(p, 2);
        break;
      }
    }
  }
  for (const part of content.parts) for (const pin of partPins(part)) if (count.has(key(pin))) add(pin, 1);
  return [...count.entries()]
    .filter(([, n]) => n >= 3)
    .map(([k]) => {
      const [x, y] = k.split(',').map(Number);
      return { x, y };
    });
}

// Sposta un componente: i fili attaccati ai suoi pin lo seguono restando a squadra.
export function movePart(content, id, dx, dy) {
  if (!dx && !dy) return content;
  const part = content.parts.find((p) => p.id === id);
  if (!part) return content;
  const pins = new Set(partPins(part).map(key));
  const shift = (p) => ({ x: p.x + dx, y: p.y + dy });
  const wires = content.wires.map((w) => {
    const pts = w.points.map((p) => ({ ...p }));
    const n = pts.length;
    const startOn = pins.has(key(pts[0]));
    const endOn = pins.has(key(pts[n - 1]));
    if (!startOn && !endOn) return w;
    if (startOn && endOn) return { ...w, points: pts.map(shift) };
    const idx = startOn ? 0 : n - 1;
    const nb = startOn ? 1 : n - 2;
    const moved = shift(pts[idx]);
    if (n === 2) {
      // filo dritto con un solo capo che si muove: si rifà il gomito
      const fixed = pts[nb];
      const path = simplify([fixed, ...route(fixed, moved, fixed.x === pts[idx].x)]);
      return { ...w, points: startOn ? path.reverse() : path };
    }
    if (pts[nb].x === pts[idx].x) pts[nb].x = moved.x;
    else if (pts[nb].y === pts[idx].y) pts[nb].y = moved.y;
    pts[idx] = moved;
    return { ...w, points: simplify(pts) };
  });
  return { ...content, wires, parts: content.parts.map((p) => (p.id === id ? { ...p, x: p.x + dx, y: p.y + dy } : p)) };
}
