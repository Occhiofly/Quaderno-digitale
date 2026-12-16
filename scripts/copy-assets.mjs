// Copia in public/ i file grandi che arrivano dalle dipendenze (Python e i font delle formule).
// Non sono nel repository: si rigenerano da soli dopo `npm install` (script "postinstall").
import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const from = (...p) => join(root, 'node_modules', ...p);
const to = (...p) => join(root, 'public', ...p);

// Python (Pyodide): solo i file che servono per farlo girare offline.
const PYODIDE_FILES = ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide-lock.json', 'python_stdlib.zip'];
mkdirSync(to('pyodide'), { recursive: true });
for (const file of PYODIDE_FILES) cpSync(from('pyodide', file), to('pyodide', file));

// Font di MathLive: nella cartella e nella sottocartella fonts/, come li cerca la libreria.
mkdirSync(to('mathlive-fonts', 'fonts'), { recursive: true });
for (const file of readdirSync(from('mathlive', 'fonts'))) {
  cpSync(from('mathlive', 'fonts', file), to('mathlive-fonts', file));
  cpSync(from('mathlive', 'fonts', file), to('mathlive-fonts', 'fonts', file));
}

console.log('Copiati in public/ i file di Pyodide e i font di MathLive.');
