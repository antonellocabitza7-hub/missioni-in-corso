// Il modulo "Nuova missione": si scrive sotto, e sopra la mappa mostra il segnaposto in anteprima.
import { S, servizi, registra, $, esc, nome, avatar, sigillo, salvaDati, avviso, chiudiAvviso } from "./nucleo.js";
import { icona } from "./icone.js";
import { TIPI_INFO } from "./tema.js";
import { TIPI, TIPI_DOLCI, MAX_OBIETTIVI, PUNTI_PER_SCELTA, LIMITI, altro, nuovoId, pulisciMissione, distanzaMetri, scadenzaInParole, nomeLuogo } from "./logica.js";
import { IDEE_PRONTE, NOMI_PUNTI, punti as inPunti } from "./testi.js";
import { cercaLuogo, nomeDelPunto } from "./luoghi.js";
import { piantaDelLuogo, disegnaPianta } from "./piante.js";

const obiettivoVuoto = () => ({ testo: "", dettagli: "", luogo: null });
const bozzaVuota = () => ({
  titolo: "", tipo: "commissione", punti: 1,
  premioModo: "fisso", premio: "", opzioni: ["", "", ""],
  giorno: "", ora: "",
  dolce: null, // null = decide il tipo (regali e sorprese sono dolci)
  obiettivi: [obiettivoVuoto()],
  attivo: 0, // obiettivo di cui si sta scegliendo il luogo
});

let B = bozzaVuota(); // la bozza resta in memoria se si esce e si rientra
let ricerca = { i: -1, stato: "", risultati: [] };
let daSalvare = -1; // obiettivo per cui si sta dando un nome al luogo da salvare
let firmaPin = "";

const dolce = () => (B.dolce === null ? TIPI_DOLCI.includes(B.tipo) : B.dolce);
const oggi = (piu = 0) => {
  const d = new Date(Date.now() + piu * 86400000);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
};
const scadenza = () => (B.giorno ? B.giorno + (B.ora ? "T" + B.ora : "") : "");
const luogoNoto = (l) => servizi.tuttiILuoghi().some((x) => distanzaMetri(x, l) < 15);
const luogoInVista = () => B.obiettivi[B.attivo]?.luogo ?? B.obiettivi.find((o) => o.luogo)?.luogo ?? null;

// ---------- anteprima: la testa della scheda e il segnaposto sulla mappa ----------
function aggiornaAnteprima() {
  const info = TIPI_INFO[B.tipo], lei = nome(altro(S.dati.io));
  const premio = B.premioModo === "busta" ? (B.premio.trim() ? "Busta chiusa" : "") : B.premioModo === "scelta" ? (B.opzioni.filter((o) => o.trim()).length >= 2 ? "Premio a scelta" : "") : B.premio.trim();
  const l = luogoInVista(), sc = scadenzaInParole(scadenza());
  const pezzi = [];
  if (premio) pezzi.push('<span class="oro">' + icona(B.premioModo === "busta" ? "busta" : "regalo") + esc(premio) + "</span>");
  if (l) pezzi.push("<span>" + icona("segnaposto") + esc(nomeLuogo(l)) + "</span>");
  if (sc) pezzi.push("<span>" + icona("scadenza") + esc(sc.testo) + "</span>");
  $("#anteprima").innerHTML =
    sigillo(B.punti) +
    '<div class="testa"><span class="tipo" style="--c:' + (info.scritta || info.colore) + '">' + icona(B.tipo) + info.nome + "</span>" +
    '<span class="da">' + avatar(S.dati.io) + "per " + esc(lei) + "</span></div>" +
    '<h2 class="titolo' + (B.titolo.trim() ? "" : " segnaposto") + (B.titolo.length > 22 ? " lungo" : "") + '">' + esc(B.titolo.trim() || "La tua missione") + "</h2>" +
    (pezzi.length ? '<p class="anteprima-riga">' + pezzi.join("") + "</p>" : "");
  // il segnaposto si rifà solo se cambia qualcosa che si vede
  const firma = l ? [l.lat, l.lng, B.tipo, S.dati.foto[S.dati.io].length].join("|") : "";
  if (firma === firmaPin) return;
  firmaPin = firma;
  if (!l) return S.mappa?.bozza(null);
  const el = document.createElement("div");
  el.className = "pin attivo bozza";
  el.innerHTML =
    '<span class="radar"></span><span class="radar due"></span><span class="pin-corpo"><span class="goccia" style="--c:' + info.colore + ";--s:" + info.segno + '">' + icona(B.tipo) + "</span>" + avatar(S.dati.io, "chi") + "</span>";
  S.mappa?.bozza(l, el);
}

// ---------- i campi ----------
function campo(etichetta, attributi, valore, massimo, segnaposto, area) {
  const comuni = attributi + ' maxlength="' + massimo + '" placeholder="' + esc(segnaposto) + '" autocomplete="off"';
  return (
    '<label class="campo"><span>' + etichetta + "</span>" +
    (area ? "<textarea rows=\"2\" " + comuni + ">" + esc(valore) + "</textarea>" : '<input type="text" ' + comuni + ' value="' + esc(valore) + '" enterkeyhint="done">') + "</label>"
  );
}

// Se per quel luogo c'è una pianta su questo telefono, si può scegliere la stanza toccandola.
function bloccoStanze(o, i) {
  const pianta = piantaDelLuogo(S.dati.piante, o.luogo);
  if (!pianta) return "";
  const scelta = o.luogo.stanza?.s || "";
  return (
    '<div class="stanze"><p class="eti-campo">In quale stanza? (facoltativo) <small>' + esc(pianta.nome + (pianta.piano ? " · " + pianta.piano : "")) + "</small></p>" +
    '<div class="pianta scegli">' + disegnaPianta(pianta, { scelta, tocca: true, i }) + "</div>" +
    '<div class="striscia corta">' +
    pianta.stanze.map((s) => '<button type="button" data-az="stanza" data-i="' + i + '" data-s="' + s.id + '" aria-pressed="' + (s.id === scelta) + '">' + esc(s.nome) + "</button>").join("") +
    "</div></div>"
  );
}

function bloccoLuogo(o, i) {
  if (o.luogo) {
    let salva = "";
    if (daSalvare === i) {
      salva =
        '<form class="riga-campo" data-modulo="salva-luogo"><input type="text" id="nome-luogo" maxlength="30" placeholder="Nome, per esempio Casa" autocomplete="off" enterkeyhint="done">' +
        '<button type="submit" class="btn secondo basso">Salva</button></form>';
    } else if (!luogoNoto(o.luogo)) {
      salva = '<button type="button" class="testuale" data-az="salva-luogo" data-i="' + i + '">' + icona("puntina") + "Salva tra i miei luoghi</button>";
    }
    return (
      '<div class="luogo-scelto">' + icona("segnaposto") + "<span>" + esc(nomeLuogo(o.luogo)) + "</span>" +
      '<button type="button" class="testuale" data-az="togli-luogo-ob" data-i="' + i + '">Togli</button></div>' + salva + bloccoStanze(o, i)
    );
  }
  if (i !== B.attivo) {
    return '<button type="button" class="testuale" data-az="scegli-luogo" data-i="' + i + '">' + icona("segnaposto") + "Aggiungi un luogo</button>";
  }
  const pronti = servizi.tuttiILuoghi()
    .map((l) => '<button type="button" data-az="luogo" data-luogo="' + l.id + '"' + (l.mio ? ' class="mio"' : "") + ">" + icona(l.icona) + esc(l.corto) + "</button>")
    .join("");
  let esito = "";
  if (ricerca.i === i) {
    if (ricerca.stato === "cerco") esito = '<p class="aiuto">Cerco…</p>';
    else if (ricerca.stato === "errore") esito = '<p class="aiuto">La ricerca non risponde. Riprova tra poco, oppure tocca il punto sulla mappa.</p>';
    else if (ricerca.stato === "fatto" && !ricerca.risultati.length) esito = '<p class="aiuto">Non trovo niente con questo nome. Prova ad aggiungere il paese, oppure tocca il punto sulla mappa.</p>';
    else if (ricerca.stato === "fatto") {
      esito = '<ul class="risultati">' + ricerca.risultati.map((r, n) => '<li><button type="button" data-az="risultato" data-n="' + n + '">' + icona("segnaposto") + "<span>" + esc(r.nome) + "</span></button></li>").join("") + "</ul>";
    }
  }
  return (
    '<p class="eti-campo">Dove (facoltativo)</p><div class="striscia">' + pronti + "</div>" +
    '<form class="riga-campo" data-modulo="cerca"><input type="search" id="cerca-luogo" maxlength="80" placeholder="Via, posto o paese: anche Tortolì, Cagliari, Roma" autocomplete="off" enterkeyhint="search" aria-label="Cerca un indirizzo">' +
    '<button type="submit" class="btn secondo basso" aria-label="Cerca">' + icona("lente") + "</button></form>" + esito +
    '<p class="aiuto">Oppure tocca un punto o un\'insegna sulla mappa qui sopra.</p>'
  );
}

function bloccoObiettivi() {
  const piu = B.obiettivi.length > 1;
  return (
    B.obiettivi.map((o, i) =>
      '<div class="ob' + (piu ? " numerato" : "") + '">' +
      (piu ? '<div class="ob-testa"><b>Obiettivo ' + (i + 1) + '</b><button type="button" class="testuale" data-az="togli-obiettivo" data-i="' + i + '">Togli</button></div>' : "") +
      campo(piu ? "Cosa c'è da fare" : "Obiettivo (facoltativo)", 'data-c="testo" data-i="' + i + '"', o.testo, LIMITI.testo, i ? "Poi…" : "Cosa c'è da fare, in una riga") +
      campo("Dettagli (facoltativi)", 'data-c="dettagli" data-i="' + i + '"', o.dettagli, LIMITI.dettagli, "Lista, orari, raccomandazioni", true) +
      bloccoLuogo(o, i) + "</div>"
    ).join("") +
    (B.obiettivi.length < MAX_OBIETTIVI
      ? '<button type="button" class="btn terzo" data-az="aggiungi-obiettivo">' + icona("piu") + "Aggiungi un altro obiettivo</button>" +
        (piu ? "" : '<p class="aiuto">Per le missioni a tappe: gli obiettivi si fanno uno dopo l\'altro.</p>')
      : "")
  );
}

function bloccoPremio() {
  const aScelta = B.punti === PUNTI_PER_SCELTA;
  const modo = (id, testo, ic, spento) =>
    '<button type="button" data-az="premio-modo" data-modo="' + id + '" aria-pressed="' + (B.premioModo === id) + '"' + (spento ? " disabled" : "") + ">" + icona(ic) + testo + "</button>";
  let campi;
  if (B.premioModo === "busta") {
    campi = campo("Cosa c'è nella busta", 'data-c="premio"', B.premio, LIMITI.premio, "Si scopre solo a missione compiuta") +
      '<p class="aiuto">' + esc(nome(altro(S.dati.io))) + " vede solo una busta chiusa. Il premio si svela alla fine.</p>";
  } else if (B.premioModo === "scelta") {
    campi = [0, 1, 2].map((n) => campo(n === 2 ? "Terza opzione (facoltativa)" : (n ? "Seconda" : "Prima") + " opzione", 'data-c="opzione" data-n="' + n + '"', B.opzioni[n], LIMITI.premio, ["Una cena fuori", "Un massaggio", "Scelgo io il film"][n])).join("") +
      '<p class="aiuto">A missione compiuta sceglie ' + esc(nome(altro(S.dati.io))) + ".</p>";
  } else {
    campi = campo("Cosa si vince (facoltativo)", 'data-c="premio"', B.premio, LIMITI.premio, "Un caffè, un bacio, la mia eterna gratitudine");
  }
  return (
    '<div class="scelte tre">' + modo("fisso", "Premio", "regalo") + modo("busta", "Busta chiusa", "busta") + modo("scelta", "A scelta", "scegli", !aScelta) + "</div>" +
    (aScelta ? "" : '<p class="aiuto">Il premio a scelta è solo per le missioni toste da 3 punti.</p>') + campi
  );
}

function scheletro() {
  $("#modulo").innerHTML =
    '<button type="button" class="modulo-chiudi" data-az="annulla-modulo" aria-label="Chiudi senza mandare">' + icona("chiudi") + "</button>" +
    '<p class="modulo-suggerimento">' + icona("segnaposto") + "Tocca la mappa per scegliere il luogo</p>" +
    '<div class="modulo-foglio"><div class="anteprima" id="anteprima"></div><div class="modulo-corpo" id="modulo-corpo"></div>' +
    '<div class="modulo-piede"><button type="button" class="btn primo largo" data-az="crea">' + icona("condividi") + "Condividi con " + esc(nome(altro(S.dati.io))) + "</button></div></div>";
}

function disegna() {
  const corpo = $("#modulo-corpo");
  if (!corpo) return;
  const scorrimento = corpo.scrollTop;
  const lei = esc(nome(altro(S.dati.io)));
  corpo.innerHTML =
    '<p class="eti-campo">Idee pronte</p><div class="striscia">' +
    IDEE_PRONTE.map((x, n) => '<button type="button" data-az="idea" data-n="' + n + '">' + icona(x.tipo) + esc(x.titolo) + "</button>").join("") + "</div>" +
    campo("Nome della missione", 'data-c="titolo" id="campo-titolo"', B.titolo, LIMITI.titolo, "Operazione pane fresco") +
    '<p class="eti-campo">Tipo</p><div class="tipi">' +
    TIPI.map((t) => '<button type="button" data-az="tipo" data-tipo="' + t + '" aria-pressed="' + (B.tipo === t) + '" style="--c:' + TIPI_INFO[t].colore + ";--s:" + TIPI_INFO[t].segno + '">' + icona(t) + "<span>" + TIPI_INFO[t].nome + "</span></button>").join("") + "</div>" +
    '<h3 class="sez">Cosa fare e dove</h3>' + bloccoObiettivi() +
    '<h3 class="sez">Quanto vale</h3><div class="scelte tre alte">' +
    [1, 2, 3].map((n) => '<button type="button" data-az="punti" data-punti="' + n + '" aria-pressed="' + (B.punti === n) + '"><b>' + NOMI_PUNTI[n] + "</b><small>+" + inPunti(n) + "</small></button>").join("") + "</div>" +
    '<h3 class="sez">In palio</h3>' + bloccoPremio() +
    '<h3 class="sez">Entro quando (facoltativo)</h3><div class="striscia corta">' +
    '<button type="button" data-az="scadenza-veloce" data-g="0" aria-pressed="' + (B.giorno === oggi()) + '">Oggi</button>' +
    '<button type="button" data-az="scadenza-veloce" data-g="1" aria-pressed="' + (B.giorno === oggi(1)) + '">Domani</button>' +
    '<button type="button" data-az="scadenza-veloce" data-g="" aria-pressed="' + !B.giorno + '">Senza fretta</button></div>' +
    '<div class="riga-campo due"><label class="campo"><span>Giorno</span><input type="date" data-c="giorno" min="' + oggi() + '" value="' + B.giorno + '"></label>' +
    '<label class="campo"><span>Ora</span><input type="time" data-c="ora" value="' + B.ora + '"' + (B.giorno ? "" : " disabled") + "></label></div>" +
    '<h3 class="sez">Tono</h3><button type="button" class="interruttore" data-az="dolce" aria-pressed="' + dolce() + '">' + icona("cuore") +
    "<span>Con dolcezza<small>" + (dolce() ? "Parole tenere per " + lei : "Adesso: ironia da videogioco") + "</small></span><i></i></button>" +
    '<button type="button" class="testuale svuota" data-az="svuota-modulo">Svuota tutto</button>';
  corpo.scrollTop = scorrimento;
  firmaPin = "?"; // il segnaposto va ridisegnato
  aggiornaAnteprima();
  spazioMappa();
}

function spazioMappa() {
  const foglio = $(".modulo-foglio");
  if (!foglio || !S.mappa) return;
  // offsetTop non risente dell'animazione con cui il foglio sale
  S.mappa.impostaSpazio({ top: 70, bottom: Math.max(0, innerHeight - foglio.offsetTop) + 10, left: 30, right: 30 });
}

// ---------- aprire, chiudere, scegliere il luogo ----------
export function apriModulo({ luogo } = {}) {
  if (!S.dati.configurato) return;
  chiudiAvviso();
  servizi.mostraVista("nuova");
  $("#modulo").hidden = false;
  S.mappa?.aggiornaPin([]);
  S.mappa?.togliPercorso();
  B.attivo = Math.min(B.attivo, B.obiettivi.length - 1);
  if (luogo) {
    const libero = B.obiettivi.findIndex((o) => !o.luogo);
    B.attivo = libero >= 0 ? libero : B.attivo;
    B.obiettivi[B.attivo].luogo = { ...luogo };
  }
  scheletro();
  disegna();
  const l = luogoInVista();
  if (l) requestAnimationFrame(() => S.mappa?.vai(l));
}

// daVista = true quando è la barra in basso a portare altrove: allora non si cambia vista da qui.
export function chiudiModulo(daVista = false) {
  $("#modulo").hidden = true;
  $("#modulo").innerHTML = "";
  S.mappa?.bozza(null);
  firmaPin = "";
  if (!daVista) servizi.mostraVista("mappa");
}

// Un luogo scelto dall'elenco, dalla ricerca, da un'insegna o con un tocco sulla mappa.
export function luogoScelto(luogo, { daMappa = false } = {}) {
  if (S.vista !== "nuova") return;
  const o = B.obiettivi[B.attivo] || B.obiettivi[0];
  o.luogo = { nome: luogo.nome || "Punto sulla mappa", lat: luogo.lat, lng: luogo.lng };
  ricerca = { i: -1, stato: "", risultati: [] };
  daSalvare = -1;
  disegna();
  S.mappa?.vai(o.luogo, daMappa ? { zoom: S.mappa.mappa.getZoom() } : {});
  if (daMappa) {
    const scelto = o.luogo;
    nomeDelPunto(luogo.lat, luogo.lng)
      .then((n) => { if (o.luogo === scelto && n) { scelto.nome = n; if (S.vista === "nuova") disegna(); } })
      .catch(() => {});
  }
}

async function cerca(testo) {
  const i = B.attivo;
  if (testo.trim().length < 3) return avviso("Scrivi almeno tre lettere.");
  ricerca = { i, stato: "cerco", risultati: [] };
  disegna();
  $("#cerca-luogo").value = testo;
  try {
    const risultati = await cercaLuogo(testo, S.mappa?.centro());
    ricerca = { i, stato: "fatto", risultati };
  } catch {
    ricerca = { i, stato: "errore", risultati: [] };
  }
  if (S.vista !== "nuova") return;
  disegna();
  const c = $("#cerca-luogo");
  if (c) c.value = testo;
}

function crea() {
  const errore = (testo, selettore) => {
    avviso(testo, "errore");
    const el = selettore && $(selettore);
    if (el) { el.scrollIntoView({ block: "center" }); el.focus(); }
  };
  if (!B.titolo.trim()) return errore("Manca il nome della missione.", "#campo-titolo");
  if (B.premioModo === "busta" && !B.premio.trim()) return errore("La busta è vuota: scrivi cosa c'è dentro, oppure scegli Premio.", '[data-c="premio"]');
  if (B.premioModo === "scelta" && B.opzioni.filter((o) => o.trim()).length < 2) return errore("Per il premio a scelta servono almeno due opzioni.", '[data-c="opzione"]');
  let m;
  try {
    m = pulisciMissione({
      id: nuovoId(), da: S.dati.io, titolo: B.titolo, obiettivi: B.obiettivi, tipo: B.tipo, punti: B.punti,
      premioModo: B.premioModo, premio: B.premioModo === "scelta" ? "" : B.premio, opzioni: B.premioModo === "scelta" ? B.opzioni : [],
      scadenza: scadenza(), dolce: dolce(), creata: Date.now(), stato: "aperta",
    });
  } catch (e) {
    return errore(e.message);
  }
  S.dati.missioni[m.id] = m;
  salvaDati();
  B = bozzaVuota();
  ricerca = { i: -1, stato: "", risultati: [] };
  S.selezionata = m.id;
  S.piegata = false;
  S.appena.add(m.id);
  chiudiModulo();
  const l = m.obiettivi.find((o) => o.luogo)?.luogo;
  if (l) S.mappa?.vai(l, { subito: true });
  servizi.condividi(m, { nuova: true });
}

registra({
  nuova: (el) => {
    const l = el?.dataset?.luogo && servizi.tuttiILuoghi().find((x) => x.id === el.dataset.luogo);
    apriModulo(l ? { luogo: { nome: l.nome, lat: l.lat, lng: l.lng } } : {});
  },
  "annulla-modulo": () => chiudiModulo(),
  "svuota-modulo": () => { B = bozzaVuota(); ricerca = { i: -1, stato: "", risultati: [] }; daSalvare = -1; disegna(); $("#modulo-corpo").scrollTop = 0; },
  crea,
  idea: (el) => {
    const x = IDEE_PRONTE[Number(el.dataset.n)];
    if (!x) return;
    B.titolo = x.titolo;
    B.tipo = x.tipo;
    B.punti = x.punti;
    B.obiettivi[0].testo = x.testo;
    if (B.premioModo === "scelta" && B.punti !== PUNTI_PER_SCELTA) B.premioModo = "fisso";
    disegna();
  },
  tipo: (el) => { if (TIPI.includes(el.dataset.tipo)) { B.tipo = el.dataset.tipo; disegna(); } },
  punti: (el) => {
    B.punti = Number(el.dataset.punti) || 1;
    if (B.premioModo === "scelta" && B.punti !== PUNTI_PER_SCELTA) {
      B.premioModo = "fisso";
      B.premio = B.premio || B.opzioni.find((o) => o.trim()) || "";
      avviso("Premio a scelta tolto: vale solo per le missioni da 3 punti.");
    }
    disegna();
  },
  "premio-modo": (el) => { B.premioModo = el.dataset.modo; disegna(); },
  "scadenza-veloce": (el) => {
    B.giorno = el.dataset.g === "" ? "" : oggi(Number(el.dataset.g));
    if (!B.giorno) B.ora = "";
    disegna();
  },
  dolce: () => { B.dolce = !dolce(); disegna(); },
  "aggiungi-obiettivo": () => {
    if (B.obiettivi.length >= MAX_OBIETTIVI) return;
    B.obiettivi.push(obiettivoVuoto());
    B.attivo = B.obiettivi.length - 1;
    disegna();
    $("#modulo-corpo .ob:last-of-type")?.scrollIntoView({ block: "center", behavior: "smooth" });
  },
  "togli-obiettivo": (el) => {
    B.obiettivi.splice(Number(el.dataset.i), 1);
    if (!B.obiettivi.length) B.obiettivi.push(obiettivoVuoto());
    B.attivo = Math.min(B.attivo, B.obiettivi.length - 1);
    disegna();
  },
  "scegli-luogo": (el) => { B.attivo = Number(el.dataset.i) || 0; ricerca = { i: -1, stato: "", risultati: [] }; disegna(); },
  "togli-luogo-ob": (el) => {
    const i = Number(el.dataset.i);
    if (B.obiettivi[i]) B.obiettivi[i].luogo = null;
    B.attivo = i;
    daSalvare = -1;
    disegna();
  },
  risultato: (el) => { const r = ricerca.risultati[Number(el.dataset.n)]; if (r) luogoScelto(r); },
  // tocco su una stanza della pianta (o sul suo nome): la sceglie, un secondo tocco la toglie
  stanza: (el) => {
    const o = B.obiettivi[Number(el.dataset.i)];
    const pianta = o?.luogo && piantaDelLuogo(S.dati.piante, o.luogo);
    const s = pianta?.stanze.find((x) => x.id === el.dataset.s);
    if (!s) return;
    if (o.luogo.stanza?.s === s.id) delete o.luogo.stanza;
    else o.luogo.stanza = { p: pianta.id, s: s.id, n: s.nome };
    disegna();
    aggiornaAnteprima();
  },
  "salva-luogo": (el) => { daSalvare = Number(el.dataset.i); disegna(); $("#nome-luogo")?.focus(); },
});

// quello che si scrive aggiorna la bozza e l'anteprima, senza ridisegnare i campi (così non si perde il cursore)
$("#modulo").addEventListener("input", (e) => {
  const el = e.target, c = el.dataset.c;
  if (!c) return;
  if (c === "opzione") B.opzioni[Number(el.dataset.n)] = el.value;
  else if (el.dataset.i !== undefined) { const o = B.obiettivi[Number(el.dataset.i)]; if (o) o[c] = el.value; }
  else B[c] = el.value;
  if (c === "giorno" && !B.giorno) B.ora = "";
  aggiornaAnteprima();
});
$("#modulo").addEventListener("change", (e) => { if (e.target.dataset.c === "giorno") disegna(); });
$("#modulo").addEventListener("submit", (e) => {
  e.preventDefault();
  const tipo = e.target.dataset.modulo;
  if (tipo === "cerca") cerca($("#cerca-luogo").value);
  else if (tipo === "salva-luogo") {
    const o = B.obiettivi[daSalvare], scritto = $("#nome-luogo").value.trim().slice(0, 30);
    if (!o?.luogo) return;
    if (!scritto) return avviso("Dagli un nome, per esempio Casa.");
    S.dati.luoghi = [{ id: "l" + nuovoId(), nome: scritto, lat: o.luogo.lat, lng: o.luogo.lng }, ...S.dati.luoghi.filter((l) => l.nome !== scritto)].slice(0, 24);
    o.luogo.nome = scritto;
    salvaDati();
    daSalvare = -1;
    servizi.ridisegna();
    disegna();
    avviso("«" + scritto + "» salvato tra i tuoi luoghi.");
  }
});
addEventListener("resize", () => { if (S.vista === "nuova") spazioMappa(); });

Object.assign(servizi, { apriModulo, chiudiModulo, luogoScelto });
