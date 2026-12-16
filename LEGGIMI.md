# 📓 Quaderno Digitale 1.0

Un quaderno per fare i compiti con la tastiera invece che con la penna.
Ideato e progettato da **Alessio Marsili**, programmato con l'assistenza dell'intelligenza artificiale Claude (Anthropic).

## Come si installa

Doppio clic su **`Installa Quaderno Digitale.exe`** e segui i passaggi. Alla fine trovi l'icona **Quaderno Digitale** sul desktop e nel menu Start.

## Versione portatile (chiavetta USB)

Copia **`Quaderno Digitale - Portatile (chiavetta USB).exe`** sulla chiavetta e avvialo con un doppio clic: non serve installare niente, quindi funziona anche sui PC della scuola.
I quaderni vengono salvati sulla chiavetta, nella cartella **`Quaderno Digitale - i miei quaderni`** che si trova accanto al programma. All'avvio, prima che la finestra si apra, passano alcuni secondi.

> Windows potrebbe mostrare "Windows ha protetto il PC", perché il programma è nuovo e non è firmato.
> Clicca **Ulteriori informazioni → Esegui comunque**.

## Scorciatoie da tastiera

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

## Dove sono i miei quaderni?

Si salvano da soli in `%APPDATA%\Quaderno Digitale\quaderni.json`, e ogni 5 minuti viene fatta anche una copia di sicurezza (`quaderni.backup.json`). Il link "Cartella dati" in basso a sinistra apre quella cartella.

## Per chi sviluppa

- `npm run dev`: avvia l'app in modalità sviluppo
- `npm run installer`: crea l'installer e la versione portatile in `%LOCALAPPDATA%\quaderno-build` (non usare una cartella sul Desktop: Windows blocca un passaggio della compilazione)
- `npx vite build && npx electron scripts/screenshots.cjs Presentazione/immagini`: rifà le foto delle schermate per la presentazione
- `npx vite build && npx electron scripts/smoke-test.cjs`: prova veloce che JavaScript e Python girino nell'app vera
- Python (Pyodide) è copiato da `node_modules/pyodide` in `public/pyodide/` (`pyodide.mjs`, `pyodide.asm.mjs`, `pyodide.asm.wasm`, `pyodide-lock.json`, `python_stdlib.zip`): ricopiarli se si aggiorna Pyodide.
- L'app per PC viene servita dall'indirizzo interno `app://quaderno/` (`electron/protocol.cjs`) e non più da `file://`, perché Python (WebAssembly) ne ha bisogno.
