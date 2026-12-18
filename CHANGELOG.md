# Changelog

Le modifiche importanti di ogni versione. Il formato segue [Keep a Changelog](https://keepachangelog.com/it/1.1.0/) e le versioni seguono il [Semantic Versioning](https://semver.org/lang/it/).

## [Non ancora pubblicato]

### Aggiunto
- Repository GitHub con README, guida per i contributori, codice di comportamento e politica di sicurezza.
- Test automatici per il simulatore, la geometria degli schemi e le spiegazioni degli errori.
- GitHub Actions: test e build a ogni modifica, installer per Windows a ogni versione.
- Python e i font delle formule vengono copiati da `node_modules` durante `npm install`, invece di stare nel repository.

## [1.6.0] - 2026-12-18

### Aggiunto
- Cartelle dentro i quaderni: "+ Cartella" crea una cartella con un nome (es. "Esercizio 1") dove mettere più fogli insieme (pagine, mappe, sketch Arduino, schemi).
- Il pulsante ➕ sulla cartella aggiunge un foglio direttamente dentro la cartella.
- Le pagine si spostano in una cartella col pulsante 📁 ("Sposta in…") oppure trascinandole sulla cartella; trascinandole sul nome del quaderno escono dalle cartelle.
- Le cartelle si aprono e si chiudono, si rinominano e mostrano quante pagine contengono. In cima alla pagina si vede in che cartella si trova.

### Cambiato
- Le frecce ↑ ↓ spostano la pagina solo tra le pagine della stessa cartella.
- Eliminando una cartella le sue pagine non vengono cancellate: restano nel quaderno, fuori dalle cartelle.

## [1.5.1] - 2026-12-18

### Aggiunto
- Video "Come installarlo e iniziare un quaderno" nel README, con il player di GitHub.

### Cambiato
- La finestra Informazioni ora descrive solo che cos'è il programma e cosa contiene.

## [1.5.0] - 2026-12-15

Prima versione completa, usata per studiare prima della pubblicazione su GitHub.

### Funzioni
- Quaderni per materia con pagine a righe o a quadretti, salvataggio automatico e copia di sicurezza.
- Formule con MathLive e svolgimenti passo per passo.
- Mappe concettuali con frecce che si dividono in rami.
- Blocchi di codice JavaScript e Python eseguibili offline, con errori spiegati in italiano.
- IDE di Arduino con verifica, caricamento sulla scheda, monitor seriale, esempi e librerie.
- Simulatore di Arduino Uno con breadboard e avvisi sugli errori del circuito.
- Editor di schemi elettrici con fili a squadra automatici.
- Esportazione in PDF, installer e versione portatile per Windows.
