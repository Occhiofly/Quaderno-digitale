// Riferimento rapido alle funzioni di Arduino più usate a scuola.

export const REFERENCE = [
  {
    group: 'Struttura',
    items: [
      { name: 'setup()', syntax: 'void setup() { … }', desc: 'Viene eseguita una volta sola, quando la scheda si accende o si resetta. Qui si impostano i pin e il monitor seriale.' },
      { name: 'loop()', syntax: 'void loop() { … }', desc: 'Viene ripetuta all’infinito, dopo setup(). Qui va il “programma vero”.' },
    ],
  },
  {
    group: 'Pin digitali',
    items: [
      { name: 'pinMode()', syntax: 'pinMode(pin, OUTPUT);', desc: 'Dice se un pin è un’uscita (OUTPUT), un ingresso (INPUT) o un ingresso con resistenza interna (INPUT_PULLUP).', insert: 'pinMode(13, OUTPUT);' },
      { name: 'digitalWrite()', syntax: 'digitalWrite(pin, HIGH);', desc: 'Mette un pin di uscita a 5 V (HIGH) o a 0 V (LOW).', insert: 'digitalWrite(13, HIGH);' },
      { name: 'digitalRead()', syntax: 'int stato = digitalRead(pin);', desc: 'Legge un pin di ingresso: restituisce HIGH oppure LOW.', insert: 'int stato = digitalRead(2);' },
    ],
  },
  {
    group: 'Pin analogici',
    items: [
      { name: 'analogRead()', syntax: 'int valore = analogRead(A0);', desc: 'Legge una tensione da 0 a 5 V sui pin A0–A5 e la trasforma in un numero da 0 a 1023.', insert: 'int valore = analogRead(A0);' },
      { name: 'analogWrite()', syntax: 'analogWrite(pin, valore);', desc: 'Uscita PWM (pin con ~): valore da 0 (spento) a 255 (massimo). Serve per la luminosità dei LED o la velocità dei motori.', insert: 'analogWrite(9, 128);' },
      { name: 'map()', syntax: 'map(valore, daMin, daMax, aMin, aMax)', desc: 'Converte un numero da un intervallo a un altro, es. da 0–1023 a 0–255.', insert: 'int pwm = map(valore, 0, 1023, 0, 255);' },
    ],
  },
  {
    group: 'Tempo',
    items: [
      { name: 'delay()', syntax: 'delay(millisecondi);', desc: 'Ferma il programma per i millisecondi indicati (1000 = 1 secondo). Durante l’attesa Arduino non fa nient’altro.', insert: 'delay(1000);' },
      { name: 'millis()', syntax: 'unsigned long t = millis();', desc: 'Millisecondi passati dall’accensione. Serve per misurare il tempo senza bloccare il programma.', insert: 'unsigned long t = millis();' },
    ],
  },
  {
    group: 'Monitor seriale',
    items: [
      { name: 'Serial.begin()', syntax: 'Serial.begin(9600);', desc: 'Avvia la comunicazione con il computer. Il numero (baud) deve essere uguale a quello scelto nel Monitor seriale.', insert: 'Serial.begin(9600);' },
      { name: 'Serial.println()', syntax: 'Serial.println(valore);', desc: 'Scrive un testo o un numero sul Monitor seriale e va a capo. Serial.print() non va a capo.', insert: 'Serial.println("Ciao!");' },
      { name: 'Serial.available()', syntax: 'if (Serial.available() > 0) { … }', desc: 'Quanti caratteri sono arrivati dal computer e aspettano di essere letti.', insert: 'if (Serial.available() > 0) {\n  char c = Serial.read();\n}' },
      { name: 'Serial.read()', syntax: 'char c = Serial.read();', desc: 'Legge un carattere arrivato dal Monitor seriale.' },
    ],
  },
  {
    group: 'Suono',
    items: [
      { name: 'tone()', syntax: 'tone(pin, frequenza, durata);', desc: 'Suona una nota su un buzzer: frequenza in Hz (es. 440 = La), durata in millisecondi.', insert: 'tone(8, 440, 500);' },
      { name: 'noTone()', syntax: 'noTone(pin);', desc: 'Ferma il suono.' },
    ],
  },
  {
    group: 'Tipi di dato',
    items: [
      { name: 'int', syntax: 'int numero = 10;', desc: 'Numero intero (da −32768 a 32767 su Arduino Uno).' },
      { name: 'float', syntax: 'float t = 23.5;', desc: 'Numero con la virgola (si scrive con il punto).' },
      { name: 'bool', syntax: 'bool acceso = true;', desc: 'Vero (true) o falso (false).' },
      { name: 'const', syntax: 'const int LED = 13;', desc: 'Un valore che non cambia mai: utile per i numeri dei pin.' },
    ],
  },
];
