// Stile della mappa disegnato da noi sopra i dati gratuiti di OpenFreeMap
// (schema OpenMapTiles, dati OpenStreetMap). Nessuna chiave, nessuna registrazione.
// creaStile(colori) restituisce lo stile completo per MapLibre.

const FONTE = "https://tiles.openfreemap.org/planet";
const GLIFI = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

export const ATTRIBUZIONE =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> ' +
  '<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> ' +
  'Dati <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';

const classe = (...nomi) => ["match", ["get", "class"], nomi, true, false];
const linea = ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false];
const zoom = (base, punti) => ["interpolate", ["exponential", base], ["zoom"], ...punti];
const piu = (punti, extra) => punti.map((v, i) => (i % 2 ? v + extra : v));
const nome = ["coalesce", ["get", "name:it"], ["get", "name"]];

// larghezze delle strade (zoom, pixel)
const L_SERVIZIO = [13, 0.4, 15, 1.6, 17, 6, 19, 16];
const L_MINORI = [11, 0.4, 13, 1.4, 15, 4.5, 17, 12, 19, 30];
const L_MEDIE = [8, 0.5, 11, 1.4, 13, 3, 15, 7, 17, 16, 19, 36];
const L_GRANDI = [6, 0.6, 10, 1.8, 13, 4, 15, 9, 17, 20, 19, 42];

// treD: true aggiunge le case in rilievo (la mappa va poi inclinata).
export function creaStile(c, { treD = false } = {}) {
  const b = c.bordoStrade ?? 1.6;
  const maiuscolo = c.maiuscole ? "uppercase" : "none";
  const strada = (id, nomi, punti, colore, minzoom, extra = 0) => ({
    id,
    type: "line",
    source: "omt",
    "source-layer": "transportation",
    minzoom,
    filter: ["all", linea, classe(...nomi)],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": colore, "line-width": zoom(1.4, extra ? piu(punti, extra) : punti) },
  });

  return {
    version: 8,
    name: "Missioni in Corso",
    glyphs: GLIFI,
    light: { anchor: "viewport", color: "#ffffff", intensity: 0.42, position: [1.2, 215, 38] },
    sources: { omt: { type: "vector", url: FONTE, attribution: ATTRIBUZIONE } },
    layers: [
      { id: "terra", type: "background", paint: { "background-color": c.terra } },
      {
        id: "campi", type: "fill", source: "omt", "source-layer": "landcover",
        filter: classe("farmland"), paint: { "fill-color": c.campi },
      },
      {
        id: "prato", type: "fill", source: "omt", "source-layer": "landcover",
        filter: classe("grass", "wetland"), paint: { "fill-color": c.prato },
      },
      {
        id: "bosco", type: "fill", source: "omt", "source-layer": "landcover",
        filter: classe("wood"), paint: { "fill-color": c.bosco },
      },
      {
        id: "roccia", type: "fill", source: "omt", "source-layer": "landcover",
        filter: classe("rock", "sand"), paint: { "fill-color": c.roccia ?? c.campi },
      },
      {
        id: "abitato", type: "fill", source: "omt", "source-layer": "landuse",
        filter: classe("residential", "commercial", "retail", "industrial"),
        paint: { "fill-color": c.abitato },
      },
      {
        id: "verde-attrezzato", type: "fill", source: "omt", "source-layer": "landuse",
        filter: classe("pitch", "playground", "stadium", "cemetery", "garages", "track"),
        paint: { "fill-color": c.parco, "fill-opacity": 0.7 },
      },
      { id: "parco", type: "fill", source: "omt", "source-layer": "park", paint: { "fill-color": c.parco } },
      {
        id: "acqua", type: "fill", source: "omt", "source-layer": "water",
        filter: ["!=", ["get", "brunnel"], "tunnel"], paint: { "fill-color": c.acqua },
      },
      {
        id: "corsi-acqua", type: "line", source: "omt", "source-layer": "waterway",
        filter: ["!=", ["get", "brunnel"], "tunnel"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": c.acqua, "line-width": zoom(1.3, [10, 0.6, 14, 1.8, 18, 6]) },
      },
      {
        id: "case", type: "fill", source: "omt", "source-layer": "building", minzoom: 13,
        paint: { "fill-color": c.case, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0, 14, 1] },
      },
      {
        id: "case-bordo", type: "line", source: "omt", "source-layer": "building", minzoom: 14,
        layout: { "line-join": "round" },
        paint: {
          "line-color": c.caseBordo,
          "line-width": zoom(1.3, [14, 0.4, 16, c.caseBordoLarg ?? 0.9, 19, (c.caseBordoLarg ?? 0.9) * 2]),
        },
      },
      {
        id: "sentieri", type: "line", source: "omt", "source-layer": "transportation", minzoom: 13,
        filter: ["all", linea, classe("path", "track")],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": c.sentiero,
          "line-width": zoom(1.3, [13, 0.6, 16, 1.6, 19, 4]),
          "line-dasharray": [0.4, 2.2],
        },
      },
      {
        id: "ferrovia", type: "line", source: "omt", "source-layer": "transportation", minzoom: 10,
        filter: ["all", linea, classe("rail", "transit")],
        paint: {
          "line-color": c.ferrovia ?? c.sentiero,
          "line-width": zoom(1.3, [10, 0.8, 16, 2]),
          "line-dasharray": [3, 2],
        },
      },
      strada("servizio-bordo", ["service"], L_SERVIZIO, c.stradaBordo, 14, b),
      strada("minori-bordo", ["minor", "raceway", "busway"], L_MINORI, c.stradaBordo, 12, b),
      strada("medie-bordo", ["tertiary", "secondary"], L_MEDIE, c.stradaBordo, 9, b),
      strada("grandi-bordo", ["primary", "trunk", "motorway"], L_GRANDI, c.stradaGrandeBordo, 6, b),
      strada("servizio", ["service"], L_SERVIZIO, c.strada, 14),
      strada("minori", ["minor", "raceway", "busway"], L_MINORI, c.strada, 12),
      strada("medie", ["tertiary", "secondary"], L_MEDIE, c.stradaMedia, 9),
      strada("grandi", ["primary", "trunk", "motorway"], L_GRANDI, c.stradaGrande, 6),
      ...(treD
        ? [{
            id: "case-3d", type: "fill-extrusion", source: "omt", "source-layer": "building", minzoom: 14,
            paint: {
              "fill-extrusion-color": c.case3d ?? c.case,
              "fill-extrusion-height": [
                "interpolate", ["linear"], ["zoom"],
                14, 0,
                15.2, ["*", ["coalesce", ["get", "render_height"], 5], c.spinta3d ?? 1.6],
              ],
              "fill-extrusion-base": 0,
              "fill-extrusion-opacity": 0.94,
              "fill-extrusion-vertical-gradient": true,
            },
          }]
        : []),
      {
        id: "nomi-strade", type: "symbol", source: "omt", "source-layer": "transportation_name", minzoom: 14,
        layout: {
          "symbol-placement": "line",
          "text-field": nome,
          "text-font": [c.maiuscole ? "Noto Sans Bold" : "Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 14, 9.5, 18, 13],
          "text-transform": maiuscolo,
          "text-letter-spacing": c.maiuscole ? 0.06 : 0.02,
          "text-max-angle": 30,
        },
        paint: { "text-color": c.testoStrade, "text-halo-color": c.aloneStrade ?? c.alone, "text-halo-width": 1.6 },
      },
      {
        id: "nomi-acqua", type: "symbol", source: "omt", "source-layer": "water_name",
        layout: {
          "text-field": nome, "text-font": ["Noto Sans Italic"], "text-size": 12,
          "text-letter-spacing": 0.1, "text-max-width": 6,
        },
        paint: { "text-color": c.testoAcqua, "text-halo-color": c.aloneAcqua ?? c.acqua, "text-halo-width": 1.2 },
      },
      {
        id: "punti-utili-segno", type: "circle", source: "omt", "source-layer": "poi", minzoom: 16,
        filter: ["all", ["has", "name"], ["<=", ["get", "rank"], 30]],
        paint: {
          "circle-radius": 2.4, "circle-color": c.testoPoi,
          "circle-stroke-color": c.alone, "circle-stroke-width": 1.2,
        },
      },
      {
        id: "punti-utili", type: "symbol", source: "omt", "source-layer": "poi", minzoom: 16,
        filter: ["all", ["has", "name"], ["<=", ["get", "rank"], 30]],
        layout: {
          "text-field": nome, "text-font": ["Noto Sans Regular"], "text-size": 10.5,
          "text-anchor": "top", "text-offset": [0, 0.5], "text-max-width": 8, "text-optional": true,
        },
        paint: { "text-color": c.testoPoi, "text-halo-color": c.alone, "text-halo-width": 1.4 },
      },
      {
        id: "nomi-frazioni", type: "symbol", source: "omt", "source-layer": "place", minzoom: 11,
        filter: classe("hamlet", "suburb", "neighbourhood", "quarter", "isolated_dwelling"),
        layout: {
          "text-field": nome, "text-font": ["Noto Sans Regular"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 16, 13],
          "text-transform": "uppercase", "text-letter-spacing": 0.14, "text-max-width": 7,
        },
        paint: { "text-color": c.testoStrade, "text-halo-color": c.alone, "text-halo-width": 1.6 },
      },
      {
        id: "nomi-paesi", type: "symbol", source: "omt", "source-layer": "place", minzoom: 7,
        filter: classe("village", "town"),
        layout: {
          "text-field": nome, "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 7, 10, 12, 14, 16, 20],
          "text-transform": maiuscolo, "text-letter-spacing": c.maiuscole ? 0.08 : 0.03, "text-max-width": 7,
        },
        paint: { "text-color": c.testo, "text-halo-color": c.alone, "text-halo-width": 2 },
      },
      {
        id: "nomi-citta", type: "symbol", source: "omt", "source-layer": "place", minzoom: 4,
        filter: classe("city"),
        layout: {
          "text-field": nome, "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 4, 11, 10, 17, 14, 22],
          "text-transform": maiuscolo, "text-letter-spacing": 0.06, "text-max-width": 7,
        },
        paint: { "text-color": c.testo, "text-halo-color": c.alone, "text-halo-width": 2 },
      },
    ],
  };
}
