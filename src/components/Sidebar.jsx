import { useEffect, useState } from 'react';
import { isDesktop, openDataFolder } from '../storage.js';

const SAVE_LABELS = { saved: '✓ Salvato', saving: 'Salvataggio…', error: '⚠ Errore nel salvataggio' };
const PAGE_ICONS = { mappa: '🗺️', arduino: '♾️', schema: '⚡' };
const DRAG_TYPE = 'application/x-quaderno-pagina';

function AddRow({ onAdd, onNewFolder }) {
  return (
    <li className="add-row">
      <button className="link-btn" onClick={() => onAdd('testo')}>
        + Pagina
      </button>
      <button className="link-btn" onClick={() => onAdd('mappa')}>
        + Mappa
      </button>
      <button className="link-btn" onClick={() => onAdd('arduino')} title="Nuovo sketch con l’IDE di Arduino">
        + Arduino
      </button>
      <button className="link-btn" onClick={() => onAdd('schema')} title="Nuovo schema elettrico">
        + Schema
      </button>
      {onNewFolder && (
        <button className="link-btn" onClick={onNewFolder} title="Nuova cartella per raggruppare le pagine">
          + Cartella
        </button>
      )}
    </li>
  );
}

export default function Sidebar({
  notebooks,
  selected,
  saveState,
  onSelect,
  onAddPage,
  onMovePage,
  onDeletePage,
  onMovePageToFolder,
  onNewFolder,
  onRenameFolder,
  onToggleFolder,
  onDeleteFolder,
  onNewNotebook,
  onEditNotebook,
  onDeleteNotebook,
  onAbout,
}) {
  const [collapsed, setCollapsed] = useState({});
  const [search, setSearch] = useState('');
  const [moveMenu, setMoveMenu] = useState(null); // id della pagina di cui è aperto il menu "Sposta in"
  const [addMenu, setAddMenu] = useState(null); // id della cartella di cui è aperto il menu "Aggiungi"
  const [dragging, setDragging] = useState(null); // { notebookId, pageId }
  const [dropTarget, setDropTarget] = useState(null); // id della cartella (o 'fuori:<nb>') sotto il mouse
  const query = search.trim().toLowerCase();

  // Il menu "Sposta in" si chiude cliccando altrove.
  useEffect(() => {
    if (!moveMenu && !addMenu) return;
    const close = () => {
      setMoveMenu(null);
      setAddMenu(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [moveMenu, addMenu]);

  const dropProps = (nb, folderId, key) => ({
    onDragOver: (e) => {
      if (!dragging || dragging.notebookId !== nb.id) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dropTarget !== key) setDropTarget(key);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget((t) => (t === key ? null : t));
    },
    onDrop: (e) => {
      if (!dragging || dragging.notebookId !== nb.id) return;
      e.preventDefault();
      onMovePageToFolder(nb.id, dragging.pageId, folderId);
      setDragging(null);
      setDropTarget(null);
    },
  });

  const renderPage = (nb, pg, i, list) => (
    <li key={pg.id}>
      <div
        className={`page-row ${selected.pageId === pg.id ? 'active' : ''} ${dragging?.pageId === pg.id ? 'dragging' : ''}`}
        onClick={() => onSelect(nb.id, pg.id)}
        draggable={!query}
        onDragStart={(e) => {
          e.dataTransfer.setData(DRAG_TYPE, pg.id);
          e.dataTransfer.effectAllowed = 'move';
          setDragging({ notebookId: nb.id, pageId: pg.id });
        }}
        onDragEnd={() => {
          setDragging(null);
          setDropTarget(null);
        }}
      >
        <span className="page-icon">{PAGE_ICONS[pg.type] ?? '📄'}</span>
        <span className="page-name">{pg.title || 'Senza titolo'}</span>
        <span className={`row-actions ${moveMenu === pg.id ? 'shown' : ''}`} onClick={(e) => e.stopPropagation()}>
          {!query && i > 0 && (
            <button className="icon-btn" title="Sposta su" onClick={() => onMovePage(nb.id, pg.id, -1)}>
              ↑
            </button>
          )}
          {!query && i < list.length - 1 && (
            <button className="icon-btn" title="Sposta giù" onClick={() => onMovePage(nb.id, pg.id, 1)}>
              ↓
            </button>
          )}
          {!query && ((nb.folders ?? []).length > 0 || pg.folderId) && (
            <button
              className="icon-btn"
              title="Sposta in una cartella"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => setMoveMenu((m) => (m === pg.id ? null : pg.id))}
            >
              📁
            </button>
          )}
          <button className="icon-btn" title="Elimina pagina" onClick={() => onDeletePage(nb.id, pg)}>
            🗑️
          </button>
        </span>
      </div>
      {moveMenu === pg.id && (
        <div className="move-menu" onMouseDown={(e) => e.stopPropagation()}>
          <div className="move-menu-title">Sposta in:</div>
          {(nb.folders ?? []).map((f) => (
            <button
              key={f.id}
              className={`move-menu-item ${pg.folderId === f.id ? 'current' : ''}`}
              disabled={pg.folderId === f.id}
              onClick={() => {
                onMovePageToFolder(nb.id, pg.id, f.id);
                setMoveMenu(null);
              }}
            >
              📁 {f.name}
            </button>
          ))}
          <button
            className={`move-menu-item ${!pg.folderId ? 'current' : ''}`}
            disabled={!pg.folderId}
            onClick={() => {
              onMovePageToFolder(nb.id, pg.id, null);
              setMoveMenu(null);
            }}
          >
            ⬅ Fuori dalle cartelle
          </button>
        </div>
      )}
    </li>
  );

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
          const folders = nb.folders ?? [];
          const folderIds = new Set(folders.map((f) => f.id));
          const pages = query ? nb.pages.filter((pg) => pg.title.toLowerCase().includes(query)) : nb.pages;
          if (query && pages.length === 0) return null;
          const open = query || !collapsed[nb.id];
          // Una pagina con una cartella che non esiste più viene mostrata fuori dalle cartelle.
          const loose = pages.filter((pg) => !pg.folderId || !folderIds.has(pg.folderId));
          const outKey = `fuori:${nb.id}`;
          return (
            <section key={nb.id} className="notebook" style={{ '--nb-color': nb.color }}>
              <div className={`notebook-row ${dropTarget === outKey ? 'drop-here' : ''}`} {...dropProps(nb, null, outKey)}>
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
                  {folders.map((f) => {
                    const inside = pages.filter((pg) => pg.folderId === f.id);
                    if (query && inside.length === 0) return null;
                    const folderOpen = query || !f.closed;
                    return (
                      <li key={f.id} className="folder">
                        <div className={`folder-row ${dropTarget === f.id ? 'drop-here' : ''}`} {...dropProps(nb, f.id, f.id)}>
                          <button
                            className="folder-title"
                            onClick={() => onToggleFolder(nb.id, f)}
                            title={folderOpen ? 'Chiudi la cartella' : 'Apri la cartella'}
                          >
                            <span className="chevron">{folderOpen ? '▾' : '▸'}</span>
                            <span className="folder-icon">{folderOpen ? '📂' : '📁'}</span>
                            <span className="folder-name">{f.name}</span>
                            <span className="folder-count">{inside.length}</span>
                          </button>
                          <span className={`row-actions ${addMenu === f.id ? 'shown' : ''}`}>
                            <button
                              className="icon-btn"
                              title="Aggiungi una pagina in questa cartella"
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={() => setAddMenu((m) => (m === f.id ? null : f.id))}
                            >
                              ➕
                            </button>
                            <button className="icon-btn" title="Rinomina cartella" onClick={() => onRenameFolder(nb.id, f)}>
                              ✏️
                            </button>
                            <button className="icon-btn" title="Elimina cartella" onClick={() => onDeleteFolder(nb.id, f)}>
                              🗑️
                            </button>
                          </span>
                        </div>
                        {addMenu === f.id && (
                          <div className="move-menu" onMouseDown={(e) => e.stopPropagation()}>
                            <div className="move-menu-title">Aggiungi in {f.name}:</div>
                            {[
                              ['testo', '📄 Pagina'],
                              ['mappa', '🗺️ Mappa'],
                              ['arduino', '♾️ Sketch Arduino'],
                              ['schema', '⚡ Schema elettrico'],
                            ].map(([type, label]) => (
                              <button
                                key={type}
                                className="move-menu-item"
                                onClick={() => {
                                  onAddPage(nb.id, type, f.id);
                                  setAddMenu(null);
                                }}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                        )}
                        {folderOpen && (
                          <ul className="pages folder-pages">
                            {inside.map((pg, i) => renderPage(nb, pg, i, inside))}
                            {inside.length === 0 && !query && (
                              <>
                                <li className="folder-empty">Cartella vuota: aggiungi una pagina o trascinane una qui.</li>
                                <AddRow onAdd={(type) => onAddPage(nb.id, type, f.id)} />
                              </>
                            )}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                  {loose.map((pg, i) => renderPage(nb, pg, i, loose))}
                  {!query && <AddRow onAdd={(type) => onAddPage(nb.id, type)} onNewFolder={() => onNewFolder(nb.id)} />}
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
