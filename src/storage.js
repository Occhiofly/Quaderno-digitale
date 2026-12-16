// Salvataggio: nell'app desktop usa il disco (tramite Electron),
// nel browser (solo per prove) usa localStorage.
const api = window.quaderno;
const KEY = 'quaderno-dati';

export const isDesktop = Boolean(api);

export async function loadData() {
  if (api) return api.load();
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export async function saveData(data) {
  const json = JSON.stringify(data);
  if (api) return api.save(json);
  localStorage.setItem(KEY, json);
}

// options.landscape: foglio orizzontale (es. per una mappa larga).
export async function exportPDF(title, options = {}) {
  if (api) return api.exportPDF(title, options);
  window.print();
}

export function onBeforeClose(callback) {
  api?.onBeforeClose(callback);
}

export function openDataFolder() {
  api?.openDataFolder();
}

export const uid = () => crypto.randomUUID();
