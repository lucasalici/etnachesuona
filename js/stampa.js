/* L'Etna che suona · stampa
   Disegna il periodo scelto su un canvas: dieci stili, undici colori da mescolare, tre formati.
   Qui ci sono i colori, i formati, la tela e i primi cinque stili; gli altri cinque, presi dai
   movimenti dell'arte astratta, stanno in stili-arte.js.
   Le misure sono in millesimi della larghezza, così lo stesso disegno vale per ogni grandezza.
   Mentre il brano suona la stampa si muove: ogni stile ha la sua "vita". */
(function (root) {
  'use strict';
  const Etna = (root.Etna = root.Etna || {});
  const GIORNO = 864e5, GIRO = Math.PI * 2;

  // Quattro toni, sempre gli stessi. In ogni colore si scambiano i ruoli:
  // fondo è la carta, segno il disegno, accento le scosse, luce le scosse più forti e ciò che si accende, sole il disco.
  Etna.TONI = { nero: '#000000', arancio: '#E27B45', giallo: '#F5B301', perla: '#E8DFCE' };
  const TONI = Etna.TONI;
  // La tavolozza: i quattro toni di partenza e sette colori del vulcano. Si mescolano in tre ruoli:
  // fondo (la carta), disegno (la montagna) e scosse. Il colore delle scosse più forti si sceglie da solo.
  Etna.TAVOLOZZA = {
    nero: ['Nero', TONI.nero], arancio: ['Arancio', TONI.arancio], giallo: ['Giallo uovo', TONI.giallo], magma: ['Arancione magma', '#FF5500'],
    scarlatto: ['Rosso scarlatto', '#D92600'], cremisi: ['Rosso cremisi', '#990F02'], borgogna: ['Borgogna bruciato', '#5E0B05'],
    ardesia: ['Grigio ardesia', '#4A4E52'], basalto: ['Basalto', '#242628'], ionio: ['Blu abisso', '#0E2F4A'],
    zolfo: ['Giallo zolfo', '#D4C328'], perla: ['Perla', TONI.perla]
  };
  const TAV = Etna.TAVOLOZZA;
  // Un colore è un nome della tavolozza, oppure "x" e sei cifre quando si sceglie dalla sfumatura.
  const hexDi = (n) => TAV[n] ? TAV[n][1] : /^x[0-9a-f]{6}$/i.test(n) ? '#' + n.slice(1) : null;
  Etna.hexDi = hexDi;
  Etna.nomeColore = (n) => TAV[n] ? TAV[n][0] : 'Sfumatura ' + hexDi(n).toUpperCase();
  // La sfumatura dei cursori: i colori della tavolozza dal più scuro al più chiaro.
  Etna.SFUMATURA = ['nero', 'basalto', 'ionio', 'ardesia', 'borgogna', 'cremisi', 'scarlatto', 'magma', 'arancio', 'giallo', 'zolfo', 'perla'];
  Etna.sfuma = function (t) {
    const s = Etna.SFUMATURA, p = Math.min(1, Math.max(0, t)) * (s.length - 1), i = Math.min(s.length - 2, Math.floor(p)), f = p - i;
    if (f < 0.04) return s[i];
    if (f > 0.96) return s[i + 1];
    const a = hexDi(s[i]), b = hexDi(s[i + 1]);
    return 'x' + [1, 3, 5].map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - f) + parseInt(b.slice(k, k + 2), 16) * f).toString(16).padStart(2, '0')).join('');
  };
  const chiarezza = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
    .reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0);
  Etna.contrasto = (a, b) => { const x = chiarezza(hexDi(a)), y = chiarezza(hexDi(b)); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

  // Le combinazioni delle versioni di prima, ritrovate con i colori nuovi.
  Etna.VECCHI = { nero: 'nero-arancio-perla', arancio: 'arancio-nero-perla', giallo: 'giallo-nero-arancio', perla: 'perla-nero-arancio' };

  // Da "fondo-disegno-scosse" ai cinque ruoli che usano gli stili.
  Etna.colori = function (testo) {
    let p = String(Etna.VECCHI[testo] || testo).split('-');
    if (p.length !== 3 || !p.every((n) => hexDi(n))) p = Etna.VECCHI.nero.split('-');
    const [f, d, s] = p;
    const candidati = ['giallo', 'zolfo', 'perla', 'scarlatto', 'nero'].filter((n) => n !== d && n !== s);
    const luce = candidati.find((n) => Etna.contrasto(n, f) >= 2.5) || candidati.sort((a, b) => Etna.contrasto(b, f) - Etna.contrasto(a, f))[0];
    return { fondo: hexDi(f), segno: hexDi(d), accento: hexDi(s), luce: TAV[luce][1], sole: TAV[luce][1], scuro: chiarezza(hexDi(f)) < 0.13, disegnoScuro: chiarezza(hexDi(d)) < 0.08 };
  };

  // rapporto = altezza / larghezza; px = misura del file da scaricare; piede = fascia in basso con testi e righello.
  Etna.FORMATI = {
    poster: { nome: 'Poster', rapporto: 7 / 5, px: [4000, 5600], piede: true },
    telefono: { nome: 'Telefono', rapporto: 19.5 / 9, px: [1440, 3120], piede: false },
    instagram: { nome: 'Instagram', rapporto: 5 / 4, px: [2160, 2700], piede: true }
  };

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const ARANCIO = rgb(TONI.arancio), GIALLO = rgb(TONI.giallo), BIANCO = [255, 255, 255], NERO = [0, 0, 0], ROCCIA = [13, 9, 7], CHIARORE = [255, 240, 190];
  const tinta = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (a === undefined ? 1 : a) + ')';
  const mescola = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
  const stringi = (v) => Math.min(1, Math.max(0, v));
  const esce = (a) => 1 - Math.pow(1 - stringi(a), 3);
  const rimbalza = (a) => { a = stringi(a); return 1 + 2.70158 * Math.pow(a - 1, 3) + 1.70158 * Math.pow(a - 1, 2); };
  const adesso = () => (root.performance ? root.performance.now() : Date.now()) / 1000;

  // Numeri casuali ripetibili: stesso seme, stesso disegno.
  function caso(seme) {
    let a = seme >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function nodo(ix, iy, s) {
    let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  // Rumore morbido tra 0 e 1. Con "giro" si ripete uguale ogni tot passi (serve per le tessere).
  function rumore(x, y, s, giro) {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    const m = giro ? (v) => ((v % giro) + giro) % giro : (v) => v;
    const a = nodo(m(ix), m(iy), s), b = nodo(m(ix + 1), m(iy), s), c = nodo(m(ix), m(iy + 1), s), d = nodo(m(ix + 1), m(iy + 1), s);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  const memoria = new Map();
  const tieni = (chiave, crea) => { if (!memoria.has(chiave)) memoria.set(chiave, crea()); return memoria.get(chiave); };
  const nuovaTela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // La scena: misure, colori e profilo della montagna per un formato e un seme.
  Etna.creaScena = function (dati, opz) {
    const formato = Etna.FORMATI[opz.formato] || Etna.FORMATI.poster, c = Etna.colori(opz.colore);
    const A = 1000 * formato.rapporto, seme = Math.abs(opz.seme | 0), r = caso(seme * 977 + 13);
    const piede = formato.piede ? A - 190 : A;
    const zona = formato.piede ? { x0: 70, x1: 930, y0: 130, y1: piede - 40 } : { x0: 80, x1: 920, y0: A * 0.27, y1: A * 0.82 };
    const picco = Math.min(330, (zona.y1 - zona.y0) * 0.3), xc = 430 + r() * 140, largo = 160 + r() * 40;
    const campana = (x) => Math.pow(1 + Math.pow((x - xc) / largo, 2), -0.85);
    return {
      dati, A, seme, formato, zona, piede, picco, xc, campana, k: 1, mini: !!opz.mini,
      col: { fondo: rgb(c.fondo), segno: rgb(c.segno), accento: rgb(c.accento), luce: rgb(c.luce), sole: rgb(c.sole) },
      scuro: c.scuro,
      // La lava prende i colori del disegno e della luce; con un disegno scuro resta del suo colore naturale.
      lava: c.disegnoScuro ? [ARANCIO, GIALLO] : [rgb(c.segno), rgb(c.luce)],
      fitta: Math.min(1, Math.sqrt(12 / Math.max(1, dati.scosse.length))),   // 1 con poche scosse, scende quando sono tante
      sup: (x) => zona.y0 + picco * (1 - campana(x)),          // la superficie della montagna
      x: (p) => zona.x0 + (zona.x1 - zona.x0) * p,             // il giorno diventa una posizione
      caso: (n) => caso(seme * 7919 + n * 104729 + 1)
    };
  };

  // Da magnitudo 2 in su una scossa prende il colore della luce.
  const accesa = (s) => !s.zitta && s.forza >= 0.7;

  // Il segno delle scosse che non suonano: un cerchio vuoto.
  function anello(g, sc, x, y, r) {
    g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, GIRO);
    g.fillStyle = tinta(sc.col.fondo); g.fill();
    if (!sc.scuro) { g.strokeStyle = tinta(NERO); g.lineWidth = 7; g.stroke(); }
    g.strokeStyle = tinta(sc.col.accento); g.lineWidth = 4; g.stroke();
  }

  // Un cerchio che si allarga: la nota che senti, o il punto che hai toccato.
  function cerchioVivo(g, sc, x, y, r, alfa, largo) {
    if (alfa <= 0.01 || r <= 0) return;
    g.beginPath(); g.arc(x, y, r, 0, GIRO);
    if (!sc.scuro) { g.strokeStyle = tinta(NERO, alfa * 0.85); g.lineWidth = largo + 2.6; g.stroke(); }
    g.strokeStyle = tinta(sc.col.luce, alfa); g.lineWidth = largo; g.stroke();
  }

  // Quanto è viva adesso la nota di una scossa: 1 appena suona, poi scende.
  function battuta(v, i, coda, lungo) {
    if (!v || !v.forza || !(v.forza[i] > 0)) return 0;
    const eta = v.t - v.quando[i];
    return eta < 0 || eta > lungo ? 0 : v.forza[i] * Math.exp(-eta * coda);
  }

  function percorsoRoccia(g, sc, ruvido) {
    g.beginPath();
    for (let x = -30; x <= 1030; x += 5) {
      const y = sc.sup(x) + (ruvido ? (rumore(x * 0.045, 3, sc.seme) - 0.5) * 22 + (rumore(x * 0.4, 9, sc.seme) - 0.5) * 7 : 0);
      if (x === -30) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.lineTo(1030, sc.piede + 30); g.lineTo(-30, sc.piede + 30); g.closePath();
  }

  function pennellate(g, r, base, y0, y1, quante, largo, forza) {
    g.lineCap = 'butt';
    for (let q = 0; q < quante; q++) {
      const x = r() * 1100 - 50, y = y0 + r() * (y1 - y0), lungo = 120 + r() * 420, ang = (r() - 0.5) * 0.35;
      g.strokeStyle = tinta(mescola(base, r() < 0.5 ? BIANCO : NERO, 0.5), forza * (0.3 + r() * 0.7));
      g.lineWidth = largo[0] + r() * (largo[1] - largo[0]);
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(ang) * lungo / 2, y + Math.sin(ang) * lungo / 2 + (r() - 0.5) * 30, x + Math.cos(ang) * lungo, y + Math.sin(ang) * lungo);
      g.stroke();
    }
  }

  // Il rilievo: una tessera di luci e ombre che dà spessore al colore.
  function rilievo(g, sc, forza) {
    const T = Math.max(96, Math.min(768, Math.round(240 * sc.k)));
    const tessera = tieni('rilievo:' + T + ':' + sc.seme, () => {
      const tela = nuovaTela(T, T), gt = tela.getContext('2d'), im = gt.createImageData(T, T), d = im.data, h = new Float32Array(T * T), r = caso(sc.seme + 99);
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        h[y * T + x] = rumore(x / T * 20, y / T * 20, sc.seme + 1, 20) + rumore(x / T * 64, y / T * 64, sc.seme + 2, 64) * 0.5 + r() * 0.3;
      }
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const luce = (h[y * T + (x + 1) % T] - h[y * T + (x + T - 1) % T] + h[((y + 1) % T) * T + x] - h[((y + T - 1) % T) * T + x]) * 2.2, q = (y * T + x) * 4;
        d[q] = d[q + 1] = d[q + 2] = luce > 0 ? 255 : 0;
        d[q + 3] = Math.min(150, Math.abs(luce) * 255);
      }
      gt.putImageData(im, 0, 0);
      return tela;
    });
    const motivo = g.createPattern(tessera, 'repeat');
    motivo.setTransform(new DOMMatrix().scale(240 / T));
    g.save(); g.globalAlpha = forza; g.fillStyle = motivo; g.fillRect(0, 0, 1000, sc.A); g.restore();
  }

  function forma(g, x, y, r, banda, giro) {
    g.beginPath();
    if (banda === 0) { g.arc(x, y, r, 0, GIRO); return; }
    const lati = banda === 1 ? 4 : 3, parte = banda === 1 ? Math.PI / 4 : Math.PI / 2, R = banda === 1 ? r * 1.25 : r * 1.35;
    for (let k = 0; k < lati; k++) {
      const a = parte + giro + k * GIRO / lati;
      if (k) g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); else g.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R);
    }
    g.closePath();
  }

  function traccia(g, punti, n) {
    g.beginPath(); g.moveTo(punti[0][0], punti[0][1]);
    for (let k = 1; k <= n && k < punti.length; k++) g.lineTo(punti[k][0], punti[k][1]);
  }

  // Il colore del calore: dal rosso scuro all'arancio, al giallo, al quasi bianco.
  const calore = (h, [a, b]) => h < 0.45 ? mescola([96, 28, 8], a, h / 0.45) : h < 0.85 ? mescola(a, b, (h - 0.45) / 0.4) : mescola(b, CHIARORE, stringi((h - 0.85) / 0.15));

  // Gli attrezzi comuni, per chi aggiunge stili da un altro file.
  Etna.attrezzi = { GIRO, NERO, BIANCO, ARANCIO, GIALLO, tinta, mescola, stringi, esce, rimbalza, caso, nodo, rumore,
    accesa, anello, battuta, percorsoRoccia, pennellate, rilievo, traccia };

  Etna.STILI = {
    /* ---------- Linee ---------- */
    linee: {
      nome: 'Linee',
      nota: "Il profilo dell'Etna in linee sottili: ogni scossa le piega intorno al suo punto. Dietro, un sole.",
      modello(sc) {
        const z = sc.zona, r = sc.caso(1), base = z.y0 + sc.picco, alto = z.y1 - base;
        // Con tante scosse le linee sono meno: restano leggibili e il disegno resta leggero.
        const n = Math.max(20, Math.round((58 + r() * 22) * alto / 790 * (0.6 + 0.4 * sc.fitta))), onde = 0.08 + r() * 0.1, f1 = 0.005 + r() * 0.01, mossa = 3 + r() * 8, fase = r() * 6;
        const lato = r() < 0.5 ? -1 : 1, sole = { x: sc.xc + lato * (150 + r() * 90), y: z.y0 + sc.picco * (0.22 + r() * 0.3), r: 72 + r() * 44 };
        const passi = Math.floor((z.x1 - z.x0) / 4) + 1, y0 = new Float32Array(n * passi), sp = new Float32Array(n * passi);
        const linea = (u, x) => base + u * alto - sc.picco * sc.campana(x) * Math.pow(1 - u, 3);
        for (let i = 0; i < n; i++) for (let j = 0; j < passi; j++) {
          const u = i / (n - 1), x = z.x0 + j * 4;
          y0[i * passi + j] = linea(u, x) + mossa * u * Math.sin(x * f1 + i * 0.13 + fase);
        }
        const ev = sc.dati.scosse.map((s, e) => {
          const ex = sc.x(s.p), ey = linea(0.04 + 0.9 * s.u, ex), raggio = 28 + 84 * s.forza, amp = s.zitta ? 0 : (6 + 18 * s.forza) * (0.4 + 0.6 * sc.fitta), ph = sc.caso(20 + e)() * 6, idx = [], val = [];
          if (amp) for (let q = 0; q < n * passi; q++) {
            const d = Math.hypot(z.x0 + (q % passi) * 4 - ex, (y0[q] - ey) * 1.25);
            if (d < raggio * 3) { idx.push(q); val.push(amp * Math.exp(-d * d / (2 * raggio * raggio)) * Math.sin(d * onde * 1.6 - ph)); }
          }
          return { ex, ey, r: (5 + 18 * s.forza) * (0.45 + 0.55 * sc.fitta), zitta: s.zitta, accesa: accesa(s), idx: Int32Array.from(idx), val: Float32Array.from(val), prima: 0 };
        });
        return { n, passi, y0, sp, ev, sole };
      },
      tutto(g, sc, m, av, v) {
        const c = sc.col, z = sc.zona, n = m.n, P = m.passi;
        g.fillStyle = tinta(c.fondo); g.fillRect(-40, -40, 1080, sc.A + 80);
        // Ogni scossa piega le linee quanto è comparsa; sulla sua nota le fa tremare un momento.
        m.ev.forEach((e, i) => {
          let q = esce(av ? av[i] : 1);
          if (q > 0 && v && v.forza && v.forza[i] > 0) {
            const eta = v.t - v.quando[i];
            if (eta >= 0 && eta < 2.6) q *= 1 + 0.5 * v.forza[i] * Math.exp(-eta * 2) * Math.cos(eta * 13);
          }
          if (q === e.prima) return;
          for (let k = 0; k < e.idx.length; k++) m.sp[e.idx[k]] += (q - e.prima) * e.val[k];
          e.prima = q;
        });
        // Mentre il brano suona un'onda lenta attraversa le linee, più alta se il volume sale.
        const onda = v && v.suona ? 1.2 + 6 * v.volume + 4 * v.battito : 0, t = v ? v.t : 0;
        const y = (i, j) => m.y0[i * P + j] + m.sp[i * P + j] + (onda ? onda * (0.25 + 0.75 * i / (n - 1)) * Math.sin((z.x0 + j * 4) * 0.011 + i * 0.21 - t * 1.7) : 0);
        // Il sole, che batte con il ritmo.
        const R = m.sole.r * (1 + (v && v.suona ? 0.06 * v.battito + 0.04 * v.volume : 0));
        g.fillStyle = tinta(c.sole); g.beginPath(); g.arc(m.sole.x, m.sole.y, R, 0, GIRO); g.fill();
        // La montagna lo copre.
        g.beginPath(); g.moveTo(z.x0, y(0, 0));
        for (let j = 1; j < P; j++) g.lineTo(z.x0 + j * 4, y(0, j));
        g.lineTo(z.x0 + (P - 1) * 4, sc.piede); g.lineTo(z.x0, sc.piede); g.closePath();
        g.fillStyle = tinta(c.fondo); g.fill();
        g.strokeStyle = tinta(c.segno); g.lineWidth = 2.3; g.lineJoin = 'bevel'; g.lineCap = 'butt';
        const fermo = (q) => Math.abs(m.sp[q]) < 0.12;
        for (let i = 0; i < n; i++) {
          g.beginPath(); g.moveTo(z.x0, y(i, 0));
          for (let j = 1; j < P; j++) {
            const q = i * P + j;
            if (j % 3 && j < P - 1 && fermo(q) && fermo(q - 1) && fermo(q + 1)) continue;   // dove la linea è liscia basta un punto su tre
            g.lineTo(z.x0 + j * 4, y(i, j));
          }
          g.stroke();
        }
        m.ev.forEach((e, i) => {
          const a = av ? av[i] : 1;
          if (a <= 0) return;
          const r = e.r * rimbalza(a * 3) * (1 + 0.5 * battuta(v, i, 4, 1.2));
          if (e.zitta) { anello(g, sc, e.ex, e.ey, r); return; }
          g.beginPath(); g.arc(e.ex, e.ey, Math.max(0.1, r), 0, GIRO);
          g.fillStyle = tinta(e.accesa ? c.luce : c.accento); g.fill();
          g.strokeStyle = tinta(NERO); g.lineWidth = 4.5; g.stroke();
        });
      }
    },

    /* ---------- Lavico ---------- */
    lavico: {
      nome: 'Lavico',
      nota: 'Una sezione del vulcano: da ogni scossa una vena incandescente sale verso la superficie. Le più recenti sono le più calde.',
      modello(sc) {
        const z = sc.zona, N = 34;
        const ev = sc.dati.scosse.map((s, i) => {
          const r = sc.caso(40 + i), ex = sc.x(s.p), su = sc.sup(ex), ey = su + 34 + s.u * (z.y1 - su - 68);
          const deriva = (sc.xc - ex) * (0.12 + r() * 0.2), ampiezza = 12 + 26 * r(), fase = r() * 50;
          const vena = [];
          for (let k = 0; k <= N; k++) {
            const t = k / N, x = ex + deriva * t * t + (rumore(t * 3.4 + fase, i * 1.7, sc.seme) - 0.5) * 2 * ampiezza * Math.sin(Math.PI * Math.min(1, t * 1.1));
            vena.push([x, ey + (sc.sup(x) + 3 - ey) * t]);
          }
          const rami = [];
          for (let b = Math.round(s.forza * 4 * sc.fitta); b > 0; b--) {
            const k0 = 4 + Math.floor(r() * N * 0.6), lungo = (50 + 150 * r()) * (0.4 + s.forza), punti = [vena[k0].slice()];
            let x = vena[k0][0], y = vena[k0][1], a = -Math.PI / 2 + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7);
            for (let q = 0; q < 12; q++) {
              a += (r() - 0.5) * 0.7; x += Math.cos(a) * lungo / 12; y += Math.sin(a) * lungo / 12;
              if (y < sc.sup(x) + 4) break;
              punti.push([x, y]);
            }
            rami.push({ k0, punti });
          }
          const xs = vena[N][0], verso = xs >= sc.xc ? 1 : -1, colata = [], scintille = [];
          if (s.forza > 0.35) for (let q = 0; q <= 14; q++) { const x = xs + verso * (70 + 260 * s.forza) * q / 14; colata.push([x, sc.sup(x) + 5]); }
          for (let q = Math.round((4 + 20 * s.forza) * sc.fitta); q > 0; q--) {
            const h = Math.pow(r(), 1.6);
            scintille.push([xs + (r() - 0.5) * (30 + 90 * s.forza) * (0.3 + h), sc.sup(xs) - 6 - h * (40 + 170 * s.forza), 1.4 + r() * 3.2]);
          }
          return { ex, ey, vena, rami, colata, scintille, N, forza: s.forza, w: (3 + 10 * s.forza) * (0.35 + 0.65 * sc.fitta), caldo: 0.4 + 0.6 * s.p, zitta: s.zitta };
        });
        return { ev };
      },
      fondo(g, sc) {
        const c = sc.col, z = sc.zona, r = sc.caso(3), cima = sc.sup(sc.xc);
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        if (sc.scuro) {
          const alone = g.createRadialGradient(sc.xc, cima, 0, sc.xc, cima, 300);
          alone.addColorStop(0, tinta(sc.lava[1], 0.3)); alone.addColorStop(0.35, tinta(sc.lava[0], 0.28)); alone.addColorStop(1, tinta(sc.lava[0], 0));
          g.fillStyle = alone; g.fillRect(0, 0, 1000, sc.piede);
        }
        percorsoRoccia(g, sc); g.fillStyle = tinta(ROCCIA); g.fill();
        g.save(); percorsoRoccia(g, sc); g.clip();
        for (let k = 1; k < 28; k++) {                       // gli strati della roccia
          const giu = k * (sc.piede - z.y0) / 26, sposta = r() * 40;
          g.beginPath();
          for (let x = 0; x <= 1000; x += 10) {
            const y = sc.sup(x) * (1 - k / 40) + z.y0 * (k / 40) + giu + (rumore(x * 0.012 + sposta, k, sc.seme) - 0.5) * 26;
            if (x) g.lineTo(x, y); else g.moveTo(x, y);
          }
          g.strokeStyle = tinta(sc.lava[0], 0.07 + 0.07 * r()); g.lineWidth = 1.6; g.stroke();
        }
        for (let k = 0; k < 1200; k++) {                     // le braci
          const x = r() * 1000, y = sc.sup(x) + r() * (sc.piede - sc.sup(x)), viva = r();
          g.fillStyle = tinta(viva > 0.86 ? sc.lava[1] : sc.lava[0], 0.05 + 0.25 * r() * r());
          g.fillRect(x, y, 1 + r() * 2.2, 1 + r() * 2.2);
        }
        const camino = g.createRadialGradient(sc.xc, cima + 30, 0, sc.xc, cima + 30, 230);
        camino.addColorStop(0, tinta(sc.lava[1], 0.22)); camino.addColorStop(0.3, tinta(sc.lava[0], 0.24)); camino.addColorStop(1, tinta(sc.lava[0], 0));
        g.fillStyle = camino; g.fillRect(0, 0, 1000, sc.piede);
        g.restore();
        if (sc.scuro) {
          g.beginPath();
          for (let x = 0; x <= 1000; x += 5) { if (x) g.lineTo(x, sc.sup(x)); else g.moveTo(x, sc.sup(x)); }
          g.strokeStyle = tinta(sc.lava[0], 0.65); g.lineWidth = 2.4; g.stroke();
        }
      },
      // Le vene stanno dentro la roccia: il ritaglio si apre una volta sola per tutte le scosse da disegnare.
      apri(g, sc) { percorsoRoccia(g, sc); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round'; },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta) return;
        const alone = calore(0.24 + 0.2 * e.caldo, sc.lava), corpo = calore(0.42 + 0.3 * e.caldo, sc.lava), cuore = calore(0.72 + 0.28 * e.caldo, sc.lava);
        const w = e.w, fin = Math.max(1, Math.floor(esce(a * 1.15) * e.N)), luce = (0.55 + 0.45 * e.caldo) * (0.3 + 0.7 * sc.fitta);
        const passate = [[alone, 0.1, 5.5], [alone, 0.2, 2.8], [corpo, 0.75, 1.15], [cuore, 0.95, 0.42]];
        for (const [colore, alfa, largo] of passate) {
          g.strokeStyle = tinta(colore, alfa * luce);
          g.lineWidth = w * largo; traccia(g, e.vena, fin); g.stroke();
          g.lineWidth = w * largo * 0.5;
          for (const ramo of e.rami) {
            if (ramo.k0 >= fin || ramo.punti.length < 2) continue;
            traccia(g, ramo.punti, Math.ceil((fin - ramo.k0) / (e.N - ramo.k0) * ramo.punti.length)); g.stroke();
          }
          if (a > 0.8 && e.colata.length) {
            g.lineWidth = w * largo * 0.8; traccia(g, e.colata, Math.ceil((a - 0.8) / 0.2 * 14)); g.stroke();
          }
        }
        const R = (16 + 52 * e.forza) * (0.4 + 0.6 * sc.fitta) * esce(a * 2.5), camera = g.createRadialGradient(e.ex, e.ey, 0, e.ex, e.ey, Math.max(0.1, R));
        camera.addColorStop(0, tinta(cuore, 0.95)); camera.addColorStop(0.3, tinta(corpo, 0.7 * luce)); camera.addColorStop(1, tinta(alone, 0));
        g.fillStyle = camera; g.beginPath(); g.arc(e.ex, e.ey, Math.max(0.1, R), 0, GIRO); g.fill();
      },
      // Quello che sta fuori dal ritaglio: il cerchio vuoto delle scosse forti e i lapilli sopra la superficie.
      fuori(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta) { anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3)); return; }
        if (a <= 0.8) return;
        g.fillStyle = sc.scuro ? tinta(calore(0.72 + 0.28 * e.caldo, sc.lava)) : tinta(NERO);   // accesi sul nero, scuri sulla carta
        const quante = Math.ceil((a - 0.8) / 0.2 * e.scintille.length);
        for (let k = 0; k < quante; k++) { g.beginPath(); g.arc(e.scintille[k][0], e.scintille[k][1], e.scintille[k][2], 0, GIRO); g.fill(); }
      },
      vita(g, sc, m, av, v) {
        const cima = sc.sup(sc.xc), livello = v.suona ? Math.min(1, 0.14 + v.volume * 1.4 + v.battito * 0.5) : 0, pochi = m.ev.length <= 80;
        g.save(); percorsoRoccia(g, sc); g.clip();
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        if (livello) {                                       // il camino respira con il brano
          const R = 170 + 130 * v.battito, alone = g.createRadialGradient(sc.xc, cima + 20, 0, sc.xc, cima + 20, R);
          alone.addColorStop(0, tinta(sc.lava[1], 0.4 * livello)); alone.addColorStop(0.4, tinta(sc.lava[0], 0.25 * livello)); alone.addColorStop(1, tinta(sc.lava[0], 0));
          g.fillStyle = alone; g.fillRect(sc.xc - R, cima + 20 - R, 2 * R, 2 * R);
        }
        m.ev.forEach((e, i) => {
          if (e.zitta) return;
          const a = av ? av[i] : 1;
          if (a <= 0) return;
          const p = battuta(v, i, 2.5, 2), scorre = v.suona && pochi && a >= 1;
          if (p < 0.02 && !scorre) return;
          const fin = Math.max(1, Math.floor(esce(a * 1.15) * e.N));
          if (p >= 0.02) {                                   // la vena si accende sulla sua nota
            g.strokeStyle = tinta(sc.lava[1], Math.min(1, 0.8 * p)); g.lineWidth = e.w * (1.2 + 2 * p); traccia(g, e.vena, fin); g.stroke();
            const R = (30 + 80 * e.forza) * (0.4 + 0.6 * sc.fitta), camera = g.createRadialGradient(e.ex, e.ey, 0, e.ex, e.ey, R);
            camera.addColorStop(0, tinta(CHIARORE, Math.min(1, p))); camera.addColorStop(1, tinta(sc.lava[1], 0));
            g.fillStyle = camera; g.beginPath(); g.arc(e.ex, e.ey, R, 0, GIRO); g.fill();
          }
          // La lava che sale: trattini chiari che scorrono lungo la vena.
          g.setLineDash([9, 30]); g.lineDashOffset = -(v.t * 50 + i * 11);
          g.strokeStyle = tinta(CHIARORE, Math.min(1, 0.22 + 0.6 * p)); g.lineWidth = Math.max(1.2, e.w * 0.3); traccia(g, e.vena, fin); g.stroke();
          g.setLineDash([]);
        });
        g.restore();
        if (!livello) return;
        // Le faville che escono dal cratere: di più quando il volume sale.
        g.save(); g.globalCompositeOperation = sc.scuro ? 'lighter' : 'source-over';
        for (let k = 0; k < 40; k++) {
          const periodo = 1.4 + nodo(k, 1, sc.seme) * 1.8, eta = (v.t / periodo + nodo(k, 2, sc.seme)) % 1, a = (1 - eta) * livello;
          if (a < 0.04) continue;
          const apre = (nodo(k, 3, sc.seme) - 0.5) * 2, alto = (110 + 250 * nodo(k, 4, sc.seme)) * (0.5 + livello);
          g.fillStyle = sc.scuro ? tinta(calore(1 - eta * 0.6, sc.lava), a) : tinta(NERO, a);
          g.beginPath(); g.arc(sc.xc + apre * (16 + 120 * eta) + Math.sin(v.t * 2 + k) * 6, cima - 6 - alto * (1 - Math.pow(1 - eta, 2)), 1.5 + 2.6 * nodo(k, 5, sc.seme), 0, GIRO); g.fill();
        }
        g.restore();
      }
    },

    /* ---------- Materico ---------- */
    materico: {
      nome: 'Materico',
      nota: 'Colore spesso e crosta: la montagna è una massa ruvida, e ogni scossa la crepa.',
      scuote: 1.7,
      modello(sc) {
        const z = sc.zona;
        const ev = sc.dati.scosse.map((s, i) => {
          const r = sc.caso(60 + i), ex = sc.x(s.p), su = sc.sup(ex), ey = su + 44 + s.u * (z.y1 - su - 88), crepe = [];
          // Una crepa avanza a zig-zag, si assottiglia e ogni tanto si divide.
          const cresce = (x, y, ang, lungo, w, livello) => {
            const punti = [[x, y]];
            let fatto = 0, verso = r() < 0.5 ? -1 : 1;
            while (fatto < lungo) {
              const passo = 14 + r() * 30;
              ang += verso * (0.25 + r() * 0.6); verso = -verso;
              x += Math.cos(ang) * passo; y += Math.sin(ang) * passo; fatto += passo;
              if (y < sc.sup(x) + 16 || y > sc.piede - 8) break;
              punti.push([x, y]);
              if (livello < 2 && r() < 0.3) cresce(x, y, ang + (r() < 0.5 ? -1 : 1) * (0.7 + r() * 0.5), (lungo - fatto) * (0.4 + r() * 0.4), w * (1 - fatto / lungo) * 0.75, livello + 1);
            }
            if (punti.length > 1) crepe.push({ punti, w });
          };
          const quante = s.zitta ? 0 : 3 + Math.round(s.forza * 4 * sc.fitta), giro = r() * GIRO, misura = 0.3 + 0.7 * sc.fitta;
          for (let q = 0; q < quante; q++) cresce(ex, ey, giro + q * GIRO / quante + (r() - 0.5) * 0.7, (60 + 260 * s.forza) * (0.45 + r() * 0.55) * misura, (5 + 13 * s.forza) * (0.4 + 0.6 * sc.fitta), 0);
          const buco = [], lati = 6 + Math.floor(r() * 3);
          for (let q = 0; q < lati; q++) { const rr = (6 + 15 * s.forza) * (0.6 + r() * 0.8) * misura, a = q / lati * GIRO + r() * 0.5; buco.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
          return { ex, ey, crepe, buco, zitta: s.zitta, accesa: accesa(s) };
        });
        return { ev };
      },
      fondo(g, sc) {
        const c = sc.col, r = sc.caso(5);
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        pennellate(g, r, c.fondo, 0, sc.A, 70, [60, 150], sc.scuro ? 0.16 : 0.1);
        rilievo(g, sc, sc.scuro ? 0.25 : 0.5);
        g.save();
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 26 * sc.k; g.shadowOffsetY = 12 * sc.k;
        percorsoRoccia(g, sc, true); g.fillStyle = tinta(c.segno); g.fill();
        g.restore();
        g.save(); percorsoRoccia(g, sc, true); g.clip();
        pennellate(g, r, c.segno, sc.zona.y0, sc.piede, 170, [22, 70], 0.2);
        rilievo(g, sc, 0.55);
        g.restore();
      },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i], c = sc.col, q = esce(a), s = rimbalza(a * 2.5);
        if (e.zitta) { anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3)); return; }
        // Ogni crepa è una lama: larga dove nasce, a punta dove finisce. "stretta" la restringe verso il centro.
        const passata = (dx, dy, colore, piu, stretta) => {
          g.fillStyle = colore;
          for (const crepa of e.crepe) {
            const p = crepa.punti, tratti = p.length - 1, n = Math.max(1, Math.round(tratti * q)), su = [], giu = [];
            for (let k = 0; k <= n; k++) {
              const a0 = p[Math.max(0, k - 1)], a1 = p[Math.min(tratti, k + 1)], lungo = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1;
              const meta = k === n ? 0.3 : (crepa.w * (1 - k / tratti * 0.9) * stretta + piu) / 2, nx = -(a1[1] - a0[1]) / lungo * meta, ny = (a1[0] - a0[0]) / lungo * meta;
              su.push([p[k][0] + nx + dx, p[k][1] + ny + dy]); giu.push([p[k][0] - nx + dx, p[k][1] - ny + dy]);
            }
            g.beginPath(); g.moveTo(su[0][0], su[0][1]);
            for (let k = 1; k <= n; k++) g.lineTo(su[k][0], su[k][1]);
            for (let k = n; k >= 0; k--) g.lineTo(giu[k][0], giu[k][1]);
            g.closePath(); g.fill();
          }
          g.beginPath();
          e.buco.forEach((v, k) => { if (k) g.lineTo(e.ex + v[0] * s * stretta + dx, e.ey + v[1] * s * stretta + dy); else g.moveTo(e.ex + v[0] * s * stretta + dx, e.ey + v[1] * s * stretta + dy); });
          g.closePath(); g.fill();
        };
        passata(2.4, 3.2, 'rgba(0,0,0,0.5)', 1.5, 1);                             // l'ombra dà spessore
        passata(-1.2, -1.6, tinta(mescola(c.segno, BIANCO, 0.5), 0.4), 1, 1);     // il bordo in luce
        passata(0, 0, tinta(c.accento), 0, 1);
        if (e.accesa) passata(0, 0, tinta(c.luce), 0, 0.45);                       // nelle più forti, un'anima di luce
      },
      vita(g, sc, m, av, v) {
        const c = sc.col;
        g.lineCap = 'round'; g.lineJoin = 'round';
        m.ev.forEach((e, i) => {
          if (e.zitta || !(v.forza[i] > 0)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 1.8) return;
          const p = v.forza[i] * Math.exp(-eta * 2.6);
          if (p > 0.03) {                                    // la crepa si accende sulla sua nota
            g.strokeStyle = tinta(c.luce, Math.min(1, p * 1.4));
            for (const crepa of e.crepe) { g.lineWidth = Math.max(1.6, crepa.w * 0.6); traccia(g, crepa.punti, crepa.punti.length); g.stroke(); }
          }
          g.fillStyle = tinta(c.accento, 1 - eta / 1.8);     // e ne cade la polvere
          for (let k = 0; k < 10; k++) {
            const lato = (nodo(k, i, 5) - 0.5) * 2 * (40 + 90 * v.forza[i]), su = 50 + 150 * nodo(k, i, 6), lato2 = 2 + 3.5 * nodo(k, i, 7);
            g.fillRect(e.ex + lato * eta, e.ey - su * eta + 330 * eta * eta, lato2, lato2);
          }
        });
      }
    },

    /* ---------- Bauhaus ---------- */
    bauhaus: {
      nome: 'Bauhaus',
      nota: 'Geometria piatta: cerchio se la scossa è vicina alla superficie, quadrato a media profondità, triangolo se è profonda.',
      modello(sc) {
        const z = sc.zona, r = sc.caso(7), verso = r() < 0.5 ? -1 : 1, cima = z.y0 + 30;
        const sole = { x: sc.xc + verso * (150 + r() * 60), y: cima + sc.picco * 0.75, r: 150 + r() * 50 };
        return { verso, cima, sole, ev: sc.dati.scosse.map((s) => ({
          ex: sc.x(0.04 + s.p * 0.92), ey: z.y0 + 70 + s.u * (z.y1 - z.y0 - 150), r: (16 + 58 * s.forza) * (0.35 + 0.65 * sc.fitta),
          banda: s.banda, gira: s.lato * 0.6, forza: s.forza, zitta: s.zitta, accesa: accesa(s)
        })) };
      },
      monte(g, sc, m) { const z = sc.zona; g.beginPath(); g.moveTo(z.x0 - 30, z.y1); g.lineTo(sc.xc, m.cima); g.lineTo(z.x1 + 30, z.y1); g.closePath(); },
      fondo(g, sc, m) {
        const c = sc.col, z = sc.zona, base = z.y1, verso = m.verso;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        g.save(); g.beginPath(); g.rect(0, 0, 1000, base); g.clip();
        g.strokeStyle = tinta(c.accento); g.lineWidth = 26;        // le onde, da un angolo della base
        for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(verso < 0 ? z.x1 + 30 : z.x0 - 30, base, 150 + k * 95, 0, GIRO); g.stroke(); }
        g.restore();
        g.fillStyle = tinta(c.sole); g.beginPath();                 // il sole
        g.arc(m.sole.x, m.sole.y, m.sole.r, 0, GIRO); g.fill();
        this.monte(g, sc, m); g.fillStyle = tinta(c.segno); g.fill();
        g.save(); this.monte(g, sc, m); g.clip();                   // gli strati
        g.strokeStyle = tinta(c.fondo); g.lineWidth = 7;
        for (let k = 1; k <= 5; k++) { const y = m.cima + (base - m.cima) * (0.3 + k * 0.125); g.beginPath(); g.moveTo(0, y + 40 * verso); g.lineTo(1000, y - 40 * verso); g.stroke(); }
        g.restore();
        g.fillStyle = tinta(c.segno); g.fillRect(z.x0 - 30, base, z.x1 - z.x0 + 60, 16);
      },
      figura(g, sc, e, R, giro) {
        const c = sc.col;
        forma(g, e.ex, e.ey, R, e.banda, giro);
        if (e.zitta) { g.fillStyle = tinta(c.fondo); g.fill(); g.strokeStyle = tinta(NERO); g.lineWidth = 8; g.stroke(); g.strokeStyle = tinta(c.accento); g.lineWidth = 4.5; g.stroke(); return; }
        g.fillStyle = tinta(e.accesa ? c.luce : c.accento); g.fill();
        g.strokeStyle = tinta(NERO); g.lineWidth = 6; g.lineJoin = 'miter'; g.stroke();
        if (e.forza > 0.5) { forma(g, e.ex, e.ey, R * 0.42, e.banda, giro); g.fillStyle = tinta(NERO); g.fill(); }
      },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i], q = rimbalza(a * 1.6), su = sc.zona.y0 - 10;
        if (sc.fitta > 0.5) {                                                    // il filo a piombo
          g.strokeStyle = tinta(sc.scuro ? sc.col.accento : NERO); g.lineWidth = 3; g.lineCap = 'butt';
          g.beginPath(); g.moveTo(e.ex, su); g.lineTo(e.ex, su + (e.ey - su) * stringi(a * 2)); g.stroke();
        }
        this.figura(g, sc, e, Math.max(0.1, e.r * q), e.gira * (2 - q));
      },
      vita(g, sc, m, av, v) {
        if (v.suona && v.eta < 0.7) {                                            // a ogni battuta il sole manda un'onda nel cielo
          const z = sc.zona;
          g.save(); g.beginPath(); g.rect(-40, -40, 1080, z.y1 + 40);
          g.moveTo(z.x0 - 30, z.y1); g.lineTo(sc.xc, m.cima); g.lineTo(z.x1 + 30, z.y1); g.closePath(); g.clip('evenodd');
          g.strokeStyle = tinta(sc.col.sole, 1 - v.eta / 0.7); g.lineWidth = 3 + 9 * (1 - v.eta / 0.7);
          g.beginPath(); g.arc(m.sole.x, m.sole.y, m.sole.r + 10 + v.eta * 230, 0, GIRO); g.stroke();
          g.restore();
        }
        m.ev.forEach((e, i) => {                                                 // le figure saltano sulla loro nota
          if (!(v.forza[i] > 0) || (av && av[i] < 1)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 1.2) return;
          const salto = 1 + 0.45 * v.forza[i] * Math.exp(-eta * 3.5) * Math.abs(Math.cos(eta * 9));
          if (salto > 1.01) this.figura(g, sc, e, e.r * salto, e.gira);
        });
      }
    },

    /* ---------- Onde ---------- */
    onde: {
      nome: 'Onde',
      nota: "Da ogni scossa partono cerchi come in uno stagno, più larghi se è forte. Dove si incontrano, il disegno vibra.",
      anelli: 3,
      modello(sc) {
        const z = sc.zona, passo = 9 + sc.caso(11)() * 4;
        const ev = sc.dati.scosse.map((s) => {
          const ex = sc.x(s.p), su = sc.sup(ex), ey = su + 34 + s.u * (z.y1 - su - 68), R = s.zitta ? 0 : (70 + 310 * s.forza) * (0.3 + 0.7 * sc.fitta);
          return { ex, ey, R, K: Math.max(2, Math.round(R / passo)), r: (5 + 12 * s.forza) * (0.5 + 0.5 * sc.fitta), zitta: s.zitta, accesa: accesa(s) };
        });
        return { passo, largo: 1 + 1.6 * Math.sqrt(sc.fitta), chiaro: 0.35 + 0.65 * Math.sqrt(sc.fitta), ev };
      },
      fondo(g, sc) {
        const c = sc.col;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        g.beginPath();                                       // il profilo della montagna, un filo
        for (let x = 0; x <= 1000; x += 5) { if (x) g.lineTo(x, sc.sup(x)); else g.moveTo(x, sc.sup(x)); }
        g.strokeStyle = tinta(c.segno); g.lineWidth = 3; g.lineJoin = 'round'; g.stroke();
      },
      // Le onde restano dentro la montagna: il ritaglio si apre una volta sola per tutte le scosse da disegnare.
      apri(g, sc) { percorsoRoccia(g, sc); g.clip(); },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta) return;                                 // il suo cerchio vuoto lo disegna "cima"
        const fin = e.K * esce(a);
        g.lineWidth = m.largo;
        for (let k = 1; k <= fin; k++) {
          g.strokeStyle = tinta(sc.col.segno, (0.12 + 0.88 * Math.pow(1 - k / (e.K + 1), 0.8)) * m.chiaro);
          g.beginPath(); g.arc(e.ex, e.ey, k * m.passo, 0, GIRO); g.stroke();
        }
      },
      // I punti delle scosse stanno sopra tutte le onde.
      cima(g, sc, m, av, v) {
        m.ev.forEach((e, i) => {
          const a = av ? av[i] : 1;
          if (a <= 0) return;
          const r = e.r * rimbalza(a * 3) * (1 + 0.5 * battuta(v, i, 4, 1.2));
          if (e.zitta) { anello(g, sc, e.ex, e.ey, 13 * rimbalza(a * 3)); return; }
          g.beginPath(); g.arc(e.ex, e.ey, Math.max(0.1, r), 0, GIRO);
          g.fillStyle = tinta(e.accesa ? sc.col.luce : sc.col.accento); g.fill();
          g.strokeStyle = tinta(NERO); g.lineWidth = 4; g.stroke();
        });
      }
    }
  };

  // Ciò che vale per tutti gli stili: un cerchio che si allarga da ogni nota che suona e da ogni punto toccato.
  function comune(g, sc, m, v, stile) {
    const quanti = stile.anelli || 1, passo = 0.45 + 0.55 * sc.fitta;
    if (v.forza) for (let i = 0; i < m.ev.length; i++) {
      if (!(v.forza[i] > 0)) continue;
      const eta = v.t - v.quando[i];
      if (eta < 0 || eta > 1.6 + quanti * 0.18) continue;
      const e = m.ev[i], f = v.forza[i];
      for (let k = 0; k < quanti; k++) {
        const et = eta - k * 0.18;
        if (et > 0 && et < 1.6) cerchioVivo(g, sc, e.ex, e.ey, 8 + et * (60 + 170 * f) * passo, Math.min(1, 0.35 + f) * Math.pow(1 - et / 1.6, 2), 1.2 + 2.6 * (1 - et / 1.6));
      }
    }
    for (const d of v.tocchi) {
      const eta = v.t - d.t0;
      if (eta < 0 || eta > 1.1) continue;
      const resta = 1 - eta / 1.1;
      cerchioVivo(g, sc, d.x, d.y, 8 + eta * 170, Math.pow(resta, 1.5), 4);
      if (eta > 0.14) cerchioVivo(g, sc, d.x, d.y, 8 + (eta - 0.14) * 170, Math.pow(resta, 1.5) * 0.6, 2.4);
      g.beginPath(); g.arc(d.x, d.y, 9 * resta, 0, GIRO);
      if (!sc.scuro) { g.strokeStyle = tinta(NERO, resta); g.lineWidth = 2.6; g.stroke(); }
      g.fillStyle = tinta(sc.col.luce, resta); g.fill();
    }
  }

  // Lo strato sopra: righello dei giorni, testi e avanzamento del brano.
  function sopra(g, sc, cursore, v) {
    const z = sc.zona, d = sc.dati, c = sc.col, largo = z.x1 - z.x0;
    if (sc.formato.piede) {
      g.fillStyle = tinta(c.fondo); g.fillRect(0, sc.piede, 1000, sc.A - sc.piede);
      const y = sc.piede + 34, passo = d.giorni > 120 ? 7 : 1;
      g.strokeStyle = tinta(c.segno, 0.8); g.lineWidth = 2; g.lineCap = 'butt'; g.beginPath();
      for (let t = Math.ceil(d.t0 / GIORNO) * GIORNO; t <= d.t1; t += GIORNO * passo) {
        const x = z.x0 + largo * (t - d.t0) / (d.t1 - d.t0);
        g.moveTo(x, y); g.lineTo(x, y + (passo === 1 && new Date(t).getUTCDay() === 1 ? 18 : 10));
      }
      g.stroke();
      g.strokeStyle = tinta(c.accento); g.lineWidth = 3.2; g.beginPath();
      for (const s of d.scosse) { const x = z.x0 + largo * s.p; g.moveTo(x, y - 9); g.lineTo(x, y + 18); }
      g.stroke();
      const carattere = '"Russo One", Impact, "Arial Black", sans-serif';
      g.fillStyle = tinta(c.segno); g.textBaseline = 'alphabetic';
      g.font = '400 56px ' + carattere; g.textAlign = 'left'; g.fillText('Etna', z.x0, sc.A - 54);
      g.font = '400 24px ' + carattere; g.textAlign = 'right';
      g.fillText(Etna.periodo(d.t0, d.t1).join(' - '), z.x1, sc.A - 88);
      const quante = d.totale > d.scosse.length ? 'le ' + d.scosse.length + ' scosse più forti su ' + d.totale : d.scosse.length === 1 ? '1 scossa' : d.scosse.length + ' scosse';
      g.fillText(quante + ', variazione ' + sc.seme, z.x1, sc.A - 54);
    }
    if (cursore !== null && cursore !== undefined) {
      const y = sc.formato.piede ? sc.piede + 12 : sc.A - 18, vivo = tinta(sc.scuro ? c.luce : c.segno);
      g.fillStyle = vivo; g.fillRect(z.x0, y, largo * stringi(cursore), 5);
      if (v && v.onda) {                                     // l'onda del suono che stai sentendo
        const N = v.onda.length;
        g.beginPath();
        for (let q = 0; q < N; q += 4) {
          const yy = y + 2.5 + Math.max(-11, Math.min(11, (v.onda[q] - 128) / 128 * 26));
          if (q) g.lineTo(z.x0 + largo * q / (N - 4), yy); else g.moveTo(z.x0, yy);
        }
        g.strokeStyle = vivo; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
      }
    }
  }

  // La tela: tiene in memoria il fondo e le scosse già comparse, così l'animazione resta leggera.
  Etna.creaTela = function (canvas) {
    const g = canvas.getContext('2d');
    let sc = null, m = null, stile = null, opz = null, base = null, chiaveBase = '', fatto = null, gFatto = null, finiti = null;
    let vecchia = null, inizioPassaggio = 0;
    const PASSAGGIO = 1.25;   // secondi
    return {
      imposta(dati, opzioni) {
        opz = opzioni; stile = Etna.STILI[opz.stile] || Etna.STILI.linee;
        sc = Etna.creaScena(dati, opz); m = stile.modello(sc); fatto = null;
      },
      misura(larghezza) {
        const w = Math.max(40, Math.round(larghezza)), h = Math.round(w * sc.formato.rapporto);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; base = null; fatto = null; vecchia = null; }
      },
      ricomincia() { fatto = null; },
      // Da chiamare prima di cambiare stile o colore: fotografa la stampa com'è, per sfumare verso quella nuova.
      passaggio() {
        if (!canvas.width || !sc) return;
        vecchia = nuovaTela(canvas.width, canvas.height);
        vecchia.getContext('2d').drawImage(canvas, 0, 0);
        inizioPassaggio = adesso();
      },
      vivo() { return !!vecchia; },
      // Dove cade un tocco: posizione in millesimi, profondità (da 0 in alto a 1 in basso) e lato.
      punto(clientX, clientY) {
        const r = canvas.getBoundingClientRect(), x = (clientX - r.left) / r.width * 1000, y = (clientY - r.top) / r.width * 1000, z = sc.zona;
        return { x, y, u: stringi((y - z.y0) / (z.y1 - z.y0)), lato: Math.max(-0.8, Math.min(0.8, (x - 500) / 500 * 0.8)), raggio: Math.max(30, 22000 / Math.max(1, r.width)) };
      },
      // La scossa più vicina a un punto, o -1 se non ce n'è una entro il raggio.
      vicina(x, y, raggio) {
        let meglio = -1, minimo = raggio * raggio;
        m.ev.forEach((e, i) => { const d = (e.ex - x) * (e.ex - x) + (e.ey - y) * (e.ey - y); if (d <= minimo) { minimo = d; meglio = i; } });
        return meglio;
      },
      disegna(av, cursore, v) {
        const W = canvas.width, H = canvas.height, k = W / 1000, n = m.ev.length;
        sc.k = k;
        // Il movimento d'insieme: un piccolo balzo a ogni battuta, uno scossone sulle note più forti.
        let s = 1, ox = 0, oy = 0;
        if (v && v.suona && !sc.mini) {
          const quanto = v.scuoti * (stile.scuote || 1);
          s = 1 + 0.006 * v.battito + 0.014 * quanto;
          ox = Math.sin(v.t * 61) * quanto * 5 * k; oy = Math.cos(v.t * 53) * quanto * 4 * k;
        }
        const piano = (ctx) => ctx.setTransform(k, 0, 0, k, 0, 0);
        const arte = (ctx) => ctx.setTransform(k * s, 0, 0, k * s, (W - W * s) / 2 + ox, (H - H * s) / 2 + oy);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        // Disegna un gruppo di scosse: prima quello che sta dentro il ritaglio dello stile (se ne ha uno), poi quello che sta fuori.
        const gruppo = (ctx, quali, quanto) => {
          if (!quali.length) return;
          if (stile.apri) { ctx.save(); stile.apri(ctx, sc, m); }
          for (const i of quali) stile.scossa(ctx, sc, m, i, quanto ? quanto[i] : 1);
          if (stile.apri) ctx.restore();
          if (stile.fuori) for (const i of quali) stile.fuori(ctx, sc, m, i, quanto ? quanto[i] : 1);
        };
        if (stile.tutto) { arte(g); stile.tutto(g, sc, m, av, v); }
        else if (opz.diretto) {
          piano(g); stile.fondo(g, sc, m);
          gruppo(g, m.ev.map((e, i) => i), null);
          if (stile.cima) stile.cima(g, sc, m, null, null);
        } else {
          const chiave = [opz.stile, opz.colore, opz.formato, sc.seme, W, stile.chiave ? stile.chiave(sc) : ''].join('|');
          if (!base || chiaveBase !== chiave) {
            base = nuovaTela(W, H);
            const gb = base.getContext('2d'); piano(gb); stile.fondo(gb, sc, m);
            chiaveBase = chiave; fatto = null;
          }
          if (!fatto) {
            fatto = nuovaTela(W, H); gFatto = fatto.getContext('2d');
            gFatto.drawImage(base, 0, 0); piano(gFatto); finiti = new Uint8Array(n);
          }
          const nuove = [], inCorso = [];
          for (let i = 0; i < n; i++) {
            if (!finiti[i] && (!av || av[i] >= 1)) { nuove.push(i); finiti[i] = 1; }
            else if (av && av[i] > 0 && av[i] < 1) inCorso.push(i);
          }
          gruppo(gFatto, nuove, null);
          g.setTransform(s, 0, 0, s, (W - W * s) / 2 + ox, (H - H * s) / 2 + oy);
          g.drawImage(fatto, 0, 0);
          arte(g);
          gruppo(g, inCorso, av);
          if (stile.cima) stile.cima(g, sc, m, av, v);
          if (v && stile.vita && !sc.mini) stile.vita(g, sc, m, av, v);
        }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        if (v && !sc.mini) { arte(g); comune(g, sc, m, v, stile); }
        piano(g);
        if (!sc.mini) sopra(g, sc, cursore, v);
        // Il passaggio: la stampa nuova si apre dal cratere come un'onda, quella di prima resta fuori dal cerchio.
        if (vecchia) {
          const p = (adesso() - inizioPassaggio) / PASSAGGIO;
          if (p >= 1 || vecchia.width !== W || vecchia.height !== H) vecchia = null;
          else {
            const cx = sc.xc * k, cy = sc.sup(sc.xc) * k, lontano = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)), R = Math.max(1, (1 - Math.pow(1 - p, 1.5)) * lontano);
            g.setTransform(1, 0, 0, 1, 0, 0);
            g.save(); g.beginPath(); g.rect(0, 0, W, H); g.arc(cx, cy, R, 0, GIRO, true); g.clip('evenodd');
            g.drawImage(vecchia, 0, 0); g.restore();
            g.beginPath(); g.arc(cx, cy, R, 0, GIRO);
            g.strokeStyle = tinta(NERO, 0.6 * (1 - p)); g.lineWidth = (12 - 6 * p) * k; g.stroke();
            g.strokeStyle = tinta(sc.col.luce, 1 - p * p); g.lineWidth = (8 - 5 * p) * k; g.stroke();
          }
        }
      }
    };
  };

  // Disegna la stampa finita su una tela nuova, alla larghezza chiesta (per scaricarla).
  Etna.esporta = function (dati, opzioni, larghezza) {
    const canvas = nuovaTela(10, 10), tela = Etna.creaTela(canvas);
    tela.imposta(dati, Object.assign({}, opzioni, { diretto: true, mini: false }));
    tela.misura(larghezza);
    tela.disegna(null, null, null);
    return canvas;
  };
})(typeof window !== 'undefined' ? window : globalThis);
