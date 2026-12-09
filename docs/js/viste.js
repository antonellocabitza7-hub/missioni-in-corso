// Le schermate: scheda sulla mappa, elenco missioni, classifica, profilo "Noi due".
import { S, servizi, registra, $, esc, nome, avatar, sigillo, salvaDati, avviso, classificaOra } from "./nucleo.js";
import { icona, haIcona } from "./icone.js";
import { TIPI_INFO, applicaTema } from "./tema.js";
import {
  altro, elenchi, luogoCorrente, distanzaMetri, formattaDistanza, scadenzaInParole,
  classifica, totali, mesiConPunti,
} from "./logica.js";
import { punti as inPunti, meseInParole, giornoBreve } from "./testi.js";
import { esporta, importa } from "./archivio.js";
import { LUOGHI_PERDAS } from "./luoghi-perdas.js";
import { BACHECA } from "./bacheca.js";
import { nuovoId, pulisciMissione, nomeLuogo } from "./logica.js";
import { piantaDelLuogo, stanzaDi, disegnaPianta } from "./piante.js";

const missione = (id) => S.dati.missioni[id];
const eMia = (m) => m.da !== S.dati.io; // tocca a me compierla

// Le missioni aperte, prima quelle da fare e poi quelle che ho assegnato io.
export function inGiro() {
  const e = elenchi(S.dati.missioni, S.dati.io);
  return [...e.daFare, ...e.assegnate.filter((m) => m.stato === "aperta")];
}

// Luoghi pronti: quelli del paese più quelli salvati su questo telefono.
export function tuttiILuoghi() {
  return [...S.dati.luoghi.map((l) => ({ ...l, corto: l.nome, icona: haIcona(l.icona) ? l.icona : "puntina", primo: true, mio: true })), ...LUOGHI_PERDAS];
}

function creaInsegna(l) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "insegna" + (l.primo ? "" : " minore") + (l.mio ? " mia" : "");
  el.dataset.az = "luogo";
  el.dataset.luogo = l.id;
  el.setAttribute("aria-label", l.nome);
  if (l.alto) el.style.setProperty("--palo", "34px");
  el.innerHTML = '<span class="insegna-testa">' + icona(l.icona) + '<span class="insegna-nome">' + esc(l.corto) + '</span></span><span class="insegna-palo"></span>';
  return el;
}

// ---------- parte alta della mappa ----------
function disegnaAlto() {
  const io = S.dati.io, lei = altro(io), cl = classificaOra();
  const corona = (r) => (cl[r].punti > cl[altro(r)].punti ? '<span class="corona">' + icona("corona") + "</span>" : "");
  $("#gara").innerHTML =
    '<span class="con-corona">' + avatar(io) + corona(io) + "</span><b>" + cl[io].punti + "</b><i>·</i><b>" + cl[lei].punti +
    '</b><span class="con-corona">' + avatar(lei) + corona(lei) + "</span>";
  $("#gara").setAttribute("aria-label", "Classifica del mese: " + nome(io) + " " + cl[io].punti + ", " + nome(lei) + " " + cl[lei].punti + ". Apri la classifica");
  const daFare = elenchi(S.dati.missioni, io).daFare.length;
  const conta = $("#conta-missioni");
  conta.textContent = daFare || "";
  conta.hidden = !daFare;
  const tasto = $("#tasto-rilievo");
  tasto.textContent = S.dati.treD ? "2D" : "3D";
  tasto.setAttribute("aria-label", S.dati.treD ? "Passa alla mappa piatta" : "Passa alla mappa in rilievo");
}

// ---------- scheda della missione sulla mappa ----------
function bloccoPremio(m) {
  const mia = eMia(m), fatta = m.stato === "compiuta";
  if (m.premioModo === "busta") {
    if (fatta) return riga("busta", "Nella busta", esc(m.premio));
    return mia
      ? riga("busta", "In palio", "Busta chiusa", "Si apre a missione compiuta")
      : riga("busta", "Busta chiusa", esc(m.premio), "Lo vedi solo tu");
  }
  if (m.premioModo === "scelta") {
    if (fatta && m.premio) return riga("regalo", "Premio scelto", esc(m.premio));
    return (
      '<div class="palio scelta">' + icona("scegli") + '<div><span class="eti">In palio, a scelta di ' + esc(nome(altro(m.da))) +
      '</span><ul class="opzioni">' + m.opzioni.map((o) => "<li>" + esc(o) + "</li>").join("") + "</ul></div></div>"
    );
  }
  return m.premio ? riga("regalo", fatta ? "Premio vinto" : "In palio", esc(m.premio)) : "";
  function riga(ic, eti, val, nota) {
    return (
      '<div class="palio">' + icona(ic) + '<div><span class="eti">' + eti + '</span> <span class="val">' + val + "</span>" +
      (nota ? '<small class="nota">' + nota + "</small>" : "") + "</div></div>"
    );
  }
}

function bloccoFatti(m) {
  const luogo = luogoCorrente(m), sc = scadenzaInParole(m.scadenza);
  let h = "";
  if (luogo) {
    const dist = S.posizione ? formattaDistanza(distanzaMetri(S.posizione, luogo)) : "";
    h += '<span class="fatto">' + icona("segnaposto") + "<span>" + (dist ? "<b>" + dist + "</b> " : "") + "<small>" + esc(nomeLuogo(luogo)) + "</small></span></span>";
    if (!dist && m.stato === "aperta") h += '<button type="button" class="fatto tocca" data-az="posizione">' + icona("mirino") + "<b>Quanto dista?</b></button>";
  }
  if (sc && m.stato === "aperta") {
    h += '<span class="fatto' + (sc.scaduta ? " scaduta" : "") + '">' + icona("scadenza") + "<span><b>" + esc(sc.forte) + "</b> <small>" + esc(sc.debole) + (sc.scaduta ? " · scaduta" : "") + "</small></span></span>";
  }
  return (h ? '<div class="fatti">' + h + "</div>" : "") + bloccoPianta(m, luogo);
}

// La missione è in una stanza di casa e su questo telefono c'è la pianta: si vede la stanza accesa.
function bloccoPianta(m, luogo) {
  const pianta = luogo?.stanza && piantaDelLuogo(S.dati.piante, luogo);
  const stanza = pianta && stanzaDi(pianta, luogo.stanza.s);
  if (!stanza) return "";
  return (
    '<button type="button" class="pianta-mini" data-az="vedi-pianta" data-id="' + m.id + '" aria-label="Apri la pianta: ' + esc(stanza.nome) + ", " + esc(pianta.nome) + '">' +
    '<span class="pianta">' + disegnaPianta(pianta, { scelta: stanza.id, nomi: false }) + "</span>" +
    '<span class="pianta-testo"><b>' + esc(stanza.nome) + "</b><small>" + esc(pianta.nome + (pianta.piano ? " · " + pianta.piano : "")) + '</small><small class="tocca">' + icona("lente") + "Vedi la pianta</small></span></button>"
  );
}

function bloccoAzioni(m) {
  const mia = eMia(m), luogo = luogoCorrente(m);
  if (m.stato === "compiuta") {
    const chi = nome(altro(m.da));
    return (
      '<div class="esito"><span class="timbro">Compiuta</span><span>da ' + esc(chi) + " il " + giornoBreve(m.compiutaIl) + " · +" + inPunti(m.punti) + "</span></div>" +
      (mia ? '<div class="azioni una"><button type="button" class="btn secondo" data-az="avvisa" data-id="' + m.id + '">' + icona("condividi") + "Avvisa di nuovo " + esc(nome(m.da)) + "</button></div>" : "")
    );
  }
  if (mia) {
    const ultimo = m.passo >= m.obiettivi.length - 1;
    const mappe = luogo
      ? '<a class="btn secondo" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=' + luogo.lat + "," + luogo.lng + '">' + icona("naviga") + "Portami lì</a>"
      : "";
    return (
      '<div class="azioni' + (mappe ? "" : " una") + '">' + mappe +
      '<button type="button" class="btn primo" data-az="' + (ultimo ? "compiuta" : "avanti") + '" data-id="' + m.id + '">' + icona("spunta") + (ultimo ? "Missione compiuta" : "Fatto, avanti") + "</button></div>"
    );
  }
  return (
    '<p class="attesa">' + icona("orologio") + "In attesa di " + esc(nome(altro(m.da))) + "</p>" +
    '<div class="azioni"><button type="button" class="btn secondo" data-az="elimina" data-id="' + m.id + '">' + icona("cestino") + "Ritira</button>" +
    '<button type="button" class="btn primo" data-az="rimanda" data-id="' + m.id + '">' + icona("condividi") + "Rimanda il link</button></div>"
  );
}

function disegnaScheda() {
  const scheda = $("#scheda");
  const m = missione(S.selezionata);
  if (!m) {
    S.selezionata = null;
    scheda.className = "scheda vuota";
    scheda.innerHTML =
      '<div class="maniglia-ferma"></div><h2 class="titolo piccolo">Nessuna missione in corso</h2>' +
      '<p class="quieto">La mappa è tranquilla. Troppo tranquilla. Manda una missione a ' + esc(nome(altro(S.dati.io))) + ", oppure prendine una già pronta.</p>" +
      '<div class="azioni"><button type="button" class="btn secondo" data-az="bacheca">' + icona("stella") + 'Bacheca</button><button type="button" class="btn primo" data-az="nuova">' + icona("piu") + "Nuova missione</button></div>";
    return;
  }
  const info = TIPI_INFO[m.tipo], mia = eMia(m), o = m.obiettivi[m.passo];
  const giro = inGiro(), posto = giro.findIndex((x) => x.id === m.id);
  scheda.className = "scheda" + (S.piegata ? " piegata" : "") + (m.stato === "compiuta" ? " fatta" : "");
  scheda.innerHTML =
    '<button type="button" class="maniglia" data-az="piega" aria-label="' + (S.piegata ? "Allarga la scheda" : "Riduci la scheda") + '"><span></span></button>' +
    sigillo(m.punti) +
    '<div class="testa"><span class="tipo" style="--c:' + (info.scritta || info.colore) + '">' + icona(m.tipo) + info.nome + "</span>" +
    '<span class="da">' + (m.libera ? icona("stella") + (mia ? "dalla bacheca" : "bacheca · " + esc(nome(altro(m.da)))) : avatar(m.da) + (mia ? "da " + esc(nome(m.da)) : "per " + esc(nome(altro(m.da))))) + "</span></div>" +
    '<h2 class="titolo' + (m.titolo.length > 40 ? " lunghissimo" : m.titolo.length > 22 ? " lungo" : "") + '" data-az="piega">' + esc(m.titolo) + "</h2>" +
    '<div class="corpo">' +
    (o.testo || o.dettagli || m.obiettivi.length > 1
      ? '<div class="obiettivo">' +
        (m.obiettivi.length > 1 ? '<span class="passo">Obiettivo ' + (m.passo + 1) + " di " + m.obiettivi.length + "</span>" : "") +
        (o.testo ? '<p class="cosa">' + esc(o.testo) + "</p>" : "") +
        (o.dettagli ? '<p class="dettagli">' + esc(o.dettagli) + "</p>" : "") + "</div>"
      : "") +
    bloccoPremio(m) + bloccoFatti(m) + bloccoAzioni(m) +
    '<div class="sotto">' +
    (posto >= 0 && giro.length > 1
      ? '<div class="giro"><button type="button" data-az="scorri" data-verso="-1" aria-label="Missione precedente">' + icona("indietro") + "</button><span>" + (posto + 1) + " di " + giro.length +
        '</span><button type="button" data-az="scorri" data-verso="1" aria-label="Missione successiva">' + icona("avanti") + "</button></div>"
      : "<span></span>") +
    (mia && m.stato === "aperta" ? '<button type="button" class="testuale" data-az="elimina" data-id="' + m.id + '">Non la voglio</button>' : "") +
    (m.stato === "compiuta" ? '<button type="button" class="testuale" data-az="chiudi-scheda">Chiudi</button>' : "") +
    "</div></div>";
}

// ---------- segnaposto ----------
function creaPin(m, cade) {
  const info = TIPI_INFO[m.tipo], attivo = m.id === S.selezionata;
  const el = document.createElement("button");
  el.type = "button";
  el.className = "pin" + (attivo ? " attivo" : "") + (cade ? " cade" : "") + (m.stato === "compiuta" ? " fatto" : "");
  el.dataset.az = "seleziona";
  el.dataset.id = m.id;
  el.setAttribute("aria-label", "Missione: " + m.titolo);
  el.innerHTML =
    (attivo && m.stato === "aperta" ? '<span class="radar"></span><span class="radar due"></span>' : "") +
    '<span class="pin-corpo"><span class="goccia" style="--c:' + info.colore + ";--s:" + info.segno + '">' + icona(m.tipo) + "</span>" + avatar(m.da, "chi") + "</span>";
  if (cade) {
    servizi.suona("tocco");
    setTimeout(() => { S.appena.delete(m.id); el.classList.remove("cade"); }, 1200);
  }
  return el;
}

function aggiornaMappa() {
  if (!S.mappa) return;
  const scheda = $("#scheda");
  // offsetTop non risente dell'animazione con cui la scheda sale: così la meta resta al centro della parte libera
  const sopra = scheda.offsetParent;
  const occupato = S.vista === "mappa" && sopra ? innerHeight - (sopra.getBoundingClientRect().top + scheda.offsetTop) : 0;
  document.body.style.setProperty("--sopra-scheda", Math.max(0, occupato) + "px");
  S.mappa.aggiornaInsegne(tuttiILuoghi().map((l) => ({ id: l.id, lat: l.lat, lng: l.lng, firma: l.nome + "|" + l.lat + "|" + l.lng, crea: () => creaInsegna(l) })));
  if (S.vista !== "mappa") return;
  S.mappa.impostaSpazio({ top: 84, bottom: occupato + 24, left: 30, right: 30 });
  const visibili = Object.values(S.dati.missioni).filter((m) => luogoCorrente(m) && !S.nascoste.has(m.id) && (m.stato === "aperta" || m.id === S.selezionata));
  S.mappa.aggiornaPin(
    visibili.map((m) => {
      const l = luogoCorrente(m);
      return {
        id: m.id, lat: l.lat, lng: l.lng,
        firma: [m.tipo, m.id === S.selezionata, m.da, m.stato, S.dati.foto[m.da].length, nome(m.da)].join("|"),
        crea: (nuovo) => creaPin(m, nuovo && S.appena.has(m.id)),
      };
    })
  );
  S.mappa.bozza(null);
  S.mappa.posizioneMia(S.posizione);
  const m = missione(S.selezionata), meta = m && luogoCorrente(m);
  if (S.posizione && meta && m.stato === "aperta") {
    const chiave = m.id + "|" + meta.lat + "|" + S.posizione.lat + "|" + S.posizione.lng;
    if (chiave !== aggiornaMappa.ultimo) S.mappa.percorso(S.posizione, meta, true);
    aggiornaMappa.ultimo = chiave;
  } else {
    S.mappa.togliPercorso();
    aggiornaMappa.ultimo = "";
  }
}

// ---------- pagine ----------
function rigaMissione(m, sotto) {
  const info = TIPI_INFO[m.tipo];
  const sc = m.stato === "aperta" ? scadenzaInParole(m.scadenza) : null;
  return (
    '<button type="button" class="riga' + (m.stato === "compiuta" ? " fatta" : "") + (sc?.scaduta ? " scaduta" : "") + '" data-az="apri" data-id="' + m.id + '">' +
    '<span class="riga-tipo" style="--c:' + info.colore + ";--s:" + info.segno + '">' + icona(m.tipo) + "</span>" +
    '<span class="riga-testo"><b>' + esc(m.titolo) + "</b><small>" + sotto + (sc ? " · " + esc(sc.testo.toLowerCase()) + (sc.scaduta ? " (scaduta)" : "") : "") + "</small></span>" +
    '<span class="riga-punti">+' + m.punti + "</span></button>"
  );
}

function paginaMissioni() {
  const e = elenchi(S.dati.missioni, S.dati.io), lei = esc(nome(altro(S.dati.io)));
  const linguette = [["daFare", "Da fare", e.daFare.length], ["assegnate", "Assegnate da me", e.assegnate.length], ["storico", "Storico", e.storico.length]];
  let lista;
  if (S.linguetta === "daFare") {
    lista = e.daFare.map((m) => rigaMissione(m, m.libera ? "dalla bacheca" : "da " + lei)).join("") ||
      vuoto("Niente da fare", "Nessuna missione per te. Goditela finché dura.");
  } else if (S.linguetta === "assegnate") {
    lista = e.assegnate.map((m) => rigaMissione(m, m.stato === "aperta" ? "per " + lei + " · in attesa" : "compiuta il " + giornoBreve(m.compiutaIl))).join("") ||
      vuoto("Nessuna missione assegnata", lei + " si sta rilassando troppo. Rimedia.");
  } else {
    lista = e.storico.map((m) => rigaMissione(m, esc(nome(altro(m.da))) + " · " + giornoBreve(m.compiutaIl) + (m.premio ? " · " + esc(m.premio) : ""))).join("") ||
      vuoto("Storico vuoto", "Le imprese compiute finiranno qui.");
  }
  if (S.linguetta === "bacheca") return paginaBacheca();
  return (
    '<header class="pag-testa"><h1>Missioni</h1></header>' +
    '<button type="button" class="invito" data-az="bacheca">' + icona("stella") + "<span><b>Bacheca</b><small>" + BACHECA.length + " missioni già pronte: prendine una quando vuoi</small></span>" + icona("avanti") + "</button>" +
    '<div class="linguette" role="tablist">' +
    linguette.map(([id, testo, n]) => '<button type="button" role="tab" aria-selected="' + (S.linguetta === id) + '" data-az="linguetta" data-quale="' + id + '">' + testo + (n ? " <i>" + n + "</i>" : "") + "</button>").join("") +
    '</div><div class="lista">' + lista + "</div>" +
    '<button type="button" class="btn terzo" data-az="incolla">' + icona("incolla") + "Incolla un link ricevuto</button>" +
    '<p class="aiuto">Serve se un link di WhatsApp si è aperto fuori dall\'app: copialo e incollalo qui.</p>'
  );
  function vuoto(titolo, testo) {
    return '<div class="niente"><b>' + titolo + "</b><span>" + testo + "</span></div>";
  }
}

// ---------- bacheca: missioni già pronte da prendere ----------
const stessoGiorno = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

function statoBacheca(b) {
  const mie = Object.values(S.dati.missioni).filter((m) => m.libera && m.da !== S.dati.io && m.titolo === b.titolo);
  if (mie.some((m) => m.stato === "aperta")) return "presa";
  if (mie.some((m) => m.stato === "compiuta" && stessoGiorno(m.compiutaIl, Date.now()))) return "fatta";
  return "";
}

function paginaBacheca() {
  const lei = esc(nome(altro(S.dati.io)));
  return (
    '<header class="pag-testa"><button type="button" class="testuale" data-az="linguetta" data-quale="daFare">' + icona("indietro") + "Missioni</button><h1>Bacheca</h1></header>" +
    '<p class="quieto">Missioni già pronte, con il premio deciso prima. Prendine una quando vuoi: se la compi, i punti sono tuoi e il premio te lo deve ' + lei + ".</p>" +
    '<div class="lista">' +
    BACHECA.map((b) => {
      const info = TIPI_INFO[b.tipo], stato = statoBacheca(b);
      return (
        '<div class="riga bacheca' + (stato ? " ferma" : "") + '"><span class="riga-tipo" style="--c:' + info.colore + ";--s:" + info.segno + '">' + icona(b.tipo) + "</span>" +
        '<span class="riga-testo"><b>' + esc(b.titolo) + "</b><small>" + esc(b.testo) + '</small><small class="premio">' + icona("regalo") + esc(b.premio) + "</small></span>" +
        '<span class="riga-punti">+' + b.punti + "</span>" +
        (stato === "presa"
          ? '<span class="riga-stato">' + icona("orologio") + "Già tra le tue missioni</span>"
          : stato === "fatta"
            ? '<span class="riga-stato">' + icona("spunta") + "Fatta oggi: torna domani</span>"
            : '<button type="button" class="btn secondo basso" data-az="prendi" data-b="' + b.id + '">' + icona("piu") + "La faccio io</button>") +
        "</div>"
      );
    }).join("") + "</div>"
  );
}

function prendiDallaBacheca(id) {
  const b = BACHECA.find((x) => x.id === id);
  if (!b || statoBacheca(b)) return;
  const l = b.luogo && LUOGHI_PERDAS.find((x) => x.id === b.luogo);
  const m = pulisciMissione({
    id: nuovoId(), da: altro(S.dati.io), libera: true, titolo: b.titolo, tipo: b.tipo, punti: b.punti, premio: b.premio, premioModo: "fisso",
    dolce: !!b.dolce, obiettivi: [{ testo: b.testo, dettagli: "", luogo: l ? { nome: l.nome, lat: l.lat, lng: l.lng } : null }], creata: Date.now(), stato: "aperta",
  });
  S.dati.missioni[m.id] = m;
  salvaDati();
  S.appena.add(m.id);
  S.linguetta = "daFare";
  avviso("Presa. Ora è tra le tue missioni da fare.");
  apriMissione(m.id);
}

function paginaClassifica() {
  const mesi = mesiConPunti(S.dati.missioni);
  if (!S.mese || !mesi.some((x) => x.anno === S.mese.anno && x.mese === S.mese.mese)) S.mese = mesi[0];
  const i = mesi.findIndex((x) => x.anno === S.mese.anno && x.mese === S.mese.mese);
  const cl = classifica(S.dati.missioni, S.mese.anno, S.mese.mese);
  const io = S.dati.io, lei = altro(io), tot = totali(S.dati.missioni);
  const massimo = Math.max(cl.a.punti, cl.b.punti, 1);
  const lato = (r) =>
    '<div class="lato' + (cl[r].punti > cl[altro(r)].punti ? " primo" : "") + '">' +
    '<span class="con-corona">' + avatar(r, "grande") + (cl[r].punti > cl[altro(r)].punti ? '<span class="corona">' + icona("corona") + "</span>" : "") + "</span>" +
    '<span class="chi-e">' + esc(nome(r)) + (r === io ? " (tu)" : "") + "</span>" +
    '<span class="punteggio">' + cl[r].punti + "</span>" +
    '<span class="barretta"><i style="width:' + Math.round((cl[r].punti / massimo) * 100) + '%"></i></span>' +
    '<span class="quante">' + (cl[r].fatte === 1 ? "1 missione" : cl[r].fatte + " missioni") + "</span></div>";
  const scarto = Math.abs(cl[io].punti - cl[lei].punti);
  const inTesta = cl[io].punti > cl[lei].punti ? io : lei;
  const sentenza = cl.a.fatte + cl.b.fatte === 0
    ? "Mese ancora intatto. Chi comincia?"
    : scarto === 0
      ? "Parità. La tensione si taglia col coltello."
      : esc(nome(inTesta)) + " è in testa di " + inPunti(scarto) + ". " + esc(nome(altro(inTesta))) + ", tocca darsi da fare.";
  const premi = [...cl.a.premi.map((p) => ({ ...p, chi: "a" })), ...cl.b.premi.map((p) => ({ ...p, chi: "b" }))].sort((x, y) => y.quando - x.quando);
  const inizio = new Date(S.mese.anno, S.mese.mese, 1).getTime(), fine = new Date(S.mese.anno, S.mese.mese + 1, 1).getTime();
  const fatte = elenchi(S.dati.missioni, io).storico.filter((m) => m.compiutaIl >= inizio && m.compiutaIl < fine);
  return (
    '<header class="pag-testa"><h1>Classifica</h1></header>' +
    '<div class="mese-giro"><button type="button" data-az="mese" data-verso="1" aria-label="Mese precedente"' + (i >= mesi.length - 1 ? " disabled" : "") + ">" + icona("indietro") + "</button><b>" +
    meseInParole(S.mese.anno, S.mese.mese) + '</b><button type="button" data-az="mese" data-verso="-1" aria-label="Mese successivo"' + (i <= 0 ? " disabled" : "") + ">" + icona("avanti") + "</button></div>" +
    '<div class="podio">' + lato(io) + lato(lei) + "</div>" +
    '<p class="sentenza">' + sentenza + "</p>" +
    (premi.length
      ? '<h2 class="sez">Premi vinti</h2><ul class="premi">' +
        premi.map((p) => "<li>" + icona("regalo") + "<span><b>" + esc(p.premio) + "</b><small>" + esc(nome(p.chi)) + " · " + esc(p.titolo) + " · " + giornoBreve(p.quando) + "</small></span></li>").join("") + "</ul>"
      : "") +
    (fatte.length ? '<h2 class="sez">Missioni compiute</h2><div class="lista">' + fatte.map((m) => rigaMissione(m, esc(nome(altro(m.da))) + " · " + giornoBreve(m.compiutaIl))).join("") + "</div>" : "") +
    '<p class="totale">Da sempre: ' + esc(nome(io)) + " " + tot[io] + " · " + esc(nome(lei)) + " " + tot[lei] + "</p>"
  );
}

function paginaNoi() {
  const d = S.dati;
  const persona = (r) =>
    '<div class="persona">' + avatar(r, "grande") +
    '<div class="persona-campi"><label class="campo"><span>' + (r === d.io ? "Il tuo nome" : "L'altro nome") + '</span><input type="text" maxlength="16" autocomplete="off" data-nome="' + r + '" value="' + esc(d.nomi[r]) + '"></label>' +
    '<div class="persona-foto"><button type="button" class="testuale" data-az="foto" data-ruolo="' + r + '">' + icona("fotocamera") + (d.foto[r] ? "Cambia foto" : "Metti una foto") + "</button>" +
    (d.foto[r] ? '<button type="button" class="testuale" data-az="togli-foto" data-ruolo="' + r + '">Togli</button>' : "") + "</div></div></div>";
  const scelta = (az, attr, valore, testo, attivo) =>
    '<button type="button" data-az="' + az + '" ' + attr + '="' + valore + '" aria-pressed="' + attivo + '">' + testo + "</button>";
  const installata = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  return (
    '<header class="pag-testa"><h1>Noi due</h1></header>' +
    '<section class="blocco"><h2 class="sez">Giocatori</h2>' + persona(d.io) + persona(altro(d.io)) +
    '<p class="eti-campo">Su questo telefono sono</p><div class="scelte">' +
    scelta("sono", "data-ruolo", "a", esc(d.nomi.a), d.io === "a") + scelta("sono", "data-ruolo", "b", esc(d.nomi.b), d.io === "b") + "</div></section>" +
    '<section class="blocco"><h2 class="sez">Aspetto e suoni</h2><p class="eti-campo">Tema</p><div class="scelte tre">' +
    scelta("tema", "data-tema", "auto", "Automatico", d.tema === "auto") + scelta("tema", "data-tema", "chiaro", icona("sole") + "Chiaro", d.tema === "chiaro") + scelta("tema", "data-tema", "scuro", icona("luna") + "Scuro", d.tema === "scuro") +
    '</div><button type="button" class="interruttore" data-az="suono" aria-pressed="' + d.suono + '">' + icona(d.suono ? "suono" : "muto") + "<span>Suoni e vibrazione</span><i></i></button></section>" +
    '<section class="blocco"><h2 class="sez">Installa sul telefono</h2>' +
    (installata
      ? '<p class="aiuto">' + icona("sigillo") + " L'app è già installata sulla schermata Home.</p>"
      : (S.installa ? '<button type="button" class="btn primo largo" data-az="installa">' + icona("scarica") + "Installa l'app</button>" : "") +
        '<p class="aiuto"><b>Android (Chrome):</b> menu con i tre puntini, poi "Aggiungi a schermata Home".<br><b>iPhone (Safari):</b> pulsante Condividi, poi "Aggiungi alla schermata Home".</p>') +
    "</section>" +
    '<section class="blocco"><h2 class="sez">I miei luoghi</h2>' +
    (d.luoghi.length
      ? '<ul class="miei-luoghi">' + d.luoghi.map((l) => "<li>" + icona(haIcona(l.icona) ? l.icona : "puntina") + "<span>" + esc(l.nome) + '</span><button type="button" class="testuale" data-az="togli-luogo" data-luogo="' + l.id + '">Togli</button></li>').join("") + "</ul>"
      : "") +
    '<p class="aiuto">I luoghi del paese (Posta, Comune, Banca, B&amp;B del Corso e gli altri) ci sono già. Per aggiungerne uno tuo, come Casa: crea una missione, scegli il punto sulla mappa e tocca "Salva tra i miei luoghi". Restano solo su questo telefono.</p></section>' +
    '<section class="blocco"><h2 class="sez">Piante di casa</h2>' +
    (d.piante.length
      ? '<ul class="miei-luoghi">' + d.piante.map((p) => "<li>" + icona("casa") + "<span>" + esc(p.nome) + " <small>" + p.stanze.length + ' stanze</small></span><button type="button" class="testuale" data-az="vedi-pianta" data-pianta="' + p.id + '">Vedi</button><button type="button" class="testuale" data-az="togli-pianta" data-pianta="' + p.id + '">Togli</button></li>').join("") + "</ul>" +
        '<p class="aiuto">Quando una missione è in uno di questi posti puoi scegliere anche la stanza. Le piante restano solo su questo telefono.</p>'
      : '<p class="aiuto">Nessuna pianta su questo telefono. Le piante di casa arrivano con un link privato: lo apri una volta e restano qui, per scegliere la stanza delle missioni al chiuso.</p>') +
    "</section>" +
    '<section class="blocco"><h2 class="sez">Copia di sicurezza</h2><p class="aiuto">Le missioni stanno solo su questo telefono. Ogni tanto salvane una copia: serve se cambi telefono o svuoti il browser.</p>' +
    '<div class="azioni"><button type="button" class="btn secondo" data-az="esporta">' + icona("scarica") + 'Salva copia</button><button type="button" class="btn secondo" data-az="importa">' + icona("carica") + "Carica copia</button></div></section>" +
    '<section class="blocco"><h2 class="sez">Riservatezza</h2><p class="aiuto">Nessun account, nessuna pubblicità, nessun tracciamento. Le missioni viaggiano dentro i link che mandi tu, non passano da nessun server. ' +
    "La mappa arriva da OpenFreeMap e la ricerca indirizzi da Nominatim: a loro arriva solo la zona che guardi o l'indirizzo che cerchi.</p>" +
    '<p class="aiuto crediti">Mappa: OpenFreeMap, © OpenMapTiles, dati © OpenStreetMap. Motore della mappa: MapLibre. Icone: Phosphor. Caratteri: Fraunces e Figtree.</p>' +
    '<p class="aiuto crediti">Missioni in Corso, versione 1.</p></section>'
  );
}

function disegnaPagina() {
  const pagina = $("#pagina");
  const html = S.vista === "missioni" ? paginaMissioni() : S.vista === "classifica" ? paginaClassifica() : S.vista === "noi" ? paginaNoi() : "";
  pagina.innerHTML = html;
}

// Ridisegna tutto quello che si vede adesso.
export function ridisegna() {
  disegnaAlto();
  if (S.vista === "mappa") disegnaScheda();
  else if (S.vista !== "nuova") disegnaPagina();
  aggiornaMappa();
}

export function mostraVista(vista) {
  if (S.vista === "nuova" && vista !== "nuova") servizi.chiudiModulo(true);
  if (vista === "missioni" && S.vista === "missioni" && S.linguetta === "bacheca") S.linguetta = "daFare"; // secondo tocco sulla barra: si torna all'elenco
  S.vista = vista;
  document.body.dataset.vista = vista;
  $("#pagina").hidden = vista === "mappa" || vista === "nuova";
  for (const voce of document.querySelectorAll(".barra [data-vista]")) voce.classList.toggle("attiva", voce.dataset.vista === vista);
  if (vista === "mappa" && !missione(S.selezionata)) S.selezionata = inGiro()[0]?.id ?? null;
  ridisegna();
  if (vista !== "mappa" && vista !== "nuova") $("#pagina").scrollTop = 0;
  if (vista === "mappa") requestAnimationFrame(() => { S.mappa?.ridimensiona(); aggiornaMappa(); });
}

// Mostra una missione sulla mappa (dall'elenco, da un link, da un segnaposto).
export function apriMissione(id, { muovi = true } = {}) {
  if (!missione(id)) return;
  const cambia = S.selezionata !== id || S.vista !== "mappa";
  S.selezionata = id;
  S.piegata = false;
  if (S.vista !== "mappa") mostraVista("mappa");
  else ridisegna();
  // la scheda sale dal basso
  if (cambia && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("#scheda").animate([{ transform: "translateY(38%)", opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: 460, easing: "cubic-bezier(.2,.9,.3,1.06)" });
  }
  const l = luogoCorrente(missione(id));
  if (muovi && l) requestAnimationFrame(() => S.mappa?.vai(l));
}

function chiediPosizione() {
  if (!navigator.geolocation) return avviso("Questo telefono non mi dice dove sei.", "errore");
  avviso("Cerco la tua posizione…");
  navigator.geolocation.getCurrentPosition(
    (p) => {
      S.posizione = { lat: p.coords.latitude, lng: p.coords.longitude };
      ridisegna();
      const m = missione(S.selezionata), meta = m && luogoCorrente(m);
      if (meta && m.stato === "aperta") {
        S.mappa.inquadra([S.posizione, meta]);
        avviso("La meta è a " + formattaDistanza(distanzaMetri(S.posizione, meta)) + " in linea d'aria.");
      } else {
        S.mappa.vai(S.posizione);
        avviso("Eccoti sulla mappa.");
      }
    },
    (e) => avviso(e.code === 1 ? "Posizione non concessa. Puoi riprovare quando vuoi." : "Non riesco a trovare la tua posizione. Riprova all'aperto.", "errore"),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  );
}

function riduciFoto(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const lato = 192, tela = document.createElement("canvas");
      tela.width = tela.height = lato;
      const s = Math.max(lato / img.width, lato / img.height);
      tela.getContext("2d").drawImage(img, (lato - img.width * s) / 2, (lato - img.height * s) / 2, img.width * s, img.height * s);
      URL.revokeObjectURL(url);
      ok(tela.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error("Non riesco a leggere questa immagine.")); };
    img.src = url;
  });
}

let ruoloFoto = "a";

registra({
  vista: (el) => mostraVista(el.dataset.vista),
  seleziona: (el) => apriMissione(el.dataset.id),
  apri: (el) => apriMissione(el.dataset.id),
  piega: () => { if (missione(S.selezionata)) { S.piegata = !S.piegata; ridisegna(); } },
  scorri: (el) => {
    const giro = inGiro();
    if (!giro.length) return;
    const i = giro.findIndex((m) => m.id === S.selezionata);
    apriMissione(giro[(i + Number(el.dataset.verso) + giro.length) % giro.length].id);
  },
  posizione: chiediPosizione,
  avanti: (el) => {
    const m = missione(el.dataset.id);
    if (!m) return;
    S.dati.missioni[m.id] = { ...m, passo: Math.min(m.passo + 1, m.obiettivi.length - 1) };
    salvaDati();
    servizi.vibra(40);
    avviso("Obiettivo " + (m.passo + 1) + " fatto. Avanti il prossimo.");
    apriMissione(m.id);
  },
  elimina: (el) => {
    const m = missione(el.dataset.id);
    if (!m) return;
    if (el.dataset.sicuro !== "1") {
      el.dataset.sicuro = "1";
      el.classList.add("pericolo");
      el.lastChild.textContent = "Sicuro? Tocca ancora";
      setTimeout(() => { if (el.isConnected) ridisegna(); }, 3500);
      return;
    }
    delete S.dati.missioni[m.id];
    salvaDati();
    S.selezionata = null;
    avviso(eMia(m) ? "Missione tolta. Farò finta di niente." : "Missione ritirata.");
    mostraVista("mappa");
  },
  linguetta: (el) => { S.linguetta = el.dataset.quale; ridisegna(); $("#pagina").scrollTop = 0; },
  bacheca: () => {
    S.linguetta = "bacheca";
    if (S.vista === "missioni") { ridisegna(); $("#pagina").scrollTop = 0; } else mostraVista("missioni");
  },
  prendi: (el) => prendiDallaBacheca(el.dataset.b),
  mese: (el) => {
    const mesi = mesiConPunti(S.dati.missioni);
    const i = mesi.findIndex((x) => x.anno === S.mese.anno && x.mese === S.mese.mese);
    S.mese = mesi[Math.max(0, Math.min(mesi.length - 1, i + Number(el.dataset.verso)))];
    ridisegna();
  },
  sono: (el) => { S.dati.io = el.dataset.ruolo === "b" ? "b" : "a"; S.selezionata = null; salvaDati(); ridisegna(); },
  tema: (el) => {
    S.dati.tema = el.dataset.tema;
    salvaDati();
    S.tema = applicaTema(S.dati.tema);
    S.mappa?.impostaAspetto(S.tema, S.dati.treD);
    ridisegna();
  },
  rilievo: () => {
    S.dati.treD = !S.dati.treD;
    salvaDati();
    S.mappa?.impostaAspetto(S.tema, S.dati.treD);
    ridisegna();
  },
  luogo: (el) => {
    const l = tuttiILuoghi().find((x) => x.id === el.dataset.luogo);
    if (!l) return;
    if (S.vista === "nuova") return servizi.luogoScelto({ nome: l.nome, lat: l.lat, lng: l.lng });
    avviso(l.nome, "luogo", { testo: "Missione qui", az: "nuova", dati: { luogo: l.id } });
  },
  "vedi-pianta": (el) => {
    const m = el.dataset.id && missione(el.dataset.id), luogo = m && luogoCorrente(m);
    const pianta = luogo ? piantaDelLuogo(S.dati.piante, luogo) : S.dati.piante.find((p) => p.id === el.dataset.pianta);
    if (pianta) servizi.mostraPianta(pianta, luogo?.stanza?.s || "", m ? m.titolo : "");
  },
  "togli-pianta": (el) => {
    S.dati.piante = S.dati.piante.filter((p) => p.id !== el.dataset.pianta);
    salvaDati();
    ridisegna();
    avviso("Pianta tolta da questo telefono.");
  },
  "togli-luogo": (el) => {
    S.dati.luoghi = S.dati.luoghi.filter((l) => l.id !== el.dataset.luogo);
    salvaDati();
    ridisegna();
  },
  suono: () => { S.dati.suono = !S.dati.suono; salvaDati(); ridisegna(); if (S.dati.suono) servizi.suona("arrivo"); },
  foto: (el) => { ruoloFoto = el.dataset.ruolo; $("#file-foto").click(); },
  "chiudi-scheda": () => { S.selezionata = inGiro()[0]?.id ?? null; S.piegata = false; ridisegna(); },
  "togli-foto": (el) => { S.dati.foto[el.dataset.ruolo] = ""; salvaDati(); ridisegna(); },
  esporta: () => {
    const blob = new Blob([esporta(S.dati)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "missioni-in-corso-copia-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    avviso("Copia salvata tra i file scaricati.");
  },
  importa: () => $("#file-copia").click(),
  installa: async () => {
    if (!S.installa) return;
    S.installa.prompt();
    await S.installa.userChoice.catch(() => {});
    S.installa = null;
    ridisegna();
  },
});

// campi della pagina "Noi due"
document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.dataset?.nome) {
    const r = el.dataset.nome;
    S.dati.nomi[r] = el.value.trim().slice(0, 16) || (r === "a" ? "Antonello" : "Giorgia");
    salvaDati();
    ridisegna();
  } else if (el.id === "file-foto" && el.files[0]) {
    try {
      S.dati.foto[ruoloFoto] = await riduciFoto(el.files[0]);
      el.value = "";
      salvaDati();
      ridisegna();
      servizi.fotoCambiata?.();
    } catch (err) { avviso(err.message, "errore"); }
  } else if (el.id === "file-copia" && el.files[0]) {
    try {
      const r = importa(S.dati, await el.files[0].text());
      el.value = "";
      S.dati = r.dati;
      salvaDati();
      ridisegna();
      avviso(r.nuove || r.aggiornate ? "Copia caricata: " + r.nuove + " missioni nuove, " + r.aggiornate + " aggiornate." : "Copia caricata: era già tutto qui, nessun doppione.");
    } catch (err) { avviso(err.message, "errore"); }
  }
});

Object.assign(servizi, { ridisegna, mostraVista, apriMissione, aggiornaMappa, inGiro, tuttiILuoghi });
