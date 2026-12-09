// Regole dell'app senza schermo: missioni, punti, classifica, distanze.
// Questo file non tocca né la pagina né la memoria del telefono, così si può provare con i test.

export const TIPI = ["commissione", "spesa", "casa", "cucina", "auto", "sport", "regalo", "sorpresa", "soldi"];
export const TIPI_DOLCI = ["regalo", "sorpresa"];
export const MAX_OBIETTIVI = 5;
// Come si decide il premio: fisso (lo scrive chi assegna), scelta (chi compie sceglie tra 2 o 3,
// solo per le missioni toste da 3 punti), busta (deciso da chi assegna ma nascosto fino alla fine).
export const MODI_PREMIO = ["fisso", "scelta", "busta"];
export const PUNTI_PER_SCELTA = 3;
export const LIMITI = { titolo: 60, testo: 120, dettagli: 240, premio: 80, luogo: 80, nome: 16 };

export const altro = (ruolo) => (ruolo === "a" ? "b" : "a");

export function nuovoId() {
  const lettere = "abcdefghijklmnopqrstuvwxyz0123456789";
  const caso = new Uint8Array(10);
  globalThis.crypto.getRandomValues(caso);
  let id = "";
  for (const n of caso) id += lettere[n % lettere.length];
  return id;
}

export function taglia(valore, massimo) {
  return String(valore ?? "").replace(/[\u0000-\u001F\u007F]+/g, " ").trim().slice(0, massimo);
}

function pulisciLuogo(l) {
  if (!l || typeof l !== "object") return null;
  const lat = Number(l.lat), lng = Number(l.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  const luogo = { nome: taglia(l.nome, LIMITI.luogo), lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 };
  // stanza dentro casa (facoltativa): p = codice della pianta, s = codice della stanza, n = nome della stanza
  const st = l.stanza, codice = /^[a-z0-9]{1,12}$/;
  if (st && codice.test(String(st.p)) && codice.test(String(st.s)) && taglia(st.n, 24)) luogo.stanza = { p: String(st.p), s: String(st.s), n: taglia(st.n, 24) };
  return luogo;
}

function pulisciScadenza(s) {
  s = String(s ?? "");
  return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(s) && !Number.isNaN(new Date(s.length === 10 ? s + "T23:59" : s).getTime()) ? s : "";
}

// Rimette in ordine una missione arrivata da un modulo, da un link o da una copia di sicurezza.
// Lancia un errore se manca l'indispensabile (codice o titolo).
export function pulisciMissione(d) {
  if (!d || typeof d !== "object") throw new Error("Missione non valida");
  const id = String(d.id ?? "");
  if (!/^[a-z0-9]{6,16}$/.test(id)) throw new Error("Missione senza codice");
  const titolo = taglia(d.titolo, LIMITI.titolo);
  if (!titolo) throw new Error("Missione senza titolo");
  let obiettivi = (Array.isArray(d.obiettivi) ? d.obiettivi : [])
    .slice(0, MAX_OBIETTIVI)
    .map((o) => ({ testo: taglia(o?.testo, LIMITI.testo), dettagli: taglia(o?.dettagli, LIMITI.dettagli), luogo: pulisciLuogo(o?.luogo) }))
    .filter((o) => o.testo || o.dettagli || o.luogo);
  if (!obiettivi.length) obiettivi = [{ testo: "", dettagli: "", luogo: null }];
  const punti = [1, 2, 3].includes(Number(d.punti)) ? Number(d.punti) : 1;
  const tipo = TIPI.includes(d.tipo) ? d.tipo : "commissione";
  const compiuta = d.stato === "compiuta";
  const creata = Number(d.creata) > 0 ? Number(d.creata) : Date.now();
  const passo = Math.max(0, Math.min(obiettivi.length - 1, Math.floor(Number(d.passo) || 0)));
  let premioModo = MODI_PREMIO.includes(d.premioModo) ? d.premioModo : "fisso";
  let opzioni = (Array.isArray(d.opzioni) ? d.opzioni : []).map((x) => taglia(x, LIMITI.premio)).filter(Boolean).slice(0, 3);
  let premio = taglia(d.premio, LIMITI.premio);
  if (premioModo === "scelta" && (punti !== PUNTI_PER_SCELTA || opzioni.length < 2)) {
    premioModo = "fisso";
    premio = premio || opzioni[0] || "";
  }
  if (premioModo !== "scelta") opzioni = [];
  else if (!opzioni.includes(premio)) premio = ""; // nella scelta il premio è quello scelto, vuoto finché non si sceglie
  if (premioModo === "busta" && !premio) premioModo = "fisso";
  return {
    id,
    da: d.da === "b" ? "b" : "a",
    titolo,
    obiettivi,
    tipo,
    punti,
    premio,
    premioModo,
    opzioni,
    scadenza: pulisciScadenza(d.scadenza),
    dolce: d.dolce === undefined ? TIPI_DOLCI.includes(tipo) : !!d.dolce,
    libera: !!d.libera, // presa dalla bacheca da chi la compie: "da" è l'altro, che deve il premio
    creata,
    stato: compiuta ? "compiuta" : "aperta",
    compiutaIl: compiuta ? (Number(d.compiutaIl) > 0 ? Number(d.compiutaIl) : Date.now()) : 0,
    passo: compiuta ? obiettivi.length - 1 : passo,
  };
}

// Aggiunge una missione arrivata (da link o da copia) senza creare doppioni.
// esito: "nuova", "nuova-compiuta", "compiuta-ora" (era aperta, il link dice che è fatta), "gia-presente".
export function unisci(missioni, entrante) {
  const m = pulisciMissione(entrante);
  const presente = missioni[m.id];
  if (!presente) {
    return { missioni: { ...missioni, [m.id]: m }, esito: m.stato === "compiuta" ? "nuova-compiuta" : "nuova", missione: m };
  }
  if (presente.stato !== "compiuta" && m.stato === "compiuta") {
    const aggiornata = { ...presente, stato: "compiuta", compiutaIl: m.compiutaIl, passo: presente.obiettivi.length - 1 };
    if (presente.premioModo === "scelta" && presente.opzioni.includes(m.premio)) aggiornata.premio = m.premio;
    return { missioni: { ...missioni, [m.id]: aggiornata }, esito: "compiuta-ora", missione: aggiornata };
  }
  return { missioni, esito: "gia-presente", missione: presente };
}

// premioScelto serve solo per le missioni con premio a scelta.
export function segnaCompiuta(missione, quando = Date.now(), premioScelto = "") {
  const m = { ...missione, stato: "compiuta", compiutaIl: quando, passo: missione.obiettivi.length - 1 };
  if (m.premioModo === "scelta" && m.opzioni.includes(premioScelto)) m.premio = premioScelto;
  return m;
}

export function riapri(missione) {
  return { ...missione, stato: "aperta", compiutaIl: 0, passo: 0, premio: missione.premioModo === "scelta" ? "" : missione.premio };
}

// Punti del mese: li prende chi riceve la missione (cioè l'altro rispetto a chi l'ha assegnata) quando la compie.
export function classifica(missioni, anno, mese) {
  const inizio = new Date(anno, mese, 1).getTime();
  const fine = new Date(anno, mese + 1, 1).getTime();
  const r = { a: { punti: 0, fatte: 0, premi: [] }, b: { punti: 0, fatte: 0, premi: [] } };
  for (const m of Object.values(missioni)) {
    if (m.stato !== "compiuta" || m.compiutaIl < inizio || m.compiutaIl >= fine) continue;
    const chi = altro(m.da);
    r[chi].punti += m.punti;
    r[chi].fatte += 1;
    if (m.premio) r[chi].premi.push({ premio: m.premio, titolo: m.titolo, quando: m.compiutaIl });
  }
  return r;
}

export function totali(missioni) {
  const r = { a: 0, b: 0 };
  for (const m of Object.values(missioni)) if (m.stato === "compiuta") r[altro(m.da)] += m.punti;
  return r;
}

// Mesi in cui è stata compiuta almeno una missione, dal più recente. Il mese corrente c'è sempre.
export function mesiConPunti(missioni, adesso = Date.now()) {
  const visti = new Set();
  const oggi = new Date(adesso);
  visti.add(oggi.getFullYear() * 12 + oggi.getMonth());
  for (const m of Object.values(missioni)) {
    if (m.stato !== "compiuta") continue;
    const d = new Date(m.compiutaIl);
    visti.add(d.getFullYear() * 12 + d.getMonth());
  }
  return [...visti].sort((x, y) => y - x).map((n) => ({ anno: Math.floor(n / 12), mese: n % 12 }));
}

export function elenchi(missioni, io) {
  const tutte = Object.values(missioni);
  const perScadenza = (x, y) => (x.scadenza || "9999").localeCompare(y.scadenza || "9999") || y.creata - x.creata;
  return {
    daFare: tutte.filter((m) => m.stato === "aperta" && m.da !== io).sort(perScadenza),
    assegnate: tutte.filter((m) => m.da === io && !m.libera).sort((x, y) => (x.stato === y.stato ? y.creata - x.creata : x.stato === "aperta" ? -1 : 1)),
    storico: tutte.filter((m) => m.stato === "compiuta").sort((x, y) => y.compiutaIl - x.compiutaIl),
  };
}

// Il luogo scritto in parole: "Cucina, Casa" se c'è la stanza, altrimenti solo il luogo.
export function nomeLuogo(l) {
  if (!l) return "";
  const posto = l.nome || "Punto sulla mappa";
  return l.stanza ? l.stanza.n + ", " + posto : posto;
}

export function luogoCorrente(m) {
  const o = m.obiettivi[Math.min(m.passo, m.obiettivi.length - 1)];
  if (o?.luogo) return o.luogo;
  return m.obiettivi.find((x) => x.luogo)?.luogo ?? null;
}

export function distanzaMetri(p, q) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (q.lat - p.lat) * rad, dLng = (q.lng - p.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(p.lat * rad) * Math.cos(q.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formattaDistanza(metri) {
  if (metri < 950) return Math.max(10, Math.round(metri / 10) * 10) + " m";
  if (metri < 10000) return (metri / 1000).toFixed(1).replace(".", ",") + " km";
  return Math.round(metri / 1000) + " km";
}

// Dice in parole quando scade: { testo: "Entro le 18 di oggi", scaduta: false }
export function scadenzaInParole(scadenza, adesso = Date.now()) {
  if (!scadenza) return null;
  const conOra = scadenza.length > 10;
  const limite = new Date(conOra ? scadenza : scadenza + "T23:59:59");
  const oggi = new Date(adesso);
  const giorno = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const giorni = Math.round((giorno(limite) - giorno(oggi)) / 86400000);
  const ora = conOra ? limite.getHours() + (limite.getMinutes() ? ":" + String(limite.getMinutes()).padStart(2, "0") : "") : "";
  let quando;
  if (giorni === 0) quando = "oggi";
  else if (giorni === 1) quando = "domani";
  else if (giorni === -1) quando = "ieri";
  else quando = new Intl.DateTimeFormat("it-IT", { weekday: "short", day: "numeric", month: "short" }).format(limite);
  const scaduta = limite.getTime() < adesso;
  const forte = conOra ? "Entro le " + ora : giorni === 0 || giorni === 1 || giorni === -1 ? "Entro " + quando : "Entro " + quando;
  const debole = conOra ? (giorni === 0 || giorni === 1 || giorni === -1 ? "di " + quando : quando) : "";
  return { forte, debole, testo: (forte + " " + debole).trim(), scaduta };
}
