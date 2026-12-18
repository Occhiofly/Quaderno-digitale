import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import PageView from './components/PageView.jsx';
import { NotebookModal, ConfirmModal, AboutModal, FolderModal } from './components/Modal.jsx';
import KeyboardCloser from './components/KeyboardCloser.jsx';
import { loadData, saveData, onBeforeClose, uid } from './storage.js';
import { createDefaultData } from './defaultData.js';

export default function App() {
  const [data, setData] = useState(null);
  const [saveState, setSaveState] = useState('saved');
  const [modal, setModal] = useState(null);
  const dataRef = useRef(null);
  dataRef.current = data;

  useEffect(() => {
    loadData().then((d) => setData(d?.notebooks ? d : createDefaultData()));
    onBeforeClose(() => dataRef.current && saveData(dataRef.current));
  }, []);

  // Salvataggio automatico poco dopo l'ultima modifica.
  useEffect(() => {
    if (!data) return;
    setSaveState('saving');
    const t = setTimeout(() => {
      saveData(data)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('error'));
    }, 600);
    return () => clearTimeout(t);
  }, [data]);

  const updateNotebook = useCallback((notebookId, patch) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => (nb.id === notebookId ? { ...nb, ...patch } : nb)),
    }));
  }, []);

  const updatePage = useCallback((notebookId, pageId, patch) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) =>
        nb.id !== notebookId
          ? nb
          : { ...nb, pages: nb.pages.map((pg) => (pg.id === pageId ? { ...pg, ...patch, updatedAt: Date.now() } : pg)) },
      ),
    }));
  }, []);

  const select = useCallback((notebookId, pageId) => {
    setData((d) => ({ ...d, selected: { notebookId, pageId } }));
  }, []);

  const addPage = useCallback((notebookId, type, folderId = null) => {
    const page = {
      id: uid(),
      title: { mappa: 'Nuova mappa', arduino: 'Nuovo sketch Arduino', schema: 'Nuovo schema elettrico' }[type] ?? 'Nuova pagina',
      type,
      content: type === 'mappa' ? { nodes: [], edges: [] } : null,
      updatedAt: Date.now(),
      ...(folderId ? { folderId } : {}),
    };
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) =>
        nb.id === notebookId
          ? {
              ...nb,
              pages: [...nb.pages, page],
              // La cartella si apre da sola, così si vede la pagina nuova.
              folders: (nb.folders ?? []).map((f) => (f.id === folderId ? { ...f, closed: false } : f)),
            }
          : nb,
      ),
      selected: { notebookId, pageId: page.id },
    }));
  }, []);

  // Sposta la pagina su/giù scambiandola con la vicina che sta nella stessa cartella (o fuori dalle cartelle).
  const movePage = useCallback((notebookId, pageId, delta) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => {
        if (nb.id !== notebookId) return nb;
        const i = nb.pages.findIndex((pg) => pg.id === pageId);
        if (i < 0) return nb;
        const group = nb.pages[i].folderId ?? null;
        let j = i + delta;
        while (j >= 0 && j < nb.pages.length && (nb.pages[j].folderId ?? null) !== group) j += delta;
        if (j < 0 || j >= nb.pages.length) return nb;
        const pages = [...nb.pages];
        [pages[i], pages[j]] = [pages[j], pages[i]];
        return { ...nb, pages };
      }),
    }));
  }, []);

  // Mette una pagina in una cartella (folderId = null la porta fuori). Finisce in fondo alla cartella.
  const movePageToFolder = useCallback((notebookId, pageId, folderId) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => {
        if (nb.id !== notebookId) return nb;
        const page = nb.pages.find((pg) => pg.id === pageId);
        if (!page || (page.folderId ?? null) === (folderId ?? null)) return nb;
        const { folderId: _old, ...rest } = page;
        const moved = folderId ? { ...rest, folderId } : rest;
        return {
          ...nb,
          pages: [...nb.pages.filter((pg) => pg.id !== pageId), moved],
          folders: (nb.folders ?? []).map((f) => (f.id === folderId ? { ...f, closed: false } : f)),
        };
      }),
    }));
  }, []);

  const updateFolder = useCallback((notebookId, folderId, patch) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) =>
        nb.id !== notebookId
          ? nb
          : { ...nb, folders: (nb.folders ?? []).map((f) => (f.id === folderId ? { ...f, ...patch } : f)) },
      ),
    }));
  }, []);

  const saveFolder = (notebookId, name, existing) => {
    if (existing) {
      updateFolder(notebookId, existing.id, { name });
      return;
    }
    const folder = { id: uid(), name };
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => (nb.id === notebookId ? { ...nb, folders: [...(nb.folders ?? []), folder] } : nb)),
    }));
  };

  const askDeleteFolder = (notebookId, folder) => {
    const nb = data.notebooks.find((x) => x.id === notebookId);
    const n = nb.pages.filter((pg) => pg.folderId === folder.id).length;
    setModal({
      kind: 'confirm',
      message:
        n > 0
          ? `Vuoi eliminare la cartella "${folder.name}"? ${n === 1 ? 'La sua pagina resta' : `Le sue ${n} pagine restano`} nel quaderno, fuori dalle cartelle.`
          : `Vuoi eliminare la cartella vuota "${folder.name}"?`,
      onConfirm: () =>
        setData((d) => ({
          ...d,
          notebooks: d.notebooks.map((x) =>
            x.id !== notebookId
              ? x
              : {
                  ...x,
                  folders: (x.folders ?? []).filter((f) => f.id !== folder.id),
                  pages: x.pages.map((pg) => {
                    if (pg.folderId !== folder.id) return pg;
                    const { folderId: _f, ...rest } = pg;
                    return rest;
                  }),
                },
          ),
        })),
    });
  };

  const askDeletePage = (notebookId, page) =>
    setModal({
      kind: 'confirm',
      message: `Vuoi eliminare la pagina "${page.title}"? Non si può annullare.`,
      onConfirm: () =>
        setData((d) => {
          const notebooks = d.notebooks.map((nb) =>
            nb.id === notebookId ? { ...nb, pages: nb.pages.filter((pg) => pg.id !== page.id) } : nb,
          );
          const selected = d.selected.pageId === page.id ? { notebookId, pageId: null } : d.selected;
          return { ...d, notebooks, selected };
        }),
    });

  const askDeleteNotebook = (nb) =>
    setModal({
      kind: 'confirm',
      message: `Vuoi eliminare il quaderno "${nb.name}" con tutte le sue ${nb.pages.length} pagine? Non si può annullare.`,
      onConfirm: () =>
        setData((d) => ({
          ...d,
          notebooks: d.notebooks.filter((x) => x.id !== nb.id),
          selected: d.selected.notebookId === nb.id ? { notebookId: null, pageId: null } : d.selected,
        })),
    });

  const saveNotebook = (values, existing) => {
    if (existing) {
      updateNotebook(existing.id, values);
      return;
    }
    const nb = { id: uid(), pages: [], ...values };
    const first = { id: uid(), title: 'Prima pagina', type: 'testo', content: null, updatedAt: Date.now() };
    nb.pages = [first];
    setData((d) => ({ ...d, notebooks: [...d.notebooks, nb], selected: { notebookId: nb.id, pageId: first.id } }));
  };

  if (!data) return <div className="loading">Apro il quaderno…</div>;

  const notebook = data.notebooks.find((nb) => nb.id === data.selected.notebookId);
  const page = notebook?.pages.find((pg) => pg.id === data.selected.pageId);

  return (
    <div className="app">
      <Sidebar
        notebooks={data.notebooks}
        selected={data.selected}
        saveState={saveState}
        onSelect={select}
        onAddPage={addPage}
        onMovePage={movePage}
        onDeletePage={askDeletePage}
        onMovePageToFolder={movePageToFolder}
        onNewFolder={(nbId) => setModal({ kind: 'folder', notebookId: nbId })}
        onRenameFolder={(nbId, folder) => setModal({ kind: 'folder', notebookId: nbId, folder })}
        onToggleFolder={(nbId, folder) => updateFolder(nbId, folder.id, { closed: !folder.closed })}
        onDeleteFolder={askDeleteFolder}
        onNewNotebook={() => setModal({ kind: 'notebook' })}
        onEditNotebook={(nb) => setModal({ kind: 'notebook', notebook: nb })}
        onDeleteNotebook={askDeleteNotebook}
        onAbout={() => setModal({ kind: 'about' })}
      />
      <main className="main">
        {page ? (
          <PageView
            key={page.id}
            notebook={notebook}
            folder={(notebook.folders ?? []).find((f) => f.id === page.folderId)}
            page={page}
            onChange={(patch) => updatePage(notebook.id, page.id, patch)}
          />
        ) : (
          <div className="empty">
            <div className="empty-icon">📓</div>
            <p>Scegli una pagina a sinistra, oppure crea un nuovo quaderno.</p>
            {notebook && (
              <button className="btn primary" onClick={() => addPage(notebook.id, 'testo')}>
                + Nuova pagina in {notebook.name}
              </button>
            )}
          </div>
        )}
      </main>
      {modal?.kind === 'notebook' && (
        <NotebookModal
          notebook={modal.notebook}
          onSave={(values) => saveNotebook(values, modal.notebook)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'folder' && (
        <FolderModal
          folder={modal.folder}
          onSave={(name) => saveFolder(modal.notebookId, name, modal.folder)}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.kind === 'about' && <AboutModal onClose={() => setModal(null)} />}
      <KeyboardCloser />
      {modal?.kind === 'confirm' && (
        <ConfirmModal message={modal.message} onConfirm={modal.onConfirm} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
