// Colori della mappa per le due proposte grafiche, tema chiaro e tema scuro.
export const COLORI_MAPPA = {
  // Proposta A, "Carta dell'isola": mappa da avventura su carta calda.
  a: {
    chiaro: {
      terra: "#F2E6CC", campi: "#EBDDB6", prato: "#DADBA8", bosco: "#C6D09C", roccia: "#E6D6B4",
      abitato: "#EFDFC0", parco: "#BBD296", acqua: "#7FC8C4",
      case: "#E2C7A0", caseBordo: "#C29C6C", caseBordoLarg: 0.9,
      sentiero: "#B08355", ferrovia: "#9C8466",
      strada: "#FFFAEE", stradaMedia: "#FFF0C8", stradaGrande: "#F9D684",
      stradaBordo: "#D6B98A", stradaGrandeBordo: "#C4963F", bordoStrade: 1.8,
      testo: "#4A3826", testoStrade: "#7A6248", testoAcqua: "#236F6C", testoPoi: "#8A6E4E",
      alone: "#F8EFDB", percorso: "#C4502E", maiuscole: false,
    },
    scuro: {
      terra: "#1E2928", campi: "#232E2B", prato: "#25382E", bosco: "#213A30", roccia: "#283130",
      abitato: "#232F2E", parco: "#2A4736", acqua: "#12545C",
      case: "#3B4641", caseBordo: "#5C6A61", caseBordoLarg: 0.9,
      sentiero: "#8A7650", ferrovia: "#6F6A58",
      strada: "#55625C", stradaMedia: "#76795F", stradaGrande: "#C9A65A",
      stradaBordo: "#162020", stradaGrandeBordo: "#6E5A2C", bordoStrade: 1.8,
      testo: "#F0E2C2", testoStrade: "#BDB194", testoAcqua: "#86D6D0", testoPoi: "#AC9E80",
      alone: "#182221", aloneAcqua: "#0E4249", percorso: "#F0824F", maiuscole: false,
    },
  },
  // Proposta B, "Arcade al sole": mappa piatta e decisa, da gioco.
  b: {
    chiaro: {
      terra: "#FFF3D6", campi: "#FBE7B4", prato: "#C9EAB2", bosco: "#A5DCA2", roccia: "#F6E2B8",
      abitato: "#FFEBC4", parco: "#82CE88", acqua: "#4C8DF6",
      case: "#FFB48C", caseBordo: "#E26D3A", caseBordoLarg: 1.5,
      sentiero: "#7A6654", ferrovia: "#7A6654",
      strada: "#FFFFFF", stradaMedia: "#FFFFFF", stradaGrande: "#FFC531",
      stradaBordo: "#3A2C22", stradaGrandeBordo: "#20160F", bordoStrade: 2.2,
      testo: "#20160F", testoStrade: "#3A2C22", testoAcqua: "#12318F", testoPoi: "#5C4A3C",
      alone: "#FFFBF0", aloneAcqua: "#9CC2FF", percorso: "#F0452B", maiuscole: true,
    },
    scuro: {
      terra: "#1D1814", campi: "#261F17", prato: "#213D2A", bosco: "#1D4530", roccia: "#2A221A",
      abitato: "#241D17", parco: "#256236", acqua: "#2148C0",
      case: "#6A3A25", caseBordo: "#F08A5D", caseBordoLarg: 1.4,
      sentiero: "#8C7A66", ferrovia: "#8C7A66",
      strada: "#E9DCC0", stradaMedia: "#E9DCC0", stradaGrande: "#FFC531",
      stradaBordo: "#0C0907", stradaGrandeBordo: "#0C0907", bordoStrade: 2.2,
      testo: "#FFF3D6", testoStrade: "#1D1814", testoAcqua: "#C9DAFF", testoPoi: "#D6C7A8",
      alone: "#1D1814", aloneStrade: "#E9DCC0", aloneAcqua: "#17358F", percorso: "#FF6B4A", maiuscole: true,
    },
  },
};
