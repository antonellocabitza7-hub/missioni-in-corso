// Disegna l'immagine della scheda missione da allegare quando si condivide (se il telefono lo consente).
import { DISEGNI } from "./icone-dati.js";
import { TIPI_INFO } from "./tema.js";
import { altro, scadenzaInParole } from "./logica.js";

const L = 1080, H = 1350;
const CARTA = "#FFF8EA", TESTO = "#3A2A1C", TENUE = "#7B6751", ACCENTO = "#BF4A28", MARE = "#1F7A78", ORO = "#DDA020";

function disegnaIcona(ctx, nome, x, y, lato, colore) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(lato / 256, lato / 256);
  ctx.fillStyle = colore;
  for (const t of (DISEGNI[nome] || "").matchAll(/\sd="([^"]+)"/g)) ctx.fill(new Path2D(t[1]));
  ctx.restore();
}

function righe(ctx, testo, larghezza, massimo) {
  const parole = String(testo).split(/\s+/).filter(Boolean);
  const fatte = [];
  let riga = "";
  for (const p of parole) {
    const prova = riga ? riga + " " + p : p;
    if (ctx.measureText(prova).width <= larghezza || !riga) riga = prova;
    else { fatte.push(riga); riga = p; }
  }
  if (riga) fatte.push(riga);
  if (fatte.length > massimo) {
    fatte.length = massimo;
    let ultima = fatte[massimo - 1];
    while (ultima.length > 1 && ctx.measureText(ultima + "…").width > larghezza) ultima = ultima.slice(0, -1);
    fatte[massimo - 1] = ultima.trimEnd() + "…";
  }
  return fatte;
}

function tondo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function carica(url) {
  return new Promise((ok) => {
    if (!url) return ok(null);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = url;
  });
}

function sigillo(ctx, cx, cy, raggio, punti) {
  const n = 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.16);
  ctx.shadowColor = "rgba(74,50,26,.35)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 0.5) / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
    if (!i) ctx.moveTo(raggio * 0.9 * Math.cos(a0), raggio * 0.9 * Math.sin(a0));
    ctx.quadraticCurveTo(raggio * 1.1 * Math.cos(a1), raggio * 1.1 * Math.sin(a1), raggio * 0.9 * Math.cos(a2), raggio * 0.9 * Math.sin(a2));
  }
  ctx.closePath();
  ctx.fillStyle = ACCENTO;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.setLineDash([5, 9]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(255,246,232,.6)";
  ctx.beginPath();
  ctx.arc(0, 0, raggio * 0.72, 0, 6.29);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#FFF6E8";
  ctx.textAlign = "center";
  ctx.font = '900 ' + Math.round(raggio * 0.72) + 'px "Fraunces", Georgia, serif';
  ctx.fillText("+" + punti, 0, raggio * 0.16);
  ctx.font = '800 ' + Math.round(raggio * 0.21) + 'px "Figtree", sans-serif';
  ctx.letterSpacing = "3px";
  ctx.fillText(punti === 1 ? "PUNTO" : "PUNTI", 2, raggio * 0.46);
  ctx.restore();
}

function goccia(ctx, x, y, lato, info, tipo) {
  // punta in (x, y), testa tonda sopra
  const r = lato / 2, cy = y - r * 1.42;
  ctx.save();
  ctx.shadowColor = "rgba(58,42,28,.4)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x - r * 0.5, y - r * 0.55, x - r * 0.72, cy + r * 0.7);
  ctx.arc(x, cy, r, Math.PI * 0.77, Math.PI * 0.23, false);
  ctx.quadraticCurveTo(x + r * 0.5, y - r * 0.55, x, y);
  ctx.closePath();
  ctx.fillStyle = info.colore;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.lineWidth = lato * 0.075;
  ctx.strokeStyle = CARTA;
  ctx.stroke();
  ctx.restore();
  disegnaIcona(ctx, tipo, x - r * 0.52, cy - r * 0.52, r * 1.04, info.segno);
}

// m: missione; nomi: {a, b}; sfondo: { url, pinX, pinY } con pinX/pinY tra 0 e 1 (posizione del segnaposto nella foto), oppure null.
export async function immagineMissione(m, nomi, sfondo) {
  try { await Promise.all([document.fonts.load('900 90px "Fraunces"'), document.fonts.load('italic 600 46px "Fraunces"'), document.fonts.load('800 30px "Figtree"')]); } catch { /* si disegna comunque */ }
  const tela = document.createElement("canvas");
  tela.width = L;
  tela.height = H;
  const ctx = tela.getContext("2d");
  const info = TIPI_INFO[m.tipo];
  const altoMappa = 640;

  // parte alta: la mappa vera (se c'è) o una carta disegnata
  ctx.fillStyle = "#F2E6CC";
  ctx.fillRect(0, 0, L, H);
  const foto = sfondo ? await carica(sfondo.url) : null;
  let pinX = L / 2, pinY = 400;
  if (foto) {
    const scala = Math.max(L / foto.width, altoMappa / foto.height) * 1.0;
    const w = foto.width * scala, h = foto.height * scala;
    let dx = L / 2 - sfondo.pinX * w, dy = 400 - sfondo.pinY * h;
    dx = Math.min(0, Math.max(L - w, dx));
    dy = Math.min(0, Math.max(altoMappa - h, dy));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, L, altoMappa);
    ctx.clip();
    ctx.drawImage(foto, dx, dy, w, h);
    ctx.restore();
    pinX = dx + sfondo.pinX * w;
    pinY = dy + sfondo.pinY * h;
  } else {
    ctx.strokeStyle = "#D6B98A";
    ctx.lineWidth = 5;
    ctx.setLineDash([4, 22]);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-20, 520);
    ctx.bezierCurveTo(260, 300, 420, 560, 540, 400);
    ctx.stroke();
    ctx.setLineDash([]);
    disegnaIcona(ctx, "bussola", 810, 70, 190, "rgba(31,122,120,.28)");
  }
  const velo = ctx.createLinearGradient(0, altoMappa - 220, 0, altoMappa);
  velo.addColorStop(0, "rgba(242,230,204,0)");
  velo.addColorStop(1, "rgba(242,230,204,.9)");
  ctx.fillStyle = velo;
  ctx.fillRect(0, altoMappa - 220, L, 220);
  if (!sfondo || foto) goccia(ctx, pinX, pinY, 150, info, m.tipo);

  // marchio in alto
  ctx.save();
  ctx.shadowColor = "rgba(74,50,26,.25)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = CARTA;
  tondo(ctx, 48, 48, 470, 96, 48);
  ctx.fill();
  ctx.restore();
  disegnaIcona(ctx, "bussola", 70, 70, 52, MARE);
  ctx.textAlign = "left";
  ctx.fillStyle = TESTO;
  ctx.font = '900 42px "Fraunces", Georgia, serif';
  ctx.fillText("Missioni", 136, 111);
  const lm = ctx.measureText("Missioni ").width;
  ctx.fillStyle = ACCENTO;
  ctx.font = 'italic 600 42px "Fraunces", Georgia, serif';
  ctx.fillText("in corso", 136 + lm, 111);

  // la scheda
  const sx = 54, sy = 560, sw = L - 108, sh = H - sy - 56;
  ctx.save();
  ctx.shadowColor = "rgba(74,50,26,.28)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = CARTA;
  tondo(ctx, sx, sy, sw, sh, 56);
  ctx.fill();
  ctx.restore();
  sigillo(ctx, sx + sw - 130, sy + 10, 108, m.punti);

  const px = sx + 60, larg = sw - 120;
  let y = sy + 96;
  disegnaIcona(ctx, m.tipo, px, y - 38, 46, info.colore === ORO ? "#A9770B" : info.colore);
  ctx.fillStyle = info.colore === ORO ? "#A9770B" : info.colore;
  ctx.font = '800 30px "Figtree", sans-serif';
  ctx.letterSpacing = "3.5px";
  ctx.fillText(info.nome.toUpperCase(), px + 60, y - 3);
  ctx.fillStyle = TENUE;
  ctx.fillText(("Da " + nomi[m.da] + " per " + nomi[altro(m.da)]).toUpperCase(), px, y + 50);
  ctx.letterSpacing = "0px";

  // titolo, si rimpicciolisce se è lungo
  y += 92;
  let corpo = 104;
  let rigaTitolo;
  for (; corpo >= 64; corpo -= 8) {
    ctx.font = "900 " + corpo + 'px "Fraunces", Georgia, serif';
    rigaTitolo = righe(ctx, m.titolo, larg, 3);
    if (rigaTitolo.length <= 2 && ctx.measureText(rigaTitolo[0]).width <= larg) break;
  }
  ctx.fillStyle = TESTO;
  for (const r of rigaTitolo) { y += corpo * 0.98; ctx.fillText(r, px, y); }

  const primo = m.obiettivi[0];
  if (primo.testo) {
    ctx.font = '500 38px "Figtree", sans-serif';
    ctx.fillStyle = TENUE;
    y += 22;
    for (const r of righe(ctx, primo.testo, larg, 2)) { y += 50; ctx.fillText(r, px, y); }
  }
  if (m.obiettivi.length > 1) {
    ctx.font = '800 28px "Figtree", sans-serif';
    ctx.fillStyle = MARE;
    ctx.letterSpacing = "3px";
    y += 52;
    ctx.fillText(m.obiettivi.length + " OBIETTIVI IN SEQUENZA", px, y);
    ctx.letterSpacing = "0px";
  }

  // premio e dati, ancorati in basso
  let yb = sy + sh - 70;
  const fatti = [];
  const luogo = m.obiettivi.find((o) => o.luogo)?.luogo;
  if (luogo) fatti.push({ icona: "segnaposto", testo: (luogo.stanza ? luogo.stanza.n + ", " : "") + luogo.nome });
  const sc = scadenzaInParole(m.scadenza);
  if (sc) fatti.push({ icona: "scadenza", testo: sc.testo });
  ctx.font = '600 32px "Figtree", sans-serif';
  for (const f of fatti.reverse()) {
    disegnaIcona(ctx, f.icona, px, yb - 34, 42, MARE);
    ctx.fillStyle = TESTO;
    ctx.fillText(righe(ctx, f.testo, larg - 60, 1)[0], px + 58, yb);
    yb -= 58;
  }
  const premio = m.premioModo === "busta" ? "Busta chiusa" : m.premioModo === "scelta" ? "A tua scelta" : m.premio;
  if (premio) {
    yb -= 8;
    ctx.strokeStyle = "rgba(58,42,28,.2)";
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.moveTo(px, yb + 12);
    ctx.lineTo(px + larg, yb + 12);
    ctx.stroke();
    yb -= 30;
    disegnaIcona(ctx, m.premioModo === "busta" ? "busta" : "regalo", px, yb - 40, 46, ORO);
    ctx.font = '800 26px "Figtree", sans-serif';
    ctx.fillStyle = TENUE;
    ctx.letterSpacing = "3px";
    ctx.fillText("IN PALIO", px + 62, yb - 8);
    const li = ctx.measureText("IN PALIO").width + 24;
    ctx.letterSpacing = "0px";
    ctx.font = 'italic 600 46px "Fraunces", Georgia, serif';
    ctx.fillStyle = TESTO;
    ctx.fillText(righe(ctx, premio, larg - 62 - li, 1)[0], px + 62 + li, yb - 4);
    yb -= 66;
    ctx.beginPath();
    ctx.moveTo(px, yb + 8);
    ctx.lineTo(px + larg, yb + 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  return new Promise((ok) => tela.toBlob((b) => ok(b), "image/jpeg", 0.9));
}
