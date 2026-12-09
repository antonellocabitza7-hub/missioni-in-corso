// La festa: coriandoli, vibrazione e suoni. I suoni si creano al momento, senza file audio.
const COLORI = ["#BF4A28", "#DDA020", "#1F7A78", "#5E7F3B", "#FFF6E8", "#F0824F"];
const pocoMovimento = () => globalThis.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

export function coriandoli(tela, durata = 2800) {
  if (!tela || pocoMovimento()) return;
  const ctx = tela.getContext("2d");
  const scala = Math.min(2, devicePixelRatio || 1);
  const L = (tela.width = tela.clientWidth * scala), H = (tela.height = tela.clientHeight * scala);
  const pezzi = [];
  for (let i = 0; i < 130; i++) {
    const daSinistra = i % 2 === 0;
    pezzi.push({
      x: daSinistra ? -10 : L + 10,
      y: H * (0.45 + Math.random() * 0.25),
      vx: (daSinistra ? 1 : -1) * (4 + Math.random() * 9) * scala,
      vy: -(9 + Math.random() * 11) * scala,
      l: (6 + Math.random() * 7) * scala,
      a: (3 + Math.random() * 5) * scala,
      giro: Math.random() * 6.28,
      vg: (Math.random() - 0.5) * 0.4,
      colore: COLORI[i % COLORI.length],
      tondo: i % 5 === 0,
    });
  }
  const inizio = performance.now();
  (function passo(ora) {
    const t = ora - inizio;
    ctx.clearRect(0, 0, L, H);
    ctx.globalAlpha = t > durata - 600 ? Math.max(0, (durata - t) / 600) : 1;
    for (const p of pezzi) {
      p.vy += 0.42 * scala;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.giro += p.vg;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.fillStyle = p.colore;
      if (p.tondo) { ctx.beginPath(); ctx.arc(0, 0, p.a, 0, 6.29); ctx.fill(); }
      else ctx.fillRect(-p.l / 2, -p.a / 2, p.l, p.a * Math.abs(Math.cos(p.giro * 1.7)) + 1);
      ctx.restore();
    }
    if (t < durata) requestAnimationFrame(passo);
    else ctx.clearRect(0, 0, L, H);
  })(inizio);
}

export function vibra(schema) {
  try { if (navigator.vibrate) navigator.vibrate(schema); } catch { /* non tutti i telefoni vibrano */ }
}

let audio = null;
function nota(frequenza, quando, durata, volume = 0.16, onda = "triangle") {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = onda;
  o.frequency.value = frequenza;
  g.gain.setValueAtTime(0.0001, quando);
  g.gain.exponentialRampToValueAtTime(volume, quando + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, quando + durata);
  o.connect(g).connect(audio.destination);
  o.start(quando);
  o.stop(quando + durata + 0.05);
}

// tipo: "arrivo" (nuova missione), "timbro" (missione compiuta), "tocco" (segnaposto che cade)
export function suona(tipo, attivo = true) {
  if (!attivo) return;
  try {
    audio = audio || new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime + 0.02;
    if (tipo === "arrivo") {
      nota(587.33, t, 0.18); nota(880, t + 0.13, 0.3);
    } else if (tipo === "timbro") {
      nota(110, t, 0.16, 0.3, "sine");
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(f, t + 0.12 + i * 0.09, 0.32, 0.14));
      nota(1318.5, t + 0.5, 0.5, 0.1);
    } else if (tipo === "tocco") {
      nota(330, t, 0.09, 0.12, "sine");
    }
  } catch { /* se il telefono non vuole suonare, pazienza */ }
}
