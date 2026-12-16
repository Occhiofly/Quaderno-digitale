# Contribuire al Quaderno Digitale

Grazie per voler dare una mano! Il quaderno è usato da studenti per fare i compiti: ogni modifica deve renderlo più semplice, mai più complicato.

## Segnalare un problema o proporre un'idea

Apri una [issue](https://github.com/Occhiofly/quaderno-digitale/issues/new/choose) e scegli il modulo giusto. Racconta in quale materia o in quale momento ti è successo: aiuta tantissimo.

Non allegare quaderni con dati personali tuoi o di compagni.

## Modificare il codice

1. Fai un fork del repository e crea un branch con un nome chiaro (`fix-frazioni`, `mappa-colori`).
2. `npm install`, poi `npm run dev` per provare l'app.
3. Prima di aprire la pull request controlla che passino `npm test` e `npm run build`.
4. Per le parti di logica (simulatore, geometria degli schemi, svolgimenti) aggiungi un test in `tests/`.
5. Apri la pull request e compila il modulo.

## Regole di stile

- Testi dell'interfaccia e messaggi di errore in italiano semplice, adatto a uno studente delle superiori.
- Commenti nel codice in italiano, come nel resto del progetto.
- Nessuna funzione che invia dati in rete senza che l'utente lo chieda: il quaderno deve funzionare offline.
- Ogni dipendenza nuova va aggiunta anche in [THIRD_PARTY.md](THIRD_PARTY.md) con la sua licenza.

## Comportamento

Chi partecipa al progetto segue il [Codice di comportamento](CODE_OF_CONDUCT.md).
