// Catalogo dei componenti del simulatore. I disegni sono gli elementi di Wokwi (@wokwi/elements, licenza MIT).

const LED_COLORS = [
  ['red', 'Rosso'],
  ['green', 'Verde'],
  ['yellow', 'Giallo'],
  ['blue', 'Blu'],
  ['orange', 'Arancione'],
  ['white', 'Bianco'],
];

export const PARTS = {
  uno: { tag: 'wokwi-arduino-uno', label: 'Arduino Uno', icon: '♾️', fixed: true },
  breadboard: { label: 'Breadboard', icon: '▦', group: 'Base' },
  led: {
    tag: 'wokwi-led',
    label: 'LED',
    icon: '💡',
    group: 'Uscite',
    props: { color: 'red' },
    options: [{ key: 'color', label: 'Colore', choices: LED_COLORS }],
    pins: { A: 'Anodo (+), gamba lunga', C: 'Catodo (−), gamba corta' },
  },
  rgbled: {
    tag: 'wokwi-rgb-led',
    label: 'LED RGB',
    icon: '🌈',
    group: 'Uscite',
    pins: { R: 'Rosso', G: 'Verde', B: 'Blu', COM: 'Comune (−, catodo)' },
  },
  seg7: {
    tag: 'wokwi-7segment',
    label: 'Display 7 segmenti',
    icon: '8️⃣',
    group: 'Uscite',
    attrs: { digits: '1', pins: 'top' },
  },
  buzzer: { tag: 'wokwi-buzzer', label: 'Buzzer', icon: '🔊', group: 'Uscite', pins: { 1: 'Negativo (−)', 2: 'Positivo (+)' } },
  servo: { tag: 'wokwi-servo', label: 'Servo motore', icon: '⚙️', group: 'Uscite', pins: { GND: 'GND (marrone)', 'V+': '5V (rosso)', PWM: 'Segnale (arancione)' } },
  resistor: {
    tag: 'wokwi-resistor',
    label: 'Resistenza',
    icon: '〰️',
    group: 'Base',
    props: { value: '220' },
    options: [
      {
        key: 'value',
        label: 'Valore',
        choices: [
          ['100', '100 Ω'],
          ['220', '220 Ω'],
          ['330', '330 Ω'],
          ['1000', '1 kΩ'],
          ['4700', '4,7 kΩ'],
          ['10000', '10 kΩ'],
        ],
      },
    ],
  },
  button: {
    tag: 'wokwi-pushbutton',
    label: 'Pulsante',
    icon: '🔘',
    group: 'Ingressi',
    props: { color: 'green' },
    options: [
      {
        key: 'color',
        label: 'Colore',
        choices: [
          ['green', 'Verde'],
          ['red', 'Rosso'],
          ['blue', 'Blu'],
          ['yellow', 'Giallo'],
          ['black', 'Nero'],
        ],
      },
    ],
  },
  switch: { tag: 'wokwi-slide-switch', label: 'Interruttore', icon: '🎚️', group: 'Ingressi', pins: { 2: 'Centrale (comune)' } },
  pot: {
    tag: 'wokwi-potentiometer',
    label: 'Potenziometro',
    icon: '🎛️',
    group: 'Ingressi',
    pins: { GND: 'GND', SIG: 'Segnale (verso A0…A5)', VCC: '5V' },
  },
  ldr: {
    tag: 'wokwi-photoresistor-sensor',
    label: 'Sensore di luce (fotoresistenza)',
    icon: '☀️',
    group: 'Ingressi',
    props: { lux: 500 },
    pins: { AO: 'Uscita analogica (verso A0…A5)', DO: 'Uscita digitale' },
  },
};

export const PART_GROUPS = ['Base', 'Uscite', 'Ingressi'];

// Pin della scheda Arduino Uno: nome del pin → numero usato dal programma (A0 = 14 … A5 = 19).
export function unoPinIndex(name) {
  if (/^\d+$/.test(name)) return Number(name);
  const m = name.match(/^A(\d)(\.2)?$/);
  return m ? 14 + Number(m[1]) : -1;
}
