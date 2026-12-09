// I fogli che salgono sopra tutto: benvenuto, nuova missione in arrivo, festa, condivisione, link incollato.
import { S, servizi, registra, $, esc, nome, avatar, sigillo, salvaDati, avviso, classificaOra, indirizzoApp, copiaTesto } from "./nucleo.js";
import { icona } from "./icone.js";
import { TIPI_INFO } from "./tema.js";
import { altro, segnaCompiuta, riapri, unisci, luogoCorrente, scadenzaInParole, nomeLuogo } from "./logica.js";
import { creaLink, leggiLink } from "./codifica.js";
import { leggiPacchetto, disegnaPianta, stanzaDi } from "./piante.js";
import { caricaPacchetto } from "./archivio.js";
import { motto, esultanza, punti as inPunti, messaggioNuova, messaggioCompiuta } from "./testi.js";
import { coriandoli } from "./festa.js";
import { immagineMissione } from "./immagine.js";

let corrente = null; // il foglio aperto: { tipo, ... }

const whatsapp = (testo) => "https://wa.me/?text=" + encodeURIComponent(testo);
const puoCondividere = () => typeof navigator.share === "function";

function apri(tipo, html, { centro = false, dati = {} } = {}) {
  const strato = $("#strato");
  corrente = { tipo, ...dati };
  strato.className = centro ? "centro" : "";
  strato.dataset.tipo = tipo;
  strato.innerHTML = '<div class="velo"' + (dati.libero ? ' data-az="chiudi-strato"' : "") + "></div>" + html;
  strato.hidden = false;
  document.body.classList.add("con-strato");
}

export function chiudi() {
  const strato = $("#strato");
  const era = corrente;
  corrente = null;
  strato.hidden = true;
  strato.innerHTML = "";
  document.body.classList.remove("con-strato");
  if (era?.tipo === "ricevuta") mostraArrivata(era.id, false);
  return era;
}

// ---------- benvenuto ----------
function benvenuto() {
  const d = S.dati;
  const persona = (r) =>
    '<div class="persona"><button type="button" class="avatar-tasto" data-az="foto" data-ruolo="' + r + '" aria-label="Scegli una foto per ' + esc(d.nomi[r]) + '">' + avatar(r, "grande") + '<span class="avatar-piu">' + icona("fotocamera") + "</span></button>" +
    '<label class="campo"><span>' + (r === "a" ? "Primo nome" : "Secondo nome") + '</span><input type="text" maxlength="16" autocomplete="off" data-nome="' + r + '" value="' + esc(d.nomi[r]) + '"></label></div>';
  apri(
    "benvenuto",
    '<div class="foglio benvenuto"><p class="marchio">' + icona("bussola") + "<span>Missioni <em>in corso</em></span></p>" +
    '<h2 class="titolo">Benvenuti, agenti.</h2>' +
    '<p class="quieto">Qui vi assegnate missioni vere: la spesa, il pacco da ritirare, una sorpresa. Chi le compie fa punti, e a fine mese si vede chi comanda.</p>' +
    persona("a") + persona("b") +
    '<p class="eti-campo">Su questo telefono sono</p><div class="scelte" id="chi-sono">' +
    ["a", "b"].map((r) => '<button type="button" data-az="ruolo-benvenuto" data-ruolo="' + r + '" aria-pressed="' + (d.io === r) + '">' + esc(d.nomi[r]) + "</button>").join("") + "</div>" +
    '<div class="azioni una"><button type="button" class="btn primo largo" data-az="si-parte">' + icona("bandierina") + "Si parte</button></div>" +
    '<p class="aiuto">Niente account e niente password. Nomi, foto e missioni restano su questo telefono. Puoi cambiare tutto dopo, in "Noi due".</p></div>'
  );
}

// ---------- pezzi comuni ----------
function rigaPremio(m, chiGuarda) {
  const riga = (ic, eti, val) => '<div class="palio">' + icona(ic) + '<div><span class="eti">' + eti + '</span> <span class="val">' + val + "</span></div></div>";
  if (m.premioModo === "busta") return m.stato === "compiuta" || chiGuarda === m.da ? riga("busta", "Nella busta", esc(m.premio)) : riga("busta", "In palio", "Busta chiusa");
  if (m.premioModo === "scelta") return m.premio ? riga("regalo", "Premio scelto", esc(m.premio)) : riga("scegli", "In palio", "Premio a scelta tra " + m.opzioni.length);
  return m.premio ? riga("regalo", "In palio", esc(m.premio)) : "";
}

function cartellino(m, chiGuarda) {
  const info = TIPI_INFO[m.tipo], o = m.obiettivi[0], l = luogoCorrente(m), sc = scadenzaInParole(m.scadenza);
  return (
    '<div class="cartellino">' + sigillo(m.punti) +
    '<span class="tipo" style="--c:' + (info.scritta || info.colore) + '">' + icona(m.tipo) + info.nome + "</span>" +
    '<h2 class="titolo' + (m.titolo.length > 22 ? " lungo" : "") + '">' + esc(m.titolo) + "</h2>" +
    (o.testo ? '<p class="cosa">' + esc(o.testo) + "</p>" : "") +
    (m.obiettivi.length > 1 ? '<p class="passo">' + m.obiettivi.length + " obiettivi in sequenza</p>" : "") +
    rigaPremio(m, chiGuarda) +
    (l || sc
      ? '<div class="fatti">' + (l ? '<span class="fatto">' + icona("segnaposto") + "<small>" + esc(nomeLuogo(l)) + "</small></span>" : "") +
        (sc ? '<span class="fatto">' + icona("scadenza") + "<small>" + esc(sc.testo) + "</small></span>" : "") + "</div>"
      : "") +
    "</div>"
  );
}

function classificaInRiga() {
  const cl = classificaOra(), io = S.dati.io, lei = altro(io);
  return '<p class="classifica-ora">' + icona("coppa") + "Questo mese: " + esc(nome(io)) + " " + cl[io].punti + " · " + esc(nome(lei)) + " " + cl[lei].punti + "</p>";
}

function tastiInvio(testo, link, primo, conImmagine) {
  return (
    '<div class="azioni una"><a class="btn primo largo" data-az="mandato" target="_blank" rel="noopener noreferrer" href="' + esc(whatsapp(testo)) + '">' + icona("whatsapp") + primo + "</a></div>" +
    '<div class="azioni due">' +
    (puoCondividere() ? '<button type="button" class="btn secondo" data-az="altre-app">' + icona("condividi") + (conImmagine ? "Con cartolina" : "Altre app") + "</button>" : "") +
    '<button type="button" class="btn secondo" data-az="copia-link" data-link="' + esc(link) + '">' + icona("copia") + "Copia link</button></div>"
  );
}

// ---------- condivisione di una missione (appena creata o da rimandare) ----------
export function condividi(m, { nuova = false } = {}) {
  const link = creaLink(indirizzoApp(), m, S.dati.nomi);
  const testo = messaggioNuova(m, S.dati.nomi, link);
  const lei = esc(nome(altro(m.da)));
  apri(
    "condividi",
    '<div class="foglio condividi"><p class="sopratitolo">' + icona("spunta") + (nuova ? "Missione pronta" : "Missione in attesa") + "</p>" +
    '<h2 class="titolo">' + (nuova ? "Ora mandala a " + lei : "Rimandala a " + lei) + "</h2>" +
    '<div class="con-cartolina"><div class="cartolina" id="cartolina" aria-hidden="true"></div>' +
    '<p class="quieto">Quando ' + lei + " apre il link, la missione compare sulla sua mappa. Niente account, niente attese.</p></div>" +
    tastiInvio(testo, link, "Manda su WhatsApp", true) +
    '<button type="button" class="testuale centrato" data-az="chiudi-strato">' + (nuova ? "Fatto, torna alla mappa" : "Chiudi") + "</button></div>",
    { dati: { id: m.id, testo, link, immagine: null, libero: !nuova } }
  );
  preparaCartolina(m);
}

// La cartolina (immagine della scheda sulla mappa) si prepara subito, così al tocco è già pronta.
async function preparaCartolina(m) {
  const mio = corrente;
  let sfondo = null;
  try {
    const l = m.obiettivi.find((o) => o.luogo)?.luogo;
    if (l && S.mappa && navigator.onLine !== false) {
      await new Promise((ok) => setTimeout(ok, 350));
      const url = await S.mappa.foto();
      const p = S.mappa.doveCade(l);
      if (url && p.x > 0.05 && p.x < 0.95 && p.y > 0.05 && p.y < 0.95) sfondo = { url, pinX: p.x, pinY: p.y };
    }
  } catch { /* senza mappa si disegna una carta finta */ }
  let blob = null;
  try { blob = await immagineMissione(m, S.dati.nomi, sfondo); } catch { /* niente cartolina */ }
  if (!blob || corrente !== mio) return;
  mio.immagine = new File([blob], "missione.jpg", { type: "image/jpeg" });
  const dove = $("#cartolina");
  if (dove) {
    const img = new Image();
    img.alt = "";
    img.src = URL.createObjectURL(blob);
    dove.append(img);
    dove.classList.add("pronta");
  }
}

// ---------- una missione arriva da un link ----------
function mostraArrivata(id, accettata) {
  S.nascoste.delete(id);
  if (accettata) {
    S.appena.add(id);
    servizi.apriMissione(id); // la mappa si sistema sulla meta mentre il segnaposto cade
  } else {
    servizi.ridisegna();
  }
}

function ricevuta(m) {
  const l = luogoCorrente(m);
  S.nascoste.add(m.id);
  S.selezionata = null;
  servizi.mostraVista("mappa");
  if (l) S.mappa?.vai(l, { subito: true, zoom: 15.8 });
  apri(
    "ricevuta",
    '<div class="foglio arrivo' + (m.dolce ? " dolce" : "") + '"><p class="sopratitolo">' + icona(m.dolce ? "cuore" : "bersaglio") + "Nuova missione</p>" +
    '<p class="motto">' + esc(motto(m, S.dati.nomi)) + "</p>" + cartellino(m, S.dati.io) +
    '<div class="azioni una"><button type="button" class="btn primo largo" data-az="accetta" data-id="' + m.id + '">' + icona("spunta") + (m.dolce ? "Ci penso io" : "Accetto la missione") + "</button></div>" +
    '<button type="button" class="testuale centrato" data-az="chiudi-strato">La guardo dopo</button></div>',
    { centro: true, dati: { id: m.id } }
  );
  servizi.suona("arrivo");
  servizi.vibra([50, 60, 90]);
}

// Chi ha assegnato la missione apre il link di ritorno: festa anche da questa parte.
function compiutaRicevuta(m) {
  const lei = esc(nome(altro(m.da)));
  const premio =
    m.premioModo === "scelta" && m.premio ? lei + " ha scelto: <b>" + esc(m.premio) + "</b>"
    : m.premioModo === "busta" ? "Busta aperta, ora le promesse si mantengono: <b>" + esc(m.premio) + "</b>"
    : m.premio ? "Premio da consegnare: <b>" + esc(m.premio) + "</b>" : "";
  servizi.apriMissione(m.id);
  apri(
    "compiuta-ricevuta",
    '<canvas class="coriandoli" aria-hidden="true"></canvas><div class="foglio festa' + (m.dolce ? " dolce" : "") + '">' +
    '<div class="timbro-grande" role="img" aria-label="Missione compiuta">Missione<br>compiuta</div>' +
    '<p class="motto">' + lei + (m.libera ? " ha preso una missione dalla bacheca e l'ha compiuta: «" : " ce l'ha fatta: «") + esc(m.titolo) + "»</p>" +
    '<div class="bottino">' + sigillo(m.punti) + "<p><b>+" + inPunti(m.punti) + "</b> per " + lei + "</p>" + (premio ? '<p class="premio-vinto">' + icona("regalo") + "<span>" + premio + "</span></p>" : "") + "</div>" +
    classificaInRiga() +
    '<div class="azioni una"><button type="button" class="btn primo largo" data-az="chiudi-strato">' + (m.dolce ? "Che meraviglia" : "Onore al merito") + "</button></div></div>",
    { centro: true, dati: { id: m.id, libero: true } }
  );
  coriandoli($("#strato .coriandoli"));
  servizi.suona("timbro");
  servizi.vibra([40, 50, 40, 50, 160]);
}

// ---------- missione compiuta da me ----------
function scegliPremio(m) {
  apri(
    "scegli",
    '<div class="foglio"><p class="sopratitolo">' + icona("scegli") + "Missione tosta</p><h2 class=\"titolo\">Scegli il tuo premio</h2>" +
    '<p class="quieto">' + esc(nome(m.da)) + " ti ha lasciato la scelta. Prendi quello che vuoi, te lo sei guadagnato.</p>" +
    '<div class="opzioni-premio">' + m.opzioni.map((o, n) => '<button type="button" data-az="premio-scelto" data-id="' + m.id + '" data-n="' + n + '">' + icona("regalo") + "<span>" + esc(o) + "</span>" + icona("avanti") + "</button>").join("") + "</div>" +
    '<button type="button" class="testuale centrato" data-az="chiudi-strato">Non ho ancora finito</button></div>',
    { dati: { id: m.id, libero: true } }
  );
}

function completa(m, premioScelto = "") {
  const fatta = segnaCompiuta(m, Date.now(), premioScelto);
  S.dati.missioni[m.id] = fatta;
  salvaDati();
  S.selezionata = m.id;
  servizi.ridisegna();
  festa(fatta, true);
}

function festa(m, appenaFatta) {
  const link = creaLink(indirizzoApp(), m, S.dati.nomi);
  const testo = messaggioCompiuta(m, S.dati.nomi, link, classificaOra());
  const lui = esc(nome(m.da));
  const premio =
    m.premioModo === "busta" ? '<p class="premio-vinto busta-aperta">' + icona("busta") + "<span>Nella busta c'era: <b>" + esc(m.premio) + "</b></span></p>"
    : m.premio ? '<p class="premio-vinto">' + icona("regalo") + "<span>" + (m.premioModo === "scelta" ? "Hai scelto: " : "Ti spetta: ") + "<b>" + esc(m.premio) + "</b></span></p>" : "";
  apri(
    "festa",
    (appenaFatta ? '<canvas class="coriandoli" aria-hidden="true"></canvas>' : "") +
    '<div class="foglio festa' + (m.dolce ? " dolce" : "") + (appenaFatta ? "" : " calma") + '">' +
    '<div class="timbro-grande" role="img" aria-label="Missione compiuta">Missione<br>compiuta</div>' +
    '<p class="motto">' + esc(esultanza(m)) + "</p>" +
    '<div class="bottino">' + sigillo(m.punti) + "<p><b>+" + inPunti(m.punti) + "</b> per te</p>" + premio + "</div>" + classificaInRiga() +
    '<p class="quieto centrato">Manca solo una cosa: farlo sapere a ' + lui + ". Il link segna la missione anche sul suo telefono.</p>" +
    tastiInvio(testo, link, "Dillo a " + lui + " su WhatsApp", false) +
    '<button type="button" class="testuale centrato" data-az="chiudi-strato">Chiudi</button>' +
    (appenaFatta ? '<button type="button" class="testuale centrato debole" data-az="annulla-compiuta" data-id="' + m.id + '">Ho sbagliato, non è ancora fatta</button>' : "") + "</div>",
    { centro: true, dati: { id: m.id, testo, link, immagine: null, libero: !appenaFatta } }
  );
  if (appenaFatta) {
    coriandoli($("#strato .coriandoli"));
    servizi.suona("timbro");
    servizi.vibra([40, 50, 40, 50, 160]);
  }
}

// ---------- link incollato a mano ----------
function incolla() {
  apri(
    "incolla",
    '<div class="foglio"><h2 class="titolo">Incolla un link</h2>' +
    '<p class="quieto">Su WhatsApp tieni premuto il messaggio con la missione, scegli Copia, poi incollalo qui.</p>' +
    '<label class="campo"><span>Messaggio o link</span><textarea id="testo-incollato" rows="4" placeholder="Incolla qui"></textarea></label>' +
    '<div class="azioni due"><button type="button" class="btn secondo" data-az="leggi-appunti">' + icona("incolla") + 'Incolla</button><button type="button" class="btn primo" data-az="apri-incollato">' + icona("avanti") + "Apri</button></div>" +
    '<button type="button" class="testuale centrato" data-az="chiudi-strato">Annulla</button></div>',
    { dati: { libero: true } }
  );
}

// ---------- chi sono su questo telefono? (il link sembra mandato da me) ----------
function conflitto(m) {
  const io = S.dati.io;
  apri(
    "conflitto",
    '<div class="foglio"><p class="sopratitolo">' + icona("info") + 'Un momento</p><h2 class="titolo lungo">Di chi è questo telefono?</h2>' +
    '<p class="quieto">La missione «' + esc(m.titolo) + "» l'ha assegnata " + esc(nome(m.da)) + ", ma qui risulta che " + esc(nome(io)) + " sei tu.</p>" +
    '<div class="azioni una"><button type="button" class="btn primo largo" data-az="ruolo-link" data-ruolo="' + altro(io) + '">Sono ' + esc(nome(altro(io))) + ", è per me</button></div>" +
    '<div class="azioni una"><button type="button" class="btn secondo largo" data-az="ruolo-link" data-ruolo="' + io + '">Sono ' + esc(nome(io)) + ", l'ho mandata io</button></div></div>",
    { dati: { missione: m } }
  );
}

// ---------- lettura di un link (dall'indirizzo, da un messaggio incollato) ----------
// Restituisce true se nel testo c'era un link di missione.
// ---------- pianta in grande ----------
function mostraPianta(pianta, stanzaId = "", titolo = "") {
  const stanza = stanzaDi(pianta, stanzaId);
  apri(
    "pianta",
    '<div class="foglio"><p class="eti-campo">' + esc(pianta.nome + (pianta.piano ? " · " + pianta.piano : "")) + "</p>" +
    '<h2 class="titolo' + (stanza ? "" : " piccolo") + '">' + esc(stanza ? stanza.nome : "Le stanze") + "</h2>" +
    (titolo ? '<p class="quieto pianta-per">' + icona("bersaglio") + "<span>" + esc(titolo) + "</span></p>" : "") +
    '<div class="pianta grande">' + disegnaPianta(pianta, { scelta: stanzaId }) + "</div>" +
    '<div class="azioni una"><button type="button" class="btn secondo largo" data-az="chiudi-strato">Chiudi</button></div></div>',
    { dati: { libero: true } }
  );
}

// Link privato con le piante di casa: si caricano su questo telefono e basta.
function gestisciPiante(testo) {
  let pacchetto;
  try { pacchetto = leggiPacchetto(testo); } catch (e) { avviso(e.message, "errore"); return true; }
  if (!pacchetto) return false;
  S.dati = caricaPacchetto(S.dati, pacchetto);
  salvaDati();
  if (corrente) chiudi();
  servizi.ridisegna();
  const nomi = pacchetto.piante.map((p) => p.nome).join(", ");
  avviso((nomi ? "Piante caricate: " + nomi + "." : "Luoghi di casa caricati.") + " Restano solo su questo telefono.");
  if (!S.dati.configurato) benvenuto();
  return true;
}

export function gestisciLink(testo) {
  if (gestisciPiante(testo)) return true;
  let letto;
  try { letto = leggiLink(testo); } catch (e) { avviso(e.message, "errore"); return true; }
  if (!letto) return false;
  const { missione: m, nomi } = letto;
  if (!S.dati.configurato) {
    // primo avvio da un link: nessuna domanda, si capisce tutto dal link
    S.dati.io = m.stato === "compiuta" ? m.da : altro(m.da);
    if (nomi.a) S.dati.nomi.a = nomi.a;
    if (nomi.b) S.dati.nomi.b = nomi.b;
    S.dati.configurato = true;
    salvaDati();
  }
  if (corrente) chiudi();
  if (!S.dati.missioni[m.id] && m.stato === "aperta" && m.da === S.dati.io) { conflitto(m); return true; }
  accogli(m);
  return true;
}

function accogli(m) {
  const r = unisci(S.dati.missioni, m);
  S.dati.missioni = r.missioni;
  if (r.esito !== "gia-presente") salvaDati();
  const mia = r.missione.da !== S.dati.io; // tocca a me compierla
  if (r.esito === "nuova") {
    if (mia) return ricevuta(r.missione);
    servizi.apriMissione(r.missione.id);
    return avviso("Missione rimessa tra quelle assegnate da te.");
  }
  if (r.esito === "compiuta-ora" || r.esito === "nuova-compiuta") {
    if (!mia) return compiutaRicevuta(r.missione);
    servizi.apriMissione(r.missione.id);
    return avviso("Missione già compiuta: è nello storico.");
  }
  servizi.apriMissione(r.missione.id);
  avviso(r.missione.stato === "compiuta" ? "Questa missione è già segnata come compiuta. Nessun doppione." : "Questa missione c'è già. Nessun doppione.");
}

registra({
  "chiudi-strato": () => chiudi(),
  "ruolo-benvenuto": (el) => { S.dati.io = el.dataset.ruolo === "b" ? "b" : "a"; benvenuto(); },
  "si-parte": () => {
    S.dati.configurato = true;
    salvaDati();
    chiudi();
    servizi.ridisegna();
    avviso("Pronti. La prima missione si crea col tasto + qui sotto.");
  },
  accetta: (el) => { const id = el.dataset.id; corrente = null; chiudi(); mostraArrivata(id, true); },
  compiuta: (el) => {
    const m = S.dati.missioni[el.dataset.id];
    if (!m || m.stato === "compiuta") return;
    if (m.premioModo === "scelta") return scegliPremio(m);
    completa(m);
  },
  "premio-scelto": (el) => {
    const m = S.dati.missioni[el.dataset.id];
    if (!m) return chiudi();
    completa(m, m.opzioni[Number(el.dataset.n)] || "");
  },
  "annulla-compiuta": (el) => {
    const m = S.dati.missioni[el.dataset.id];
    if (m) { S.dati.missioni[m.id] = riapri(m); salvaDati(); }
    chiudi();
    servizi.ridisegna();
    avviso("Rimessa tra le missioni da fare. Nessuno ha visto niente.");
  },
  rimanda: (el) => { const m = S.dati.missioni[el.dataset.id]; if (m) condividi(m); },
  avvisa: (el) => { const m = S.dati.missioni[el.dataset.id]; if (m && m.stato === "compiuta") festa(m, false); },
  mandato: () => { /* il link apre WhatsApp da solo; il foglio resta aperto per poter riprovare */ },
  "altre-app": async () => {
    if (!corrente?.testo) return;
    const dati = { text: corrente.testo };
    const file = corrente.immagine;
    try {
      if (file && navigator.canShare?.({ files: [file] })) await navigator.share({ ...dati, files: [file] });
      else await navigator.share(dati);
    } catch (e) {
      if (e?.name !== "AbortError") avviso("La condivisione non è partita. Usa Copia link e incollalo dove vuoi.", "errore");
    }
  },
  "copia-link": async (el) => {
    const riuscito = await copiaTesto(el.dataset.link);
    avviso(riuscito ? "Link copiato. Incollalo dove vuoi." : "Non riesco a copiare. Tieni premuto sul link per copiarlo.", riuscito ? "" : "errore");
  },
  incolla,
  "leggi-appunti": async () => {
    try {
      const testo = await navigator.clipboard.readText();
      if (testo) $("#testo-incollato").value = testo;
      else avviso("Negli appunti non c'è niente.");
    } catch {
      avviso("Il telefono non mi lascia leggere gli appunti: tieni premuto nel riquadro e scegli Incolla.");
      $("#testo-incollato")?.focus();
    }
  },
  "apri-incollato": () => {
    const testo = $("#testo-incollato").value;
    if (!testo.trim()) return avviso("Prima incolla il messaggio con il link.");
    let trovato = false;
    try { trovato = !!leggiLink(testo); } catch { trovato = true; }
    if (!trovato) return avviso("Qui dentro non trovo nessuna missione. Copia il messaggio intero, link compreso.", "errore");
    chiudi();
    gestisciLink(testo);
  },
  "ruolo-link": (el) => {
    const m = corrente?.missione;
    chiudi();
    if (!m) return;
    S.dati.io = el.dataset.ruolo === "b" ? "b" : "a";
    salvaDati();
    accogli(m);
  },
});

// nel benvenuto i nomi scritti aggiornano subito i due pulsanti "sono io"
$("#strato").addEventListener("input", (e) => {
  const r = e.target.dataset?.nome;
  if (!r || corrente?.tipo !== "benvenuto") return;
  const tasto = $('#chi-sono [data-ruolo="' + r + '"]');
  if (tasto) tasto.textContent = e.target.value.trim() || (r === "a" ? "Antonello" : "Giorgia");
});

Object.assign(servizi, {
  mostraPianta,
  condividi, gestisciLink, benvenuto,
  fotoCambiata: () => { if (corrente?.tipo === "benvenuto") benvenuto(); },
  stratoAperto: () => !!corrente,
});
