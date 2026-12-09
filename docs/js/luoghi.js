// Ricerca degli indirizzi con Nominatim, il servizio gratuito di OpenStreetMap.
// Regole d'uso rispettate: al massimo una richiesta al secondo, niente ricerca "mentre scrivi"
// (si cerca solo quando si tocca Cerca), risultati tenuti in memoria per non ripetere le richieste.
const BASE = "https://nominatim.openstreetmap.org";
const PAUSA = 1100;
const memoria = new Map();
let coda = Promise.resolve();
let ultima = 0;

function inCoda(lavoro) {
  const turno = coda.then(async () => {
    const attesa = ultima + PAUSA - Date.now();
    if (attesa > 0) await new Promise((ok) => setTimeout(ok, attesa));
    ultima = Date.now();
    return lavoro();
  });
  coda = turno.catch(() => {});
  return turno;
}

async function chiedi(url) {
  if (memoria.has(url)) return memoria.get(url);
  const dati = await inCoda(async () => {
    const risposta = await fetch(url, { headers: { Accept: "application/json" } });
    if (!risposta.ok) throw new Error("Il servizio degli indirizzi non risponde (" + risposta.status + ").");
    return risposta.json();
  });
  memoria.set(url, dati);
  return dati;
}

// Nome corto e leggibile: "Ufficio Postale, Via Colombo 9, Perdasdefogu"
function nomeCorto(r) {
  const a = r.address || {};
  const paese = a.village || a.town || a.city || a.hamlet || a.municipality || "";
  const via = a.road ? a.road + (a.house_number ? " " + a.house_number : "") : a.pedestrian || a.square || "";
  const posto = r.name && r.name !== a.road && r.name !== paese ? r.name : "";
  const pezzi = [posto, via, paese].filter(Boolean);
  if (pezzi.length) return pezzi.join(", ").slice(0, 80);
  return String(r.display_name || "Punto sulla mappa").split(",").slice(0, 3).join(",").slice(0, 80);
}

// Cerca un luogo. "vicino" (lat, lng) fa preferire i risultati della zona senza escludere gli altri.
export async function cercaLuogo(testo, vicino) {
  const q = String(testo || "").trim();
  if (q.length < 3) return [];
  const p = new URLSearchParams({ q, format: "jsonv2", limit: "6", addressdetails: "1", "accept-language": "it" });
  if (vicino) {
    const d = 0.35;
    p.set("viewbox", [vicino.lng - d, vicino.lat + d, vicino.lng + d, vicino.lat - d].map((n) => n.toFixed(3)).join(","));
  }
  const lista = await chiedi(BASE + "/search?" + p);
  return (Array.isArray(lista) ? lista : [])
    .map((r) => ({ nome: nomeCorto(r), lat: Number(r.lat), lng: Number(r.lon) }))
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng));
}

// Dato un punto toccato sulla mappa, trova il nome del posto.
export async function nomeDelPunto(lat, lng) {
  const p = new URLSearchParams({
    lat: lat.toFixed(5), lon: lng.toFixed(5), format: "jsonv2", zoom: "18", addressdetails: "1", "accept-language": "it",
  });
  const r = await chiedi(BASE + "/reverse?" + p);
  if (!r || r.error) return "Punto sulla mappa";
  return nomeCorto(r);
}
