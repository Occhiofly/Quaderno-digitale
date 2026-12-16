import { useState } from 'react';
import { isDesktop, openDataFolder } from '../storage.js';

const SAVE_LABELS = { saved: '✓ Salvato', saving: 'Salvataggio…', error: '⚠ Errore nel salvataggio' };

export default function Sidebar({
  notebooks,
  selected,
  saveState,
  onSelect,
  onAddPage,
  onMovePage,
  onDeletePage,
  onNewNotebook,
  onEditNotebook,
  onDeleteNotebook,
  onAbout,
}) {
  const [collapsed, setCollapsed] = useState({});
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();

  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-icon">📓</span>
        <span>Quaderno Digitale</span>
      </div>

      <input
        className="search"
        placeholder="🔍 Cerca una pagina…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <nav className="notebooks">
        {notebooks.map((nb) => {
          const pages = query ? nb.pages.filter((pg) => pg.title.toLowerCase().includes(query)) : nb.pages;
          if (query && pages.length === 0) return null;
          const open = query || !collapsed[nb.id];
          return (
            <section key={nb.id} className="notebook" style={{ '--nb-color': nb.color }}>
              <div className="notebook-row">
                <button
                  className="notebook-title"
                  onClick={() => setCollapsed((c) => ({ ...c, [nb.id]: !c[nb.id] }))}
                  title={open ? 'Chiudi' : 'Apri'}
                >
                  <span className="chevron">{open ? '▾' : '▸'}</span>
                  <span className="nb-icon">{nb.icon}</span>
                  <span className="nb-name">{nb.name}</span>
                </button>
                <span className="row-actions">
                  <button className="icon-btn" title="Modifica quaderno" onClick={() => onEditNotebook(nb)}>
                    ✏️
                  </button>
                  <button className="icon-btn" title="Elimina quaderno" onClick={() => onDeleteNotebook(nb)}>
                    🗑️
                  </button>
                </span>
              </div>

              {open && (
                <ul className="pages">
                  {pages.map((pg, i) => (
                    <li key={pg.id}>
                      <div
                        className={`page-row ${selected.pageId === pg.id ? 'active' : ''}`}
                        onClick={() => onSelect(nb.id, pg.id)}
                      >
                        <span className="page-icon">{{ mappa: '🗺️', arduino: '♾️', schema: '⚡' }[pg.type] ?? '📄'}</span>
                        <span className="page-name">{pg.title || 'Senza titolo'}</span>
                        <span className="row-actions" onClick={(e) => e.stopPropagation()}>
                          {!query && i > 0 && (
                            <button className="icon-btn" title="Sposta su" onClick={() => onMovePage(nb.id, pg.id, -1)}>
                              ↑
                            </button>
                          )}
                          {!query && i < pages.length - 1 && (
                            <button className="icon-btn" title="Sposta giù" onClick={() => onMovePage(nb.id, pg.id, 1)}>
                              ↓
                            </button>
                          )}
                          <button className="icon-btn" title="Elimina pagina" onClick={() => onDeletePage(nb.id, pg)}>
                            🗑️
                          </button>
                        </span>
                      </div>
                    </li>
                  ))}
                  {!query && (
                    <li className="add-row">
                      <button className="link-btn" onClick={() => onAddPage(nb.id, 'testo')}>
                        + Pagina
                      </button>
                      <button className="link-btn" onClick={() => onAddPage(nb.id, 'mappa')}>
                        + Mappa
                      </button>
                      <button className="link-btn" onClick={() => onAddPage(nb.id, 'arduino')} title="Nuovo sketch con l’IDE di Arduino">
                        + Arduino
                      </button>
                      <button className="link-btn" onClick={() => onAddPage(nb.id, 'schema')} title="Nuovo schema elettrico">
                        + Schema
                      </button>
                    </li>
                  )}
                </ul>
              )}
            </section>
          );
        })}
      </nav>

      <button className="btn primary new-notebook" onClick={onNewNotebook}>
        + Nuovo quaderno
      </button>

      <footer className="sidebar-footer">
        <span className={`save-state ${saveState}`}>{SAVE_LABELS[saveState]}</span>
        <span>
          {isDesktop && (
            <button className="link-btn small" onClick={openDataFolder} title="Apre la cartella dove sono salvati i quaderni">
              Cartella dati
            </button>
          )}
          <button className="link-btn small" onClick={onAbout} title="Informazioni sul programma">
            ℹ️ Info
          </button>
        </span>
      </footer>
    </aside>
  );
}
