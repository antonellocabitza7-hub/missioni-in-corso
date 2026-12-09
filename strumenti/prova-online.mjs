// Prova l'app pubblicata (indirizzo vero) come su due telefoni larghi 390 px:
//   node strumenti/prova-online.mjs
// Antonello prepara un link, Giorgia lo apre e compie la missione, Antonello apre il link di ritorno.
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const BASE = process.argv[2] || "https://antonellocabitza7-hub.github.io/missioni-in-corso/";
const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const uscita = join(radice, "prove", "online");
mkdirSync(uscita, { recursive: true });
const eseguibile = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((b) => existsSync(b));
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
let passati = 0;
const falliti = [];
const controlla = (cosa, vero) => { if (vero) { passati++; console.log("  ok  " + cosa); } else { falliti.push(cosa); console.log("  NO  " + cosa); } };

const browser = await puppeteer.launch({ executablePath: eseguibile, headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"] });
async function telefono(chi) {
  const contesto = await browser.createBrowserContext();
  const page = await contesto.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const altrove = new Set();
  page.on("request", (r) => { const h = new URL(r.url()).hostname; if (h && h !== new URL(BASE).hostname) altrove.add(h); });
  page.on("pageerror", (e) => { falliti.push(chi + ": errore nella pagina: " + e.message); });
  const apri = async (url) => { await page.goto(url, { waitUntil: "load" }); await page.waitForFunction(() => window.__pronta === true, { timeout: 90000 }); await pausa(600); };
  const tocca = async (sel) => { await page.waitForSelector(sel, { visible: true, timeout: 20000 }); await page.click(sel); await pausa(300); };
  const foto = async (nome) => { await pausa(1200); await page.screenshot({ path: join(uscita, nome + ".png") }); console.log("  foto", nome + ".png"); };
  return { chi, page, apri, tocca, foto, altrove };
}

try {
  const A = await telefono("antonello"), G = await telefono("giorgia");
  console.log("Indirizzo: " + BASE);
  await A.apri(BASE);
  controlla("la pagina pubblicata si apre e la mappa è pronta", true);
  await A.foto("1-antonello-primo-avvio");
  // Antonello prepara una missione con le regole vere dell'app e ne ricava il link
  const link = await A.page.evaluate(async () => {
    const { pulisciMissione } = await import("./js/logica.js");
    const { creaLink } = await import("./js/codifica.js");
    const { LUOGHI_PERDAS } = await import("./js/luoghi-perdas.js");
    const l = LUOGHI_PERDAS.find((x) => x.id === "market");
    const m = pulisciMissione({ id: "provaonline01", da: "a", titolo: "Prova dal vivo", tipo: "spesa", punti: 2, premio: "Un caffè", obiettivi: [{ testo: "Pane e latte", luogo: { nome: l.nome, lat: l.lat, lng: l.lng } }] });
    return creaLink(location.origin + location.pathname, m, { a: "Antonello", b: "Giorgia" });
  });
  controlla("il link sta sotto l'indirizzo pubblico e la missione è dopo il #", link.startsWith(BASE + "#m="));
  await G.apri(link);
  await G.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 20000 });
  controlla("Giorgia riceve la missione senza registrarsi", true);
  await G.foto("2-giorgia-nuova-missione");
  await G.tocca('[data-az="accetta"]');
  await G.foto("3-giorgia-missione-al-market");
  controlla("la missione è al Market (Crai)", (await G.page.$eval(".fatti", (el) => el.innerText)).includes("Market"));
  await G.tocca('[data-az="compiuta"]');
  await G.page.waitForSelector('#strato[data-tipo="festa"]', { timeout: 20000 });
  await G.foto("4-giorgia-festa");
  const ritorno = await G.page.$eval('[data-az="copia-link"]', (el) => el.dataset.link);
  await A.apri(ritorno);
  await A.page.waitForSelector('#strato[data-tipo="compiuta-ricevuta"]', { timeout: 20000 });
  controlla("Antonello vede la missione compiuta con il link di ritorno", true);
  await A.foto("5-antonello-compiuta");
  const sw = await G.page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()));
  controlla("la parte che fa funzionare l'app senza rete è attiva", sw);
  const bacheca = await G.page.evaluate(async () => (await import("./js/bacheca.js")).BACHECA.length);
  controlla("la bacheca pubblicata ha le missioni pronte (" + bacheca + ")", bacheca > 5);
  // piante di casa: online non ce n'è nessuna; si prova il link privato con una pianta inventata
  const P = await telefono("piante");
  await P.apri(BASE);
  const linkPiante = await P.page.evaluate(async () => {
    const { creaLinkPacchetto } = await import("./js/piante.js");
    return creaLinkPacchetto(location.origin + location.pathname, {
      luoghi: [{ id: "casaprova", nome: "Casa di prova", lat: 39.67847, lng: 9.44175, icona: "casa" }],
      piante: [{ id: "prova", nome: "Casa di prova", piano: "Piano terra", ancore: [[39.67847, 9.44175]], stanze: [{ id: "cucina", nome: "Cucina", p: [0, 0, 60, 0, 60, 50, 0, 50] }, { id: "sala", nome: "Sala", p: [60, 0, 140, 0, 140, 50, 60, 50] }] }],
    });
  });
  await P.page.goto(linkPiante);
  await pausa(1200);
  const conPiante = await P.page.evaluate(() => JSON.parse(localStorage.getItem("missioni-in-corso:v1")));
  controlla("il link privato delle piante funziona sull'app pubblicata (pianta inventata)", conPiante?.piante?.length === 1 && conPiante.luoghi.some((l) => l.id === "casaprova"));
  await P.foto("6-piante-caricate");
  const senza = await G.page.evaluate(() => JSON.parse(localStorage.getItem("missioni-in-corso:v1")));
  controlla("chi non ha aperto il link privato non ha nessuna pianta e nessun luogo di casa", (senza?.piante ?? []).length === 0 && (senza?.luoghi ?? []).length === 0);
  const siti = [...new Set([...A.altrove, ...G.altrove, ...P.altrove])].sort();
  console.log("  altri siti contattati: " + (siti.join(", ") || "nessuno"));
  controlla("solo mappa e ricerca indirizzi, nient'altro", siti.every((h) => h === "tiles.openfreemap.org" || h === "nominatim.openstreetmap.org"));
} catch (e) {
  falliti.push("la prova si è interrotta: " + e.message);
  console.log("INTERROTTA: " + e.message);
}
await browser.close();
console.log("\nControlli passati: " + passati);
if (falliti.length) { console.log("Da sistemare:"); for (const f of falliti) console.log(" - " + f); process.exit(1); }
console.log("Tutto a posto.");
