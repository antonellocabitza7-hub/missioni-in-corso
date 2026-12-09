// Avvio dell'app: mette insieme mappa, schermate, modulo e fogli, e legge il link con cui è stata aperta.
import { S, azioni, servizi, $, $$, salvaDati, avviso } from "./nucleo.js";
import { icona } from "./icone.js";
import { applicaTema, CENTRO_INIZIALE } from "./tema.js";
import { memoriaFunziona } from "./archivio.js";
import { creaMappa } from "./mappa.js";
import { suona, vibra } from "./festa.js";
import "./viste.js";
import "./modulo.js";
import "./strati.js";

Object.assign(servizi, {
  suona: (tipo) => suona(tipo, S.dati.suono),
  vibra: (schema) => { if (S.dati.suono) vibra(schema); },
});

// le icone scritte nella pagina come <span data-ic="nome">
for (const el of $$("[data-ic]")) el.outerHTML = icona(el.dataset.ic);

// ogni pulsante con data-az="nome" chiama l'azione con quel nome
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-az]");
  if (!el || el.disabled) return;
  const azione = azioni[el.dataset.az];
  if (azione) azione(el, e);
});

S.tema = applicaTema(S.dati.tema);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  if (S.dati.tema !== "auto") return;
  S.tema = applicaTema("auto");
  S.mappa?.impostaAspetto(S.tema, S.dati.treD);
});

try {
  S.mappa = creaMappa({
    contenitore: $("#mappa"),
    tema: S.tema,
    treD: S.dati.treD,
    alTocco: (punto) => {
      if (S.vista === "nuova") servizi.luogoScelto(punto, { daMappa: true });
      else if (S.vista === "mappa" && S.selezionata && !S.piegata) { S.piegata = true; servizi.ridisegna(); }
    },
  });
} catch {
  // telefoni molto vecchi senza grafica 3D: l'app funziona lo stesso, senza mappa
  document.body.classList.add("senza-mappa");
}

function leggiIndirizzo() {
  if (!/[#&][mp]=/.test(location.hash)) return false; // m = missione, p = piante di casa
  const trovato = servizi.gestisciLink(location.href);
  // tolto il link dall'indirizzo: ricaricando la pagina non si riapre la stessa missione
  history.replaceState(null, "", location.pathname + location.search);
  return trovato;
}

servizi.mostraVista("mappa");
// si parte guardando il paese, oppure la prima missione da fare
const prima = S.dati.missioni[S.selezionata]?.obiettivi.find((o) => o.luogo)?.luogo;
S.mappa?.vai(prima || CENTRO_INIZIALE, { zoom: prima ? 15.8 : 15.1, subito: true });
const daLink = leggiIndirizzo();
if (!S.dati.configurato && !daLink) servizi.benvenuto();
if (!memoriaFunziona) avviso("Questo browser non salva i dati (forse è in navigazione privata): le missioni spariranno alla chiusura.", "errore");

addEventListener("hashchange", leggiIndirizzo);
addEventListener("resize", () => { S.mappa?.ridimensiona(); servizi.ridisegna(); });
addEventListener("online", () => document.body.classList.remove("senza-rete"));
addEventListener("offline", () => { document.body.classList.add("senza-rete"); avviso("Sei senza rete: le missioni ci sono, la mappa torna appena c'è segnale."); });
if (navigator.onLine === false) document.body.classList.add("senza-rete");

// Android: tiene da parte la proposta "Installa l'app" per il pulsante in "Noi due"
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  S.installa = e;
  if (S.vista === "noi") servizi.ridisegna();
});
addEventListener("appinstalled", () => { S.installa = null; if (S.vista === "noi") servizi.ridisegna(); });

// funziona anche senza rete: le pagine dell'app restano salvate sul telefono
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// i caratteri arrivano un attimo dopo: allora la scheda può cambiare altezza
document.fonts?.ready.then(() => servizi.ridisegna());
const pronta = () => { window.__pronta = true; };
if (S.mappa) S.mappa.pronta().then(pronta); else pronta();
setTimeout(pronta, 8000);
