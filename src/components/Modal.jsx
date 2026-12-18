import { useEffect, useState } from 'react';

const ICONS = ['📐', '➗', '⚡', '🔌', '💻', '📖', '✍️', '🌍', '🏛️', '🧪', '🧬', '🇬🇧', '🎨', '🎵', '⚽', '📝'];
const COLORS = ['#2563eb', '#ea580c', '#16a34a', '#dc2626', '#7c3aed', '#db2777', '#0891b2', '#ca8a04', '#475569'];
const PAPERS = [
  { id: 'quadretti', label: 'Quadretti', hint: 'per matematica' },
  { id: 'righe', label: 'Righe', hint: 'per scrivere testi' },
  { id: 'bianco', label: 'Bianco', hint: 'foglio pulito' },
];

function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function NotebookModal({ notebook, onSave, onClose }) {
  const [name, setName] = useState(notebook?.name ?? '');
  const [icon, setIcon] = useState(notebook?.icon ?? ICONS[0]);
  const [color, setColor] = useState(notebook?.color ?? COLORS[0]);
  const [paper, setPaper] = useState(notebook?.paper ?? 'righe');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), icon, color, paper });
    onClose();
  };

  return (
    <Modal title={notebook ? 'Modifica quaderno' : 'Nuovo quaderno'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          Materia
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Es. Storia, Inglese…" />
        </label>

        <div className="field">
          <span>Icona</span>
          <div className="choices">
            {ICONS.map((i) => (
              <button type="button" key={i} className={`choice ${icon === i ? 'on' : ''}`} onClick={() => setIcon(i)}>
                {i}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Colore</span>
          <div className="choices">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                className={`swatch ${color === c ? 'on' : ''}`}
                style={{ background: c }}
                onClick={() => setColor(c)}
                aria-label={c}
              />
            ))}
          </div>
        </div>

        <div className="field">
          <span>Tipo di foglio</span>
          <div className="choices">
            {PAPERS.map((pp) => (
              <button
                type="button"
                key={pp.id}
                className={`paper-choice paper-${pp.id} ${paper === pp.id ? 'on' : ''}`}
                onClick={() => setPaper(pp.id)}
              >
                <strong>{pp.label}</strong>
                <small>{pp.hint}</small>
              </button>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Annulla
          </button>
          <button type="submit" className="btn primary" disabled={!name.trim()}>
            {notebook ? 'Salva' : 'Crea quaderno'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function AboutModal({ onClose }) {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    window.quaderno?.info().then(setInfo);
  }, []);

  return (
    <Modal title="Informazioni" onClose={onClose}>
      <div className="about">
        <img src="./icon.png" alt="" width="88" height="88" />
        <div>
          <div className="about-name">Quaderno Digitale</div>
          <div className="about-version">
            Versione {__APP_VERSION__}
            {info?.portable && ' · portatile (chiavetta USB)'}
          </div>
        </div>
      </div>
      <p>
        Un quaderno per studiare e fare i compiti con la tastiera invece che con la penna. Dentro ci sono i quaderni per
        materia, le formule di matematica e le espressioni svolte passo per passo, le mappe concettuali, la programmazione
        in JavaScript e Python, Arduino con il simulatore dei circuiti e gli schemi elettrici.
      </p>
      {info && <p className="about-data">I quaderni sono salvati in: {info.dataDir}</p>}
      <div className="modal-actions">
        <button className="btn primary" autoFocus onClick={onClose}>
          Chiudi
        </button>
      </div>
    </Modal>
  );
}

export function FolderModal({ folder, onSave, onClose }) {
  const [name, setName] = useState(folder?.name ?? '');

  const submit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(name.trim());
    onClose();
  };

  return (
    <Modal title={folder ? 'Rinomina cartella' : 'Nuova cartella'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          Nome della cartella
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Es. Esercizio 1, Verifica, Compiti…" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>
            Annulla
          </button>
          <button type="submit" className="btn primary" disabled={!name.trim()}>
            {folder ? 'Salva' : 'Crea cartella'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmModal({ message, onConfirm, onClose }) {
  return (
    <Modal title="Sei sicuro?" onClose={onClose}>
      <p>{message}</p>
      <div className="modal-actions">
        <button className="btn" autoFocus onClick={onClose}>
          Annulla
        </button>
        <button
          className="btn danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          Elimina
        </button>
      </div>
    </Modal>
  );
}
