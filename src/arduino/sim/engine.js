// Simula il microcontrollore di Arduino Uno (ATmega328P) eseguendo il programma compilato (.hex).
// Usa avr8js (licenza MIT, di Wokwi). Non dipende dalla pagina: si può provare anche con Node.
import {
  CPU,
  avrInstruction,
  AVRTimer,
  timer0Config,
  timer1Config,
  timer2Config,
  AVRIOPort,
  portBConfig,
  portCConfig,
  portDConfig,
  AVRUSART,
  usart0Config,
  AVRADC,
  adcConfig,
  AVREEPROM,
  EEPROMMemoryBackend,
  eepromConfig,
  AVRClock,
  clockConfig,
  PinState,
} from 'avr8js';

export const FREQ = 16_000_000;
export const PIN_COUNT = 20; // D0–D13 e A0–A5 (A0 = 14)

// Legge un file Intel HEX nella memoria del programma.
export function loadHex(text, target) {
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line[0] !== ':' || line.substr(7, 2) !== '00') continue;
    const count = parseInt(line.substr(1, 2), 16);
    const address = parseInt(line.substr(3, 4), 16);
    for (let i = 0; i < count; i++) target[address + i] = parseInt(line.substr(9 + i * 2, 2), 16);
  }
}

// Pin di Arduino → porta e bit del chip.
const pinMap = (pin) => (pin < 8 ? ['D', pin] : pin < 14 ? ['B', pin - 8] : ['C', pin - 14]);

export class Simulator {
  constructor(hex) {
    const program = new Uint16Array(0x4000);
    loadHex(hex, new Uint8Array(program.buffer));
    this.cpu = new CPU(program);
    this.timers = [timer0Config, timer1Config, timer2Config].map((c) => new AVRTimer(this.cpu, c));
    this.ports = { B: new AVRIOPort(this.cpu, portBConfig), C: new AVRIOPort(this.cpu, portCConfig), D: new AVRIOPort(this.cpu, portDConfig) };
    this.usart = new AVRUSART(this.cpu, usart0Config, FREQ);
    this.adc = new AVRADC(this.cpu, adcConfig);
    this.eeprom = new AVREEPROM(this.cpu, new EEPROMMemoryBackend(1024));
    this.clock = new AVRClock(this.cpu, FREQ, clockConfig);

    this.onSerial = null; // (testo) => void
    this.rxQueue = [];
    this.usart.onByteTransmit = (b) => this.onSerial?.(String.fromCharCode(b));

    // Statistiche dei pin, per capire luminosità (PWM), frequenza (tone) e impulsi (servo).
    this.level = new Array(PIN_COUNT).fill(0);
    this.output = new Array(PIN_COUNT).fill(false);
    this.pullup = new Array(PIN_COUNT).fill(false);
    this.lastChange = new Array(PIN_COUNT).fill(0);
    this.highCycles = new Array(PIN_COUNT).fill(0);
    this.toggles = new Array(PIN_COUNT).fill(0);
    this.pulseCycles = new Array(PIN_COUNT).fill(0);
    this.windowStart = 0;
    this.onPinsChanged = null;

    for (const [name, port] of Object.entries(this.ports)) {
      port.addListener(() => this.readPort(name, port));
    }
  }

  readPort(name, port) {
    for (let pin = 0; pin < PIN_COUNT; pin++) {
      const [p, bit] = pinMap(pin);
      if (p !== name) continue;
      const state = port.pinState(bit);
      const out = state === PinState.High || state === PinState.Low;
      const level = state === PinState.High ? 1 : 0;
      this.output[pin] = out;
      this.pullup[pin] = state === PinState.InputPullUp;
      if (out && level !== this.level[pin]) {
        const now = this.cpu.cycles;
        if (this.level[pin]) {
          this.highCycles[pin] += now - Math.max(this.lastChange[pin], this.windowStart);
          this.pulseCycles[pin] = now - this.lastChange[pin];
        }
        this.toggles[pin]++;
        this.lastChange[pin] = now;
      }
      this.level[pin] = out ? level : 0;
    }
    this.onPinsChanged?.();
  }

  // Valore letto dal programma su un pin di ingresso (digitalRead).
  setInput(pin, value) {
    const [p, bit] = pinMap(pin);
    this.ports[p].setPin(bit, Boolean(value));
  }

  // Tensione su un pin analogico A0–A5 (analogRead), in volt.
  setAnalog(channel, volts) {
    this.adc.channelValues[channel] = volts;
  }

  sendSerial(text) {
    for (const ch of text) this.rxQueue.push(ch.charCodeAt(0) & 0xff);
  }

  // Esegue il programma per "cycles" cicli di clock (16 milioni = 1 secondo di tempo simulato).
  run(cycles) {
    const cpu = this.cpu;
    const end = cpu.cycles + cycles;
    while (cpu.cycles < end) {
      const stop = Math.min(end, cpu.cycles + 4000);
      while (cpu.cycles < stop) {
        avrInstruction(cpu);
        cpu.tick();
      }
      if (this.rxQueue.length && this.usart.writeByte(this.rxQueue[0])) this.rxQueue.shift();
    }
  }

  // Raccoglie le statistiche dall'ultima chiamata: duty (0–1), frequenza in Hz, ultimo impulso in µs.
  takeStats() {
    const now = this.cpu.cycles;
    const span = Math.max(1, now - this.windowStart);
    const stats = [];
    for (let pin = 0; pin < PIN_COUNT; pin++) {
      let high = this.highCycles[pin];
      if (this.output[pin] && this.level[pin]) high += now - Math.max(this.lastChange[pin], this.windowStart);
      stats.push({
        output: this.output[pin],
        pullup: this.pullup[pin],
        level: this.level[pin],
        duty: this.output[pin] ? Math.min(1, high / span) : 0,
        freq: (this.toggles[pin] / 2) * (FREQ / span),
        pulseUs: (this.pulseCycles[pin] / FREQ) * 1e6,
      });
      this.highCycles[pin] = 0;
      this.toggles[pin] = 0;
    }
    this.windowStart = now;
    return stats;
  }

  get seconds() {
    return this.cpu.cycles / FREQ;
  }
}
