// Indirizzo interno "app://quaderno/…" che serve SOLO i file del programma (cartella dist).
// Serve perché Python (WebAssembly) e alcune funzioni del browser non funzionano con file:// .
const { protocol, net } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const SCHEME = 'app';
const APP_URL = `${SCHEME}://quaderno/index.html`;

const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.zip': 'application/zip',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

// Va chiamata prima che l'app sia pronta.
function registerScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
  ]);
}

// Va chiamata dopo app.whenReady().
function serveFolder(rootDir) {
  const root = path.resolve(rootDir);
  protocol.handle(SCHEME, async (request) => {
    const { pathname } = new URL(request.url);
    const file = path.resolve(root, '.' + decodeURIComponent(pathname));
    // Niente "../": non si esce mai dalla cartella del programma.
    if (file !== root && !file.startsWith(root + path.sep)) return new Response('Non trovato', { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    if (!res.ok) return res;
    const type = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
    return new Response(res.body, { status: 200, headers: { 'content-type': type } });
  });
}

module.exports = { registerScheme, serveFolder, APP_URL };
