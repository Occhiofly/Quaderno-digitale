// "Fisica" semplificata del circuito: capisce quali pin sono collegati (fili, breadboard, pulsanti, resistenze)
// e da lì decide cosa legge Arduino in ingresso e cosa fanno LED, display, buzzer e servo.
import { unoPinIndex } from './parts.js';
import { HOLE_GROUPS } from './breadboard.js';

class UnionFind {
  constructor() {
    this.parent = new Map();
  }
  find(a) {
    let p = this.parent.get(a);
    if (p === undefined) {
      this.parent.set(a, a);
      return a;
    }
    while (p !== a) {
      const gp = this.parent.get(p);
      this.parent.set(a, gp);
      a = p;
      p = gp;
    }
    return a;
  }
  union(a, b) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  clone() {
    const c = new UnionFind();
    c.parent = new Map(this.parent);
    return c;
  }
}

const key = (part, pin) => `${part}::${pin}`;
const VCC_PINS = ['5V', '3.3V', 'VIN', 'IOREF'];
const GND_PINS = ['GND.1', 'GND.2', 'GND.3'];

/**
 * circuit: { parts, wires }   autoLinks: [[partA, pinA, partB, pinB]] (pin infilati nella breadboard)
 * live: stato interattivo per componente (pulsante premuto, interruttore, manopola, luce)
 * stats: statistiche dei pin dal Simulator (null se fermo)
 */
export function solve(circuit, autoLinks, live, stats) {
  const strong = new UnionFind();
  const uno = circuit.parts.find((p) => p.type === 'uno');
  const unoId = uno?.id ?? 'uno';

  for (const w of circuit.wires) strong.union(key(w.a.part, w.a.pin), key(w.b.part, w.b.pin));
  for (const [pa, a, pb, b] of autoLinks) strong.union(key(pa, a), key(pb, b));
  for (const g of GND_PINS) strong.union(key(unoId, g), key(unoId, GND_PINS[0]));
  strong.union(key(unoId, 'A4.2'), key(unoId, 'A4'));
  strong.union(key(unoId, 'A5.2'), key(unoId, 'A5'));

  for (const p of circuit.parts) {
    const id = p.id;
    if (p.type === 'breadboard') {
      for (const names of Object.values(HOLE_GROUPS)) for (const n of names) strong.union(key(id, n), key(id, names[0]));
    } else if (p.type === 'button') {
      strong.union(key(id, '1.l'), key(id, '1.r'));
      strong.union(key(id, '2.l'), key(id, '2.r'));
      if (live[id]?.pressed) strong.union(key(id, '1.l'), key(id, '2.l'));
    } else if (p.type === 'switch') {
      strong.union(key(id, '2'), key(id, live[id]?.value ? '3' : '1'));
    }
  }

  // Le resistenze collegano i due capi "debolmente": servono per pull-up/pull-down e per i LED.
  const weak = strong.clone();
  for (const p of circuit.parts) if (p.type === 'resistor') weak.union(key(p.id, '1'), key(p.id, '2'));

  // Sorgenti di ogni filo (rete): 5V, GND, pin di uscita di Arduino, tensioni analogiche.
  const info = (uf) => {
    const nets = new Map();
    const get = (k) => {
      const r = uf.find(k);
      if (!nets.has(r)) nets.set(r, { vcc: false, gnd: false, drivers: [], analog: null });
      return nets.get(r);
    };
    for (const v of VCC_PINS) get(key(unoId, v)).vcc = true;
    get(key(unoId, 'GND.1')).gnd = true;
    if (stats) {
      for (let pin = 0; pin < 20; pin++) {
        if (!stats[pin].output) continue;
        const name = pin < 14 ? String(pin) : `A${pin - 14}`;
        get(key(unoId, name)).drivers.push(pin);
      }
    }
    return { nets, get };
  };
  const S = info(strong);
  const W = info(weak);

  const levelOf = (net) => {
    if (net.vcc) return 1;
    if (net.gnd) return 0;
    if (net.drivers.length && stats) return stats[net.drivers[0]].level;
    return null;
  };
  // Frazione di tempo in cui il filo è a 5V / a 0V (tiene conto del PWM).
  const highDuty = (net) => (net.vcc ? 1 : net.gnd ? 0 : net.drivers.length && stats ? stats[net.drivers[0]].duty : 0);
  const lowDuty = (net) => (net.gnd ? 1 : net.vcc ? 0 : net.drivers.length && stats ? 1 - stats[net.drivers[0]].duty : 0);
  const voltOf = (net) => (net.vcc ? 5 : net.gnd ? 0 : net.drivers.length && stats ? 5 * stats[net.drivers[0]].level : null);

  // Tensioni analogiche prodotte da potenziometri e sensori di luce.
  for (const p of circuit.parts) {
    if (p.type === 'pot') {
      const lo = voltOf(W.get(key(p.id, 'GND')));
      const hi = voltOf(W.get(key(p.id, 'VCC')));
      if (lo !== null && hi !== null) {
        const v = lo + ((live[p.id]?.value ?? 512) / 1023) * (hi - lo);
        W.get(key(p.id, 'SIG')).analog = v;
        S.get(key(p.id, 'SIG')).analog = v;
      }
    } else if (p.type === 'ldr') {
      const powered = voltOf(W.get(key(p.id, 'VCC'))) === 5 && voltOf(W.get(key(p.id, 'GND'))) === 0;
      if (powered) {
        // Fotoresistenza in partitore con 10 kΩ: più è buio, più la tensione è alta (come il modulo vero).
        const lux = Math.max(0.1, live[p.id]?.lux ?? p.props?.lux ?? 500);
        const r = 50000 * Math.pow(10 / lux, 0.7);
        const v = (5 * r) / (r + 10000);
        W.get(key(p.id, 'AO')).analog = v;
        S.get(key(p.id, 'AO')).analog = v;
        const dark = v > 2.5;
        const doNet = S.get(key(p.id, 'DO'));
        if (dark) doNet.vcc = true;
        else doNet.gnd = true;
      }
    }
  }

  // ---------- Ingressi di Arduino ----------
  const inputs = [];
  const analog = [0, 0, 0, 0, 0, 0];
  for (let pin = 0; pin < 20; pin++) {
    const name = pin < 14 ? String(pin) : `A${pin - 14}`;
    const s = S.get(key(unoId, name));
    const w = W.get(key(unoId, name));
    const pullup = stats ? stats[pin].pullup : false;
    let value;
    const strongOthers = { ...s, drivers: s.drivers.filter((d) => d !== pin) };
    const weakOthers = { ...w, drivers: w.drivers.filter((d) => d !== pin) };
    const sl = levelOf(strongOthers);
    const wl = levelOf(weakOthers);
    if (sl !== null) value = sl;
    else if (s.analog !== null) value = s.analog > 2.5 ? 1 : 0;
    else if (wl !== null) value = wl;
    else value = pullup ? 1 : 0;
    inputs.push(value);
    if (pin >= 14) {
      const a = w.analog ?? s.analog;
      analog[pin - 14] = a !== null ? a : value * 5;
    }
  }

  // ---------- Uscite: LED, display, buzzer, servo ----------
  const outputs = {};
  const warnings = [];
  const pinNet = (uf, M, part, pin) => M.get(key(part, pin));

  for (const p of circuit.parts) {
    const id = p.id;
    if (p.type === 'uno') {
      outputs[id] = { led13: stats ? stats[13].output && stats[13].duty > 0.05 : false, power: true };
    } else if (p.type === 'led') {
      const a = pinNet(weak, W, id, 'A');
      const c = pinNet(weak, W, id, 'C');
      const brightness = highDuty(a) * lowDuty(c);
      const sa = pinNet(strong, S, id, 'A');
      const sc = pinNet(strong, S, id, 'C');
      if (brightness > 0 && (sa.vcc || sa.drivers.length) && (sc.gnd || sc.drivers.length) && highDuty(sa) * lowDuty(sc) > 0) {
        warnings.push({ part: id, text: 'LED senza resistenza: nella realtà si brucerebbe! Aggiungi una resistenza da 220 Ω.' });
      }
      const reversed = highDuty(c) * lowDuty(a) > 0;
      if (reversed && brightness === 0) warnings.push({ part: id, text: 'LED montato al contrario: la gamba lunga (anodo, +) va verso il pin, la corta (catodo, −) verso GND.' });
      outputs[id] = { brightness };
    } else if (p.type === 'rgbled') {
      const com = pinNet(weak, W, id, 'COM');
      outputs[id] = {
        r: highDuty(pinNet(weak, W, id, 'R')) * lowDuty(com),
        g: highDuty(pinNet(weak, W, id, 'G')) * lowDuty(com),
        b: highDuty(pinNet(weak, W, id, 'B')) * lowDuty(com),
      };
    } else if (p.type === 'seg7') {
      // Catodo comune: un segmento si accende se il suo pin è a 5V e il comune a GND.
      const coms = ['COM.1', 'COM.2', 'COM', 'DIG1'].map((n) => pinNet(weak, W, id, n));
      const comLow = Math.max(...coms.map(lowDuty));
      outputs[id] = { values: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'DP'].map((seg) => (highDuty(pinNet(weak, W, id, seg)) * comLow > 0.3 ? 1 : 0)) };
    } else if (p.type === 'buzzer') {
      const plus = pinNet(weak, W, id, '2');
      const minus = pinNet(weak, W, id, '1');
      let freq = 0;
      if (stats && lowDuty(minus) > 0.9 && plus.drivers.length) freq = stats[plus.drivers[0]].freq;
      if (stats && highDuty(plus) > 0.9 && minus.drivers.length) freq = stats[minus.drivers[0]].freq;
      outputs[id] = { freq: freq > 30 && freq < 20000 ? freq : 0 };
    } else if (p.type === 'servo') {
      const sig = pinNet(weak, W, id, 'PWM');
      const powered = voltOf(pinNet(weak, W, id, 'V+')) === 5 && voltOf(pinNet(weak, W, id, 'GND')) === 0;
      let angle = null;
      if (powered && stats && sig.drivers.length) {
        const us = stats[sig.drivers[0]].pulseUs;
        if (us > 400 && us < 2700) angle = Math.max(0, Math.min(180, ((us - 544) / (2400 - 544)) * 180));
      }
      outputs[id] = { angle };
    } else if (p.type === 'ldr') {
      const powered = voltOf(pinNet(weak, W, id, 'VCC')) === 5 && voltOf(pinNet(weak, W, id, 'GND')) === 0;
      const dark = pinNet(strong, S, id, 'DO').vcc;
      outputs[id] = { power: powered, doLed: powered && !dark };
    }
  }

  // Cortocircuiti: lo stesso filo collegato sia a 5V sia a GND.
  if (stats) {
    for (const net of S.nets.values()) {
      const levels = new Set();
      if (net.vcc) levels.add(1);
      if (net.gnd) levels.add(0);
      for (const d of net.drivers) levels.add(stats[d].level);
      if (levels.size > 1) {
        warnings.push({ part: null, text: 'Cortocircuito! Un filo collega direttamente 5V (o un pin acceso) con GND (o un pin spento).' });
        break;
      }
    }
  }

  return { inputs, analog, outputs, warnings };
}

// Nomi "leggibili" di un pin di Arduino Uno, per i messaggi.
export const unoPinLabel = (name) => (unoPinIndex(name) >= 0 ? `pin ${name}` : name);
