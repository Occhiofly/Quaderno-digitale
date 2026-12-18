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
  <a href="#-video-come-installarlo-e-iniziare-un-quaderno">🎬 Video</a> ·
  <a href="#guida-alluso">Guida all'uso</a> ·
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

### 🎬 Video: come installarlo e iniziare un quaderno

<a href="docs/video/come-installare-e-iniziare.mp4"><img src="docs/video/anteprima.png" width="640" alt="Video: come installare il Quaderno Digitale e creare il primo quaderno"></a>

In un minuto e mezzo: dove scaricarlo, come installarlo e come creare il primo quaderno con una pagina e una formula. Clicca sull'immagine per aprire il video.

### Download

Scarica l'ultima versione dalla pagina [Releases](https://github.com/Occhiofly/Quaderno-digitale/releases/latest), nella sezione **Assets**:

- **Quaderno.Digitale.Setup.….exe**: lo installi sul PC, con l'icona sul desktop. Durante l'installazione scegli **Only for me**.
- **Quaderno.Digitale.….-.Portatile.exe**: lo copi su una chiavetta USB e funziona anche sui PC della scuola, senza installare niente.

Per ora è disponibile solo per Windows. L'eseguibile non è ancora firmato: se Windows mostra "Windows ha protetto il PC", clicca **Ulteriori informazioni → Esegui comunque**.

La guida completa con tutte le scorciatoie è qui sotto, in [Guida all'uso](#guida-alluso).

## Guida all'uso

### Scorciatoie da tastiera

| Tasti | Cosa fa |
|---|---|
| `Ctrl + M` | Inserisce una formula nel testo |
| `Ctrl + Maiusc + E` | Inserisce uno svolgimento passo per passo |
| `/` dentro una formula | Frazione |
| `^` dentro una formula | Esponente (sulla tastiera italiana: `Maiusc + ì`) |
| `_` dentro una formula | Pedice |
| `sqrt`, `pi` dentro una formula | Radice, π |
| `Invio` in uno svolgimento | Copia la riga sotto, così cambi solo quello che hai calcolato |
| `Ctrl + Invio` o `→` alla fine | Esce dalla formula o dallo svolgimento |
| `Ctrl + B / I / U` | Grassetto, corsivo, sottolineato |
| `Ctrl + Z` | Annulla |

**Programmazione:** `Ctrl + Maiusc + C` (o pulsante 💻 Codice) inserisce un blocco di codice; scrivendo ```` ```py ```` (o `js`, `html`, `css`…) e poi spazio a inizio riga si crea un blocco già nel linguaggio giusto. Dentro il blocco: `Tab` = rientro, `Ctrl + Invio` o `Esc` = esci. Il pulsante `</>` scrive codice dentro la frase. Il menu 🧩 Riquadri ha Errore comune, Suggerimento e Definizione.

**Eseguire il codice:** nei blocchi JavaScript e Python c'è **▶ Esegui** (oppure `Maiusc + Invio`): il risultato compare sotto, e se c'è un errore viene spiegato in italiano. Con **⌨ Input** scrivi i dati che il programma chiede con `input()` (Python) o `prompt()` (JavaScript), uno per riga. Il codice gira isolato: non può toccare i file del PC né usare internet, e se non finisce (ciclo infinito) viene fermato dopo 5 secondi (JavaScript) o 10 secondi (Python). Python funziona senza internet; la prima esecuzione richiede circa un secondo.

**Arduino:** in ogni quaderno c'è **+ Arduino**, che apre un IDE di Arduino dentro la pagina. La prima volta premi **⬇ Installa strumenti Arduino**: servono internet e circa 350 MB, una volta sola. Gli strumenti finiscono in `%LOCALAPPDATA%\QuadernoDigitale-Arduino` oppure, nella versione portatile, accanto al programma nella cartella `QuadernoDigitale-Arduino`.
- **✓ Verifica** (`Ctrl + R`) e **→ Carica** (`Ctrl + U`): gli errori vengono sottolineati in rosso nel codice e spiegati in italiano; cliccando una riga dell'Output si salta al punto dell'errore.
- **Scheda e porta:** la scheda collegata con il cavo USB viene riconosciuta da sola. Con i Nano "cloni" scegli **Nano (vecchio bootloader)**.
- **🔍 Monitor seriale** (`Ctrl + Maiusc + M`): velocità in baud, fine riga, scorrimento automatico, ora di arrivo e invio di messaggi alla scheda.
- A sinistra trovi **📂 Esempi** (Blink, Pulsante, Potenziometro, Semaforo, Servo…), **📚 Librerie** (cerca e installa) e **❓ Riferimento** (le funzioni spiegate in italiano, con il pulsante "Inserisci nel codice").

**Simulatore Arduino (senza scheda):** nella pagina Arduino premi **🔌 Simulatore** per aprire il banco di lavoro, con Arduino Uno e la breadboard. Poi premi il pulsante verde **▶** per far girare lo sketch su un Arduino virtuale; il quadrato rosso **■** lo ferma.
- **Componenti** (➕ Componenti): LED, LED RGB, resistenza, display a 7 segmenti, buzzer, servo, pulsante, interruttore, potenziometro e sensore di luce.
- **Montare il circuito** (a simulazione ferma): trascina i componenti; se li avvicini alla breadboard si infilano da soli nei fori. Per un filo clicca un pin e poi un altro; cliccando lo sfondo il filo si piega. `R` ruota, `Canc` elimina, `Esc` annulla il filo.
- **Durante la simulazione** si possono premere i pulsanti, girare il potenziometro e cambiare la luce del sensore. Il Monitor seriale mostra quello che stampa l'Arduino virtuale, e il buzzer suona davvero.
- Il simulatore segnala gli errori del circuito: LED senza resistenza, LED montato al contrario, cortocircuito.
- Gli **esempi** si aprono con il circuito già montato (Blink, Semaforo, Pulsante, Potenziometro, Fotoresistenza, Buzzer, Servo…).
- Il simulatore usa sempre Arduino Uno. I disegni dei componenti e l'emulatore del chip sono librerie open source di Wokwi (@wokwi/elements e avr8js, licenza MIT).

**Stile delle mappe:** la mappa ricorda l'ultimo stile che scegli (colore, forma, testo, freccia) e lo usa per i concetti e le frecce che crei dopo, anche con `Tab`. Senza niente selezionato, i pulsanti della barra ("Stile dei nuovi") scelgono direttamente lo stile dei prossimi. Anche le mappe nuove partono con l'ultimo stile usato.

**Frecce che si dividono:** clicca una freccia e premi **⑂ Dividi**. La freccia passa da un pallino ● e si apre in due rami, con un nuovo concetto già pronto da scrivere. Seleziona il pallino e premi **+ Ramo** (oppure `Tab`) per aggiungere altri rami. Puoi anche trascinare un collegamento da un pallino a un concetto che c'è già.

**Schemi elettrici:** in ogni quaderno c'è **+ Schema**, che apre un editor di schemi disegnati da te.
- A sinistra scegli un **simbolo** (resistenza, LED, pulsante, pila, +5V, GND, blocco Arduino…), poi clicchi sul foglio per posarlo. `R` lo ruota, `M` lo specchia.
- **Fili:** clicca su un pin (o premi `W`) e poi sui punti dove vuoi piegare il filo. Il gomito a squadra si fa da solo (`Spazio` lo gira dall'altra parte), e il filo finisce da solo quando arriva su un pin o su un altro filo. Il **pallino di giunzione** compare da solo dove si incontrano tre fili.
- Selezionando un componente, nella riga sotto la barra cambi **nome e valore** (R1, 10K…). Per il blocco Arduino scegli anche i **pin** su ogni lato (es. `D6, D5`).
- `T` scrive un testo. `Ctrl + Z` annulla, `Ctrl + Y` ripete, `Ctrl + D` duplica, `Canc` elimina. Se sposti un componente, i fili attaccati lo seguono.
- **Stile:** "Tecnico" (come nei libri) oppure "A mano" (quadretti e scrittura a mano).
- In **📂 Esempi** ci sono due schemi pronti, e il **📄 PDF** stampa tutto lo schema su un foglio.

**Nelle mappe:** doppio clic sullo sfondo crea un concetto, `Tab` crea un concetto figlio collegato, `Invio` per scrivere, `Canc` per eliminare. Per collegare due concetti si trascina da uno dei pallini sul bordo.

### Dove sono i miei quaderni?

Si salvano da soli in `%APPDATA%\Quaderno Digitale\quaderni.json`, e ogni 5 minuti viene fatta anche una copia di sicurezza (`quaderni.backup.json`). Il link "Cartella dati" in basso a sinistra apre quella cartella.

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
