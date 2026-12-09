// Disegna le icone dell'app (schermata Home del telefono):  node strumenti/crea-icone.mjs
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const uscita = join(radice, "docs", "icone");
mkdirSync(uscita, { recursive: true });
const eseguibile = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((b) => existsSync(b));

// Un segnaposto color carta su fondo terracotta, con il segno di "fatto" e la rotta tratteggiata.
// scala: quanto è grande il disegno dentro il quadrato (le icone "piene" di Android vengono ritagliate a cerchio).
const disegno = (scala, tondo) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <radialGradient id="f" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#CC5630"/><stop offset="1" stop-color="#A83F20"/></radialGradient>
    <filter id="o" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#5E220F" flood-opacity=".45"/></filter>
  </defs>
  <rect width="512" height="512" rx="${tondo}" fill="url(#f)"/>
  <g transform="translate(256 256) scale(${scala}) translate(-256 -256)">
    <path d="M40 418 C120 330 150 440 222 398" fill="none" stroke="#F6C9A8" stroke-width="13" stroke-linecap="round" stroke-dasharray="2 30" opacity=".9"/>
    <path d="M302 432 C372 404 396 452 474 396" fill="none" stroke="#F6C9A8" stroke-width="13" stroke-linecap="round" stroke-dasharray="2 30" opacity=".9"/>
    <g filter="url(#o)">
      <path d="M256 440 C212 372 138 312 138 222 a118 118 0 0 1 236 0 C374 312 300 372 256 440 Z" fill="#FFF8EA"/>
    </g>
    <circle cx="256" cy="222" r="78" fill="#1F7A78"/>
    <path d="M218 224 l27 27 l52 -58" fill="none" stroke="#FFF8EA" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M388 92 l9 20 l22 3 l-16 15 l4 22 l-19 -11 l-19 11 l4 -22 l-16 -15 l22 -3 Z" fill="#F2C14E"/>
  </g>
</svg>`;

const browser = await puppeteer.launch({ executablePath: eseguibile, headless: true });
try {
  const page = await browser.newPage();
  const fai = async (nome, lato, scala, tondo) => {
    await page.setViewport({ width: 512, height: 512, deviceScaleFactor: lato / 512 });
    await page.setContent(`<body style="margin:0;background:transparent">${disegno(scala, tondo)}</body>`);
    await page.screenshot({ path: join(uscita, nome), omitBackground: true, clip: { x: 0, y: 0, width: 512, height: 512 } });
    console.log("fatta", nome);
  };
  await fai("icona-192.png", 192, 1, 112);
  await fai("icona-512.png", 512, 1, 112);
  await fai("icona-piena-512.png", 512, 0.74, 0);
  await fai("icona-apple.png", 180, 0.92, 0);
} finally {
  await browser.close();
}
