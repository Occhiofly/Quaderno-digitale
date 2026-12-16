// Configura MathLive, la libreria che fa scrivere le formule da tastiera.
import { MathfieldElement } from 'mathlive';

// I font sono copiati in public/mathlive-fonts. Uso un indirizzo assoluto
// così funziona sia in sviluppo (http://) sia nell'app installata (file://).
MathfieldElement.fontsDirectory = new URL('./mathlive-fonts', document.baseURI).href;
MathfieldElement.soundsDirectory = null;
