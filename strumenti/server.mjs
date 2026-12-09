// Piccolo server locale per provare l'app sul PC:  node strumenti/server.mjs
// Serve la cartella del progetto su http://localhost:4173 (l'app è in /docs/).
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { dirname, extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const porta = Number(process.env.PORT || process.argv[2] || 4173);
const TIPI = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".mp3": "audio/mpeg",
  ".md": "text/plain; charset=utf-8",
};

createServer(async (richiesta, risposta) => {
  try {
    const url = new URL(richiesta.url, "http://localhost");
    let percorso = normalize(join(radice, decodeURIComponent(url.pathname)));
    if (percorso !== radice && !percorso.startsWith(radice + sep)) throw new Error("fuori cartella");
    if (percorso.split(sep).includes("node_modules")) throw new Error("non servito");
    const info = await stat(percorso);
    if (info.isDirectory()) {
      if (!url.pathname.endsWith("/")) {
        risposta.writeHead(302, { Location: url.pathname + "/" + url.search });
        risposta.end();
        return;
      }
      percorso = join(percorso, "index.html");
    }
    const dati = await readFile(percorso);
    risposta.writeHead(200, {
      "Content-Type": TIPI[extname(percorso).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    risposta.end(dati);
  } catch {
    risposta.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    risposta.end("Non trovato");
  }
}).listen(porta, () => console.log("Server pronto: http://localhost:" + porta + "/docs/"));
