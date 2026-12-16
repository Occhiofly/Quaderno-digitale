import { describe, expect, it } from 'vitest';
import { solve } from '../src/arduino/sim/solver.js';

// Statistiche dei 20 pin come le darebbe il Simulator: tutti ingressi, livello basso.
function pinStats(overrides = {}) {
  return Array.from({ length: 20 }, (_, pin) => ({
    output: false,
    level: 0,
    duty: 0,
    pullup: false,
    freq: 0,
    pulseUs: 0,
    ...overrides[pin],
  }));
}

const wire = (a, ap, b, bp) => ({ id: `${a}.${ap}-${b}.${bp}`, a: { part: a, pin: ap }, b: { part: b, pin: bp }, points: [] });
const UNO = { id: 'uno', type: 'uno' };
const PIN13_HIGH = { 13: { output: true, level: 1, duty: 1 } };

describe('solver del simulatore', () => {
  it('accende un LED con resistenza collegato al pin 13 acceso', () => {
    const circuit = {
      parts: [UNO, { id: 'led1', type: 'led' }, { id: 'r1', type: 'resistor' }],
      wires: [wire('uno', '13', 'r1', '1'), wire('r1', '2', 'led1', 'A'), wire('led1', 'C', 'uno', 'GND.1')],
    };
    const { outputs, warnings } = solve(circuit, [], {}, pinStats(PIN13_HIGH));
    expect(outputs.led1.brightness).toBe(1);
    expect(warnings).toEqual([]);
  });

  it('avvisa quando il LED non ha la resistenza', () => {
    const circuit = {
      parts: [UNO, { id: 'led1', type: 'led' }],
      wires: [wire('uno', '13', 'led1', 'A'), wire('led1', 'C', 'uno', 'GND.1')],
    };
    const { warnings } = solve(circuit, [], {}, pinStats(PIN13_HIGH));
    expect(warnings.map((w) => w.part)).toContain('led1');
    expect(warnings[0].text).toMatch(/senza resistenza/);
  });

  it('avvisa quando il LED è montato al contrario', () => {
    const circuit = {
      parts: [UNO, { id: 'led1', type: 'led' }, { id: 'r1', type: 'resistor' }],
      wires: [wire('uno', '13', 'r1', '1'), wire('r1', '2', 'led1', 'C'), wire('led1', 'A', 'uno', 'GND.1')],
    };
    const { outputs, warnings } = solve(circuit, [], {}, pinStats(PIN13_HIGH));
    expect(outputs.led1.brightness).toBe(0);
    expect(warnings.some((w) => /al contrario/.test(w.text))).toBe(true);
  });

  it('segnala un cortocircuito tra 5V e GND', () => {
    const circuit = { parts: [UNO], wires: [wire('uno', '5V', 'uno', 'GND.1')] };
    const { warnings } = solve(circuit, [], {}, pinStats());
    expect(warnings.some((w) => /Cortocircuito/.test(w.text))).toBe(true);
  });

  it('legge un pulsante con INPUT_PULLUP: 1 a riposo, 0 quando è premuto', () => {
    const circuit = {
      parts: [UNO, { id: 'btn', type: 'button' }],
      wires: [wire('uno', '2', 'btn', '1.l'), wire('btn', '2.l', 'uno', 'GND.1')],
    };
    const stats = pinStats({ 2: { pullup: true } });
    expect(solve(circuit, [], {}, stats).inputs[2]).toBe(1);
    expect(solve(circuit, [], { btn: { pressed: true } }, stats).inputs[2]).toBe(0);
  });

  it('calcola la tensione di un potenziometro su A0', () => {
    const circuit = {
      parts: [UNO, { id: 'pot', type: 'pot' }],
      wires: [wire('pot', 'VCC', 'uno', '5V'), wire('pot', 'GND', 'uno', 'GND.1'), wire('pot', 'SIG', 'uno', 'A0')],
    };
    const { analog } = solve(circuit, [], { pot: { value: 1023 } }, pinStats());
    expect(analog[0]).toBeCloseTo(5);
  });

  it('funziona anche a simulazione ferma (senza statistiche dei pin)', () => {
    const circuit = { parts: [UNO, { id: 'led1', type: 'led' }], wires: [] };
    const { outputs } = solve(circuit, [], {}, null);
    expect(outputs.led1.brightness).toBe(0);
  });
});
