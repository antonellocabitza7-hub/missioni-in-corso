// Fotografa le proposte grafiche a 390 px di larghezza:  node strumenti/schermate-proposte.mjs
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const porta = 4174;
const browser_possibili = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
];
const eseguibile = browser_possibili.find((b) => existsSync(b));
const uscita = join(radice, "proposte", "immagini");
mkdirSync(uscita, { recursive: true });

const server = spawn(process.execPath, [join(radice, "strumenti", "server.mjs"), String(porta)], { stdio: "ignore" });
await new Promise((ok) => setTimeout(ok, 700));

const browser = await puppeteer.launch({
  executablePath: eseguibile,
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"],
});
try {
  const solo = process.argv[2];
  const pagine = [];
  for (const p of ["a", "b"]) for (const tema of ["chiaro", "scuro"]) pagine.push({ nome: p + "-" + tema, url: `schermata.html?p=${p}&tema=${tema}`, w: 390, h: 844 });
  pagine.push({ nome: "proposta-A", url: "confronto.html?p=a", w: 900, h: 1010, intera: true });
  pagine.push({ nome: "proposta-B", url: "confronto.html?p=b", w: 900, h: 1010, intera: true });
  for (const pg of pagine) {
    if (solo && !pg.nome.startsWith(solo)) continue;
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("ERRORE pagina", pg.nome, e.message));
    page.on("response", (r) => { if (r.status() >= 400) console.log("non trovato", r.status(), r.url()); });
    await page.setViewport({ width: pg.w, height: pg.h, deviceScaleFactor: 2 });
    await page.goto(`http://localhost:${porta}/proposte/${pg.url}`, { waitUntil: "load" });
    await page.waitForFunction(() => window.__pronta === true, { timeout: 90000 });
    await page.screenshot({ path: join(uscita, pg.nome + ".png"), fullPage: !!pg.intera });
    console.log("fatta", pg.nome);
    await page.close();
  }
} finally {
  await browser.close();
  server.kill();
}
