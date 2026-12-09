// Le parole dell'app: tono ironico da videogioco, più dolce quando la missione lo chiede
// (regali, sorprese, oppure quando chi assegna accende "Con dolcezza").
import { altro } from "./logica.js";

export const NOMI_PUNTI = { 1: "Facile", 2: "Media", 3: "Tosta" };

export const IDEE_PRONTE = [
  { titolo: "Ritira il pacco", testo: "Prendilo prima che torni al mittente", tipo: "commissione", punti: 1 },
  { titolo: "Spesa per la cena", testo: "Lista in arrivo, niente improvvisazioni", tipo: "spesa", punti: 2 },
  { titolo: "Butta la spazzatura", testo: "Prima che prenda vita da sola", tipo: "casa", punti: 1 },
  { titolo: "Stasera cucini tu", testo: "Menù a sorpresa, cucina pulita alla fine", tipo: "cucina", punti: 2 },
  { titolo: "Lava l'auto", testo: "Dentro e fuori, tappetini compresi", tipo: "auto", punti: 2 },
  { titolo: "Allenamento insieme", testo: "Scarpe ai piedi, niente scuse", tipo: "sport", punti: 2 },
  { titolo: "Un pensiero per me", testo: "Piccolo, ma scelto col cuore", tipo: "regalo", punti: 2 },
  { titolo: "Sorprendimi", testo: "Non ti dico altro", tipo: "sorpresa", punti: 3 },
  { titolo: "Paga la bolletta", testo: "Prima della scadenza, stavolta", tipo: "soldi", punti: 1 },
];

const MOTTI = {
  scherzo: [
    "{da} ti ha messo alla prova",
    "Il dovere chiama. Anzi, chiama {da}",
    "Rifiutare non è tra le opzioni",
    "Livello sbloccato da {da}",
    "Hai un nuovo incarico, e un testimone",
  ],
  dolce: [
    "{da} ha un desiderio per te",
    "Una missione fatta col cuore",
    "{da} conta su di te",
    "Piccola impresa, grande sorriso",
  ],
};

const ESULTANZE = {
  scherzo: ["Applausi. Pochi, ma sinceri.", "Un'altra tacca sulla cintura.", "La leggenda cresce.", "E anche questa è fatta."],
  dolce: ["Fatta con amore.", "Qualcuno sarà molto felice.", "Che squadra, voi due.", "Un sorriso in più, garantito."],
};

// Sceglie sempre la stessa frase per la stessa missione (così non cambia a ogni apertura).
function pesca(lista, seme) {
  let n = 0;
  for (const c of String(seme)) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return lista[n % lista.length];
}

export function motto(m, nomi) {
  return pesca(m.dolce ? MOTTI.dolce : MOTTI.scherzo, m.id).replace("{da}", nomi[m.da]);
}

export function esultanza(m) {
  return pesca(m.dolce ? ESULTANZE.dolce : ESULTANZE.scherzo, m.id + "f");
}

export function punti(n) {
  return n === 1 ? "1 punto" : n + " punti";
}

function rigaPremio(m) {
  if (m.premioModo === "busta") return "In palio: busta chiusa, si apre a missione compiuta.";
  if (m.premioModo === "scelta") return "In palio, a tua scelta: " + m.opzioni.join(" / ") + ".";
  return m.premio ? "In palio: " + m.premio + "." : "";
}

// Messaggio WhatsApp che accompagna il link di una nuova missione.
export function messaggioNuova(m, nomi, link) {
  const per = nomi[altro(m.da)];
  const righe = m.dolce
    ? ["💛 " + per + ", ho una missione speciale per te:", "«" + m.titolo + "»", "Vale " + punti(m.punti) + "."]
    : ["🎯 Nuova missione per te, " + per + ":", "«" + m.titolo + "»", "Vale " + punti(m.punti) + ". Accetti la sfida?"];
  const premio = rigaPremio(m);
  if (premio) righe.splice(3, 0, premio);
  righe.push("", "Aprila qui:", link);
  return righe.join("\n");
}

// Messaggio WhatsApp di ritorno quando la missione è compiuta.
export function messaggioCompiuta(m, nomi, link, cl) {
  const io = altro(m.da);
  const righe = m.libera
    ? [(m.dolce ? "💛" : "✅") + " Ho preso una missione dalla bacheca e l'ho compiuta: «" + m.titolo + "»"]
    : m.dolce
      ? ["💛 Fatto, con amore: «" + m.titolo + "»"]
      : ["✅ Missione compiuta: «" + m.titolo + "»"];
  righe.push("+" + punti(m.punti) + " per me.");
  if (m.premio) righe.push((m.premioModo === "scelta" ? "Ho scelto il premio: " : "Mi spetta: ") + m.premio + ".");
  if (cl) righe.push("Classifica del mese: " + nomi[io] + " " + cl[io].punti + ", " + nomi[m.da] + " " + cl[m.da].punti + ".");
  righe.push("", "Tocca qui per segnarla anche da te:", link);
  return righe.join("\n");
}

export function meseInParole(anno, mese) {
  const testo = new Intl.DateTimeFormat("it-IT", { month: "long", year: "numeric" }).format(new Date(anno, mese, 1));
  return testo.charAt(0).toUpperCase() + testo.slice(1);
}

export function giornoBreve(ts) {
  return new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "short" }).format(new Date(ts));
}
