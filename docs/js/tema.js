// Colori dell'app "Carta dell'isola": mappa, tipi di missione, tema chiaro e scuro.

export const CENTRO_INIZIALE = { lat: 39.6797, lng: 9.4412 }; // Perdasdefogu, Ogliastra: il centro del paese

export const COLORI_MAPPA = {
  chiaro: {
    terra: "#F2E6CC", campi: "#EBDDB6", prato: "#DADBA8", bosco: "#C6D09C", roccia: "#E6D6B4",
    abitato: "#EFDFC0", parco: "#BBD296", acqua: "#7FC8C4",
    case: "#E2C7A0", caseBordo: "#C29C6C", caseBordoLarg: 0.9, case3d: "#EFD9B6",
    sentiero: "#B08355", ferrovia: "#9C8466",
    strada: "#FFFAEE", stradaMedia: "#FFF0C8", stradaGrande: "#F9D684",
    stradaBordo: "#D6B98A", stradaGrandeBordo: "#C4963F", bordoStrade: 1.8,
    testo: "#4A3826", testoStrade: "#7A6248", testoAcqua: "#236F6C", testoPoi: "#8A6E4E",
    alone: "#F8EFDB", percorso: "#BF4A28", maiuscole: false,
  },
  scuro: {
    terra: "#1E2928", campi: "#232E2B", prato: "#25382E", bosco: "#213A30", roccia: "#283130",
    abitato: "#232F2E", parco: "#2A4736", acqua: "#12545C",
    case: "#3B4641", caseBordo: "#5C6A61", caseBordoLarg: 0.9, case3d: "#55635C",
    sentiero: "#8A7650", ferrovia: "#6F6A58",
    strada: "#55625C", stradaMedia: "#76795F", stradaGrande: "#C9A65A",
    stradaBordo: "#162020", stradaGrandeBordo: "#6E5A2C", bordoStrade: 1.8,
    testo: "#F0E2C2", testoStrade: "#BDB194", testoAcqua: "#86D6D0", testoPoi: "#AC9E80",
    alone: "#182221", aloneAcqua: "#0E4249", percorso: "#F0824F", maiuscole: false,
  },
};

// Ogni tipo di missione ha un nome, un colore per il segnaposto e il colore del disegno sopra.
export const TIPI_INFO = {
  commissione: { nome: "Commissione", colore: "#BF4A28", segno: "#FFF6E8" },
  spesa: { nome: "Spesa", colore: "#5E7F3B", segno: "#FFF6E8" },
  casa: { nome: "Casa", colore: "#1F7A78", segno: "#FFF6E8" },
  cucina: { nome: "Cucina", colore: "#D9822B", segno: "#3A2A1C", scritta: "#A85B12" },
  auto: { nome: "Auto", colore: "#3F6C9A", segno: "#FFF6E8" },
  sport: { nome: "Sport", colore: "#6B4FA0", segno: "#FFF6E8" },
  regalo: { nome: "Regalo", colore: "#9C2F3F", segno: "#FFF6E8" },
  sorpresa: { nome: "Sorpresa", colore: "#DDA020", segno: "#3A2A1C", scritta: "#8F6508" },
  soldi: { nome: "Soldi", colore: "#2E6B4A", segno: "#FFF6E8" },
};

export const COLORE_BARRA = { chiaro: "#FFF8EA", scuro: "#25322F" };

export function temaEffettivo(scelta) {
  if (scelta === "chiaro" || scelta === "scuro") return scelta;
  return globalThis.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "scuro" : "chiaro";
}

export function applicaTema(scelta) {
  const tema = temaEffettivo(scelta);
  document.documentElement.dataset.tema = tema;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = COLORE_BARRA[tema];
  return tema;
}
