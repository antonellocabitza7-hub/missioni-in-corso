// Piante di casa: il link privato, la stanza dentro la missione, e la riservatezza (niente piante vere nel codice pubblico).
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pulisciPiante, piantaDelLuogo, stanzaDi, disegnaPianta, creaLinkPacchetto, leggiPacchetto, uniscePacchetto, LIMITI_PIANTE } from "../docs/js/piante.js";
import { pulisciMissione, nomeLuogo } from "../docs/js/logica.js";
import { creaLink, leggiLink } from "../docs/js/codifica.js";
import { caricaPacchetto } from "../docs/js/archivio.js";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const esempio = JSON.parse(readFileSync(join(radice, "strumenti", "esempio-piante.json"), "utf8"));
const BASE = "https://esempio.it/app/";
const NOMI = { a: "Antonello", b: "Giorgia" };

test("il link privato porta piante e luoghi da un telefono all'altro, uguali", () => {
  const link = creaLinkPacchetto(BASE, esempio);
  assert.match(link, /^https:\/\/esempio\.it\/app\/#p=[A-Za-z0-9_-]+$/, "solo caratteri sicuri, dopo il segno #");
  const letto = leggiPacchetto("Guarda qui: " + link + " ciao");
  assert.equal(letto.luoghi.length, 1);
  assert.deepEqual(letto.luoghi[0], { id: "casaprova", nome: "Casa di prova", lat: 39.67847, lng: 9.44175, icona: "casa" });
  assert.equal(letto.piante.length, 1);
  const p = letto.piante[0];
  assert.equal(p.nome, "Casa di prova");
  assert.equal(p.piano, "Piano terra");
  assert.deepEqual(p.stanze.map((s) => s.nome), ["Cucina", "Soggiorno", "Corridoio", "Camera", "Bagno"]);
  assert.deepEqual(p.stanze[0].p, [0, 0, 60, 0, 60, 50, 0, 50]);
  assert.deepEqual(p.varchi, [[60, 0, 60, 30]], "anche il tratto senza muro tra cucina e soggiorno");
});

test("un link che non è di piante viene ignorato, uno rovinato dà un errore chiaro", () => {
  assert.equal(leggiPacchetto("https://esempio.it/app/"), null);
  assert.equal(leggiPacchetto("https://esempio.it/app/#m=abc"), null);
  assert.throws(() => leggiPacchetto(BASE + "#p=questononvale"), /rovinato|non contiene/);
});

test("le piante sporche vengono ripulite e quelle sbagliate scartate", () => {
  const pulite = pulisciPiante([
    { id: "ok", nome: "  Casa   bella  ", ancore: [[39.68, 9.44], ["x", 1]], stanze: [{ id: "a", nome: "Sala", p: [0, 0, 10.4, 0, 10, 10] }, { id: "a", nome: "Doppia", p: [0, 0, 1, 0, 1, 1] }, { id: "b", nome: "Due punti", p: [0, 0, 1, 1] }] },
    { id: "ok", nome: "Stesso codice", stanze: [{ id: "a", nome: "Sala", p: [0, 0, 1, 0, 1, 1] }] },
    { id: "senza stanze", nome: "No", stanze: [] },
    { id: "vuota", nome: "Vuota", stanze: [] },
    "robaccia",
    null,
  ]);
  assert.equal(pulite.length, 1);
  assert.equal(pulite[0].nome, "Casa bella");
  assert.deepEqual(pulite[0].ancore, [[39.68, 9.44]]);
  assert.deepEqual(pulite[0].stanze, [{ id: "a", nome: "Sala", p: [0, 0, 10, 0, 10, 10] }]);
  const tante = pulisciPiante(Array.from({ length: 20 }, (_, i) => ({ id: "p" + i, nome: "P" + i, stanze: [{ id: "a", nome: "A", p: [0, 0, 1, 0, 1, 1] }] })));
  assert.equal(tante.length, LIMITI_PIANTE.piante);
});

test("la pianta si trova dal luogo, e non si confonde con un luogo vicino", () => {
  const piante = pulisciPiante(esempio.piante);
  assert.equal(piantaDelLuogo(piante, { nome: "Casa di prova", lat: 39.67847, lng: 9.44175 })?.id, "prova");
  assert.equal(piantaDelLuogo(piante, { nome: "Il vicino", lat: 39.6786, lng: 9.44175 }), null, "a 15 metri non è più casa");
  assert.equal(piantaDelLuogo(piante, { nome: "Altrove", lat: 41.9, lng: 12.5, stanza: { p: "prova", s: "bagno", n: "Bagno" } })?.id, "prova", "con la stanza scelta vale la pianta della stanza");
  assert.equal(piantaDelLuogo(piante, null), null);
  assert.equal(stanzaDi(piante[0], "camera").nome, "Camera");
  assert.equal(stanzaDi(piante[0], "cantina"), null);
});

test("il disegno ha una forma per stanza, accende quella scelta e non lascia passare codice", () => {
  const [pianta] = pulisciPiante([{ ...esempio.piante[0], stanze: [...esempio.piante[0].stanze, { id: "x", nome: '<img src=x onerror="alert(1)">', p: [0, 120, 140, 120, 140, 160, 0, 160] }] }]);
  const svg = disegnaPianta(pianta, { scelta: "bagno", tocca: true, i: 2 });
  assert.equal((svg.match(/<polygon /g) || []).length, 6);
  assert.equal((svg.match(/class="stanza accesa"/g) || []).length, 1);
  assert.match(svg, /data-az="stanza" data-i="2" data-s="bagno"[^>]*aria-pressed="true"/);
  assert.match(svg, />Soggiorno<\/text>/);
  assert.ok(!svg.includes("<img"), "i nomi sono scritti come testo, non come codice");
  assert.match(svg, /class="varco"/);
  const fermo = disegnaPianta(pianta, { scelta: "bagno", nomi: false });
  assert.ok(!fermo.includes("data-az") && !fermo.includes("<text"), "la miniatura non ha pulsanti né scritte");
});

test("la stanza viaggia dentro il link della missione, e i link senza stanza restano validi", () => {
  const m = pulisciMissione({
    id: "abc123", titolo: "Bucato in missione", da: "a", tipo: "casa", punti: 1, premio: "Un caffè", creata: 1765000000000,
    obiettivi: [{ testo: "Stendi i panni", luogo: { nome: "Casa", lat: 39.67847, lng: 9.44175, stanza: { p: "casa", s: "balcone", n: "Balcone" } } }, { testo: "Poi alla posta", luogo: { nome: "Poste", lat: 39.67895, lng: 9.44157 } }],
  });
  assert.deepEqual(m.obiettivi[0].luogo.stanza, { p: "casa", s: "balcone", n: "Balcone" });
  assert.equal(nomeLuogo(m.obiettivi[0].luogo), "Balcone, Casa");
  assert.equal(nomeLuogo(m.obiettivi[1].luogo), "Poste");
  const letta = leggiLink(creaLink(BASE, m, NOMI)).missione;
  assert.deepEqual(letta.obiettivi[0].luogo, { nome: "Casa", lat: 39.67847, lng: 9.44175, stanza: { p: "casa", s: "balcone", n: "Balcone" } });
  assert.deepEqual(letta.obiettivi[1].luogo, { nome: "Poste", lat: 39.67895, lng: 9.44157 }, "senza stanza il luogo resta com'era");
  // una stanza scritta male non rompe la missione: resta il luogo
  const storta = pulisciMissione({ ...m, obiettivi: [{ testo: "x", luogo: { nome: "Casa", lat: 39.68, lng: 9.44, stanza: { p: "CASA!", s: "", n: "" } } }] });
  assert.equal(storta.obiettivi[0].luogo.stanza, undefined);
});

test("caricare il pacchetto due volte non crea doppioni e non tocca missioni e luoghi già salvati", () => {
  const prima = { luoghi: [{ id: "mio1234", nome: "Orto", lat: 39.7, lng: 9.5 }], piante: [], missioni: { x: 1 }, nomi: NOMI };
  const una = caricaPacchetto(prima, esempio);
  const due = caricaPacchetto(una, leggiPacchetto(creaLinkPacchetto(BASE, esempio)));
  assert.deepEqual(due.luoghi.map((l) => l.nome), ["Casa di prova", "Orto"]);
  assert.equal(due.luoghi[0].icona, "casa");
  assert.equal(due.piante.length, 1);
  assert.deepEqual(due.missioni, { x: 1 });
  const r = uniscePacchetto([], pulisciPiante([{ id: "prova", nome: "Vecchia", stanze: [{ id: "a", nome: "A", p: [0, 0, 1, 0, 1, 1] }] }]), esempio);
  assert.equal(r.piante.length, 1);
  assert.equal(r.piante[0].nome, "Casa di prova", "vince la pianta nuova");
});

test("riservatezza: nel codice pubblico non ci sono le piante vere né il luogo di casa", () => {
  const ignorati = readFileSync(join(radice, ".gitignore"), "utf8");
  assert.match(ignorati, /^privato\/$/m, "la cartella privato resta fuori da GitHub");
  // tutto quello che va su GitHub: l'app (docs), gli strumenti, le prove, il LEGGIMI
  const tutti = [];
  const fuori = new Set(["node_modules", "privato", "prove", ".git", "vendor"]);
  const gira = (c) => {
    for (const f of readdirSync(c)) {
      const p = join(c, f);
      if (statSync(p).isDirectory()) { if (!fuori.has(f)) gira(p); }
      else if (/\.(js|mjs|cjs|json|html|css|md|webmanifest)$/.test(f) && f !== "package-lock.json") tutti.push(p);
    }
  };
  gira(radice);
  assert.ok(tutti.length > 20, "trovati i file da controllare");
  const privato = join(radice, "privato", "casa.json");
  const vere = existsSync(privato) ? JSON.parse(readFileSync(privato, "utf8")) : null;
  const app = join(radice, "docs");
  for (const f of tutti) {
    const testo = readFileSync(f, "utf8");
    if (f.startsWith(app)) assert.ok(!/"stanze"\s*:\s*\[\s*\{/.test(testo), f + ": niente elenco di stanze nel codice dell'app");
    for (const l of vere?.luoghi ?? []) assert.ok(!testo.includes(String(l.lat)) || !testo.includes(String(l.lng)), f + ": niente coordinate di casa");
    for (const p of vere?.piante ?? []) for (const s of p.stanze) assert.ok(!testo.includes(s.p.join(",")) && !testo.includes(s.p.join(", ")), f + ": niente contorni delle stanze vere");
  }
});
