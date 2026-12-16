import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import PageView from './components/PageView.jsx';
import { NotebookModal, ConfirmModal, AboutModal } from './components/Modal.jsx';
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

  const addPage = useCallback((notebookId, type) => {
    const page = {
      id: uid(),
      title: { mappa: 'Nuova mappa', arduino: 'Nuovo sketch Arduino', schema: 'Nuovo schema elettrico' }[type] ?? 'Nuova pagina',
      type,
      content: type === 'mappa' ? { nodes: [], edges: [] } : null,
      updatedAt: Date.now(),
    };
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => (nb.id === notebookId ? { ...nb, pages: [...nb.pages, page] } : nb)),
      selected: { notebookId, pageId: page.id },
    }));
  }, []);

  const movePage = useCallback((notebookId, pageId, delta) => {
    setData((d) => ({
      ...d,
      notebooks: d.notebooks.map((nb) => {
        if (nb.id !== notebookId) return nb;
        const i = nb.pages.findIndex((pg) => pg.id === pageId);
        const j = i + delta;
        if (i < 0 || j < 0 || j >= nb.pages.length) return nb;
        const pages = [...nb.pages];
        [pages[i], pages[j]] = [pages[j], pages[i]];
        return { ...nb, pages };
      }),
    }));
  }, []);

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
      {modal?.kind === 'about' && <AboutModal onClose={() => setModal(null)} />}
      <KeyboardCloser />
      {modal?.kind === 'confirm' && (
        <ConfirmModal message={modal.message} onConfirm={modal.onConfirm} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
