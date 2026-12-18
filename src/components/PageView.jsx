import { lazy, Suspense, useRef, useState } from 'react';
import TextEditor from './TextEditor.jsx';
import { exportPDF } from '../storage.js';

const MapEditor = lazy(() => import('./MapEditor.jsx'));
const ArduinoIDE = lazy(() => import('./ArduinoIDE.jsx'));
const SchemaEditor = lazy(() => import('../schema/SchemaEditor.jsx'));

const dateFormat = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

export default function PageView({ notebook, folder, page, onChange }) {
  // Mappe e schemi sanno fare una "foto" di sé stessi per il PDF.
  const mapRef = useRef(null);
  const imageLoaded = useRef(null);
  const [printMap, setPrintMap] = useState(null); // { dataUrl, landscape } mentre si crea il PDF di una mappa
  const [preparing, setPreparing] = useState(false);

  async function makePDF() {
    if (!['mappa', 'schema'].includes(page.type) || !mapRef.current) {
      exportPDF(page.title);
      return;
    }
    // Mappa: si stampa un'immagine di tutta la mappa, adattata a un foglio A4 orizzontale o verticale.
    setPreparing(true);
    try {
      const shot = await mapRef.current.snapshot();
      if (!shot) {
        exportPDF(page.title);
        return;
      }
      // Un'immagine va aspettata finché è caricata; uno schema (SVG) è pronto subito.
      const loaded = shot.svg ? new Promise((resolve) => setTimeout(resolve, 150)) : new Promise((resolve) => (imageLoaded.current = resolve));
      setPrintMap(shot);
      await loaded;
      await exportPDF(page.title, { landscape: shot.landscape });
    } finally {
      setPrintMap(null);
      setPreparing(false);
    }
  }

  return (
    <div className={`page-view ${printMap ? 'printing-map' : ''}`} style={{ '--nb-color': notebook.color }}>
      <header className="page-header">
        <div className="page-heading">
          <span className="crumb">
            {notebook.icon} {notebook.name}
            {folder && <> › 📁 {folder.name}</>}
          </span>
          <input
            className="page-title"
            value={page.title}
            placeholder="Titolo della pagina"
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </div>
        <div className="page-actions">
          <span className="page-date">{dateFormat.format(page.updatedAt ?? Date.now())}</span>
          <button className="btn" onClick={makePDF} disabled={preparing} title="Salva questa pagina come PDF da consegnare">
            {preparing ? 'Preparo il PDF…' : '📄 PDF'}
          </button>
        </div>
        {/* Visibile solo in stampa / PDF */}
        <h1 className="print-title">{page.title}</h1>
      </header>

      {printMap && (
        <>
          {/* Orientamento del foglio per la stampa del browser (nell'app lo sceglie già il PDF) */}
          <style>{`@page { size: A4 ${printMap.landscape ? 'landscape' : 'portrait'}; margin: 12mm; }`}</style>
          {printMap.svg ? (
            <div className={`print-map ${printMap.landscape ? 'landscape' : 'portrait'}`} dangerouslySetInnerHTML={{ __html: printMap.svg }} />
          ) : (
            <img
              className={`print-map ${printMap.landscape ? 'landscape' : 'portrait'}`}
              src={printMap.dataUrl}
              alt={page.title}
              onLoad={() => imageLoaded.current?.()}
            />
          )}
        </>
      )}

      {page.type === 'arduino' ? (
        <Suspense fallback={<div className="loading">Apro l’IDE di Arduino…</div>}>
          <ArduinoIDE pageId={page.id} content={page.content} onChange={(content) => onChange({ content })} />
        </Suspense>
      ) : page.type === 'schema' ? (
        <Suspense fallback={<div className="loading">Apro lo schema…</div>}>
          <SchemaEditor ref={mapRef} content={page.content} onChange={(content) => onChange({ content })} />
        </Suspense>
      ) : page.type === 'mappa' ? (
        <Suspense fallback={<div className="loading">Carico la mappa…</div>}>
          <MapEditor ref={mapRef} content={page.content} onChange={(content) => onChange({ content })} />
        </Suspense>
      ) : (
        <TextEditor content={page.content} paper={notebook.paper} onChange={(content) => onChange({ content })} />
      )}
    </div>
  );
}
