// Link delle missioni: tutta la missione sta dentro l'indirizzo, dopo il segno #.
// La parte dopo # non viene mai mandata a un server: resta tra i due telefoni.
import LZ from "../vendor/lz-string.mjs";
import { TIPI, MODI_PREMIO, pulisciMissione, taglia, LIMITI } from "./logica.js";

const VERSIONE = 1;
const CHIAVE = "m";

// Trasforma la missione in un testo corto fatto solo di lettere, numeri, "-" e "_".
export function codifica(missione, nomi) {
  const m = pulisciMissione(missione);
  const dati = [
    VERSIONE,
    m.id,
    m.da === "b" ? 1 : 0,
    taglia(nomi?.a, LIMITI.nome),
    taglia(nomi?.b, LIMITI.nome),
    m.titolo,
    TIPI.indexOf(m.tipo),
    m.punti,
    m.premio,
    m.scadenza,
    Math.round(m.creata / 1000),
    m.obiettivi.map((o) => {
      if (!o.luogo) return [o.testo, o.dettagli];
      const riga = [o.testo, o.dettagli, o.luogo.nome, o.luogo.lat, o.luogo.lng];
      if (o.luogo.stanza) riga.push(o.luogo.stanza.p, o.luogo.stanza.s, o.luogo.stanza.n); // stanza dentro casa
      return riga;
    }),
    m.dolce ? 1 : 0,
    m.stato === "compiuta" ? 1 : 0,
    m.stato === "compiuta" ? Math.round(m.compiutaIl / 1000) : 0,
    MODI_PREMIO.indexOf(m.premioModo),
    m.opzioni,
    m.libera ? 1 : 0,
  ];
  return LZ.compressToEncodedURIComponent(JSON.stringify(dati)).replace(/\+/g, "_");
}

// Operazione inversa. Lancia un errore con un messaggio in italiano se il link è rotto.
export function decodifica(testo) {
  let dati;
  try {
    const json = LZ.decompressFromEncodedURIComponent(String(testo).replace(/_/g, "+").replace(/ /g, "+"));
    dati = JSON.parse(json);
  } catch {
    throw new Error("Questo link è rovinato o incompleto.");
  }
  if (!Array.isArray(dati)) throw new Error("Questo link è rovinato o incompleto.");
  if (dati[0] !== VERSIONE) throw new Error("Questo link è di una versione più nuova dell'app. Aggiorna l'app e riprova.");
  const [, id, da, nomeA, nomeB, titolo, tipo, punti, premio, scadenza, creata, obiettivi, dolce, compiuta, compiutaIl, premioModo, opzioni, libera] = dati;
  let missione;
  try {
    missione = pulisciMissione({
      id,
      da: da === 1 ? "b" : "a",
      titolo,
      tipo: TIPI[tipo],
      punti,
      premio,
      premioModo: MODI_PREMIO[premioModo],
      opzioni,
      scadenza,
      creata: Number(creata) * 1000,
      obiettivi: (Array.isArray(obiettivi) ? obiettivi : []).map((o) =>
        Array.isArray(o) ? { testo: o[0], dettagli: o[1], luogo: o.length >= 5 ? { nome: o[2], lat: o[3], lng: o[4], stanza: o.length >= 8 ? { p: o[5], s: o[6], n: o[7] } : null } : null } : {}
      ),
      dolce: dolce === 1,
      libera: libera === 1,
      stato: compiuta === 1 ? "compiuta" : "aperta",
      compiutaIl: Number(compiutaIl) * 1000,
    });
  } catch {
    throw new Error("Questo link non contiene una missione valida.");
  }
  return { missione, nomi: { a: taglia(nomeA, LIMITI.nome), b: taglia(nomeB, LIMITI.nome) } };
}

export function creaLink(base, missione, nomi) {
  return String(base).split("#")[0] + "#" + CHIAVE + "=" + codifica(missione, nomi);
}

// Cerca una missione dentro un indirizzo (o dentro un testo incollato che contiene l'indirizzo).
// Restituisce null se non c'è nessun link di missione.
export function leggiLink(testo) {
  const trovato = /#m=([A-Za-z0-9_+\-]+)/.exec(String(testo ?? ""));
  return trovato ? decodifica(trovato[1]) : null;
}
