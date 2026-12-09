// Il cuore dell'app: lo stato in memoria e gli attrezzi che usano tutte le schermate.
import { leggi, salva } from "./archivio.js";
import { icona } from "./icone.js";
import { classifica } from "./logica.js";

export const S = {
  dati: leggi(),
  vista: "mappa", // mappa, missioni, classifica, noi, nuova
  selezionata: null, // codice della missione mostrata sulla mappa
  piegata: false, // scheda ridotta a una riga
  posizione: null, // { lat, lng } dopo che l'utente tocca il mirino
  linguetta: "daFare", // daFare, assegnate, storico
  mese: null, // { anno, mese } guardato in classifica
  appena: new Set(), // missioni appena arrivate: il segnaposto cade con rimbalzo
  nascoste: new Set(), // missioni in arrivo non ancora accettate: il segnaposto aspetta
  mappa: null,
  tema: "chiaro",
  installa: null, // evento "installa l'app" di Android
};

// Azioni dei pulsanti (data-az="nome") e servizi che i moduli si scambiano.
export const azioni = {};
export const servizi = {};
export const registra = (nuove) => Object.assign(azioni, nuove);

export const $ = (selettore, dentro = document) => dentro.querySelector(selettore);
export const $$ = (selettore, dentro = document) => [...dentro.querySelectorAll(selettore)];

const SOSTITUZIONI = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
// Ogni testo scritto da una persona (o arrivato da un link) passa da qui prima di finire nella pagina.
export const esc = (testo) => String(testo ?? "").replace(/[&<>"']/g, (c) => SOSTITUZIONI[c]);

export const nome = (ruolo) => S.dati.nomi[ruolo];

export function avatar(ruolo, classe = "") {
  const foto = S.dati.foto[ruolo];
  const dentro = foto ? '<img src="' + foto + '" alt="">' : esc((nome(ruolo) || "?").charAt(0).toUpperCase());
  return '<span class="avatar ruolo-' + ruolo + (classe ? " " + classe : "") + '">' + dentro + "</span>";
}

// Sigillo di ceralacca con i punti.
let smerlo = "";
export function sigillo(punti, classe = "") {
  if (!smerlo) {
    const n = 14, c = 50;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
      const p = (r, a) => (c + r * Math.cos(a)).toFixed(1) + " " + (c + r * Math.sin(a)).toFixed(1);
      smerlo += (i ? "" : "M" + p(43, a0)) + "Q" + p(53, a1) + " " + p(43, a2);
    }
    smerlo += "Z";
  }
  return (
    '<div class="sigillo ' + classe + '" aria-label="Vale ' + punti + (punti === 1 ? " punto" : " punti") + '">' +
    '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + smerlo + '"/><circle cx="50" cy="50" r="35"/></svg>' +
    '<span class="num">+' + punti + '</span><span class="eti">' + (punti === 1 ? "punto" : "punti") + "</span></div>"
  );
}

export function salvaDati() {
  if (!salva(S.dati)) avviso("Il telefono non mi lascia salvare. Controlla di non essere in navigazione privata.", "errore");
}

let timerAvviso = 0;
// azione (facoltativa): { testo, az, dati } aggiunge un pulsante dentro l'avviso.
export function avviso(testo, tipo = "", azione = null) {
  const scatola = $("#avvisi");
  const attributi = azione ? Object.entries(azione.dati || {}).map(([k, v]) => " data-" + k + '="' + esc(v) + '"').join("") : "";
  scatola.innerHTML =
    '<div class="avviso ' + tipo + '">' + icona(tipo === "errore" ? "chiudi" : tipo === "luogo" ? "segnaposto" : "sigillo") + "<span>" + esc(testo) + "</span>" +
    (azione ? '<button type="button" data-az="' + azione.az + '"' + attributi + ">" + esc(azione.testo) + "</button>" : "") + "</div>";
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(() => { scatola.innerHTML = ""; }, azione ? 7000 : tipo === "errore" ? 6000 : 3600);
}

export function chiudiAvviso() {
  clearTimeout(timerAvviso);
  $("#avvisi").innerHTML = "";
}

export function classificaOra() {
  const oggi = new Date();
  return classifica(S.dati.missioni, oggi.getFullYear(), oggi.getMonth());
}

export function indirizzoApp() {
  return location.origin + location.pathname;
}

export async function copiaTesto(testo) {
  try {
    await navigator.clipboard.writeText(testo);
    return true;
  } catch {
    const campo = document.createElement("textarea");
    campo.value = testo;
    campo.style.cssText = "position:fixed;opacity:0";
    document.body.append(campo);
    campo.select();
    let riuscito = false;
    try { riuscito = document.execCommand("copy"); } catch { /* niente */ }
    campo.remove();
    return riuscito;
  }
}
