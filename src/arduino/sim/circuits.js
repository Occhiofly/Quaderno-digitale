// Circuiti già montati per gli esempi del simulatore.
// I componenti sulla breadboard sono descritti come "il pin X nel foro Y": la posizione esatta si calcola all'apertura.

const UNO = { id: 'uno', type: 'uno', x: 60, y: 250, rotate: 0 };
const UNO_TOP = { ...UNO, y: 30 };
const BB = { id: 'bb', type: 'breadboard', x: 40, y: 20, rotate: 0 };

const wire = (a, ap, b, bp, color) => ({ id: `w-${a}-${ap}-${b}-${bp}`, a: { part: a, pin: ap }, b: { part: b, pin: bp }, points: [], color });
const BLACK = '#1f2937';
const RED = '#dc2626';

// LED infilato nella breadboard (catodo in colonna col, anodo in col+1) con la resistenza che attraversa il canale.
function ledOnBoard(id, col, color, arduinoPin, wireColor) {
  return {
    parts: [
      { id, type: 'led', rotate: 0, props: { color }, at: { bb: 'bb', hole: `a${col}`, pin: 'C' } },
      { id: `r-${id}`, type: 'resistor', rotate: 90, props: { value: '220' }, at: { bb: 'bb', hole: `d${col + 1}`, pin: '1' } },
    ],
    wires: [wire('uno', String(arduinoPin), 'bb', `j${col + 1}`, wireColor), wire('bb', `e${col}`, 'bb', `bn${col}`, BLACK)],
  };
}

function withBoard(...pieces) {
  return {
    parts: [UNO, BB, ...pieces.flatMap((p) => p.parts)],
    wires: [wire('uno', 'GND.1', 'bb', 'bn2', BLACK), ...pieces.flatMap((p) => p.wires)],
  };
}

export const EMPTY_CIRCUIT = { parts: [UNO, BB], wires: [] };
export const ONLY_UNO = { parts: [UNO_TOP], wires: [] };

export const CIRCUITS = {
  blink: withBoard(ledOnBoard('led1', 10, 'red', 13, '#16a34a')),
  fade: withBoard(ledOnBoard('led1', 10, 'yellow', 9, '#ea580c')),
  semaforo: withBoard(
    ledOnBoard('verde', 8, 'green', 10, '#16a34a'),
    ledOnBoard('giallo', 14, 'yellow', 11, '#ca8a04'),
    ledOnBoard('rosso', 20, 'red', 12, RED),
  ),
  pulsante: {
    parts: [
      UNO,
      BB,
      // Il pulsante scavalca il canale centrale: premendolo collega la colonna 20 di sopra con quella di sotto.
      { id: 'btn', type: 'button', rotate: 0, props: { color: 'green' }, at: { bb: 'bb', hole: 'e20', pin: '1.l' } },
    ],
    wires: [wire('uno', '2', 'bb', 'a20', '#2563eb'), wire('bb', 'j20', 'bb', 'bn20', BLACK), wire('uno', 'GND.1', 'bb', 'bn2', BLACK)],
  },
  // 5V, GND e A0–A5 sono sul bordo in basso della scheda: questi componenti stanno sotto, così i fili non la attraversano.
  potenziometro: {
    parts: [UNO_TOP, { id: 'pot', type: 'pot', x: 200, y: 300, rotate: 0 }],
    wires: [wire('pot', 'GND', 'uno', 'GND.2', BLACK), wire('pot', 'VCC', 'uno', '5V', RED), wire('pot', 'SIG', 'uno', 'A0', '#16a34a')],
  },
  luce: {
    parts: [UNO_TOP, { id: 'ldr', type: 'ldr', x: 60, y: 310, rotate: 0, props: { lux: 500 } }],
    wires: [wire('ldr', 'VCC', 'uno', '5V', RED), wire('ldr', 'GND', 'uno', 'GND.2', BLACK), wire('ldr', 'AO', 'uno', 'A0', '#16a34a')],
  },
  buzzer: {
    parts: [UNO, { id: 'bz', type: 'buzzer', x: 150, y: 90, rotate: 0 }],
    wires: [wire('bz', '2', 'uno', '8', '#ea580c'), wire('bz', '1', 'uno', 'GND.1', BLACK)],
  },
  servo: {
    parts: [UNO_TOP, { id: 'servo', type: 'servo', x: 120, y: 300, rotate: 0 }],
    wires: [wire('servo', 'GND', 'uno', 'GND.2', BLACK), wire('servo', 'V+', 'uno', '5V', RED), wire('servo', 'PWM', 'uno', '9', '#ea580c')],
  },
  soloUno: ONLY_UNO,
};
