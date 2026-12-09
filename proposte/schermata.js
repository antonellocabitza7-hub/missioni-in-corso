// Schermata principale di prova per le due proposte grafiche.
// Indirizzo: schermata.html?p=a oppure ?p=b, con &tema=scuro per il tema scuro.
import { Map as Mappa, Marker, AttributionControl } from "../docs/vendor/maplibre-gl.mjs";
import { creaStile } from "../docs/js/stile-mappa.js";
import { icona } from "../docs/js/icone.js";
import { COLORI_MAPPA } from "./colori-mappa.js";

const parametri = new URLSearchParams(location.search);
const p = parametri.get("p") === "b" ? "b" : "a";
const tema = parametri.get("tema") === "scuro" ? "scuro" : "chiaro";
document.body.classList.add("p-" + p, "tema-" + tema);
const colori = COLORI_MAPPA[p][tema];

// Dati finti, solo per vedere l'aspetto.
const IO = [9.43905, 39.68075];
const MISSIONI = [
  { tipo: "commissione", pos: [9.44305, 39.67815], da: "G", attiva: true },
  { tipo: "spesa", pos: [9.44395, 39.68105], da: "G" },
  { tipo: "sorpresa", pos: [9.43775, 39.67835], da: "A" },
];

function sigillo() {
  // bordo smerlato tipo ceralacca
  const n = 14, R = 48, r = 43, c = 50;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
    const x0 = c + r * Math.cos(a0), y0 = c + r * Math.sin(a0);
    const x1 = c + (R + 5) * Math.cos(a1), y1 = c + (R + 5) * Math.sin(a1);
    const x2 = c + r * Math.cos(a2), y2 = c + r * Math.sin(a2);
    d += (i ? "" : "M" + x0.toFixed(1) + " " + y0.toFixed(1)) + "Q" + x1.toFixed(1) + " " + y1.toFixed(1) + " " + x2.toFixed(1) + " " + y2.toFixed(1);
  }
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="' + d + 'Z"/><circle cx="50" cy="50" r="35" fill="none" stroke-width="1.5" stroke-dasharray="2 3.5"/></svg>';
}

const testi = {
  a: { compiuta: "Missione compiuta", portami: "Portami lì" },
  b: { compiuta: "Compiuta!", portami: "Portami lì" },
}[p];

document.getElementById("sopra").innerHTML = `
<header class="alto">
  <div class="marchio">${p === "a" ? icona("bussola") : ""}<span>Missioni <em>in corso</em></span></div>
  <div class="gara" aria-label="Classifica di dicembre: Antonello 7, Giorgia 9">
    <span class="avatar io">A</span>
    <b>7</b><i>${p === "a" ? "·" : ":"}</i><b>9</b>
    <span class="avatar lei">G<span class="corona">${icona("corona")}</span></span>
  </div>
</header>
<div class="tasti">
  <button type="button" aria-label="Vai alla mia posizione">${icona("mirino")}</button>
</div>
<section class="scheda" aria-label="Missione selezionata">
  <div class="maniglia"></div>
  <div class="punti" aria-label="Vale 2 punti">${p === "a" ? sigillo() : ""}<span class="num">+2</span><span class="eti">punti</span></div>
  <div class="testa">
    <span class="tipo">${icona("commissione")}Commissione</span>
    <span class="da"><span class="avatar lei">G</span>da Giorgia</span>
  </div>
  <h1>Ritira il pacco</h1>
  <p class="obiettivo"><span class="passo">Obiettivo 1 di 2</span> Il pacco non torna a casa da solo. Il codice è sul frigo.</p>
  <div class="palio">${icona("regalo")}<span class="eti">In palio</span><span class="val">Il film lo scegli tu</span></div>
  <div class="fatti">
    <span>${icona("segnaposto")}<span><b>350 m</b> <small>Ufficio postale</small></span></span>
    <span>${icona("scadenza")}<span><b>Entro le 18</b> <small>di oggi</small></span></span>
  </div>
  <div class="azioni">
    <button type="button" class="btn secondo">${icona("naviga")}${testi.portami}</button>
    <button type="button" class="btn primo">${icona("spunta")}${testi.compiuta}</button>
  </div>
</section>
<nav class="barra" aria-label="Sezioni">
  <a class="voce attiva"><span class="segno">${icona("mappa")}</span>Mappa</a>
  <a class="voce"><span class="segno">${icona("elenco")}<i class="conta">3</i></span>Missioni</a>
  <a class="voce nuova"><span class="tondo">${icona("piu")}</span>Nuova</a>
  <a class="voce"><span class="segno">${icona("coppa")}</span>Classifica</a>
  <a class="voce"><span class="segno">${icona("noi")}</span>Noi due</a>
</nav>`;

const mappa = new Mappa({
  container: "mappa",
  style: creaStile(colori),
  center: [9.4409, 39.6797],
  zoom: 15.6,
  attributionControl: false,
  interactive: false,
  fadeDuration: 0,
});
mappa.addControl(new AttributionControl({ compact: true }), "bottom-left");

function segnaposto(m) {
  const el = document.createElement("div");
  el.className = "pin tipo-" + m.tipo + (m.attiva ? " attivo" : "");
  el.innerHTML =
    (m.attiva ? '<span class="radar"></span><span class="radar due"></span>' : "") +
    '<span class="goccia">' + icona(m.tipo) + "</span>" +
    '<span class="chi avatar ' + (m.da === "G" ? "lei" : "io") + '">' + m.da + "</span>";
  return el;
}

// linea morbida dalla mia posizione alla meta
function arco(da, a, passi = 40, curva = 0.22) {
  const mx = (da[0] + a[0]) / 2, my = (da[1] + a[1]) / 2;
  const dx = a[0] - da[0], dy = a[1] - da[1];
  const cx = mx - dy * curva, cy = my + dx * curva;
  const punti = [];
  for (let i = 0; i <= passi; i++) {
    const t = i / passi, u = 1 - t;
    punti.push([u * u * da[0] + 2 * u * t * cx + t * t * a[0], u * u * da[1] + 2 * u * t * cy + t * t * a[1]]);
  }
  return punti;
}

mappa.on("load", () => {
  mappa.addSource("percorso", {
    type: "geojson",
    data: { type: "Feature", geometry: { type: "LineString", coordinates: arco(IO, MISSIONI[0].pos) } },
  });
  if (p === "b") {
    mappa.addLayer({
      id: "percorso-bordo", type: "line", source: "percorso",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": tema === "scuro" ? "#0C0907" : "#20160F", "line-width": 9 },
    });
    mappa.addLayer({
      id: "percorso", type: "line", source: "percorso",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": colori.percorso, "line-width": 5 },
    });
  } else {
    mappa.addLayer({
      id: "percorso", type: "line", source: "percorso",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": colori.percorso, "line-width": 4, "line-dasharray": [0.2, 2] },
    });
  }
  const io = document.createElement("div");
  io.className = "io-sono-qui";
  new Marker({ element: io }).setLngLat(IO).addTo(mappa);
  for (const m of MISSIONI) new Marker({ element: segnaposto(m), anchor: "bottom" }).setLngLat(m.pos).addTo(mappa);

  // inquadra i segnaposto nella parte di mappa libera dalla scheda
  const scheda = document.querySelector(".scheda").getBoundingClientRect();
  document.body.style.setProperty("--sopra-scheda", innerHeight - scheda.top + 4 + "px");
  const crediti = document.querySelector(".maplibregl-ctrl-attrib");
  if (crediti) { crediti.classList.remove("maplibregl-compact-show"); crediti.removeAttribute("open"); }
  mappa.fitBounds(
    [[9.4372, 39.6781], [9.4446, 39.6815]],
    { padding: { top: 96, bottom: innerHeight - scheda.top + 40, left: 34, right: 34 }, duration: 0 }
  );
});

Promise.all([document.fonts.ready, new Promise((ok) => mappa.once("idle", ok))]).then(() => {
  setTimeout(() => {
    window.__pronta = true;
    parent.postMessage({ pronta: p + "-" + tema }, "*");
  }, 600);
});
