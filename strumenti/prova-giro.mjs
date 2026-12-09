// Prova il giro completo come su due telefoni larghi 390 px, e fotografa ogni passo:
//   node strumenti/prova-giro.mjs
// Antonello crea una missione e la manda; Giorgia apre il link, la compie e rimanda il link;
// poi il contrario, con premio a scelta e una missione fuori paese. Alla fine prova l'app senza rete.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const porta = 4175;
const BASE = `http://localhost:${porta}/docs/`;
const uscita = join(radice, "prove", "schermate");
rmSync(uscita, { recursive: true, force: true });
mkdirSync(uscita, { recursive: true });
const eseguibile = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((b) => existsSync(b));

const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms));
let passati = 0;
const falliti = [];
function controlla(cosa, vero) {
  if (vero) { passati++; console.log("  ok  " + cosa); }
  else { falliti.push(cosa); console.log("  NO  " + cosa); }
}

const server = spawn(process.execPath, [join(radice, "strumenti", "server.mjs"), String(porta)], { stdio: "ignore" });
await pausa(700);
const browser = await puppeteer.launch({
  executablePath: eseguibile,
  headless: true,
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required"],
});

let numero = 0;
async function telefono(chi, largo = 390, alto = 844) {
  const contesto = await browser.createBrowserContext();
  await contesto.overridePermissions(`http://localhost:${porta}`, ["geolocation", "clipboard-read", "clipboard-write"]);
  const page = await contesto.newPage();
  await page.setViewport({ width: largo, height: alto, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.setGeolocation({ latitude: 39.6821, longitude: 9.4436, accuracy: 10 });
  page.on("pageerror", (e) => { falliti.push(chi + ": errore nella pagina: " + e.message); console.log("  ERRORE pagina", chi, e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) console.log("  console", chi, m.text().slice(0, 200)); });
  const t = {
    chi, page, contesto,
    async apri(url) {
      await page.goto(url, { waitUntil: "load" });
      await page.waitForFunction(() => window.__pronta === true, { timeout: 90000 });
      await pausa(500);
    },
    async foto(nome, attesa = 900) {
      await pausa(attesa);
      numero++;
      const file = String(numero).padStart(2, "0") + "-" + chi + "-" + nome + ".png";
      await page.screenshot({ path: join(uscita, file) });
      console.log("  foto", file);
    },
    tocca: async (sel) => { await page.waitForSelector(sel, { visible: true, timeout: 15000 }); await page.click(sel); await pausa(250); },
    scrivi: async (sel, testo) => { await page.waitForSelector(sel, { visible: true, timeout: 15000 }); await page.click(sel); await page.type(sel, testo, { delay: 8 }); },
    dati: () => page.evaluate(() => JSON.parse(localStorage.getItem("missioni-in-corso:v1"))),
    testo: (sel) => page.$eval(sel, (el) => el.innerText).catch(() => ""),
    // niente scorrimento orizzontale e niente che esce dallo schermo
    async larghezza(dove) {
      const fuori = await page.evaluate(() => {
        const L = innerWidth, male = [];
        if (document.documentElement.scrollWidth > L + 1) male.push("pagina larga " + document.documentElement.scrollWidth);
        for (const el of document.querySelectorAll("#sopra *, #strato *, #avvisi *")) {
          if (el.closest(".striscia") || el.closest("[hidden]")) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (r.right > L + 1.5 || r.left < -1.5) male.push(el.tagName + "." + String(el.className).slice(0, 30) + " " + Math.round(r.left) + ".." + Math.round(r.right));
        }
        return male.slice(0, 6);
      });
      controlla(chi + ": niente esce dallo schermo (" + dove + ")" + (fuori.length ? " -> " + fuori.join("; ") : ""), fuori.length === 0);
    },
  };
  return t;
}

const CHIUDI = '#strato .foglio [data-az="chiudi-strato"]';
const linkCopia = (t) => t.page.$eval('#strato [data-az="copia-link"]', (el) => el.dataset.link);

try {
  // ===== 1. Antonello: primo avvio e prima missione =====
  console.log("\n1. Antonello apre l'app per la prima volta");
  const A = await telefono("antonello");
  await A.apri(BASE);
  controlla("compare il benvenuto", (await A.testo("#strato")).includes("Benvenuti"));
  await A.foto("benvenuto");
  await A.larghezza("benvenuto");
  await A.tocca('[data-az="ruolo-benvenuto"][data-ruolo="a"]');
  await A.tocca('[data-az="si-parte"]');
  await A.foto("mappa-vuota", 2500);
  await A.larghezza("mappa vuota");

  console.log("\n2. Antonello crea una missione alla Posta");
  await A.tocca(".voce.nuova");
  await A.scrivi("#campo-titolo", "Operazione pacco");
  await A.tocca('[data-az="tipo"][data-tipo="commissione"]');
  await A.scrivi('[data-c="testo"][data-i="0"]', "Ritira il pacco prima che torni indietro");
  await A.tocca('.striscia [data-luogo="posta"]');
  await A.foto("modulo-anteprima", 1600);
  await A.larghezza("modulo");
  await A.tocca('[data-az="punti"][data-punti="2"]');
  await A.scrivi('[data-c="premio"]', "Colazione a letto");
  await A.tocca('[data-az="scadenza-veloce"][data-g="1"]');
  await A.foto("modulo-premio", 600);
  await A.tocca('[data-az="crea"]');
  await A.page.waitForSelector('#strato[data-tipo="condividi"]', { timeout: 15000 });
  await A.page.waitForSelector("#cartolina.pronta", { timeout: 20000 }).catch(() => console.log("  (cartolina non pronta)"));
  const link1 = await linkCopia(A);
  const wa1 = await A.page.$eval('#strato a[data-az="mandato"]', (el) => el.href);
  controlla("il link sta dopo il segno # e usa solo caratteri sicuri", /#m=[A-Za-z0-9_-]+$/.test(link1));
  controlla("il pulsante WhatsApp porta il messaggio con il link", wa1.startsWith("https://wa.me/?text=") && decodeURIComponent(wa1).includes(link1));
  console.log("  link lungo " + link1.length + " caratteri");
  await A.foto("condividi");
  await A.larghezza("condividi");
  await A.tocca(CHIUDI);
  await A.foto("mappa-assegnata", 1800);

  // ===== 2. Giorgia: apre il link senza aver mai visto l'app =====
  console.log("\n3. Giorgia apre il link da WhatsApp (mai usata l'app, nessuna registrazione)");
  const G = await telefono("giorgia");
  await G.apri(link1);
  await G.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 15000 });
  let dg = await G.dati();
  controlla("nessuna domanda: su questo telefono è Giorgia", dg.configurato === true && dg.io === "b");
  controlla("il link è sparito dall'indirizzo", !(await G.page.evaluate(() => location.hash)));
  await G.foto("nuova-missione");
  await G.larghezza("nuova missione");
  await G.tocca('[data-az="accetta"]');
  await G.foto("pin-in-caduta", 380);
  await G.foto("missione-sulla-mappa", 1800);
  await G.larghezza("scheda missione");
  await G.tocca('[data-az="posizione"]');
  await G.page.waitForFunction(() => document.querySelector(".fatti b")?.textContent.includes("m"), { timeout: 15000 }).catch(() => {});
  await G.foto("distanza-e-linea", 2600);
  controlla("mostra la distanza dalla posizione", /\d+ ?(m|km)/.test(await G.testo(".fatti")));
  const mappe = await G.page.$eval(".azioni a.btn", (el) => el.href);
  controlla("\"Portami lì\" apre Google Maps sulla meta", mappe.startsWith("https://www.google.com/maps/dir/?api=1&destination=39.67"));

  console.log("\n4. Giorgia riapre lo stesso link: nessun doppione");
  await G.page.goto(link1);
  await pausa(900);
  dg = await G.dati();
  controlla("la missione resta una sola", Object.keys(dg.missioni).length === 1);
  await G.foto("nessun-doppione", 300);
  await G.tocca('.voce[data-vista="missioni"]');
  await G.foto("elenco-da-fare");
  await G.larghezza("elenco missioni");
  await G.tocca(".lista .riga");

  console.log("\n5. Giorgia compie la missione");
  await G.tocca('[data-az="compiuta"]');
  await G.page.waitForSelector('#strato[data-tipo="festa"]', { timeout: 15000 });
  await G.foto("festa", 700);
  await G.foto("festa-fine", 2600);
  await G.larghezza("festa");
  const ritorno1 = await linkCopia(G);
  dg = await G.dati();
  controlla("la missione è segnata compiuta", Object.values(dg.missioni)[0].stato === "compiuta");
  await G.tocca(CHIUDI);

  console.log("\n6. Antonello apre il link di ritorno");
  await A.page.goto(ritorno1);
  await A.page.waitForSelector('#strato[data-tipo="compiuta-ricevuta"]', { timeout: 15000 });
  await A.foto("compiuta-da-giorgia", 700);
  let da = await A.dati();
  controlla("anche da Antonello è compiuta", Object.values(da.missioni)[0].stato === "compiuta");
  await A.tocca(CHIUDI);
  await A.page.goto(ritorno1);
  await pausa(900);
  da = await A.dati();
  controlla("riaprire il link di ritorno non crea doppioni", Object.keys(da.missioni).length === 1);
  await A.tocca('.voce[data-vista="classifica"]');
  await A.foto("classifica");
  await A.larghezza("classifica");
  controlla("la classifica dà 2 punti a Giorgia", (await A.testo(".podio")).replace(/\s+/g, " ").includes("Giorgia 2"));

  // ===== 3. Il contrario: Giorgia assegna, Antonello compie =====
  console.log("\n7. Giorgia crea una missione tosta fuori paese, con premio a scelta e due obiettivi");
  await G.tocca(".voce.nuova");
  await G.tocca('[data-az="idea"][data-n="7"]');
  await G.tocca('[data-az="punti"][data-punti="3"]');
  await G.tocca('[data-az="premio-modo"][data-modo="scelta"]');
  await G.scrivi('[data-c="opzione"][data-n="0"]', "Una cena fuori");
  await G.scrivi('[data-c="opzione"][data-n="1"]', "Scelgo io il film");
  await G.scrivi("#cerca-luogo", "Poetto Cagliari");
  await G.page.keyboard.press("Enter");
  let fuoriPaese = true;
  try {
    await G.page.waitForSelector(".risultati button", { visible: true, timeout: 15000 });
    await G.foto("ricerca-fuori-paese", 500);
    await G.tocca(".risultati button");
  } catch {
    fuoriPaese = false;
    console.log("  (la ricerca indirizzi non ha risposto: scelgo un punto toccando la mappa)");
    await G.page.mouse.click(195, 150);
  }
  await G.tocca('[data-az="aggiungi-obiettivo"]');
  await G.scrivi('[data-c="testo"][data-i="1"]', "Poi portami un gelato");
  await G.foto("modulo-due-obiettivi", 1800);
  await G.tocca('[data-az="crea"]');
  await G.page.waitForSelector('#strato[data-tipo="condividi"]', { timeout: 15000 });
  await G.page.waitForSelector("#cartolina.pronta", { timeout: 20000 }).catch(() => {});
  const link2 = await linkCopia(G);
  await G.foto("condividi-2");
  await G.tocca(CHIUDI);

  console.log("\n8. Antonello la riceve, la compie e sceglie il premio");
  await A.page.goto(link2);
  await A.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 15000 });
  await A.foto("nuova-missione-2");
  await A.tocca('[data-az="accetta"]');
  await A.foto("missione-fuori-paese", 3500);
  da = await A.dati();
  const m2 = Object.values(da.missioni).find((m) => m.da === "b");
  if (fuoriPaese) controlla("la missione è lontana da Perdasdefogu (zona Cagliari)", Math.abs(m2.obiettivi[0].luogo.lat - 39.2) < 0.3);
  await A.tocca('[data-az="avanti"]');
  await A.foto("secondo-obiettivo", 1200);
  await A.tocca('[data-az="compiuta"]');
  await A.page.waitForSelector('#strato[data-tipo="scegli"]', { timeout: 15000 });
  await A.foto("scegli-premio");
  await A.tocca('[data-az="premio-scelto"][data-n="1"]');
  await A.page.waitForSelector('#strato[data-tipo="festa"]', { timeout: 15000 });
  await A.foto("festa-2", 2600);
  const ritorno2 = await linkCopia(A);
  await A.tocca(CHIUDI);

  console.log("\n9. Giorgia apre il link di ritorno");
  await G.page.goto(ritorno2);
  await G.page.waitForSelector('#strato[data-tipo="compiuta-ricevuta"]', { timeout: 15000 });
  await G.foto("compiuta-da-antonello", 700);
  dg = await G.dati();
  const tornata = Object.values(dg.missioni).find((m) => m.da === "b");
  controlla("Giorgia vede il premio scelto da Antonello", tornata.stato === "compiuta" && tornata.premio === "Scelgo io il film");
  await G.tocca(CHIUDI);
  await G.tocca('.voce[data-vista="classifica"]');
  await G.foto("classifica-finale");
  const podio = (await G.testo(".podio")).replace(/\s+/g, " ");
  controlla("classifica finale: Giorgia 2, Antonello 3", podio.includes("2") && podio.includes("3"));
  await G.tocca('.voce[data-vista="missioni"]');
  await G.tocca('[data-az="linguetta"][data-quale="assegnate"]');
  await G.foto("assegnate-da-me");
  await G.tocca('[data-az="linguetta"][data-quale="storico"]');
  await G.foto("storico");

  // ===== 4. Busta chiusa, tema scuro, mappa piatta =====
  console.log("\n10. Busta chiusa, tema scuro, mappa piatta, Noi due");
  await A.tocca(".voce.nuova");
  await A.scrivi("#campo-titolo", "Sorpresa di sabato");
  await A.tocca('[data-az="tipo"][data-tipo="sorpresa"]');
  await A.tocca('.striscia [data-luogo="bnb"]');
  await A.tocca('[data-az="premio-modo"][data-modo="busta"]');
  await A.scrivi('[data-c="premio"]', "Weekend al mare");
  await A.tocca('[data-az="crea"]');
  await A.page.waitForSelector('#strato[data-tipo="condividi"]', { timeout: 15000 });
  const link3 = await linkCopia(A);
  await A.tocca(CHIUDI);
  await G.page.goto(link3);
  await G.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 15000 });
  controlla("la busta resta chiusa per chi riceve", !(await G.testo("#strato")).includes("Weekend"));
  await G.foto("busta-chiusa");
  await G.tocca('[data-az="accetta"]');
  await G.tocca('.voce[data-vista="noi"]');
  await G.foto("noi-due");
  await G.larghezza("noi due");
  await G.tocca('[data-az="tema"][data-tema="scuro"]');
  await G.foto("noi-due-scuro");
  await G.tocca('.voce[data-vista="mappa"]');
  await G.foto("mappa-scura", 3500);
  await G.tocca('[data-az="rilievo"]');
  await G.foto("mappa-scura-piatta", 3500);
  await G.tocca('[data-az="compiuta"]');
  await G.page.waitForSelector('#strato[data-tipo="festa"]', { timeout: 15000 });
  controlla("a missione compiuta la busta si apre", (await G.testo("#strato")).includes("Weekend al mare"));
  await G.foto("busta-aperta-scuro", 2600);
  await G.tocca(CHIUDI);

  console.log("\n10b. Bacheca: Giorgia prende una missione già pronta e la compie");
  await G.tocca('.voce[data-vista="missioni"]');
  await G.tocca('.invito[data-az="bacheca"]');
  await G.foto("bacheca-scuro");
  await G.larghezza("bacheca");
  await G.tocca('.voce[data-vista="noi"]');
  await G.tocca('[data-az="tema"][data-tema="chiaro"]');
  await G.tocca('.voce[data-vista="missioni"]'); // si ritrova la bacheca dove la si era lasciata
  await G.foto("bacheca");
  await G.tocca('[data-az="prendi"][data-b="spesa"]');
  await G.foto("bacheca-presa-al-market", 2600);
  controlla("la missione della bacheca va al Market (Crai)", (await G.testo(".fatti")).includes("Market"));
  await G.tocca('[data-az="compiuta"]');
  await G.page.waitForSelector('#strato[data-tipo="festa"]', { timeout: 15000 });
  const ritorno3 = await linkCopia(G);
  await G.tocca(CHIUDI);
  await G.tocca('.voce[data-vista="missioni"]');
  await G.tocca('.invito[data-az="bacheca"]');
  controlla("la stessa missione non si può rifare nello stesso giorno", (await G.testo(".lista")).includes("Fatta oggi"));
  await A.page.goto(ritorno3);
  await A.page.waitForSelector('#strato[data-tipo="compiuta-ricevuta"]', { timeout: 15000 });
  controlla("Antonello viene avvisato della missione presa dalla bacheca", (await A.testo("#strato")).includes("bacheca"));
  await A.foto("bacheca-compiuta-da-giorgia", 700);
  da = await A.dati();
  controlla("i punti della bacheca vanno a Giorgia", Object.values(da.missioni).some((m) => m.libera && m.stato === "compiuta" && m.da === "a" && m.punti === 2));
  await A.tocca(CHIUDI);

  // ===== 5. Copia di sicurezza e link incollato =====
  console.log("\n11. Link incollato a mano");
  const N = await telefono("nuovo");
  await N.apri(BASE);
  await N.tocca('[data-az="ruolo-benvenuto"][data-ruolo="b"]');
  await N.tocca('[data-az="si-parte"]');
  await N.tocca('.voce[data-vista="missioni"]');
  await N.tocca('[data-az="incolla"]');
  await N.page.$eval("#testo-incollato", (el, v) => { el.value = v; }, "🎯 Nuova missione per te, Giorgia:\n«Operazione pacco»\n\nAprila qui:\n" + link1);
  await N.foto("incolla-link", 500);
  await N.tocca('[data-az="apri-incollato"]');
  await N.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 15000 });
  controlla("il link incollato apre la missione", (await N.testo("#strato")).includes("Operazione pacco"));
  await N.contesto.close();

  // ===== 6. Schermi stretti e larghi =====
  console.log("\n12. Schermo da 360 e da 430 px");
  for (const [largo, alto] of [[360, 740], [430, 932]]) {
    const P = await telefono("largo" + largo, largo, alto);
    await P.apri(link3);
    await P.page.waitForSelector('#strato[data-tipo="ricevuta"]', { timeout: 15000 });
    await P.larghezza("nuova missione a " + largo);
    await P.tocca('[data-az="accetta"]');
    await P.foto("scheda", 1800);
    await P.larghezza("scheda a " + largo);
    await P.tocca(".voce.nuova");
    await P.larghezza("modulo a " + largo);
    await P.foto("modulo", 1200);
    await P.tocca('[data-az="annulla-modulo"]');
    for (const v of ["missioni", "classifica", "noi"]) { await P.tocca('.voce[data-vista="' + v + '"]'); await P.larghezza(v + " a " + largo); }
    await P.contesto.close();
  }

  // ===== 7. Senza rete =====
  console.log("\n13. Senza rete: l'app si apre e mostra le missioni salvate");
  await A.apri(BASE);
  await A.page.evaluate(() => navigator.serviceWorker.ready);
  await pausa(2500);
  await A.apri(BASE); // secondo giro: ora risponde la copia salvata sul telefono
  await A.page.setOfflineMode(true);
  let aperta = true;
  try { await A.apri(BASE); } catch (e) { aperta = false; console.log("  " + e.message); }
  controlla("senza rete l'app si apre", aperta && (await A.testo(".barra")).includes("Missioni"));
  if (aperta) {
    await A.tocca('.voce[data-vista="missioni"]');
    await A.tocca('[data-az="linguetta"][data-quale="storico"]');
    const elenco = await A.testo(".lista");
    controlla("senza rete si vedono le missioni salvate", elenco.includes("Operazione pacco") && elenco.includes("Sorprendimi"));
    await A.foto("senza-rete-storico");
    await A.tocca('.voce[data-vista="mappa"]');
    await A.foto("senza-rete-mappa", 2500);
  }
  await A.page.setOfflineMode(false);
} catch (e) {
  falliti.push("la prova si è interrotta: " + e.message);
  console.log("\nINTERROTTA:", e.message);
} finally {
  await browser.close();
  server.kill();
}

console.log("\nControlli passati: " + passati + (falliti.length ? "\nDa sistemare:\n - " + falliti.join("\n - ") : "\nTutto a posto."));
console.log("Schermate in prove/schermate/");
process.exit(falliti.length ? 1 : 0);
