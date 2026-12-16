import { describe, expect, it } from 'vitest';
import { hintFor } from '../src/runner/runCode.js';

describe('spiegazioni degli errori in italiano', () => {
  it('spiega la divisione per zero in Python', () => {
    expect(hintFor('ZeroDivisionError: division by zero')).toBe('Stai dividendo per zero.');
  });

  it('cita il nome della variabile che non esiste', () => {
    expect(hintFor('ReferenceError: totale is not defined')).toMatch(/"totale" non esiste/);
  });

  it('restituisce null per un errore che non conosce', () => {
    expect(hintFor('qualcosa di strano')).toBeNull();
  });
});
