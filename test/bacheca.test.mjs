// Prove della bacheca (missioni già pronte) e dei luoghi del paese.
import test from "node:test";
import assert from "node:assert/strict";
import { TIPI, LIMITI, pulisciMissione, segnaCompiuta, unisci, elenchi, classifica } from "../docs/js/logica.js";
import { creaLink, leggiLink } from "../docs/js/codifica.js";
import { BACHECA } from "../docs/js/bacheca.js";
import { LUOGHI_PERDAS } from "../docs/js/luoghi-perdas.js";

test("ogni missione della bacheca è scritta bene", () => {
  const codici = new Set();
  for (const b of BACHECA) {
    assert.ok(/^[a-z0-9]+$/.test(b.id) && !codici.has(b.id), "codice doppio o strano: " + b.id);
    codici.add(b.id);
    assert.ok(b.titolo && b.titolo.length <= LIMITI.titolo, "titolo: " + b.id);
    assert.ok(b.testo && b.testo.length <= LIMITI.testo, "testo: " + b.id);
    assert.ok(b.premio && b.premio.length <= LIMITI.premio, "premio: " + b.id);
    assert.ok(TIPI.includes(b.tipo), "tipo: " + b.id);
    assert.ok([1, 2, 3].includes(b.punti), "punti: " + b.id);
    if (b.luogo) assert.ok(LUOGHI_PERDAS.some((l) => l.id === b.luogo), "luogo sconosciuto: " + b.id);
  }
});

test("i luoghi del paese hanno codici unici e coordinate di Perdasdefogu", () => {
  const codici = new Set();
  for (const l of LUOGHI_PERDAS) {
    assert.ok(!codici.has(l.id), "codice doppio: " + l.id);
    codici.add(l.id);
    assert.ok(Math.abs(l.lat - 39.68) < 0.02 && Math.abs(l.lng - 9.44) < 0.02, "fuori paese: " + l.id);
  }
  assert.ok(codici.has("market") && codici.has("posta") && codici.has("bnb") && codici.has("comune") && codici.has("banca"));
});

test("missione presa dalla bacheca: punti a chi la compie, avviso all'altro, niente tra le assegnate", () => {
  const b = BACHECA[0];
  // Giorgia (b) prende la missione: "da" è Antonello (a), che deve il premio
  const presa = pulisciMissione({ id: "bacheca001", da: "a", libera: true, titolo: b.titolo, tipo: b.tipo, punti: b.punti, premio: b.premio, obiettivi: [{ testo: b.testo }] });
  assert.equal(presa.libera, true);
  assert.equal(elenchi({ [presa.id]: presa }, "b").daFare.length, 1);
  const quando = new Date(2026, 11, 9, 18).getTime();
  const fatta = segnaCompiuta(presa, quando);
  const link = creaLink("https://esempio.it/app/", fatta, { a: "Antonello", b: "Giorgia" });
  assert.match(link, /#m=[A-Za-z0-9_-]+$/);
  // telefono di Antonello: la missione non c'era
  const letta = leggiLink(link).missione;
  assert.equal(letta.libera, true);
  const r = unisci({}, letta);
  assert.equal(r.esito, "nuova-compiuta");
  const cl = classifica(r.missioni, 2026, 11);
  assert.equal(cl.b.punti, b.punti);
  assert.equal(cl.a.punti, 0);
  const e = elenchi(r.missioni, "a");
  assert.equal(e.assegnate.length, 0);
  assert.equal(e.storico.length, 1);
  // riaprire il link non raddoppia i punti
  assert.equal(unisci(r.missioni, leggiLink(link).missione).esito, "gia-presente");
});

test("le missioni normali non risultano prese dalla bacheca", () => {
  const m = pulisciMissione({ id: "normale001", da: "a", titolo: "Prova" });
  assert.equal(m.libera, false);
  assert.equal(leggiLink(creaLink("https://esempio.it/", m, { a: "A", b: "B" })).missione.libera, false);
});
