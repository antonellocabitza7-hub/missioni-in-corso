// Piante di casa: stanze da toccare per le missioni al chiuso.
// Le piante NON stanno nel codice dell'app (che è pubblico): arrivano sul telefono con un link privato
// e restano solo lì. Qui ci sono solo le regole per pulirle, disegnarle e passarle da un telefono all'altro.
import LZ from "../vendor/lz-string.mjs";

const CODICE = /^[a-z0-9]{1,12}$/;
const VERSIONE = 1;
export const LIMITI_PIANTE = { piante: 8, stanze: 24, punti: 40, ancore: 4, nome: 24, luoghi: 8, varchi: 16 };

const testo = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const cinque = (n) => Math.round(n * 1e5) / 1e5;
const coordinateBuone = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

// Una stanza: { id, nome, p: [x, y, x, y, ...] } con i vertici del suo contorno (numeri interi, senza unità).
function pulisciStanza(s) {
  const id = String(s?.id ?? ""), nome = testo(s?.nome, LIMITI_PIANTE.nome);
  const p = (Array.isArray(s?.p) ? s.p : []).map((n) => Math.round(Number(n)));
  if (!CODICE.test(id) || !nome || p.length < 6 || p.length % 2 || p.length > LIMITI_PIANTE.punti * 2) return null;
  if (p.some((n) => !Number.isFinite(n) || n < 0 || n > 5000)) return null;
  return { id, nome, p };
}

// Una pianta: { id, nome, piano, ancore: [[lat, lng], ...], stanze: [...], varchi: [[x1, y1, x2, y2], ...] }.
// Le ancore sono i punti della mappa a cui la pianta è legata: scelto un luogo lì, compare la pianta.
// I varchi sono i tratti senza muro tra due stanze (ambiente unico): si disegnano tratteggiati.
function pulisciPianta(d) {
  const id = String(d?.id ?? ""), nome = testo(d?.nome, LIMITI_PIANTE.nome);
  if (!CODICE.test(id) || !nome) return null;
  const ancore = [];
  for (const a of Array.isArray(d.ancore) ? d.ancore : []) {
    const lat = Number(a?.[0]), lng = Number(a?.[1]);
    if (coordinateBuone(lat, lng) && ancore.length < LIMITI_PIANTE.ancore) ancore.push([cinque(lat), cinque(lng)]);
  }
  const stanze = [];
  for (const s of Array.isArray(d.stanze) ? d.stanze : []) {
    const pulita = pulisciStanza(s);
    if (pulita && !stanze.some((x) => x.id === pulita.id) && stanze.length < LIMITI_PIANTE.stanze) stanze.push(pulita);
  }
  const varchi = [];
  for (const v of Array.isArray(d.varchi) ? d.varchi : []) {
    const n = (Array.isArray(v) ? v : []).map((x) => Math.round(Number(x)));
    if (n.length === 4 && n.every((x) => Number.isFinite(x) && x >= 0 && x <= 5000) && varchi.length < LIMITI_PIANTE.varchi) varchi.push(n);
  }
  return stanze.length ? { id, nome, piano: testo(d.piano, LIMITI_PIANTE.nome), ancore, stanze, varchi } : null;
}

export function pulisciPiante(lista) {
  const fatte = [];
  for (const d of Array.isArray(lista) ? lista : []) {
    const p = pulisciPianta(d);
    if (p && !fatte.some((x) => x.id === p.id) && fatte.length < LIMITI_PIANTE.piante) fatte.push(p);
  }
  return fatte;
}

// La pianta giusta per un luogo: quella della stanza già scelta, oppure quella ancorata in quel punto (entro 4 metri circa).
export function piantaDelLuogo(piante, luogo) {
  if (!luogo || !Array.isArray(piante)) return null;
  if (luogo.stanza) return piante.find((p) => p.id === luogo.stanza.p) ?? null;
  return piante.find((p) => p.ancore.some(([lat, lng]) => Math.abs(lat - luogo.lat) < 0.00004 && Math.abs(lng - luogo.lng) < 0.00004)) ?? null;
}

export const stanzaDi = (pianta, id) => pianta?.stanze.find((s) => s.id === id) ?? null;

// Centro di una stanza (baricentro del contorno), per metterci il nome.
function centro(p) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < p.length; i += 2) {
    const x1 = p[i], y1 = p[i + 1], x2 = p[(i + 2) % p.length], y2 = p[(i + 3) % p.length];
    const k = x1 * y2 - x2 * y1;
    a += k; cx += (x1 + x2) * k; cy += (y1 + y2) * k;
  }
  if (Math.abs(a) < 1e-6) return [p[0], p[1]];
  return [cx / (3 * a), cy / (3 * a)];
}

// Un punto è dentro il contorno della stanza?
function dentro(p, x, y) {
  let si = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) si = !si;
  }
  return si;
}

// Dove scrivere il nome di una stanza: il punto e l'inclinazione in cui la scritta sta tutta dentro i muri,
// più grande possibile. Prova in orizzontale, lungo il muro più lungo e di traverso; i nomi lunghi anche
// su due righe ("Camera" sopra, "matrimoniale" sotto). null se non ci sta.
const POSTI = new Map();
const BORDO_SCRITTA = [[-1, -1], [-0.5, -1], [0, -1], [0.5, -1], [1, -1], [1, 0], [1, 1], [0.5, 1], [0, 1], [-0.5, 1], [-1, 1], [-1, 0]];
function postoDelNome(s, base) {
  const chiave = s.nome + "|" + base.toFixed(2) + "|" + s.p.join(",");
  if (POSTI.has(chiave)) return POSTI.get(chiave);
  const p = s.p;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, lato = 0, lungo = 0;
  for (let i = 0; i < p.length; i += 2) {
    x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
    const dx = p[(i + 2) % p.length] - p[i], dy = p[(i + 3) % p.length] - p[i + 1], l = Math.hypot(dx, dy);
    if (l > lungo) { lungo = l; lato = (Math.atan2(dy, dx) * 180) / Math.PI; }
  }
  // inclinazioni da provare, tra -90 e 90 gradi: la scritta non va mai a testa in giù
  const dritta = (g) => { g = ((g + 90) % 180 + 180) % 180 - 90; return Math.abs(g) < 8 ? 0 : Math.abs(Math.abs(g) - 90) < 8 ? -90 : Math.round(g); };
  const giri = [...new Set([0, dritta(lato), dritta(lato + 90)])];
  const [mx, my] = centro(p), diag = Math.hypot(x1 - x0, y1 - y0) || 1;
  const misure = [1, 0.88, 0.77, 0.68, 0.6, 0.53].map((k) => k * base);
  const N = 14;
  // una riga, oppure due spezzando allo spazio più vicino alla metà (mai lasciando un pezzetto come "1" da solo)
  const modi = [[s.nome]];
  const tagli = [...s.nome].map((c, i) => (c === " " ? i : -1)).filter((i) => i >= 3 && s.nome.length - i - 1 >= 3);
  if (tagli.length) {
    const t = tagli.reduce((a, b) => (Math.abs(b - s.nome.length / 2) < Math.abs(a - s.nome.length / 2) ? b : a));
    modi.push([s.nome.slice(0, t), s.nome.slice(t + 1)]);
  }
  let meglio = null;
  for (const giro of giri) for (const righe of modi) {
    const peso = (giro === 0 ? 1 : 0.86) * (righe.length === 1 ? 1 : 0.9), cos = Math.cos((giro * Math.PI) / 180), sin = Math.sin((giro * Math.PI) / 180);
    const lettere = Math.max(...righe.map((r) => r.length));
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const cx = x0 + ((a + 0.5) * (x1 - x0)) / N, cy = y0 + ((b + 0.5) * (y1 - y0)) / N;
      if (!dentro(p, cx, cy)) continue;
      const lontano = (Math.hypot(cx - mx, cy - my) / diag) * base * 0.5; // a parità, meglio verso il centro
      for (const corpo of misure) {
        const voto = corpo * peso - lontano;
        if (meglio && voto <= meglio.voto) break;
        const mezzoL = corpo * lettere * 0.335, mezzoA = corpo * (0.66 + 0.55 * (righe.length - 1));
        const ci_sta =
          BORDO_SCRITTA.every(([u, v]) => dentro(p, cx + u * mezzoL * cos - v * mezzoA * sin, cy + u * mezzoL * sin + v * mezzoA * cos)) &&
          // nessuno spigolo della stanza finisce sotto la scritta
          !p.some((_, i) => i % 2 === 0 && Math.abs((p[i] - cx) * cos + (p[i + 1] - cy) * sin) < mezzoL && Math.abs(-(p[i] - cx) * sin + (p[i + 1] - cy) * cos) < mezzoA);
        if (ci_sta) { meglio = { x: cx, y: cy, corpo, giro, voto, righe }; break; }
      }
    }
  }
  POSTI.set(chiave, meglio);
  return meglio;
}

// Disegna la pianta come SVG. scelta = codice della stanza da accendere; tocca = le stanze diventano pulsanti
// (azione "stanza", con data-i = numero dell'obiettivo); nomi = scrive i nomi dentro le stanze.
export function disegnaPianta(pianta, { scelta = "", tocca = false, i = 0, nomi = true } = {}) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of pianta.stanze) for (let k = 0; k < s.p.length; k += 2) {
    x0 = Math.min(x0, s.p[k]); x1 = Math.max(x1, s.p[k]);
    y0 = Math.min(y0, s.p[k + 1]); y1 = Math.max(y1, s.p[k + 1]);
  }
  const w = x1 - x0 || 1, h = y1 - y0 || 1, bordo = Math.max(w, h) * 0.025, base = Math.max(w, h) / 22;
  const ordinate = [...pianta.stanze].sort((a, b) => (a.id === scelta) - (b.id === scelta)); // la scelta per ultima, sopra le altre
  let forme = "", scritte = "";
  for (const s of ordinate) {
    const accesa = s.id === scelta;
    const punti = [];
    let sx0 = Infinity, sx1 = -Infinity, sy0 = Infinity, sy1 = -Infinity;
    for (let k = 0; k < s.p.length; k += 2) {
      punti.push(s.p[k] + "," + s.p[k + 1]);
      sx0 = Math.min(sx0, s.p[k]); sx1 = Math.max(sx1, s.p[k]);
      sy0 = Math.min(sy0, s.p[k + 1]); sy1 = Math.max(sy1, s.p[k + 1]);
    }
    forme +=
      '<polygon class="stanza' + (accesa ? " accesa" : "") + '" points="' + punti.join(" ") + '"' +
      (tocca ? ' data-az="stanza" data-i="' + i + '" data-s="' + s.id + '" tabindex="0" role="button" aria-pressed="' + accesa + '"' : "") +
      "><title>" + esc(s.nome) + "</title></polygon>";
    if (!nomi) continue;
    const posto = postoDelNome(s, base);
    if (!posto) continue; // stanza troppo piccola per la scritta: il nome resta nei pulsanti sotto la pianta
    const x = posto.x.toFixed(1), y = posto.y.toFixed(1);
    scritte +=
      '<text class="stanza-nome' + (accesa ? " accesa" : "") + '" x="' + x + '" y="' + y + '" font-size="' + posto.corpo.toFixed(1) + '"' +
      (posto.giro ? ' transform="rotate(' + posto.giro + " " + x + " " + y + ')"' : "") + ">" +
      (posto.righe.length === 1 ? esc(s.nome) : posto.righe.map((r, k) => '<tspan x="' + x + '" dy="' + (k ? 1.1 : -0.55) + 'em">' + esc(r) + "</tspan>").join("")) +
      "</text>";
  }
  // i varchi: prima si cancella il muro, poi si mette un tratteggio leggero
  let varchi = "";
  for (const [a, b, c, d] of pianta.varchi ?? []) {
    const riga = ' x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + d + '"/>';
    varchi += '<line class="varco"' + riga + '<line class="varco-segno"' + riga;
  }
  return (
    '<svg class="pianta-disegno" viewBox="' + [x0 - bordo, y0 - bordo, w + bordo * 2, h + bordo * 2].map((n) => +n.toFixed(1)).join(" ") +
    '" role="img" aria-label="Pianta: ' + esc(pianta.nome) + '">' + forme + varchi + scritte + "</svg>"
  );
}

// ---------- il pacchetto privato: piante e luoghi di casa dentro un link ----------
// { luoghi: [{ id, nome, lat, lng, icona }], piante: [...] }
export function pulisciPacchetto(d) {
  const luoghi = [];
  for (const l of Array.isArray(d?.luoghi) ? d.luoghi : []) {
    const id = String(l?.id ?? ""), nome = testo(l?.nome, 30), lat = Number(l?.lat), lng = Number(l?.lng);
    if (!/^[a-z0-9]{4,16}$/.test(id) || !nome || !coordinateBuone(lat, lng) || luoghi.length >= LIMITI_PIANTE.luoghi) continue;
    luoghi.push({ id, nome, lat: cinque(lat), lng: cinque(lng), icona: CODICE.test(String(l.icona ?? "")) ? String(l.icona) : "" });
  }
  return { luoghi, piante: pulisciPiante(d?.piante) };
}

export function codificaPacchetto(pacchetto) {
  const p = pulisciPacchetto(pacchetto);
  const dati = [
    VERSIONE,
    p.luoghi.map((l) => [l.id, l.nome, l.lat, l.lng, l.icona]),
    p.piante.map((x) => [x.id, x.nome, x.piano, x.ancore, x.stanze.map((s) => [s.id, s.nome, s.p]), x.varchi]),
  ];
  return LZ.compressToEncodedURIComponent(JSON.stringify(dati)).replace(/\+/g, "_");
}

export function decodificaPacchetto(scritto) {
  let dati;
  try {
    dati = JSON.parse(LZ.decompressFromEncodedURIComponent(String(scritto).replace(/_/g, "+").replace(/ /g, "+")));
  } catch {
    throw new Error("Questo link delle piante è rovinato o incompleto.");
  }
  if (!Array.isArray(dati)) throw new Error("Questo link delle piante è rovinato o incompleto.");
  if (dati[0] !== VERSIONE) throw new Error("Questo link è di una versione più nuova dell'app. Aggiorna l'app e riprova.");
  const pacchetto = pulisciPacchetto({
    luoghi: (Array.isArray(dati[1]) ? dati[1] : []).map((l) => (Array.isArray(l) ? { id: l[0], nome: l[1], lat: l[2], lng: l[3], icona: l[4] } : {})),
    piante: (Array.isArray(dati[2]) ? dati[2] : []).map((x) =>
      Array.isArray(x) ? { id: x[0], nome: x[1], piano: x[2], ancore: x[3], stanze: (Array.isArray(x[4]) ? x[4] : []).map((s) => (Array.isArray(s) ? { id: s[0], nome: s[1], p: s[2] } : {})), varchi: x[5] } : {}
    ),
  });
  if (!pacchetto.piante.length && !pacchetto.luoghi.length) throw new Error("Questo link non contiene piante.");
  return pacchetto;
}

export function creaLinkPacchetto(base, pacchetto) {
  return String(base).split("#")[0] + "#p=" + codificaPacchetto(pacchetto);
}

// Cerca un pacchetto di piante dentro un indirizzo o un testo incollato. null se non c'è.
export function leggiPacchetto(scritto) {
  const trovato = /#p=([A-Za-z0-9_+\-]+)/.exec(String(scritto ?? ""));
  return trovato ? decodificaPacchetto(trovato[1]) : null;
}

// Mette il pacchetto dentro luoghi e piante già presenti, senza doppioni (vince il pacchetto).
export function uniscePacchetto(luoghi, piante, pacchetto) {
  const p = pulisciPacchetto(pacchetto);
  return {
    luoghi: [...p.luoghi, ...(luoghi ?? []).filter((l) => !p.luoghi.some((x) => x.id === l.id || x.nome === l.nome))],
    piante: pulisciPiante([...p.piante, ...(piante ?? []).filter((x) => !p.piante.some((y) => y.id === x.id))]),
  };
}
