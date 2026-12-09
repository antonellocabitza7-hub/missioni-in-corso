// Copia dentro docs/ i componenti scaricati con npm (mappa, caratteri, compressione)
// e genera il file delle icone. Si rilancia solo quando si aggiornano i componenti:
//   node strumenti/prepara-componenti.mjs
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const nm = (...p) => join(radice, "node_modules", ...p);
const docs = (...p) => join(radice, "docs", ...p);

function copia(da, a) {
  mkdirSync(dirname(a), { recursive: true });
  copyFileSync(da, a);
  console.log("copiato", a.replace(radice, "."));
}

// Mappa (MapLibre GL JS, licenza BSD 3-Clause)
copia(nm("maplibre-gl", "dist", "maplibre-gl.mjs"), docs("vendor", "maplibre-gl.mjs"));
copia(nm("maplibre-gl", "dist", "maplibre-gl-worker.mjs"), docs("vendor", "maplibre-gl-worker.mjs"));
copia(nm("maplibre-gl", "dist", "maplibre-gl.css"), docs("vendor", "maplibre-gl.css"));

// Compressione dei link (lz-string, licenza MIT): la riscrivo come modulo.
const lz = readFileSync(nm("lz-string", "libs", "lz-string.min.js"), "utf8");
mkdirSync(docs("vendor"), { recursive: true });
writeFileSync(
  docs("vendor", "lz-string.mjs"),
  "// lz-string 1.5.0, licenza MIT, https://github.com/pieroxy/lz-string\n" +
    lz.replace(/^var LZString=/, "const LZString=") +
    "\nexport default LZString;\n"
);
console.log("scritto ./docs/vendor/lz-string.mjs");

// Caratteri (licenza SIL Open Font License)
const caratteri = [
  ["@fontsource-variable/fraunces", "fraunces-latin-full-normal.woff2"],
  ["@fontsource-variable/fraunces", "fraunces-latin-full-italic.woff2"],
  ["@fontsource-variable/unbounded", "unbounded-latin-wght-normal.woff2"],
  ["@fontsource-variable/figtree", "figtree-latin-wght-normal.woff2"],
];
for (const [pacchetto, file] of caratteri) copia(nm(pacchetto, "files", file), docs("fonts", file));

// Icone (Phosphor Icons, stile pieno, licenza MIT): nome nostro -> nome Phosphor
const icone = {
  // tipi di missione
  commissione: "package",
  spesa: "shopping-cart-simple",
  casa: "house-line",
  cucina: "cooking-pot",
  auto: "car-profile",
  sport: "sneaker-move",
  regalo: "gift",
  sorpresa: "sparkle",
  soldi: "coins",
  // interfaccia
  mappa: "map-trifold",
  elenco: "list-checks",
  piu: "bold/plus",
  coppa: "trophy",
  noi: "users",
  corona: "crown-simple",
  stella: "star",
  segnaposto: "map-pin",
  naviga: "navigation-arrow",
  orologio: "clock",
  mirino: "bold/crosshair-simple",
  spunta: "check-fat",
  condividi: "share-network",
  whatsapp: "whatsapp-logo",
  ingranaggio: "gear-six",
  sole: "sun",
  luna: "moon",
  suono: "speaker-high",
  muto: "speaker-slash",
  scarica: "download-simple",
  carica: "upload-simple",
  cestino: "trash",
  matita: "pencil-simple",
  fotocamera: "camera",
  chiudi: "bold/x",
  avanti: "bold/caret-right",
  indietro: "bold/caret-left",
  giu: "bold/caret-down",
  su: "bold/caret-up",
  lente: "bold/magnifying-glass",
  traguardo: "flag-checkered",
  fulmine: "lightning",
  medaglia: "medal",
  sigillo: "seal-check",
  timbro: "stamp",
  coriandoli: "confetti",
  link: "bold/link-simple",
  copia: "copy",
  bersaglio: "target",
  percorso: "path",
  bussola: "compass-rose",
  cuore: "heart",
  freccia: "bold/arrow-right",
  persona: "user-circle",
  bandierina: "flag-pennant",
  scadenza: "clock-countdown",
  annulla: "bold/arrow-counter-clockwise",
  busta: "envelope-simple",
  scegli: "hand-pointing",
  incolla: "clipboard-text",
  installa: "device-mobile",
  info: "info",
  calendario: "calendar-blank",
  cubo: "cube",
  puntina: "push-pin",
  // luoghi del paese
  posta: "mailbox",
  comune: "bank",
  banca: "credit-card",
  farmacia: "first-aid-kit",
  letto: "bed",
  scuola: "graduation-cap",
  chiesa: "church",
  scudo: "shield-star",
  libri: "books",
  piscina: "swimming-pool",
  benzina: "gas-pump",
  dolce: "cake",
  albero: "tree",
  caffe: "coffee",
  negozio: "storefront",
  ristorante: "fork-knife",
  pizza: "pizza",
};
const voci = [];
for (const [nome, phosphor] of Object.entries(icone)) {
  const [peso, file] = phosphor.includes("/") ? phosphor.split("/") : ["fill", phosphor];
  const svg = readFileSync(nm("@phosphor-icons", "core", "assets", peso, file + "-" + peso + ".svg"), "utf8");
  const dentro = svg.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").trim();
  voci.push("  " + JSON.stringify(nome) + ": " + JSON.stringify(dentro));
}
mkdirSync(docs("js"), { recursive: true });
writeFileSync(
  docs("js", "icone-dati.js"),
  "// File generato da strumenti/prepara-componenti.mjs. Non modificare a mano.\n" +
    "// Disegni di Phosphor Icons (https://phosphoricons.com), licenza MIT.\n" +
    "export const DISEGNI = {\n" + voci.join(",\n") + "\n};\n"
);
mkdirSync(docs("js"), { recursive: true });
console.log("scritto ./docs/js/icone-dati.js (" + voci.length + " icone)");
