// Sketch di esempio, con i commenti in italiano. Ogni esempio ha anche il suo circuito per il simulatore.
import { CIRCUITS } from './sim/circuits.js';

export const DEFAULT_SKETCH = `void setup() {
  // scrivi qui il codice da eseguire una volta sola, all'accensione:

}

void loop() {
  // scrivi qui il codice da ripetere all'infinito:

}
`;

export const EXAMPLES = [
  {
    group: 'Base',
    name: 'Blink – LED che lampeggia',
    code: `// Fa lampeggiare il LED sulla scheda (pin 13) ogni secondo.

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);     // il pin del LED è un'uscita
}

void loop() {
  digitalWrite(LED_BUILTIN, HIGH);  // accende il LED
  delay(1000);                      // aspetta 1 secondo
  digitalWrite(LED_BUILTIN, LOW);   // spegne il LED
  delay(1000);
}
`,
  },
  {
    group: 'Base',
    name: 'Monitor seriale – Ciao mondo',
    code: `// Scrive un messaggio e un contatore sul monitor seriale.
// Apri il Monitor seriale (in basso) a 9600 baud.

int contatore = 0;

void setup() {
  Serial.begin(9600);
  Serial.println("Ciao dal mio Arduino!");
}

void loop() {
  Serial.print("Secondi passati: ");
  Serial.println(contatore);
  contatore++;
  delay(1000);
}
`,
  },
  {
    group: 'Ingressi',
    name: 'Pulsante – accendi il LED',
    code: `// Quando premi il pulsante (pin 2 verso GND) si accende il LED.
// INPUT_PULLUP: non serve la resistenza, ma premuto vale LOW.

const int PULSANTE = 2;

void setup() {
  pinMode(PULSANTE, INPUT_PULLUP);
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  if (digitalRead(PULSANTE) == LOW) {   // premuto
    digitalWrite(LED_BUILTIN, HIGH);
  } else {
    digitalWrite(LED_BUILTIN, LOW);
  }
}
`,
  },
  {
    group: 'Ingressi',
    name: 'Potenziometro – lettura analogica',
    code: `// Legge un potenziometro collegato ad A0 e stampa il valore (0-1023)
// e la tensione corrispondente (0-5 V).

void setup() {
  Serial.begin(9600);
}

void loop() {
  int valore = analogRead(A0);
  float tensione = valore * 5.0 / 1023.0;
  Serial.print("Valore: ");
  Serial.print(valore);
  Serial.print("   Tensione: ");
  Serial.print(tensione);
  Serial.println(" V");
  delay(200);
}
`,
  },
  {
    group: 'Ingressi',
    name: 'Fotoresistenza – luce automatica',
    code: `// Accende il LED quando c'è poca luce.
// Modulo sensore di luce: uscita AO su A0. Più è buio, più il valore letto è alto.

const int SOGLIA = 600;   // cambia questo numero per regolare la sensibilità

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int buio = analogRead(A0);
  Serial.println(buio);
  digitalWrite(LED_BUILTIN, buio > SOGLIA ? HIGH : LOW);
  delay(100);
}
`,
  },
  {
    group: 'Uscite',
    name: 'Fade – LED che si accende piano',
    code: `// Accende e spegne piano un LED sul pin 9 (uscita PWM, segnata con ~).
// LED con resistenza da 220 Ω tra il pin 9 e GND.

const int LED = 9;

void setup() {
  pinMode(LED, OUTPUT);
}

void loop() {
  for (int luminosita = 0; luminosita <= 255; luminosita++) {
    analogWrite(LED, luminosita);
    delay(5);
  }
  for (int luminosita = 255; luminosita >= 0; luminosita--) {
    analogWrite(LED, luminosita);
    delay(5);
  }
}
`,
  },
  {
    group: 'Uscite',
    name: 'Semaforo – 3 LED',
    code: `// Semaforo: verde, giallo, rosso sui pin 10, 11, 12 (ognuno con resistenza da 220 Ω).

const int ROSSO = 12;
const int GIALLO = 11;
const int VERDE = 10;

void setup() {
  pinMode(ROSSO, OUTPUT);
  pinMode(GIALLO, OUTPUT);
  pinMode(VERDE, OUTPUT);
}

void accendi(int led, int millisecondi) {
  digitalWrite(led, HIGH);
  delay(millisecondi);
  digitalWrite(led, LOW);
}

void loop() {
  accendi(VERDE, 4000);
  accendi(GIALLO, 1500);
  accendi(ROSSO, 4000);
}
`,
  },
  {
    group: 'Uscite',
    name: 'Buzzer – melodia con tone()',
    code: `// Suona una scala con un buzzer passivo sul pin 8.

const int BUZZER = 8;
int note[] = {262, 294, 330, 349, 392, 440, 494, 523};   // Do Re Mi Fa Sol La Si Do

void setup() {
  for (int i = 0; i < 8; i++) {
    tone(BUZZER, note[i], 300);
    delay(350);
  }
}

void loop() {
  // la melodia suona una volta sola, all'accensione
}
`,
  },
  {
    group: 'Comunicazione',
    name: 'Comandi da tastiera',
    code: `// Scrivi 1 nel Monitor seriale per accendere il LED, 0 per spegnerlo.

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
  Serial.begin(9600);
  Serial.println("Scrivi 1 (acceso) oppure 0 (spento)");
}

void loop() {
  if (Serial.available() > 0) {
    char comando = Serial.read();
    if (comando == '1') {
      digitalWrite(LED_BUILTIN, HIGH);
      Serial.println("LED acceso");
    } else if (comando == '0') {
      digitalWrite(LED_BUILTIN, LOW);
      Serial.println("LED spento");
    }
  }
}
`,
  },
  {
    group: 'Tempo',
    name: 'Lampeggio senza delay (millis)',
    code: `// Fa lampeggiare il LED senza bloccare il programma con delay():
// nel frattempo loop() può fare altro (leggere pulsanti, sensori…).

unsigned long ultimoCambio = 0;
const unsigned long INTERVALLO = 500;   // millisecondi
bool acceso = false;

void setup() {
  pinMode(LED_BUILTIN, OUTPUT);
}

void loop() {
  if (millis() - ultimoCambio >= INTERVALLO) {
    ultimoCambio = millis();
    acceso = !acceso;
    digitalWrite(LED_BUILTIN, acceso);
  }
  // qui puoi fare altre cose!
}
`,
  },
  {
    group: 'Librerie',
    name: 'Servo motore (libreria Servo)',
    code: `// Muove un servo motore da 0 a 180 gradi e ritorno.
// Prima installa la libreria "Servo" da 📚 Librerie.
// Servo: filo marrone a GND, rosso a 5V, arancione al pin 9.

#include <Servo.h>

Servo motore;

void setup() {
  motore.attach(9);
}

void loop() {
  for (int angolo = 0; angolo <= 180; angolo++) {
    motore.write(angolo);
    delay(15);
  }
  for (int angolo = 180; angolo >= 0; angolo--) {
    motore.write(angolo);
    delay(15);
  }
}
`,
  },
];

// Circuito da montare nel simulatore per ogni esempio.
const CIRCUIT_FOR = {
  'Blink – LED che lampeggia': 'blink',
  'Pulsante – accendi il LED': 'pulsante',
  'Potenziometro – lettura analogica': 'potenziometro',
  'Fotoresistenza – luce automatica': 'luce',
  'Fade – LED che si accende piano': 'fade',
  'Semaforo – 3 LED': 'semaforo',
  'Buzzer – melodia con tone()': 'buzzer',
  'Servo motore (libreria Servo)': 'servo',
};
for (const ex of EXAMPLES) ex.circuit = CIRCUITS[CIRCUIT_FOR[ex.name] ?? 'soloUno'];
