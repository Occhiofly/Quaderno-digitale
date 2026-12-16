# Software di terze parti

Il Quaderno Digitale usa queste librerie open source. Le versioni esatte sono in `package-lock.json`.

| Libreria | A cosa serve | Licenza |
|---|---|---|
| [React](https://react.dev) | Interfaccia | MIT |
| [Tiptap](https://tiptap.dev) | Editor di testo delle pagine | MIT |
| [MathLive](https://mathlive.io) | Formule da tastiera | MIT |
| Font KaTeX (inclusi in MathLive) | Caratteri delle formule | MIT |
| [React Flow](https://reactflow.dev) | Mappe concettuali | MIT |
| [CodeMirror](https://codemirror.net) | Editor del codice | MIT |
| [Pyodide](https://pyodide.org) | Python dentro l'app, offline | MPL-2.0 (la libreria standard di Python è sotto licenza PSF) |
| [avr8js](https://github.com/wokwi/avr8js) | Emulatore del chip di Arduino Uno | MIT |
| [@wokwi/elements](https://github.com/wokwi/wokwi-elements) | Disegni dei componenti del simulatore | MIT |
| [html-to-image](https://github.com/bubkoo/html-to-image) | Immagini delle mappe | MIT |
| [Caveat](https://fontsource.org/fonts/caveat) | Carattere "scritto a mano" | OFL-1.1 |
| [Electron](https://www.electronjs.org) | App desktop | MIT |
| [Vite](https://vite.dev), [electron-builder](https://www.electron.build), [Vitest](https://vitest.dev) | Build e test (solo sviluppo) | MIT |

## Scaricato al primo uso

| Programma | A cosa serve | Licenza |
|---|---|---|
| [arduino-cli](https://github.com/arduino/arduino-cli) | Compilare e caricare gli sketch sulla scheda | GPL-3.0 |

arduino-cli non è incluso nell'installer: il quaderno lo scarica dal sito ufficiale di Arduino solo quando l'utente preme "Installa strumenti Arduino".
