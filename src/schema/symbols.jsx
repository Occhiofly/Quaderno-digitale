// Simboli degli schemi elettrici. Misure in pixel su una griglia da 10: i pin cadono sempre su un punto della griglia.
// Ogni simbolo: w, h (ingombro), pins [nome, x, y], prefix (per i nomi automatici R1, LED1…), value (valore iniziale),
// draw(st) → disegno SVG (st = colori dello stile), glyph = lettera da scrivere dritta al centro (es. "M").

export const GRID = 10;

// Zig-zag della resistenza (stile americano, come nei libri di scuola).
function zigzag(x0, x1, y, amp = 6, halfWaves = 6) {
  const s = (x1 - x0) / halfWaves;
  let d = '';
  for (let i = 0; i < halfWaves; i++) d += ` L${x0 + s * (i + 0.5)},${y + (i % 2 ? amp : -amp)}`;
  return `${d} L${x1},${y}`;
}

// Freccia di luce (verso l'esterno per LED, verso l'interno per fotoresistenza).
const lightArrow = (x1, y1, x2, y2, key) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 5;
  const p1 = `${x2 - h * Math.cos(a - 0.5)},${y2 - h * Math.sin(a - 0.5)}`;
  const p2 = `${x2 - h * Math.cos(a + 0.5)},${y2 - h * Math.sin(a + 0.5)}`;
  return (
    <g key={key}>
      <path d={`M${x1},${y1} L${x2},${y2}`} strokeWidth="1.5" />
      <path d={`M${x2},${y2} L${p1} L${p2} Z`} fill="currentColor" strokeWidth="1" />
    </g>
  );
};

export const SYMBOLS = {
  resistor: {
    label: 'Resistenza',
    group: 'Componenti',
    w: 60,
    h: 20,
    prefix: 'R',
    value: '220 Ω',
    pins: [
      ['1', 0, 10],
      ['2', 60, 10],
    ],
    draw: () => <path d={`M0,10 H15${zigzag(15, 45, 10)} H60`} />,
  },
  pot: {
    label: 'Potenziometro',
    group: 'Componenti',
    w: 60,
    h: 30,
    prefix: 'RV',
    value: '10 kΩ',
    pins: [
      ['1', 0, 10],
      ['2', 60, 10],
      ['W', 30, 30],
    ],
    draw: () => (
      <>
        <path d={`M0,10 H15${zigzag(15, 45, 10)} H60`} />
        <path d="M30,30 V18" />
        <path d="M26,22 L30,16 L34,22 Z" fill="currentColor" strokeWidth="1" />
      </>
    ),
  },
  ldr: {
    label: 'Fotoresistenza',
    group: 'Componenti',
    w: 60,
    h: 20,
    prefix: 'LDR',
    value: '',
    pins: [
      ['1', 0, 10],
      ['2', 60, 10],
    ],
    draw: () => (
      <>
        <path d={`M0,10 H15${zigzag(15, 45, 10)} H60`} />
        {lightArrow(12, -14, 22, -4, 'a')}
        {lightArrow(22, -18, 32, -8, 'b')}
      </>
    ),
  },
  capacitor: {
    label: 'Condensatore',
    group: 'Componenti',
    w: 40,
    h: 20,
    prefix: 'C',
    value: '100 nF',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => <path d="M0,10 H17 M17,0 V20 M23,0 V20 M23,10 H40" />,
  },
  electrolytic: {
    label: 'Condensatore elettrolitico',
    group: 'Componenti',
    w: 40,
    h: 20,
    prefix: 'C',
    value: '100 µF',
    pins: [
      ['+', 0, 10],
      ['-', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H17 M17,0 V20 M26,0 Q20,10 26,20 M22,10 H40" />
        <path d="M6,1 H12 M9,-2 V4" strokeWidth="1.5" />
      </>
    ),
  },
  led: {
    label: 'LED',
    group: 'Componenti',
    w: 60,
    h: 20,
    prefix: 'LED',
    value: '',
    pins: [
      ['A', 0, 10],
      ['K', 60, 10],
    ],
    draw: (st) => (
      <>
        {st.ledCircle && <circle cx="30" cy="10" r="14" />}
        <path d="M0,10 H22 M38,10 H60" />
        <path d="M22,1 L22,19 L38,10 Z" fill={st.ledFill} />
        <path d="M38,1 V19" />
        {lightArrow(33, -3, 41, -11, 'a')}
        {lightArrow(39, 1, 47, -7, 'b')}
      </>
    ),
  },
  diode: {
    label: 'Diodo',
    group: 'Componenti',
    w: 60,
    h: 20,
    prefix: 'D',
    value: '',
    pins: [
      ['A', 0, 10],
      ['K', 60, 10],
    ],
    draw: (st) => (
      <>
        <path d="M0,10 H22 M38,10 H60" />
        <path d="M22,1 L22,19 L38,10 Z" fill={st.stroke} />
        <path d="M38,1 V19" />
      </>
    ),
  },
  npn: {
    label: 'Transistor NPN',
    group: 'Componenti',
    w: 40,
    h: 40,
    prefix: 'Q',
    value: '',
    pins: [
      ['B', 0, 20],
      ['C', 40, 0],
      ['E', 40, 40],
    ],
    draw: (st) => (
      <>
        <circle cx="24" cy="20" r="17" />
        <path d="M0,20 H16" />
        <path d="M16,9 V31" strokeWidth="3" />
        <path d="M16,15 L34,4 L40,0" />
        <path d="M16,25 L34,36 L40,40" />
        <path d="M27,36 L34,36.5 L31,30 Z" fill={st.stroke} strokeWidth="1" />
      </>
    ),
  },
  button: {
    label: 'Pulsante',
    group: 'Comandi',
    w: 60,
    h: 30,
    prefix: 'PB',
    value: '',
    pins: [
      ['1', 0, 20],
      ['2', 60, 20],
    ],
    draw: (st) => (
      <>
        <path d="M0,20 H20 M40,20 H60" />
        <circle cx="22.5" cy="20" r="2.5" fill={st.background} />
        <circle cx="37.5" cy="20" r="2.5" fill={st.background} />
        <path d="M17,12 H43 M30,12 V4 M24,4 H36" />
      </>
    ),
  },
  switch: {
    label: 'Interruttore',
    group: 'Comandi',
    w: 60,
    h: 30,
    prefix: 'S',
    value: '',
    pins: [
      ['1', 0, 20],
      ['2', 60, 20],
    ],
    draw: (st) => (
      <>
        <path d="M0,20 H19 M41,20 H60" />
        <circle cx="21" cy="20" r="2.2" fill={st.background} />
        <circle cx="39" cy="20" r="2.2" fill={st.background} />
        <path d="M22.5,18.5 L40,8" />
      </>
    ),
  },
  battery: {
    label: 'Pila / batteria',
    group: 'Alimentazione',
    w: 40,
    h: 20,
    prefix: 'B',
    value: '9 V',
    pins: [
      ['+', 0, 10],
      ['-', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H17 M17,0 V20 M23,10 H40" />
        <path d="M23,5 V15" strokeWidth="4" />
        <path d="M6,0 H12 M9,-3 V3" strokeWidth="1.5" />
      </>
    ),
  },
  vcc: {
    label: '+5V (alimentazione)',
    group: 'Alimentazione',
    w: 20,
    h: 20,
    prefix: '',
    value: '+5V',
    pins: [['V', 10, 20]],
    draw: () => <path d="M10,20 V6 M2,6 H18" />,
  },
  gnd: {
    label: 'GND (massa)',
    group: 'Alimentazione',
    w: 20,
    h: 20,
    prefix: '',
    value: '',
    pins: [['G', 10, 0]],
    variants: [
      ['linee', 'Tre linee'],
      ['triangolo', 'Triangolo'],
    ],
    draw: (st, part) =>
      part?.props?.variant === 'triangolo' ? (
        <path d="M10,0 V8 M1,8 H19 L10,19 Z" />
      ) : (
        <path d="M10,0 V8 M1,8 H19 M5,12.5 H15 M8,17 H12" />
      ),
  },
  lamp: {
    label: 'Lampadina',
    group: 'Utilizzatori',
    w: 40,
    h: 20,
    prefix: 'L',
    value: '',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H10 M30,10 H40" />
        <circle cx="20" cy="10" r="10" />
        <path d="M13,3 L27,17 M27,3 L13,17" />
      </>
    ),
  },
  motor: {
    label: 'Motore',
    group: 'Utilizzatori',
    w: 40,
    h: 20,
    prefix: 'M',
    value: '',
    glyph: 'M',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H10 M30,10 H40" />
        <circle cx="20" cy="10" r="10" />
      </>
    ),
  },
  buzzer: {
    label: 'Buzzer',
    group: 'Utilizzatori',
    w: 40,
    h: 30,
    prefix: 'BZ',
    value: '',
    pins: [
      ['+', 0, 20],
      ['-', 40, 20],
    ],
    draw: () => <path d="M0,20 H12 V12 A8,8 0 0 1 28,12 V20 H40 M12,20 H28" />,
  },
  fuse: {
    label: 'Fusibile',
    group: 'Utilizzatori',
    w: 40,
    h: 20,
    prefix: 'F',
    value: '',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => <path d="M0,10 H40 M10,5 H30 V15 H10 Z" />,
  },
  ammeter: {
    label: 'Amperometro',
    group: 'Strumenti',
    w: 40,
    h: 20,
    prefix: '',
    value: '',
    glyph: 'A',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H10 M30,10 H40" />
        <circle cx="20" cy="10" r="10" />
      </>
    ),
  },
  voltmeter: {
    label: 'Voltmetro',
    group: 'Strumenti',
    w: 40,
    h: 20,
    prefix: '',
    value: '',
    glyph: 'V',
    pins: [
      ['1', 0, 10],
      ['2', 40, 10],
    ],
    draw: () => (
      <>
        <path d="M0,10 H10 M30,10 H40" />
        <circle cx="20" cy="10" r="10" />
      </>
    ),
  },
  arduino: {
    label: 'Arduino (blocco)',
    group: 'Schede',
    prefix: 'U',
    value: 'Arduino Uno',
    block: true,
    props: { left: 'D6, D5', right: 'D13, D12', top: '+5V', bottom: 'GND' },
  },
};

export const SYMBOL_GROUPS = ['Componenti', 'Comandi', 'Alimentazione', 'Utilizzatori', 'Strumenti', 'Schede'];

// ---------- Blocco Arduino: misure e pin calcolati dai nomi dei pin scelti ----------
const splitPins = (s) =>
  String(s ?? '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 12);

export function blockLayout(part) {
  const p = { ...SYMBOLS.arduino.props, ...part.props };
  const left = splitPins(p.left);
  const right = splitPins(p.right);
  const top = splitPins(p.top);
  const bottom = splitPins(p.bottom);
  const rows = Math.max(left.length, right.length, 2);
  const cols = Math.max(top.length, bottom.length, 1);
  const w = Math.max(160, (cols + 1) * 60);
  const h = 40 + rows * 40 + 40;
  const pins = [];
  left.forEach((n, i) => pins.push([n, 0, 60 + i * 40, 'left']));
  right.forEach((n, i) => pins.push([n, w, 60 + i * 40, 'right']));
  const xs = (count) => Array.from({ length: count }, (_, i) => Math.round(((w / (count + 1)) * (i + 1)) / GRID) * GRID);
  xs(top.length).forEach((x, i) => pins.push([top[i], x, 0, 'top']));
  xs(bottom.length).forEach((x, i) => pins.push([bottom[i], x, h, 'bottom']));
  return { w, h, pins };
}

// Misure e pin di un componente (prima della rotazione).
export function partShape(part) {
  if (part.type === 'arduino') return blockLayout(part);
  const s = SYMBOLS[part.type];
  return { w: s.w, h: s.h, pins: s.pins };
}

// Ruota/specchia un punto del componente e lo porta sul foglio. rot: 0–3 (quarti di giro in senso orario).
export function toWorld(part, px, py) {
  const { w, h } = partShape(part);
  let x = part.flip ? w - px : px;
  let y = py;
  const r = part.rot ?? 0;
  if (r === 1) [x, y] = [h - y, x];
  else if (r === 2) [x, y] = [w - x, h - y];
  else if (r === 3) [x, y] = [y, w - x];
  return { x: part.x + x, y: part.y + y };
}

export function partBox(part) {
  const { w, h } = partShape(part);
  const r = part.rot ?? 0;
  const [bw, bh] = r % 2 ? [h, w] : [w, h];
  return { x: part.x, y: part.y, w: bw, h: bh };
}

export function partPins(part) {
  return partShape(part).pins.map(([name, px, py]) => ({ name, ...toWorld(part, px, py) }));
}

// Trasformazione SVG equivalente a toWorld.
export function partTransform(part) {
  const { w, h } = partShape(part);
  const r = part.rot ?? 0;
  const base = [`translate(${part.x},${part.y})`];
  if (r === 1) base.push(`translate(${h},0) rotate(90)`);
  else if (r === 2) base.push(`translate(${w},${h}) rotate(180)`);
  else if (r === 3) base.push(`translate(0,${w}) rotate(270)`);
  if (part.flip) base.push(`translate(${w},0) scale(-1,1)`);
  return base.join(' ');
}
