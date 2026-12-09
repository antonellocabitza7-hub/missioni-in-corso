// Prepara il link privato con le piante e i luoghi di casa:
//   node strumenti/crea-link-privato.mjs            (legge privato/casa.json)
//   node strumenti/crea-link-privato.mjs altro.json
// Il link si apre una volta su ogni telefono: piante e luoghi restano lì, non vanno su nessun server
// e non entrano nel codice pubblico dell'app. Scrive privato/link-privato.html (da aprire sul computer).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { creaLinkPacchetto, leggiPacchetto, disegnaPianta } from "../docs/js/piante.js";

const radice = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP = "https://antonellocabitza7-hub.github.io/missioni-in-corso/";
const origine = process.argv[2] || join(radice, "privato", "casa.json");
if (!existsSync(origine)) {
  console.log("Non trovo " + origine + ". Parti da strumenti/esempio-piante.json: copialo in privato/casa.json e mettici le tue stanze.");
  process.exit(1);
}
const link = creaLinkPacchetto(APP, JSON.parse(readFileSync(origine, "utf8")));
const letto = leggiPacchetto(link); // riletto come farà il telefono: così si vede quello che arriva davvero
console.log("Luoghi: " + (letto.luoghi.map((l) => l.nome).join(", ") || "nessuno"));
for (const p of letto.piante) console.log("Pianta: " + p.nome + (p.piano ? " (" + p.piano + ")" : "") + ", " + p.stanze.length + " stanze: " + p.stanze.map((s) => s.nome).join(", "));
console.log("Link lungo " + link.length + " caratteri");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const messaggio = "Piante di casa per Missioni in Corso. Aprilo una volta sola, restano sul telefono: " + link;
const pagina = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Piante di casa: link privato</title>
<style>
  body{font-family:system-ui,"Segoe UI",sans-serif;background:#F5E9D0;color:#3A2A1C;margin:0;padding:28px 18px 60px;line-height:1.45}
  main{max-width:760px;margin:0 auto}
  h1{font-size:30px;margin:0 0 6px} h2{font-size:21px;margin:30px 0 8px}
  p{margin:8px 0} .tenue{color:#75614B}
  .tasti{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}
  a.b,button.b{display:inline-flex;align-items:center;min-height:50px;padding:0 22px;border-radius:999px;border:0;font:inherit;font-weight:800;font-size:16px;text-decoration:none;cursor:pointer}
  .primo{background:#BF4A28;color:#FFF8EA} .secondo{background:#FFF8EA;color:#3A2A1C;box-shadow:inset 0 0 0 2px #3A2A1C}
  textarea{width:100%;box-sizing:border-box;height:84px;border-radius:14px;border:2px solid #d9c7a3;padding:10px;font:13px ui-monospace,Consolas,monospace;background:#FFF8EA;color:#75614B}
  .carta{background:#FFF8EA;border-radius:22px;padding:16px;margin:10px 0}
  .pianta-disegno{display:block;width:100%;max-height:420px}
  .stanza{fill:#F5E9D0;stroke:#3A2A1C;stroke-width:2.2px;stroke-linejoin:round;vector-effect:non-scaling-stroke}
  .varco{stroke:#F5E9D0;stroke-width:4.2px;vector-effect:non-scaling-stroke}
  .varco-segno{stroke:#75614B;stroke-width:1.3px;stroke-dasharray:3 5;vector-effect:non-scaling-stroke}
  .stanza-nome,.stanza-nome tspan{fill:#3A2A1C;font-weight:800;text-anchor:middle;dominant-baseline:central}
  ol{padding-left:22px} li{margin:6px 0}
</style></head><body><main>
<h1>Piante di casa: link privato</h1>
<p class="tenue">Questa pagina sta solo sul tuo computer. Il link qui sotto contiene le piante e il luogo "Casa": non va su GitHub e non passa da nessun server.</p>
<ol>
  <li>Tocca <b>Manda su WhatsApp</b> e mandalo a te stesso e a Giorgia.</li>
  <li>Sul telefono aprite il link <b>una volta</b>: l'app dice "Piante caricate" e da quel momento le ha.</li>
  <li>Su iPhone, se il link si apre in Safari e non nell'app installata: su WhatsApp tenete premuto il messaggio, "Copia", poi nell'app andate in "Missioni" e toccate "Incolla un link ricevuto".</li>
</ol>
<div class="tasti">
  <a class="b primo" href="https://wa.me/?text=${encodeURIComponent(messaggio)}" target="_blank" rel="noopener noreferrer">Manda su WhatsApp</a>
  <button class="b secondo" id="copia" type="button">Copia il link</button>
</div>
<textarea id="link" readonly>${esc(link)}</textarea>
<h2>Cosa c'è dentro</h2>
<p>Luoghi: ${esc(letto.luoghi.map((l) => l.nome).join(", ") || "nessuno")}.</p>
${letto.piante.map((p) => `<h2>${esc(p.nome)}${p.piano ? ' <span class="tenue">· ' + esc(p.piano) + "</span>" : ""}</h2><div class="carta">${disegnaPianta(p)}</div><p class="tenue">${esc(p.stanze.map((s) => s.nome).join(", "))}</p>`).join("\n")}
<script>
  document.getElementById("copia").addEventListener("click", async () => {
    const campo = document.getElementById("link");
    try { await navigator.clipboard.writeText(campo.value); } catch { campo.select(); document.execCommand("copy"); }
    document.getElementById("copia").textContent = "Copiato";
  });
</script>
</main></body></html>
`;
const cartella = join(radice, "privato");
mkdirSync(cartella, { recursive: true });
writeFileSync(join(cartella, "link-privato.html"), pagina);
writeFileSync(join(cartella, "link-privato.txt"), link + "\n");
console.log("Scritto privato/link-privato.html: aprilo sul computer e manda il link su WhatsApp.");
