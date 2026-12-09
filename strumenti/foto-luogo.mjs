// Fotografa la mappa dell'app attorno a un luogo pronto, per controllare che l'insegna sia nel punto giusto:
//   node strumenti/foto-luogo.mjs pasticceria
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const quali = process.argv.length > 2 ? process.argv.slice(2) : ["pasticceria"];
const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const porta = 4176;
const uscita = join(radice, "prove", "luoghi");
mkdirSync(uscita, { recursive: true });
const eseguibile = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((b) => existsSync(b));
const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
const server = spawn(process.execPath, [join(radice, "strumenti", "server.mjs"), String(porta)], { stdio: "ignore" });
await pausa(700);
const browser = await puppeteer.launch({ executablePath: eseguibile, headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars"] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(`http://localhost:${porta}/docs/`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__pronta === true, { timeout: 90000 });
  for (const quale of quali) for (const treD of [false, true]) {
    // prima si cambia vista (piatta o in rilievo) e si aspetta che la mappa si fermi, poi ci si sposta sul luogo
    await page.evaluate(async (treD) => {
      const { S } = await import("./js/nucleo.js");
      document.querySelector("#strato").hidden = true;
      if (!!S.dati.treD !== treD) document.querySelector("#tasto-rilievo").click();
    }, treD);
    await pausa(2500);
    const trovato = await page.evaluate(async (id) => {
      const { S } = await import("./js/nucleo.js");
      const { LUOGHI_PERDAS } = await import("./js/luoghi-perdas.js");
      const l = LUOGHI_PERDAS.find((x) => x.id === id);
      if (!l) return null;
      S.mappa.vai({ lat: l.lat, lng: l.lng }, { zoom: 17.6, subito: true });
      return l.nome + " " + l.lat + ", " + l.lng;
    }, quale);
    if (!trovato) throw new Error("luogo sconosciuto: " + quale);
    await pausa(4500);
    const file = join(uscita, quale + (treD ? "-rilievo" : "-piatta") + ".png");
    await page.screenshot({ path: file });
    console.log(trovato, "->", file);
  }
} finally {
  await browser.close();
  server.kill();
}
