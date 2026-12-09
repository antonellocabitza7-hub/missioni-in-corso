// Controlla che l'elenco dei file tenuti sul telefono (per funzionare senza rete) non dimentichi niente.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const docs = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const sw = readFileSync(join(docs, "sw.js"), "utf8");
const cartelle = ["js", "css", "vendor", "fonts", "icone"];
// tutte le scritte tra virgolette di sw.js che sembrano nomi di file dell'app
const elencati = [...sw.matchAll(/"([^"\s]+)"/g)]
  .map((m) => m[1])
  .filter((f) => f === "index.html" || f === "manifest.webmanifest" || cartelle.some((c) => f.startsWith(c + "/")));

test("ogni file elencato in sw.js esiste davvero", () => {
  assert.ok(elencati.length > 20, "elenco troppo corto: " + elencati.length);
  for (const f of elencati) assert.ok(existsSync(join(docs, f)), "manca " + f);
});

test("tutti i programmi e gli stili dell'app sono nell'elenco", () => {
  for (const cartella of ["js", "css", "vendor"]) {
    for (const f of readdirSync(join(docs, cartella))) assert.ok(elencati.includes(cartella + "/" + f), "sw.js non tiene " + cartella + "/" + f);
  }
});

test("la pagina carica solo file della sua cartella (niente da altri siti)", () => {
  const pagina = readFileSync(join(docs, "index.html"), "utf8");
  const esterni = [...pagina.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(esterni, []);
});
