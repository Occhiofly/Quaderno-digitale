# Sicurezza

## Versioni supportate

Riceve correzioni di sicurezza solo l'ultima versione pubblicata nelle [Releases](https://github.com/Occhiofly/quaderno-digitale/releases).

## Come segnalare una vulnerabilità

Non aprire una issue pubblica. Usa invece la segnalazione privata di GitHub: scheda **Security → Report a vulnerability** di questo repository.

Indica la versione, i passaggi per riprodurre il problema e cosa potrebbe fare un attaccante. Riceverai una risposta entro 7 giorni.

## Come è protetto il quaderno

- La finestra dell'app gira con `contextIsolation` e `sandbox` di Electron attivi.
- Il codice JavaScript e Python scritto nei quaderni gira in un Web Worker isolato, senza accesso ai file e a internet, e viene fermato dopo 5-10 secondi.
- I link esterni si aprono nel browser, mai dentro l'app.
- I quaderni restano sul computer dell'utente; l'app non invia dati in rete.
