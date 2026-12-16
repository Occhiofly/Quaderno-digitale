// Schemi di esempio (coordinate sulla griglia da 10). I pallini di giunzione si calcolano da soli.
const part = (id, type, x, y, extra = {}) => ({ id, type, x, y, rot: 0, flip: false, name: '', value: '', props: {}, ...extra });
const wire = (id, ...pts) => ({ id, points: pts.map(([x, y]) => ({ x, y })) });

const dueLed = {
  style: 'tecnico',
  parts: [
    part('u1', 'arduino', 420, 220, { name: 'U1', value: 'Arduino Uno', props: { left: 'D6, D5', right: 'D13, D12', top: '+5V', bottom: 'GND' } }),
    part('vcc', 'vcc', 490, 60, { value: '+5V' }),
    part('pb1', 'button', 70, 150, { rot: 3, name: 'PB1' }),
    part('pb2', 'button', 190, 150, { rot: 3, name: 'PB2' }),
    part('r1', 'resistor', 80, 340, { rot: 1, name: 'R1', value: '10K' }),
    part('r2', 'resistor', 200, 340, { rot: 1, name: 'R2', value: '10K' }),
    part('r3', 'resistor', 630, 270, { name: 'R3', value: '500 ohm' }),
    part('led1', 'led', 710, 270, { name: 'LED1' }),
    part('r4', 'resistor', 630, 310, { name: 'R4', value: '500 ohm', labelSide: 'b' }),
    part('led2', 'led', 710, 310, { name: 'LED2', labelSide: 'b' }),
    part('gnd1', 'gnd', 490, 480, { props: { variant: 'triangolo' } }),
    part('gnd2', 'gnd', 830, 340, { props: { variant: 'triangolo' } }),
  ],
  wires: [
    wire('w1', [500, 80], [500, 220]),
    wire('w2', [90, 150], [90, 110], [500, 110]),
    wire('w3', [210, 110], [210, 150]),
    wire('w4', [90, 210], [90, 340]),
    wire('w5', [90, 320], [420, 320]),
    wire('w6', [210, 210], [210, 340]),
    wire('w7', [210, 280], [420, 280]),
    wire('w8', [90, 400], [90, 460], [500, 460]),
    wire('w9', [210, 400], [210, 460]),
    wire('w10', [500, 380], [500, 480]),
    wire('w11', [580, 280], [630, 280]),
    wire('w12', [690, 280], [710, 280]),
    wire('w13', [770, 280], [840, 280], [840, 340]),
    wire('w14', [580, 320], [630, 320]),
    wire('w15', [690, 320], [710, 320]),
    wire('w16', [770, 320], [840, 320]),
  ],
  texts: [],
};

const pullup = {
  style: 'mano',
  parts: [
    part('u1', 'arduino', 400, 380, { value: 'Arduino UNO R3', props: { left: 'D8', right: 'D2', top: '', bottom: 'GND' } }),
    part('r1', 'resistor', 190, 170, { value: '330 Ω' }),
    part('led', 'led', 250, 170, { name: 'LED' }),
    part('gnd1', 'gnd', 340, 230, { value: 'GND' }),
    part('pb', 'button', 640, 420, { name: 'Pulsante' }),
    part('gnd2', 'gnd', 730, 520, { value: 'GND' }),
    part('gnd3', 'gnd', 470, 600, { value: 'GND' }),
  ],
  wires: [
    wire('w1', [400, 440], [110, 440], [110, 180], [190, 180]),
    wire('w2', [310, 180], [350, 180], [350, 230]),
    wire('w3', [560, 440], [640, 440]),
    wire('w4', [700, 440], [740, 440], [740, 520]),
    wire('w5', [480, 540], [480, 600]),
  ],
  texts: [{ id: 't1', x: 640, y: 350, text: '(INPUT_PULLUP)', size: 1 }],
};

export const SCHEMA_EXAMPLES = [
  { name: 'Due pulsanti e due LED (pull-down)', content: dueLed },
  { name: 'Pulsante con INPUT_PULLUP e LED', content: pullup },
];
