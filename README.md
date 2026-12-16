<p align="center">
  <img src="build/icon.png" width="80" alt="">
</p>

<h1 align="center">Quaderno Digitale</h1>

<p align="center">
  <b>Il quaderno di scuola che si usa con la tastiera.</b><br>
  Appunti, formule, svolgimenti passo per passo, mappe concettuali, codice, Arduino e schemi elettrici in un'unica app.
</p>

<p align="center">
  <a href="https://github.com/Occhiofly/Quaderno-digitale/actions/workflows/ci.yml"><img src="https://github.com/Occhiofly/Quaderno-digitale/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
</p>

<p align="center">
  <a href="#perché-esiste">Perché esiste</a> ·
  <a href="#cosa-sa-fare">Cosa sa fare</a> ·
  <a href="#installazione">Installazione</a> ·
  <a href="#per-chi-sviluppa">Per chi sviluppa</a> ·
  <a href="#english">English</a>
</p>

![Una pagina di matematica con formule e uno svolgimento passo per passo](docs/immagini/01-pagina-matematica.png)

## Perché esiste

Alle superiori si scrive tantissimo, e dopo ore di appunti la mano fa male. Sulla tastiera si scrive senza fatica, ma i programmi di videoscrittura non sanno fare quello che serve a scuola: frazioni e potenze, espressioni risolte riga per riga, mappe con le frecce, schemi dei circuiti.

Il Quaderno Digitale è nato così, da uno studente per i suoi compiti. È pensato anche per chi ha una **disgrafia** o un altro **DSA** e usa il computer come strumento compensativo.

## Cosa sa fare

| | |
|---|---|
| 📚 **Quaderni per materia** | Un quaderno per ogni materia, con il suo colore; pagine a righe o a quadretti. |
| ➗ **Formule** | `Ctrl + M` e scrivi: `/` fa la frazione, `^` l'esponente, `sqrt` la radice. |
| 🧮 **Svolgimenti** | Espressioni ed equazioni passo per passo: `Invio` copia la riga sotto e cambi solo quello che hai calcolato. |
| 🗺️ **Mappe concettuali** | Concetti e frecce colorate; una freccia si può dividere in più rami. |
| 💻 **Codice eseguibile** | Blocchi JavaScript e Python che girano offline, con gli errori spiegati in italiano. |
| ♾️ **Arduino** | Scrivi lo sketch, verificalo e caricalo sulla scheda; monitor seriale ed esempi in italiano. |
| 🔌 **Simulatore** | Arduino Uno e breadboard virtuali: LED, pulsanti, potenziometri, servo, buzzer. Ti avvisa se un LED non ha la resistenza. |
| ⚡ **Schemi elettrici** | Simboli pronti, fili che si piegano da soli a squadra, stile tecnico o "a mano". |
| 💾 **Sempre salvato** | Salvataggio automatico, copia di sicurezza ogni 5 minuti, versione portatile per chiavetta USB, esportazione in PDF. |

<table>
  <tr>
    <td><img src="docs/immagini/02-svolgimento.png" alt="Svolgimento passo per passo"></td>
    <td><img src="docs/immagini/05-mappa.png" alt="Mappa concettuale"></td>
  </tr>
  <tr>
    <td><img src="docs/immagini/04-elettronica.png" alt="Pagina di elettronica con la legge di Ohm"></td>
    <td><img src="docs/immagini/03-riassunto-approfondimento.png" alt="Riassunto e approfondimento"></td>
  </tr>
</table>

## Installazione

Scarica l'ultima versione dalla pagina [Releases](https://github.com/Occhiofly/Quaderno-digitale/releases):

- **Installa Quaderno Digitale.exe**: lo installi sul PC, con l'icona sul desktop.
- **Quaderno Digitale - Portatile.exe**: lo copi su una chiavetta USB e funziona anche sui PC della scuola, senza installare niente.

Per ora è disponibile solo per Windows. L'eseguibile non è ancora firmato: se Windows mostra "Windows ha protetto il PC", clicca **Ulteriori informazioni → Esegui comunque**.

La guida completa con tutte le scorciatoie da tastiera è nel [LEGGIMI](LEGGIMI.md).

## Privacy

Il quaderno funziona senza internet e senza account. I quaderni restano sul tuo PC (o sulla chiavetta) in un file JSON. Internet serve solo una volta, se vuoi installare gli strumenti per caricare il codice su una scheda Arduino vera.

## Per chi sviluppa

Serve [Node.js](https://nodejs.org) 22 o più recente.

```sh
npm install        # installa le dipendenze e copia Python e i font in public/
npm run dev        # avvia l'app in modalità sviluppo
npm test           # test automatici
npm run build      # build dell'interfaccia in dist/
npm run installer  # installer e versione portatile per Windows
```

| Cartella | Cosa contiene |
|---|---|
| `src/components/` | Interfaccia: barra laterale, pagine, barra degli strumenti, editor delle mappe, IDE di Arduino |
| `src/editor/` | Estensioni dell'editor di testo: formule, svolgimenti, blocchi di codice, riquadri |
| `src/runner/` | Esecuzione isolata di JavaScript e Python (Pyodide) in un Web Worker |
| `src/arduino/sim/` | Simulatore: emulatore del chip (avr8js), breadboard, componenti e "fisica" del circuito |
| `src/schema/` | Editor degli schemi elettrici: simboli e geometria dei fili |
| `electron/` | App desktop: finestra, salvataggio su disco, PDF, arduino-cli |
| `tests/` | Test automatici (Vitest) |

Le idee e le segnalazioni sono benvenute: leggi [CONTRIBUTING](CONTRIBUTING.md).

## Come è stato costruito

Il Quaderno Digitale è stato ideato e progettato da **Alessio Marsili**, che ne ha deciso le funzioni e lo ha provato ogni giorno per studiare. Il codice è stato scritto con l'assistenza dell'intelligenza artificiale Claude (Anthropic). Alcune idee sono arrivate dai professori di Alessio.

## Licenza

Il Quaderno Digitale è software libero, distribuito con licenza [GNU GPL 3.0](LICENSE): puoi usarlo, studiarlo, modificarlo e ridistribuirlo, a patto che anche le versioni modificate restino libere con la stessa licenza.

Le librerie usate e le loro licenze sono elencate in [THIRD_PARTY.md](THIRD_PARTY.md).

---

## English

**Quaderno Digitale** ("Digital Notebook") is a desktop app for high-school students who take notes and do homework with the keyboard instead of a pen, including students with dysgraphia or other learning differences.

It combines, in one offline app: notebooks per subject, a math formula editor with step-by-step derivations, concept maps, runnable JavaScript and Python, an Arduino IDE that uploads to real boards, an Arduino Uno + breadboard simulator, and a circuit schematic editor. Everything is saved locally; there are no accounts and no tracking. Licensed under the [GNU GPL 3.0](LICENSE).

The interface is currently in Italian and the app runs on Windows. Contributions, especially translations and macOS/Linux builds, are welcome.
