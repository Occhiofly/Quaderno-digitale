// Pulsante "Chiudi tastiera" sopra la tastiera dei simboli matematici, quando è aperta.
import { useEffect, useState } from 'react';

export default function KeyboardCloser() {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const kb = window.mathVirtualKeyboard;
    if (!kb) return;
    const update = () => {
      const h = kb.visible ? kb.boundingRect.height : 0;
      setHeight(h);
      // Spazio in fondo alla pagina e formula riportata in vista, così la tastiera non la copre.
      document.documentElement.style.setProperty('--keyboard-height', `${h}px`);
      if (h) setTimeout(() => document.activeElement?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }), 50);
    };
    kb.addEventListener('geometrychange', update);
    return () => kb.removeEventListener('geometrychange', update);
  }, []);

  if (!height) return null;

  return (
    <button
      className="keyboard-close"
      style={{ bottom: height + 8 }}
      // Non toglie il cursore dalla formula.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => window.mathVirtualKeyboard.hide()}
    >
      ✕ Chiudi tastiera
    </button>
  );
}
