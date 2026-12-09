// La mappa: segnaposto delle missioni, la mia posizione, la linea che si disegna fino alla meta.
import { Map as Mappa, Marker, AttributionControl } from "../vendor/maplibre-gl.mjs";
import { creaStile } from "./stile-mappa.js";
import { COLORI_MAPPA, CENTRO_INIZIALE } from "./tema.js";

// linea morbida tra due punti [lng, lat]
function arco(da, a, passi = 48, curva = 0.2) {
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

const lineaVuota = () => ({ type: "Feature", geometry: { type: "LineString", coordinates: [] } });

const INCLINATA = { pitch: 52, bearing: -14 };
const PIATTA = { pitch: 0, bearing: 0 };

export function creaMappa({ contenitore, tema, treD = false, alTocco }) {
  let temaAttuale = tema;
  let rilievo = treD;
  const insegne = new Map(); // luoghi del paese: id -> { marker, firma }
  let spazio = { top: 90, bottom: 320, left: 30, right: 30 };
  let puntiPercorso = [];
  let animazione = 0;
  const pin = new Map(); // id -> { marker, firma }
  let segnoMio = null;
  let segnoBozza = null;
  const pocoMovimento = globalThis.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const mappa = new Mappa({
    container: contenitore,
    style: creaStile(COLORI_MAPPA[tema], { treD }),
    center: [CENTRO_INIZIALE.lng, CENTRO_INIZIALE.lat],
    zoom: 14.4,
    ...(treD ? INCLINATA : PIATTA),
    maxPitch: 60,
    minZoom: 3,
    maxZoom: 19,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    fadeDuration: 150,
  });
  mappa.touchZoomRotate.disableRotation();
  mappa.keyboard.disableRotation();
  mappa.addControl(new AttributionControl({ compact: true }), "bottom-left");
  mappa.on("error", () => {}); // senza rete le tessere mancano: la mappa resta vuota ma l'app continua
  // un tocco su un segnaposto o su un'insegna non conta come tocco sulla mappa
  mappa.on("click", (e) => {
    if (e.originalEvent?.target?.closest?.(".maplibregl-marker")) return;
    if (alTocco) alTocco({ lat: e.lngLat.lat, lng: e.lngLat.lng });
  });

  function chiudiCrediti() {
    const c = contenitore.querySelector(".maplibregl-ctrl-attrib");
    if (c) { c.classList.remove("maplibregl-compact-show"); c.removeAttribute("open"); }
  }
  mappa.once("load", chiudiCrediti);

  // Le insegne minori si vedono solo da vicino, da lontano spariscono tutte.
  function livello() {
    const z = mappa.getZoom();
    contenitore.dataset.livello = z >= 16 ? "vicino" : z >= 14.2 ? "medio" : "lontano";
  }
  mappa.on("zoom", livello);
  livello();

  function mettiPercorso() {
    if (!mappa.getSource("percorso")) mappa.addSource("percorso", { type: "geojson", data: lineaVuota() });
    if (!mappa.getLayer("percorso")) {
      mappa.addLayer({
        id: "percorso", type: "line", source: "percorso",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": COLORI_MAPPA[temaAttuale].percorso, "line-width": 4.5, "line-dasharray": [0.2, 2] },
      });
    }
    disegna(puntiPercorso);
  }
  function disegna(punti) {
    const fonte = mappa.getSource("percorso");
    if (fonte) fonte.setData({ type: "Feature", geometry: { type: "LineString", coordinates: punti } });
  }
  mappa.on("style.load", mettiPercorso);

  return {
    mappa,

    pronta: () => new Promise((ok) => (mappa.loaded() ? ok() : mappa.once("load", ok))),
    ferma: () => new Promise((ok) => mappa.once("idle", ok)),

    // Cambia tema (chiaro o scuro) e vista (piatta o in rilievo).
    impostaAspetto(nuovoTema, nuovoRilievo) {
      if (nuovoTema === temaAttuale && nuovoRilievo === rilievo) return;
      const cambiaVista = nuovoRilievo !== rilievo;
      temaAttuale = nuovoTema;
      rilievo = nuovoRilievo;
      mappa.setStyle(creaStile(COLORI_MAPPA[nuovoTema], { treD: rilievo }));
      if (cambiaVista) mappa.easeTo({ ...(rilievo ? INCLINATA : PIATTA), duration: pocoMovimento ? 0 : 900 });
    },

    // Insegne dei luoghi del paese. elenco: [{ id, lat, lng, firma, crea() }]
    aggiornaInsegne(elenco) {
      const viste = new Set();
      for (const p of elenco) {
        viste.add(p.id);
        const esistente = insegne.get(p.id);
        if (esistente && esistente.firma === p.firma) continue;
        if (esistente) esistente.marker.remove();
        const marker = new Marker({ element: p.crea(), anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(mappa);
        insegne.set(p.id, { marker, firma: p.firma });
      }
      for (const [id, v] of insegne) {
        if (!viste.has(id)) { v.marker.remove(); insegne.delete(id); }
      }
    },

    // Spazio occupato dall'interfaccia: la mappa centra le cose nella parte libera.
    impostaSpazio(nuovo) {
      spazio = { ...spazio, ...nuovo };
    },

    ridimensiona: () => mappa.resize(),

    // elenco: [{ id, lat, lng, firma, crea() -> elemento }]. Crea, sposta o toglie i segnaposto.
    // "firma" cambia quando cambia l'aspetto (tipo, foto, attivo): solo allora il segnaposto si rifà.
    aggiornaPin(elenco) {
      const visti = new Set();
      for (const p of elenco) {
        visti.add(p.id);
        const esistente = pin.get(p.id);
        if (esistente && esistente.firma === p.firma) {
          esistente.marker.setLngLat([p.lng, p.lat]);
          continue;
        }
        if (esistente) esistente.marker.remove();
        const marker = new Marker({ element: p.crea(!esistente), anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(mappa);
        pin.set(p.id, { marker, firma: p.firma });
      }
      for (const [id, v] of pin) {
        if (!visti.has(id)) { v.marker.remove(); pin.delete(id); }
      }
    },

    // Segnaposto provvisorio mentre si scrive una nuova missione.
    bozza(luogo, elemento) {
      if (segnoBozza) { segnoBozza.remove(); segnoBozza = null; }
      if (luogo && elemento) segnoBozza = new Marker({ element: elemento, anchor: "bottom" }).setLngLat([luogo.lng, luogo.lat]).addTo(mappa);
    },

    posizioneMia(pos) {
      if (!pos) { if (segnoMio) { segnoMio.remove(); segnoMio = null; } return; }
      if (!segnoMio) {
        const el = document.createElement("div");
        el.className = "io-sono-qui";
        el.setAttribute("aria-label", "La tua posizione");
        segnoMio = new Marker({ element: el }).setLngLat([pos.lng, pos.lat]).addTo(mappa);
      } else segnoMio.setLngLat([pos.lng, pos.lat]);
    },

    // Disegna la linea dalla mia posizione alla meta, un pezzo alla volta.
    percorso(da, a, animato = true) {
      cancelAnimationFrame(animazione);
      puntiPercorso = arco([da.lng, da.lat], [a.lng, a.lat]);
      if (!mappa.isStyleLoaded()) return;
      mettiPercorso();
      if (!animato || pocoMovimento) { disegna(puntiPercorso); return; }
      const tutti = puntiPercorso;
      const inizio = performance.now(), durata = 1100;
      const passo = (ora) => {
        const t = Math.min(1, (ora - inizio) / durata);
        const dolce = 1 - Math.pow(1 - t, 3);
        disegna(tutti.slice(0, Math.max(2, Math.ceil(dolce * tutti.length))));
        if (t < 1 && puntiPercorso === tutti) animazione = requestAnimationFrame(passo);
      };
      animazione = requestAnimationFrame(passo);
    },

    togliPercorso() {
      cancelAnimationFrame(animazione);
      puntiPercorso = [];
      disegna([]);
    },

    vai(luogo, { zoom, subito = false } = {}) {
      const z = zoom ?? Math.max(mappa.getZoom(), 15.4);
      mappa.easeTo({ center: [luogo.lng, luogo.lat], zoom: z, padding: spazio, duration: subito || pocoMovimento ? 0 : 900 });
    },

    inquadra(punti, { subito = false } = {}) {
      if (!punti.length) return;
      if (punti.length === 1) return this.vai(punti[0], { subito });
      let o = 180, e = -180, s = 90, n = -90;
      for (const p of punti) { o = Math.min(o, p.lng); e = Math.max(e, p.lng); s = Math.min(s, p.lat); n = Math.max(n, p.lat); }
      mappa.fitBounds([[o, s], [e, n]], {
        padding: { top: spazio.top + 50, bottom: spazio.bottom + 30, left: 50, right: 50 },
        maxZoom: 16, duration: subito || pocoMovimento ? 0 : 900,
      });
    },

    centro() {
      const c = mappa.getCenter();
      return { lat: c.lat, lng: c.lng };
    },

    // Dove cade un punto nella finestra della mappa, da 0 a 1 (serve per la cartolina).
    doveCade(luogo) {
      const p = mappa.project([luogo.lng, luogo.lat]);
      const tela = mappa.getCanvas();
      return { x: p.x / tela.clientWidth, y: p.y / tela.clientHeight };
    },

    // Fotografia della mappa (serve per l'immagine da condividere). Può fallire: allora null.
    foto() {
      return new Promise((ok) => {
        const scadenza = setTimeout(() => ok(null), 1500);
        mappa.once("render", () => {
          clearTimeout(scadenza);
          try { ok(mappa.getCanvas().toDataURL("image/jpeg", 0.85)); } catch { ok(null); }
        });
        mappa.triggerRepaint();
      });
    },
  };
}
