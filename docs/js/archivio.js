// Memoria dell'app: tutto resta sul telefono (localStorage). Niente server.
import { pulisciMissione, unisci, taglia, LIMITI } from "./logica.js";
import { pulisciPiante, uniscePacchetto } from "./piante.js";

const CHIAVE = "missioni-in-corso:v1";
let memoriaDiRiserva = null; // usata se il telefono blocca la memoria (navigazione privata)
export let memoriaFunziona = true;

function vuoto() {
  return {
    v: 1,
    configurato: false,
    io: "a",
    nomi: { a: "Antonello", b: "Giorgia" },
    foto: { a: "", b: "" },
    tema: "auto",
    suono: true,
    treD: true, // mappa in rilievo
    luoghi: [], // i miei luoghi salvati: { id, nome, lat, lng, icona }
    piante: [], // piante di casa arrivate con il link privato (vedi piante.js)
    missioni: {},
  };
}

function pulisciLuoghi(lista) {
  const fatti = [];
  for (const l of Array.isArray(lista) ? lista : []) {
    const lat = Number(l?.lat), lng = Number(l?.lng), nome = taglia(l?.nome, 30);
    if (!nome || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
    const luogo = { id: /^[a-z0-9]{4,16}$/.test(String(l.id)) ? String(l.id) : "l" + fatti.length + Date.now().toString(36), nome, lat, lng };
    if (/^[a-z0-9]{2,12}$/.test(String(l.icona ?? ""))) luogo.icona = String(l.icona);
    fatti.push(luogo);
    if (fatti.length >= 24) break;
  }
  return fatti;
}

function pulisciFoto(f) {
  return typeof f === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(f) && f.length < 200000 ? f : "";
}

// Rimette in ordine qualunque cosa arrivi dalla memoria o da un file di copia.
export function pulisciDati(d) {
  const base = vuoto();
  if (!d || typeof d !== "object") return base;
  const missioni = {};
  for (const m of Object.values(d.missioni && typeof d.missioni === "object" ? d.missioni : {})) {
    try {
      const pulita = pulisciMissione(m);
      missioni[pulita.id] = pulita;
    } catch { /* una missione rovinata non blocca le altre */ }
  }
  return {
    v: 1,
    configurato: !!d.configurato,
    io: d.io === "b" ? "b" : "a",
    nomi: {
      a: taglia(d.nomi?.a, LIMITI.nome) || base.nomi.a,
      b: taglia(d.nomi?.b, LIMITI.nome) || base.nomi.b,
    },
    foto: { a: pulisciFoto(d.foto?.a), b: pulisciFoto(d.foto?.b) },
    tema: ["auto", "chiaro", "scuro"].includes(d.tema) ? d.tema : "auto",
    suono: d.suono !== false,
    treD: d.treD !== false,
    luoghi: pulisciLuoghi(d.luoghi),
    piante: pulisciPiante(d.piante),
    missioni,
  };
}

export function leggi() {
  try {
    const testo = localStorage.getItem(CHIAVE);
    return pulisciDati(testo ? JSON.parse(testo) : null);
  } catch {
    memoriaFunziona = false;
    return pulisciDati(memoriaDiRiserva);
  }
}

export function salva(dati) {
  memoriaDiRiserva = dati;
  try {
    localStorage.setItem(CHIAVE, JSON.stringify(dati));
    memoriaFunziona = true;
    return true;
  } catch {
    memoriaFunziona = false;
    return false;
  }
}

// Copia di sicurezza: un file di testo con dentro tutto.
export function esporta(dati) {
  return JSON.stringify({ app: "missioni-in-corso", esportatoIl: new Date().toISOString(), dati }, null, 1);
}

// Importa una copia: le missioni si aggiungono a quelle presenti senza doppioni, nomi e foto restano i tuoi.
export function importa(dati, testo) {
  let letto;
  try {
    letto = JSON.parse(testo);
  } catch {
    throw new Error("Il file non è una copia di Missioni in Corso.");
  }
  if (!letto || letto.app !== "missioni-in-corso" || !letto.dati) throw new Error("Il file non è una copia di Missioni in Corso.");
  const copia = pulisciDati(letto.dati);
  let missioni = dati.missioni;
  let nuove = 0, aggiornate = 0;
  for (const m of Object.values(copia.missioni)) {
    const r = unisci(missioni, m);
    missioni = r.missioni;
    if (r.esito === "nuova" || r.esito === "nuova-compiuta") nuove++;
    else if (r.esito === "compiuta-ora") aggiornate++;
  }
  const foto = { a: dati.foto.a || copia.foto.a, b: dati.foto.b || copia.foto.b };
  const luoghi = pulisciLuoghi([...dati.luoghi, ...copia.luoghi.filter((l) => !dati.luoghi.some((x) => x.nome === l.nome))]);
  const piante = pulisciPiante([...dati.piante, ...copia.piante.filter((p) => !dati.piante.some((x) => x.id === p.id))]);
  return { dati: { ...dati, missioni, foto, luoghi, piante }, nuove, aggiornate };
}

// Carica piante e luoghi di casa arrivati con il link privato. Restano solo su questo telefono.
export function caricaPacchetto(dati, pacchetto) {
  const r = uniscePacchetto(dati.luoghi, dati.piante, pacchetto);
  return { ...dati, luoghi: pulisciLuoghi(r.luoghi), piante: r.piante };
}
