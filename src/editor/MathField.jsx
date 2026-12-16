// Campo formula riutilizzabile (avvolge il componente <math-field> di MathLive).
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

const MathField = forwardRef(function MathField({ value, onInput, onKeyDown, onMoveOut, onBlur, className, placeholder }, ref) {
  const el = useRef(null);
  // Le funzioni cambiano a ogni render: le teniamo in un ref così i listener vedono sempre le ultime.
  const handlers = useRef({});
  handlers.current = { onInput, onKeyDown, onMoveOut, onBlur };

  useImperativeHandle(ref, () => el.current, []);

  useEffect(() => {
    const mf = el.current;
    mf.mathVirtualKeyboardPolicy = 'manual';
    mf.smartFence = true;
    mf.value = value ?? '';

    const input = () => handlers.current.onInput?.(mf.value);
    // In fase di "capture" il tasto arriva a noi prima che MathLive lo gestisca.
    const keydown = (e) => handlers.current.onKeyDown?.(e);
    const moveOut = (e) => {
      e.preventDefault();
      handlers.current.onMoveOut?.(e.detail.direction);
    };
    // Uscendo dalla formula chiude anche la tastiera dei simboli (a meno che si passi a un'altra formula).
    const blur = () => {
      setTimeout(() => {
        if (document.activeElement?.tagName !== 'MATH-FIELD') window.mathVirtualKeyboard?.hide();
      }, 50);
      handlers.current.onBlur?.();
    };
    mf.addEventListener('input', input);
    mf.addEventListener('keydown', keydown, true);
    mf.addEventListener('move-out', moveOut);
    mf.addEventListener('blur', blur);
    return () => {
      mf.removeEventListener('input', input);
      mf.removeEventListener('keydown', keydown, true);
      mf.removeEventListener('move-out', moveOut);
      mf.removeEventListener('blur', blur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aggiorna il campo se il valore cambia da fuori (es. Annulla), ma non mentre si sta scrivendo.
  useEffect(() => {
    const mf = el.current;
    if (mf && mf.value !== (value ?? '') && document.activeElement !== mf) mf.value = value ?? '';
  }, [value]);

  return <math-field ref={el} className={className} placeholder={placeholder} />;
});

export default MathField;

export function focusAtEnd(mf) {
  if (!mf) return;
  mf.focus();
  mf.executeCommand('moveToMathfieldEnd');
}

// Quando inseriamo una formula nuova, il suo campo deve prendere il cursore appena compare.
let pendingFocus = false;
export const requestFocus = () => {
  pendingFocus = true;
};
export const consumeFocus = () => {
  const p = pendingFocus;
  pendingFocus = false;
  return p;
};
