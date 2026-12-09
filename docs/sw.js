// Fa funzionare l'app anche senza rete: tiene sul telefono le pagine dell'app e i pezzi di mappa già visti.
// Niente dati personali passano da qui: le missioni stanno nella memoria del telefono.
const GUSCIO = "missioni-guscio-v1"; // pagine e programmi dell'app
const FISSI = "missioni-fissi-v1"; // caratteri, icone, motore della mappa: cambiano di rado (se cambiano, alzare il numero)
const MAPPA = "missioni-mappa-v1"; // pezzi di mappa già visti
const MAX_MAPPA = 700;

const DA_TENERE = [
  "./", "index.html", "manifest.webmanifest", "css/app.css",
  "js/prima.js", "js/app.js", "js/nucleo.js", "js/archivio.js", "js/logica.js", "js/codifica.js", "js/testi.js",
  "js/tema.js", "js/stile-mappa.js", "js/mappa.js", "js/viste.js", "js/modulo.js", "js/strati.js", "js/festa.js",
  "js/immagine.js", "js/icone.js", "js/icone-dati.js", "js/luoghi.js", "js/luoghi-perdas.js", "js/bacheca.js", "js/piante.js",
];
const DA_TENERE_FISSI = [
  "vendor/maplibre-gl.css", "vendor/maplibre-gl.mjs", "vendor/maplibre-gl-worker.mjs", "vendor/lz-string.mjs",
  "fonts/fraunces-latin-full-normal.woff2", "fonts/fraunces-latin-full-italic.woff2", "fonts/figtree-latin-wght-normal.woff2",
  "icone/icona-192.png", "icone/icona-512.png", "icone/icona-apple.png",
];

async function metti(nome, elenco) {
  const cassa = await caches.open(nome);
  // uno alla volta: se un file manca, gli altri si salvano lo stesso
  await Promise.all(elenco.map((u) => cassa.add(new Request(u, { cache: "reload" })).catch(() => {})));
}

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([metti(GUSCIO, DA_TENERE), metti(FISSI, DA_TENERE_FISSI)]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  const buone = [GUSCIO, FISSI, MAPPA];
  e.waitUntil(
    caches.keys()
      .then((nomi) => Promise.all(nomi.filter((n) => n.startsWith("missioni-") && !buone.includes(n)).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

async function salva(nome, richiesta, risposta) {
  if (!risposta || !risposta.ok) return;
  const cassa = await caches.open(nome);
  await cassa.put(richiesta, risposta);
  if (nome === MAPPA && Math.random() < 0.04) {
    const chiavi = await cassa.keys();
    for (const k of chiavi.slice(0, Math.max(0, chiavi.length - MAX_MAPPA))) await cassa.delete(k);
  }
}

// Prima la rete (così gli aggiornamenti arrivano subito); se manca o è lenta, la copia salvata.
async function primaRete(richiesta, nome, attesa = 2500) {
  const salvata = await caches.match(richiesta, { ignoreSearch: true });
  const dallaRete = fetch(richiesta).then((r) => { salva(nome, richiesta, r.clone()).catch(() => {}); return r; });
  if (!salvata) {
    try { return await dallaRete; } catch (err) {
      if (richiesta.mode === "navigate") { const pagina = await caches.match("./"); if (pagina) return pagina; }
      throw err;
    }
  }
  dallaRete.catch(() => {});
  const lenta = new Promise((ok) => setTimeout(() => ok(null), attesa));
  const prima = await Promise.race([dallaRete.catch(() => null), lenta]);
  return prima && prima.ok ? prima : salvata;
}

// Prima la copia salvata (cose che non cambiano); se non c'è, la rete.
async function primaCopia(richiesta, nome) {
  const salvata = await caches.match(richiesta);
  if (salvata) return salvata;
  const r = await fetch(richiesta);
  salva(nome, richiesta, r.clone()).catch(() => {});
  return r;
}

self.addEventListener("fetch", (e) => {
  const richiesta = e.request;
  if (richiesta.method !== "GET") return;
  const url = new URL(richiesta.url);
  if (url.origin === self.location.origin) {
    if (/\/(vendor|fonts|icone)\//.test(url.pathname)) e.respondWith(primaCopia(richiesta, FISSI));
    else e.respondWith(primaRete(richiesta, GUSCIO));
  } else if (url.hostname === "tiles.openfreemap.org") {
    // l'elenco dei pezzi di mappa cambia ogni tanto: quello si chiede alla rete, i pezzi no
    if (url.pathname === "/planet") e.respondWith(primaRete(richiesta, MAPPA, 4000));
    else e.respondWith(primaCopia(richiesta, MAPPA));
  }
  // la ricerca degli indirizzi passa sempre e solo dalla rete
});
