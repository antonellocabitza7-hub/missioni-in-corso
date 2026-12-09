// Test automatici:  npm test
// Controllano che i link delle missioni si scrivano e si rileggano senza perdere niente,
// e che punti, doppioni e classifica seguano le regole.
import test from "node:test";
import assert from "node:assert/strict";
import { codifica, decodifica, creaLink, leggiLink } from "../docs/js/codifica.js";
import {
  pulisciMissione, unisci, segnaCompiuta, classifica, totali, elenchi, mesiConPunti,
  distanzaMetri, formattaDistanza, scadenzaInParole, nuovoId, altro,
} from "../docs/js/logica.js";

const NOMI = { a: "Antonello", b: "Giorgia" };
const base = () => ({
  id: "abc123xyz0",
  da: "a",
  titolo: "Ritira il pacco",
  obiettivi: [
    { testo: "Vai all'ufficio postale", dettagli: "Il codice è sul frigo", luogo: { nome: "Ufficio Postale, via Colombo 9", lat: 39.6789475, lng: 9.4415692 } },
    { testo: "Portalo a casa intero", dettagli: "", luogo: null },
  ],
  tipo: "commissione",
  punti: 2,
  premio: "Il film lo scegli tu",
  scadenza: "2026-12-09T18:00",
  dolce: false,
  creata: 1796824952000,
  stato: "aperta",
});

test("il link va e torna senza perdere niente", () => {
  const codice = codifica(base(), NOMI);
  const { missione, nomi } = decodifica(codice);
  assert.deepEqual(nomi, NOMI);
  assert.equal(missione.id, "abc123xyz0");
  assert.equal(missione.da, "a");
  assert.equal(missione.titolo, "Ritira il pacco");
  assert.equal(missione.tipo, "commissione");
  assert.equal(missione.punti, 2);
  assert.equal(missione.premio, "Il film lo scegli tu");
  assert.equal(missione.scadenza, "2026-12-09T18:00");
  assert.equal(missione.creata, 1796824952000);
  assert.equal(missione.stato, "aperta");
  assert.equal(missione.obiettivi.length, 2);
  assert.deepEqual(missione.obiettivi[0].luogo, { nome: "Ufficio Postale, via Colombo 9", lat: 39.67895, lng: 9.44157 });
  assert.equal(missione.obiettivi[1].luogo, null);
});

test("il link contiene solo caratteri sicuri per WhatsApp", () => {
  const codice = codifica({ ...base(), titolo: "Caffè & cornetto ☕ per “noi” <3", premio: "Bacio 💛 + cena àèìòù" }, NOMI);
  assert.match(codice, /^[A-Za-z0-9_-]+$/);
  const { missione } = decodifica(codice);
  assert.equal(missione.titolo, "Caffè & cornetto ☕ per “noi” <3");
  assert.equal(missione.premio, "Bacio 💛 + cena àèìòù");
});

test("il link resta corto", () => {
  const link = creaLink("https://esempio.it/missioni/", base(), NOMI);
  assert.ok(link.startsWith("https://esempio.it/missioni/#m="));
  assert.ok(link.length < 700, "link di " + link.length + " caratteri");
});

test("creaLink toglie un eventuale # già presente", () => {
  const link = creaLink("https://esempio.it/app/#m=vecchio", base(), NOMI);
  assert.equal(link.split("#").length, 2);
});

test("leggiLink trova la missione anche dentro un messaggio incollato", () => {
  const link = creaLink("https://esempio.it/app/", base(), NOMI);
  const messaggio = "🎯 Nuova missione per te!\n" + link + "\nA dopo";
  assert.equal(leggiLink(messaggio).missione.titolo, "Ritira il pacco");
  assert.equal(leggiLink("https://esempio.it/app/"), null);
  assert.equal(leggiLink(""), null);
});

test("un link rovinato dà un errore chiaro e non una missione a metà", () => {
  const codice = codifica(base(), NOMI);
  assert.throws(() => decodifica(codice.slice(0, 20)), /rovinato|valida/);
  assert.throws(() => decodifica("ciao"), /rovinato|valida/);
  assert.throws(() => decodifica(""), /rovinato|valida/);
  assert.throws(() => leggiLink("https://x.it/#m=AAAA"), /rovinato|valida/);
});

test("un link di una versione futura viene rifiutato con spiegazione", async () => {
  const LZ = (await import("../docs/vendor/lz-string.mjs")).default;
  const futuro = LZ.compressToEncodedURIComponent(JSON.stringify([99, "abc123xyz0"]));
  assert.throws(() => decodifica(futuro), /versione più nuova/);
});

test("i dati strani dentro un link vengono rimessi in riga", async () => {
  const LZ = (await import("../docs/vendor/lz-string.mjs")).default;
  const finto = [1, "abc123xyz0", 7, "A".repeat(99), 12, "T".repeat(500), 42, 99, "P".repeat(500), "domani", "x",
    [["o", "d", "luogo", 999, 999], "non-un-obiettivo", ["o2", "d2", "ok", 39.68, 9.44], [], [], [], [], []], 5, 0, 0];
  const { missione, nomi } = decodifica(LZ.compressToEncodedURIComponent(JSON.stringify(finto)));
  assert.equal(nomi.a.length, 16);
  assert.equal(nomi.b, "12");
  assert.equal(missione.da, "a");
  assert.equal(missione.titolo.length, 60);
  assert.equal(missione.tipo, "commissione");
  assert.equal(missione.punti, 1);
  assert.equal(missione.premio.length, 80);
  assert.equal(missione.scadenza, "");
  assert.equal(missione.obiettivi[0].luogo, null, "coordinate impossibili scartate");
  assert.deepEqual(missione.obiettivi[1].luogo, { nome: "ok", lat: 39.68, lng: 9.44 });
  assert.ok(missione.obiettivi.length <= 5);
});

test("una missione senza titolo o senza codice non passa", () => {
  assert.throws(() => pulisciMissione({ ...base(), titolo: "   " }));
  assert.throws(() => pulisciMissione({ ...base(), id: "" }));
  assert.throws(() => pulisciMissione({ ...base(), id: "<script>" }));
  assert.throws(() => pulisciMissione(null));
});

test("regalo e sorpresa nascono col tono dolce, le altre col tono scherzoso", () => {
  const m = base();
  delete m.dolce;
  assert.equal(pulisciMissione({ ...m, tipo: "sorpresa" }).dolce, true);
  assert.equal(pulisciMissione({ ...m, tipo: "regalo" }).dolce, true);
  assert.equal(pulisciMissione({ ...m, tipo: "auto" }).dolce, false);
  assert.equal(pulisciMissione({ ...m, tipo: "auto", dolce: true }).dolce, true);
});

test("aprire due volte lo stesso link non crea doppioni", () => {
  const { missione } = decodifica(codifica(base(), NOMI));
  const primo = unisci({}, missione);
  assert.equal(primo.esito, "nuova");
  const secondo = unisci(primo.missioni, decodifica(codifica(base(), NOMI)).missione);
  assert.equal(secondo.esito, "gia-presente");
  assert.equal(Object.keys(secondo.missioni).length, 1);
});

test("il link di ritorno segna la missione come compiuta sul telefono di chi l'ha assegnata", () => {
  const sulMio = unisci({}, base()).missioni;
  const fattaDaLei = segnaCompiuta(pulisciMissione(base()), 1796830000000);
  const ritorno = decodifica(codifica(fattaDaLei, NOMI)).missione;
  assert.equal(ritorno.stato, "compiuta");
  const dopo = unisci(sulMio, ritorno);
  assert.equal(dopo.esito, "compiuta-ora");
  assert.equal(dopo.missioni.abc123xyz0.stato, "compiuta");
  assert.equal(dopo.missioni.abc123xyz0.compiutaIl, 1796830000000);
  // riaprire il vecchio link "da fare" non la fa tornare aperta
  const vecchio = unisci(dopo.missioni, base());
  assert.equal(vecchio.esito, "gia-presente");
  assert.equal(vecchio.missioni.abc123xyz0.stato, "compiuta");
  // riaprire due volte il link di ritorno non raddoppia i punti
  const bis = unisci(dopo.missioni, ritorno);
  assert.equal(bis.esito, "gia-presente");
  assert.equal(totali(bis.missioni).b, 2);
});

test("i punti vanno a chi compie la missione, nel mese in cui la compie", () => {
  const dic = new Date(2026, 11, 9, 15).getTime();
  const nov = new Date(2026, 10, 30, 23).getTime();
  let missioni = {};
  missioni = unisci(missioni, segnaCompiuta(pulisciMissione({ ...base(), id: "aaaaaa1", da: "a", punti: 2 }), dic)).missioni;
  missioni = unisci(missioni, segnaCompiuta(pulisciMissione({ ...base(), id: "aaaaaa2", da: "b", punti: 3, premio: "" }), dic)).missioni;
  missioni = unisci(missioni, segnaCompiuta(pulisciMissione({ ...base(), id: "aaaaaa3", da: "a", punti: 1 }), nov)).missioni;
  missioni = unisci(missioni, pulisciMissione({ ...base(), id: "aaaaaa4", da: "a", punti: 3 })).missioni;
  const dicembre = classifica(missioni, 2026, 11);
  assert.equal(dicembre.b.punti, 2, "Giorgia ha compiuto la missione di Antonello");
  assert.equal(dicembre.a.punti, 3, "Antonello ha compiuto la missione di Giorgia");
  assert.equal(dicembre.b.premi.length, 1);
  assert.equal(dicembre.a.premi.length, 0);
  assert.equal(classifica(missioni, 2026, 10).b.punti, 1);
  assert.deepEqual(totali(missioni), { a: 3, b: 3 });
  assert.deepEqual(mesiConPunti(missioni, dic), [{ anno: 2026, mese: 11 }, { anno: 2026, mese: 10 }]);
});

test("gli elenchi dividono da fare, assegnate da me e storico", () => {
  let missioni = {};
  missioni = unisci(missioni, { ...base(), id: "aaaaaa1", da: "a" }).missioni;
  missioni = unisci(missioni, { ...base(), id: "aaaaaa2", da: "b", scadenza: "2026-12-20" }).missioni;
  missioni = unisci(missioni, { ...base(), id: "aaaaaa3", da: "b", scadenza: "2026-12-10" }).missioni;
  missioni = unisci(missioni, segnaCompiuta(pulisciMissione({ ...base(), id: "aaaaaa4", da: "b" }))).missioni;
  const e = elenchi(missioni, "a");
  assert.deepEqual(e.daFare.map((m) => m.id), ["aaaaaa3", "aaaaaa2"], "prima quella che scade prima");
  assert.deepEqual(e.assegnate.map((m) => m.id), ["aaaaaa1"]);
  assert.deepEqual(e.storico.map((m) => m.id), ["aaaaaa4"]);
  assert.equal(altro("a"), "b");
});

test("distanze e scadenze si leggono bene", () => {
  const posta = { lat: 39.67895, lng: 9.44157 };
  const casa = { lat: 39.68075, lng: 9.43905 };
  const d = distanzaMetri(casa, posta);
  assert.ok(d > 250 && d < 350, "circa 300 m, trovato " + d);
  assert.equal(formattaDistanza(294), "290 m");
  assert.equal(formattaDistanza(1234), "1,2 km");
  assert.equal(formattaDistanza(25300), "25 km");
  const adesso = new Date(2026, 11, 9, 15, 0).getTime();
  assert.equal(scadenzaInParole("2026-12-09T18:00", adesso).testo, "Entro le 18 di oggi");
  assert.equal(scadenzaInParole("2026-12-09T18:00", adesso).scaduta, false);
  assert.equal(scadenzaInParole("2026-12-09T14:30", adesso).scaduta, true);
  assert.equal(scadenzaInParole("2026-12-10", adesso).testo, "Entro domani");
  assert.equal(scadenzaInParole("", adesso), null);
});

test("i codici delle missioni sono diversi tra loro", () => {
  const visti = new Set();
  for (let i = 0; i < 500; i++) visti.add(nuovoId());
  assert.equal(visti.size, 500);
  assert.match(nuovoId(), /^[a-z0-9]{10}$/);
});

test("premio a scelta: solo missioni da 3 punti, chi compie sceglie e la scelta torna indietro", () => {
  const tosta = { ...base(), punti: 3, premio: "", premioModo: "scelta", opzioni: ["Cena fuori", "Massaggio", "Scelgo io il film"] };
  const { missione } = decodifica(codifica(tosta, NOMI));
  assert.equal(missione.premioModo, "scelta");
  assert.deepEqual(missione.opzioni, ["Cena fuori", "Massaggio", "Scelgo io il film"]);
  assert.equal(missione.premio, "", "finché non sceglie, nessun premio");
  // sul telefono di chi assegna la missione è aperta
  const sulMio = unisci({}, tosta).missioni;
  // lei la compie e sceglie
  const fatta = segnaCompiuta(missione, 1796830000000, "Massaggio");
  assert.equal(fatta.premio, "Massaggio");
  const ritorno = decodifica(codifica(fatta, NOMI)).missione;
  const dopo = unisci(sulMio, ritorno);
  assert.equal(dopo.esito, "compiuta-ora");
  assert.equal(dopo.missioni.abc123xyz0.premio, "Massaggio");
  assert.equal(classifica(dopo.missioni, 2026, 11).b.premi[0].premio, "Massaggio");
  // una scelta che non era tra le opzioni viene ignorata
  assert.equal(segnaCompiuta(missione, 1, "Una Ferrari").premio, "");
  // sotto i 3 punti la scelta non è ammessa: diventa premio fisso con la prima opzione
  const facile = pulisciMissione({ ...tosta, punti: 2 });
  assert.equal(facile.premioModo, "fisso");
  assert.equal(facile.premio, "Cena fuori");
  assert.deepEqual(facile.opzioni, []);
  // con una sola opzione non è una scelta
  assert.equal(pulisciMissione({ ...tosta, opzioni: ["Solo questa"] }).premioModo, "fisso");
});

test("busta chiusa: il premio viaggia nel link ma resta segnato come nascosto", () => {
  const m = { ...base(), premio: "Weekend al mare", premioModo: "busta" };
  const { missione } = decodifica(codifica(m, NOMI));
  assert.equal(missione.premioModo, "busta");
  assert.equal(missione.premio, "Weekend al mare");
  assert.ok(!codifica(m, NOMI).includes("Weekend"), "il premio non si legge a occhio nel link");
  assert.equal(pulisciMissione({ ...base(), premio: "", premioModo: "busta" }).premioModo, "fisso", "busta vuota non ha senso");
});
