/* L'Etna che suona · stili dell'arte
   Cinque stili presi dall'arte astratta del Novecento: astrattismo lirico,
   espressionismo astratto, suprematismo, costruttivismo, campi di colore.
   Non copiano nessun quadro. Di ogni movimento usano il vocabolario (macchie e linee libere, colore lanciato,
   linee dritte e piani di colore, barre in diagonale, travi e dischi, rettangoli sfumati) e lo fanno guidare dai dati.
   Le regole restano quelle di tutta la stampa: il giorno da sinistra a destra, la profondità dall'alto in basso,
   la magnitudo nella grandezza del segno, il colore più acceso da magnitudo 2 in su. */
(function (root) {
  'use strict';
  const Etna = root.Etna;
  const { GIRO, NERO, tinta, mescola, stringi, esce, rimbalza, nodo, accesa, anello, battuta, pennellate, rilievo, percorsoRoccia } = Etna.attrezzi;

  // Dove cade una scossa: il giorno da sinistra a destra, la profondità dall'alto in basso.
  // "su" e "giu" sono i margini lasciati sopra e sotto.
  const posto = (sc, s, su, giu) => [sc.x(0.03 + s.p * 0.94), sc.zona.y0 + su + s.u * (sc.zona.y1 - sc.zona.y0 - su - giu)];
  const colore = (sc, e, alfa) => tinta(e.accesa ? sc.col.luce : sc.col.accento, alfa);

  // Un contorno chiuso e irregolare intorno a un centro: n punti a distanza R, più o meno "mosso".
  function contorno(r, R, n, mosso) {
    const punti = [], fase = r() * GIRO;
    for (let k = 0; k < n; k++) {
      const a = fase + k / n * GIRO, rr = R * (1 - mosso + r() * 2 * mosso);
      punti.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return punti;
  }
  // Lo traccia morbido intorno a (x, y), ingrandito k volte.
  function macchia(g, x, y, punti, k) {
    const n = punti.length, mx = (i) => (punti[i % n][0] + punti[(i + 1) % n][0]) / 2 * k + x, my = (i) => (punti[i % n][1] + punti[(i + 1) % n][1]) / 2 * k + y;
    g.beginPath(); g.moveTo(mx(n - 1), my(n - 1));
    for (let i = 0; i < n; i++) g.quadraticCurveTo(punti[i][0] * k + x, punti[i][1] * k + y, mx(i), my(i));
    g.closePath();
  }

  // Un punto su una curva di Bézier cubica [x0, y0, x1, y1, x2, y2, x3, y3].
  function sulla(c, t) {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
    return [a * c[0] + b * c[2] + d * c[4] + e * c[6], a * c[1] + b * c[3] + d * c[5] + e * c[7]];
  }
  // Una linea a pennello lungo la curva, fino al punto "fin" (da 0 a 1): sottile ai capi, piena nel mezzo.
  function calligrafia(g, c, largo, fin) {
    const passi = 18;
    g.lineCap = 'round';
    let prima = sulla(c, 0);
    for (let k = 1; k <= passi; k++) {
      const t = k / passi;
      if (t > fin + 1e-6) break;
      const p = sulla(c, t);
      g.lineWidth = Math.max(1, largo * (0.22 + 0.78 * Math.pow(Math.sin(Math.PI * (t - 0.5 / passi)), 0.8)));
      g.beginPath(); g.moveTo(prima[0], prima[1]); g.lineTo(p[0], p[1]); g.stroke();
      prima = p;
    }
    return prima;
  }

  // Una pennellata a setole lungo una spezzata: tante righe sottili affiancate, ognuna con la sua forza e i suoi vuoti.
  function pennello(g, r, punti, largo, tono, alfa) {
    const setole = Math.max(5, Math.round(largo / 3.2)), n = punti.length, norm = [];
    for (let k = 0; k < n; k++) {
      const a = punti[Math.max(0, k - 1)], b = punti[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      norm.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]);
    }
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = largo / setole * 1.5;
    for (let q = 0; q < setole; q++) {
      const lato = (q / (setole - 1) - 0.5) * largo, da = Math.floor(r() * r() * n * 0.25), a = n - 1 - Math.floor(r() * r() * n * 0.3);
      if (a - da < 2) continue;
      g.strokeStyle = tinta(tono, alfa * (0.4 + 0.6 * r()));
      g.beginPath();
      for (let k = da; k <= a; k++) {
        const x = punti[k][0] + norm[k][0] * lato, y = punti[k][1] + norm[k][1] * lato;
        if (k === da) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
  }

  // Un rettangolo girato intorno al suo centro.
  function barra(g, x, y, lungo, spesso, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), a = lungo / 2, b = spesso / 2;
    g.beginPath();
    g.moveTo(x - c * a + s * b, y - s * a - c * b); g.lineTo(x + c * a + s * b, y + s * a - c * b);
    g.lineTo(x + c * a - s * b, y + s * a + c * b); g.lineTo(x - c * a - s * b, y - s * a + c * b);
    g.closePath();
  }

  const VELI = 12;        // i veli di ogni campo di colore

  Object.assign(Etna.STILI, {
    /* ---------- Astrattismo lirico ---------- */
    lirico: {
      nome: 'Astrattismo lirico',
      nota: "Macchie d'acquerello e una linea sola, che passa da una scossa all'altra in ordine di tempo come una melodia. Più la scossa è forte, più la macchia è larga.",
      modello(sc) {
        const z = sc.zona, r = sc.caso(51), alto = z.y1 - z.y0;
        // Le velature: grandi macchie leggere sotto tutto il resto.
        // Restano sopra la fascia delle scritte, dove c'è.
        const velature = [], sotto = sc.formato.piede ? sc.piede - 24 : sc.A + 300;
        for (let k = 0; k < 6; k++) {
          const x = 80 + r() * 840, y = z.y0 - 60 + r() * (alto + 60), R = Math.min(170 + r() * 190, (sotto - y) / 1.3);
          if (R < 60) continue;
          velature.push({ x, y, punti: contorno(r, R, 9, 0.28),
            ruolo: ['accento', 'sole', 'accento', 'segno', 'sole', 'accento'][k], alfa: [0.11, 0.16, 0.08, 0.06, 0.1, 0.09][k] });
        }
        const ev = sc.dati.scosse.map((s, i) => {
          const q = sc.caso(500 + i), [ex, ey] = posto(sc, s, 70, 80), R = (26 + 82 * s.forza) * (0.36 + 0.64 * sc.fitta);
          const forme = [1, 0.7, 0.4].map((k, j) => contorno(q, R * k, 9, 0.2 + j * 0.04)), gocce = [];
          for (let n = Math.round((2 + 4 * s.forza) * sc.fitta); n > 0; n--) {
            const a = q() * GIRO, d = R * (1.15 + q() * 1.1);
            gocce.push([Math.cos(a) * d, Math.sin(a) * d, 1.6 + q() * 3.4 * (0.5 + s.forza)]);
          }
          return { ex, ey, R, forme, gocce, forza: s.forza, zitta: s.zitta, accesa: accesa(s), tratto: null, coda: null, largo: 0 };
        });
        // La melodia: una linea che tocca le scosse in ordine di tempo. Se sono tante, solo le più forti.
        let voci = ev.map((e, i) => i).filter((i) => !ev[i].zitta);
        if (voci.length > 26) {
          const soglia = voci.map((i) => ev[i].forza).sort((a, b) => b - a)[25];
          let pari = 26 - voci.filter((i) => ev[i].forza > soglia).length;
          voci = voci.filter((i) => ev[i].forza > soglia || (ev[i].forza === soglia && pari-- > 0));
        }
        if (voci.length) {
          const P = [[z.x0 - 50, ev[voci[0]].ey + (r() - 0.5) * 260]].concat(voci.map((i) => [ev[i].ex, ev[i].ey]), [[z.x1 + 50, ev[voci[voci.length - 1]].ey + (r() - 0.5) * 260]]);
          const curva = (j) => {                      // da P[j] a P[j + 1], morbida come le sue vicine
            const a = P[Math.max(0, j - 1)], b = P[j], c = P[j + 1], d = P[Math.min(P.length - 1, j + 2)];
            return [b[0], b[1], b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]];
          };
          voci.forEach((i, j) => { ev[i].tratto = curva(j); ev[i].largo = (3 + 6 * ev[i].forza) * (0.55 + 0.45 * sc.fitta); });
          ev[voci[voci.length - 1]].coda = curva(voci.length);
        }
        return { ev, velature };
      },
      fondo(g, sc, m) {
        const c = sc.col, z = sc.zona;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        for (const v of m.velature) { macchia(g, v.x, v.y, v.punti, 1); g.fillStyle = tinta(c[v.ruolo], v.alfa * (sc.scuro ? 1.25 : 1)); g.fill(); }
        // La montagna: un solo gesto di pennello, pieno dove comincia e sottile dove finisce.
        // Sotto, la sua ombra bagnata: più larga e quasi trasparente.
        const passo = 9, tanti = Math.floor((z.x1 - z.x0 + 80) / passo);
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.strokeStyle = tinta(c.segno, 0.16); g.lineWidth = 26;
        g.beginPath();
        for (let k = 4; k <= tanti * 0.8; k++) { const x = z.x0 - 40 + k * passo; if (k === 4) g.moveTo(x, sc.sup(x) + 12); else g.lineTo(x, sc.sup(x) + 12); }
        g.stroke();
        g.strokeStyle = tinta(c.segno);
        for (let k = 0; k < tanti; k++) {
          const t = k / (tanti - 1), x = z.x0 - 40 + k * passo;
          g.lineWidth = 2.5 + 17 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.25)), 1.4) * (1 - t * 0.5);
          g.beginPath(); g.moveTo(x, sc.sup(x)); g.lineTo(x + passo, sc.sup(x + passo)); g.stroke();
        }
      },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i], c = sc.col;
        if (e.zitta) { anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3)); return; }
        // La linea arriva da dove era rimasta.
        if (e.tratto) {
          g.strokeStyle = tinta(c.segno);
          const testa = calligrafia(g, e.tratto, e.largo, esce(a * 1.2));
          if (a < 1) { g.fillStyle = tinta(c.luce); g.beginPath(); g.arc(testa[0], testa[1], 4 + e.largo * 0.6, 0, GIRO); g.fill(); }
          if (e.coda && a > 0.6) calligrafia(g, e.coda, e.largo, esce((a - 0.6) / 0.4));
        }
        // La macchia: tre strati di colore trasparente, uno dentro l'altro, come acquerello che asciuga.
        const k = esce(a * 1.4);
        [0.3, 0.42, 0.72].forEach((alfa, j) => { macchia(g, e.ex, e.ey, e.forme[j], k); g.fillStyle = colore(sc, e, alfa); g.fill(); });
        macchia(g, e.ex, e.ey, e.forme[0], k); g.strokeStyle = colore(sc, e, 0.55); g.lineWidth = 1.6; g.stroke();
        g.fillStyle = tinta(c.segno);
        g.beginPath(); g.arc(e.ex, e.ey, (2.2 + 3 * e.forza) * Math.min(1, a * 3), 0, GIRO); g.fill();
        const spunta = stringi((a - 0.5) * 2);
        if (spunta > 0) for (const p of e.gocce) { g.beginPath(); g.arc(e.ex + p[0], e.ey + p[1], p[2] * spunta, 0, GIRO); g.fill(); }
      },
      vita(g, sc, m, av, v) {
        const c = sc.col, z = sc.zona;
        m.ev.forEach((e, i) => {                       // sulla sua nota la macchia si illumina
          if (e.zitta) return;
          const p = battuta(v, i, 2.2, 2.2);
          if (p < 0.03) return;
          const R = e.R * (1.4 + 1.3 * (1 - p)), alone = g.createRadialGradient(e.ex, e.ey, 0, e.ex, e.ey, R);
          alone.addColorStop(0, tinta(c.luce, Math.min(0.9, p))); alone.addColorStop(1, tinta(c.luce, 0));
          g.fillStyle = alone; g.beginPath(); g.arc(e.ex, e.ey, R, 0, GIRO); g.fill();
        });
        if (!v.suona) return;
        // Il polline: puntini che salgono piano, più visibili quando il volume sale.
        const alto = z.y1 - z.y0 + 120, forza = 0.25 + 0.75 * Math.min(1, v.volume * 3);
        for (let k = 0; k < 26; k++) {
          const quota = ((v.t * (9 + 16 * nodo(k, 2, sc.seme)) + nodo(k, 3, sc.seme) * alto) % alto) / alto;
          g.fillStyle = tinta(c.accento, forza * Math.sin(Math.PI * quota) * 0.8);
          g.beginPath(); g.arc(z.x0 + nodo(k, 1, sc.seme) * (z.x1 - z.x0) + Math.sin(v.t * 0.6 + k) * 16, z.y1 + 60 - quota * alto, 1.4 + 2.4 * nodo(k, 4, sc.seme), 0, GIRO); g.fill();
        }
      }
    },

    /* ---------- Espressionismo astratto ---------- */
    espressionismo: {
      nome: 'Espressionismo astratto',
      nota: 'Colore lanciato sulla tela: ogni scossa è uno schizzo con le sue gocce e le sue colature. Le gocce volano verso il fianco del vulcano dove è nata la scossa.',
      scuote: 2,
      modello(sc) {
        const z = sc.zona, fondoTela = sc.formato.piede ? sc.piede - 14 : z.y1 + 90;
        const ev = sc.dati.scosse.map((s, i) => {
          const q = sc.caso(700 + i), [ex, ey] = posto(sc, s, 70, 90), R = (17 + 58 * s.forza) * (0.36 + 0.64 * sc.fitta);
          // Lo schizzo: punte lunghe e rientranze, più lunghe se la scossa è forte.
          const stella = (raggio, lunghe) => {
            const n = 14 + 2 * Math.floor(q() * 4), punti = [], fase = q() * GIRO;
            for (let k = 0; k < n; k++) {
              const a = fase + (k + (q() - 0.5) * 0.5) / n * GIRO, rr = raggio * (k % 2 ? 0.5 + q() * 0.25 : 0.9 + q() * q() * lunghe);
              punti.push([Math.cos(a) * rr, Math.sin(a) * rr]);
            }
            return punti;
          };
          const sopra = stella(R, 1.3 * (0.4 + s.forza)), sotto = stella(R * 1.22, 1.8 * (0.4 + s.forza)), dx = (q() - 0.5) * R * 0.5, dy = (q() - 0.5) * R * 0.5;
          // Le gocce volano verso il fianco della scossa: a ovest verso sinistra, a est verso destra.
          const dir = (s.lato < 0 ? Math.PI : 0) + (q() - 0.5) * 1.5 + (s.lato < 0 ? 0.35 : -0.35), gocce = [];
          for (let n = Math.round((5 + 20 * s.forza) * Math.pow(sc.fitta, 0.7)); n > 0; n--) {
            const a = dir + (q() - 0.5) * (q() < 0.2 ? 5 : 1.5), d = R * (1.25 + Math.pow(q(), 1.6) * 5.5 * (0.45 + s.forza));
            gocce.push([Math.cos(a) * d, Math.sin(a) * d, Math.max(1.1, R * (0.05 + 0.13 * q()) * (1 - d / (R * 9))), q() < 0.3]);
          }
          const colature = [];
          for (let n = Math.round(1 + 2.4 * s.forza * (0.4 + 0.6 * sc.fitta)); n > 0; n--) {
            const lato = (q() - 0.5) * R * 1.1;
            colature.push([lato, Math.max(8, Math.min(fondoTela - ey - 6, R * (1.3 + q() * 3.6) * (0.5 + s.forza))), Math.max(1.5, R * (0.05 + q() * 0.07))]);
          }
          // Il lancio: una riga di colore che attraversa lo schizzo.
          const ux = Math.cos(dir), uy = Math.sin(dir), piega = (q() - 0.5) * 3.2, l0 = 1.6 + q() * 2.4, l1 = 2 + q() * 3.6;
          const lancio = s.forza > 0.3 ? [ex - ux * R * l0, ey - uy * R * l0, ex - uy * R * piega, ey + ux * R * piega, ex + uy * R * piega * 0.4, ey - ux * R * piega * 0.4, ex + ux * R * l1, ey + uy * R * l1] : null;
          return { ex, ey, R, sopra, sotto, dx, dy, gocce, colature, lancio, forza: s.forza, zitta: s.zitta, accesa: accesa(s) };
        });
        return { ev };
      },
      fondo(g, sc) {
        const c = sc.col, z = sc.zona, r = sc.caso(9), giu = sc.formato.piede ? sc.piede : sc.A;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        pennellate(g, r, c.fondo, 0, sc.A, 46, [70, 190], sc.scuro ? 0.13 : 0.08);
        // Il sole: un cerchio tracciato d'un fiato, senza chiuderlo.
        const lato = r() < 0.5 ? -1 : 1, sx = sc.xc + lato * (170 + r() * 90), sy = z.y0 + sc.picco * (0.15 + r() * 0.25), sr = 62 + r() * 30, da = r() * GIRO, giroSole = [];
        for (let k = 0; k <= 34; k++) { const a = da + k / 34 * GIRO * 0.9; giroSole.push([sx + Math.cos(a) * sr * (1 + 0.06 * Math.sin(k)), sy + Math.sin(a) * sr]); }
        pennello(g, r, giroSole, 26, c.sole, 0.95);
        // La montagna: due gesti larghi, uno per fianco, che si incrociano in cima. Dal più carico cola il colore.
        const fianco = (x0, x1, largo, piu) => {
          const punti = [];
          for (let k = 0; k <= 26; k++) { const x = x0 + (x1 - x0) * k / 26; punti.push([x, sc.sup(x) + piu + (r() - 0.5) * 7]); }
          pennello(g, r, punti, largo, c.segno, 0.96);
        };
        fianco(z.x0 - 60, sc.xc + 46, 58, 22); fianco(sc.xc - 40, z.x1 + 60, 36, 12);
        g.strokeStyle = tinta(c.segno, 0.9); g.fillStyle = tinta(c.segno, 0.9); g.lineCap = 'round';
        for (let k = 0; k < 5; k++) {
          const x = z.x0 + 30 + r() * (sc.xc - z.x0 - 60), y0 = sc.sup(x) + 40, lungo = Math.min(giu - y0 - 20, 50 + r() * 230), w = 2 + r() * 3.5;
          if (lungo < 20) continue;
          g.lineWidth = w; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (r() - 0.5) * 5, y0 + lungo); g.stroke();
          g.beginPath(); g.arc(x, y0 + lungo, w * 1.1, 0, GIRO); g.fill();
        }
        rilievo(g, sc, sc.scuro ? 0.13 : 0.1);
      },
      scossa(g, sc, m, i, a) {
        const e = m.ev[i], c = sc.col;
        if (e.zitta) { anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3)); return; }
        const k = esce(a * 2.4), tono = colore(sc, e), scuro = tinta(c.segno);
        g.lineCap = 'round';
        if (e.lancio) {                                // prima la riga lanciata, poi lo schizzo sopra
          g.strokeStyle = scuro; g.lineWidth = Math.max(1.4, e.R * 0.085);
          g.beginPath();
          const fin = esce(a * 1.8);
          for (let q = 0; q <= 14; q++) { const t = q / 14; if (t > fin + 1e-6) break; const p = sulla(e.lancio, t); if (q) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
          g.stroke();
        }
        macchia(g, e.ex + e.dx, e.ey + e.dy, e.sotto, k); g.fillStyle = scuro; g.fill();
        // Le colature scendono mentre la scossa compare.
        for (const [lato, lungo, w] of e.colature) {
          const giu = lungo * stringi(a * 1.05);
          g.strokeStyle = tono; g.lineWidth = w;
          g.beginPath(); g.moveTo(e.ex + lato, e.ey); g.lineTo(e.ex + lato, e.ey + giu); g.stroke();
          g.fillStyle = tono; g.beginPath(); g.arc(e.ex + lato, e.ey + giu, w * 1.15, 0, GIRO); g.fill();
        }
        macchia(g, e.ex, e.ey, e.sopra, k); g.fillStyle = tono; g.fill();
        const vola = esce(a * 1.7), cresce = Math.min(1, a * 3);
        for (const p of e.gocce) {
          g.fillStyle = p[3] ? scuro : tono;
          g.beginPath(); g.arc(e.ex + p[0] * vola, e.ey + p[1] * vola, p[2] * cresce, 0, GIRO); g.fill();
        }
      },
      vita(g, sc, m, av, v) {
        const c = sc.col;
        m.ev.forEach((e, i) => {
          if (e.zitta || !(v.forza[i] > 0) || (av && av[i] < 1)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 1.5) return;
          const f = v.forza[i], resta = 1 - eta / 1.5;
          // Sulla sua nota lo schizzo si riaccende e lancia altre gocce, che ricadono.
          macchia(g, e.ex, e.ey, e.sopra, 1 + 0.25 * f * Math.exp(-eta * 5)); g.fillStyle = tinta(c.luce, Math.min(1, f * 1.3) * Math.exp(-eta * 3.2)); g.fill();
          g.fillStyle = tinta(e.accesa ? c.luce : c.accento, resta);
          for (let k = 0; k < 12; k++) {
            const a = nodo(k, i, 3) * GIRO, via = (60 + 170 * nodo(k, i, 4)) * (0.5 + f), lato2 = 1.6 + 3 * nodo(k, i, 5);
            g.beginPath(); g.arc(e.ex + Math.cos(a) * via * eta, e.ey + Math.sin(a) * via * eta - 60 * eta + 260 * eta * eta, lato2 * resta + 0.6, 0, GIRO); g.fill();
          }
          // E una goccia chiara corre giù lungo ogni colatura.
          g.fillStyle = tinta(c.luce, resta);
          for (const [lato, lungo, w] of e.colature) { g.beginPath(); g.arc(e.ex + lato, e.ey + lungo * Math.min(1, eta / 1.1), w * 1.5, 0, GIRO); g.fill(); }
        });
      }
    },

    /* ---------- Suprematismo ---------- */
    suprematismo: {
      nome: 'Suprematismo',
      nota: 'Barre e piani che galleggiano in diagonale sulla carta. Ogni scossa è una barra: più è forte, più è lunga; più è profonda, più è spessa.',
      modello(sc) {
        const z = sc.zona, r = sc.caso(31), alto = z.y1 - z.y0, verso = r() < 0.5 ? -1 : 1;
        const ang = verso * (0.42 + r() * 0.3);        // la diagonale su cui si allinea quasi tutto
        // Il vulcano: un trapezio con la cima tagliata, appena inclinato.
        const cx = sc.xc, base = z.y0 + alto * (0.66 + r() * 0.08), cima = z.y0 + alto * 0.24, mezza = 235 + r() * 70, bocca = 30 + r() * 22, gira = -verso * (0.05 + r() * 0.07);
        const cy = (base + cima) / 2, gc = Math.cos(gira), gs = Math.sin(gira);
        const monte = [[cx - mezza, base], [cx - bocca, cima], [cx + bocca, cima], [cx + mezza * (0.85 + r() * 0.3), base]]
          .map(([x, y]) => [cx + (x - cx) * gc - (y - cy) * gs, cy + (x - cx) * gs + (y - cy) * gc]);
        const sole = { x: cx - verso * (190 + r() * 90), y: z.y0 + alto * (0.06 + r() * 0.07), r: 52 + r() * 24 };
        // Qualche filo lungo e sottile, sulla stessa diagonale.
        const fili = [];
        for (let k = 0; k < 3; k++) fili.push({ x: 150 + r() * 700, y: z.y0 + alto * (0.1 + r() * 0.85), lungo: 260 + r() * 420, spesso: 3 + r() * 5, ang: ang + (k === 2 ? Math.PI / 2 : 0) + (r() - 0.5) * 0.08 });
        const spessore = [0.12, 0.3, 0.6];             // in superficie una barra sottile, in fondo un blocco
        const ev = sc.dati.scosse.map((s, i) => {
          const q = sc.caso(300 + i), [ex, ey] = posto(sc, s, alto * 0.2, 44), lungo = (42 + 170 * s.forza) * (0.36 + 0.64 * sc.fitta);
          const gira2 = ang + s.lato * 0.45 + (q() - 0.5) * 0.22 + (q() < 0.13 ? Math.PI / 2 : 0);
          return { ex, ey, lungo, spesso: Math.max(5, lungo * spessore[s.banda] * (0.8 + q() * 0.4)), ang: gira2, compagna: s.forza > 0.55 && sc.fitta > 0.4 ? (q() < 0.5 ? -1 : 1) : 0,
            forza: s.forza, zitta: s.zitta, accesa: accesa(s) };
        });
        return { ev, monte, sole, fili, ang };
      },
      fondo(g, sc, m) {
        const c = sc.col;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        g.fillStyle = tinta(c.segno);
        for (const f of m.fili) { barra(g, f.x, f.y, f.lungo, f.spesso, f.ang); g.fill(); }
        g.beginPath(); m.monte.forEach((p, k) => { if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill();
        g.fillStyle = tinta(c.sole); g.beginPath(); g.arc(m.sole.x, m.sole.y, m.sole.r, 0, GIRO); g.fill();
      },
      figura(g, sc, e, k, via, gira) {
        const ca = Math.cos(e.ang), sa = Math.sin(e.ang), x = e.ex - ca * via, y = e.ey - sa * via;
        if (e.compagna) {                              // una barra sottile che la accompagna, per le scosse più forti
          const d = e.compagna * (e.spesso / 2 + 9 + e.lungo * 0.05);
          g.fillStyle = tinta(sc.col.segno); barra(g, x - sa * d + ca * e.lungo * 0.12, y + ca * d + sa * e.lungo * 0.12, e.lungo * 0.62 * k, Math.max(3, e.spesso * 0.16), e.ang + gira); g.fill();
        }
        g.fillStyle = colore(sc, e); barra(g, x, y, e.lungo * k, e.spesso * (0.4 + 0.6 * k), e.ang + gira); g.fill();
      },
      // La barra arriva scivolando lungo la sua diagonale.
      scossa(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta) { anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3)); return; }
        const q = esce(a);
        this.figura(g, sc, e, q, (1 - q) * 110, 0);
      },
      vita(g, sc, m, av, v) {
        if (v.suona) {                                 // il sole si gonfia con il battito
          g.fillStyle = tinta(sc.col.sole); g.beginPath(); g.arc(m.sole.x, m.sole.y, m.sole.r * (1 + 0.14 * v.battito + 0.08 * v.volume), 0, GIRO); g.fill();
        }
        m.ev.forEach((e, i) => {                       // sulla sua nota la barra si allunga e oscilla
          if (e.zitta || !(v.forza[i] > 0) || (av && av[i] < 1)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 1.4) return;
          const p = v.forza[i] * Math.exp(-eta * 3);
          if (p > 0.02) this.figura(g, sc, e, 1 + 0.4 * p, 0, 0.16 * p * Math.cos(eta * 11));
        });
      }
    },

    /* ---------- Costruttivismo ---------- */
    costruttivismo: {
      nome: 'Costruttivismo',
      nota: "Travi, dischi e tiranti. Da ogni scossa parte un tirante verso il cratere. Intorno al disco c'è un anello se la scossa è a media profondità, due se è profonda.",
      modello(sc) {
        const z = sc.zona, r = sc.caso(41), alto = z.y1 - z.y0, verso = r() < 0.5 ? -1 : 1;
        const apice = [sc.xc, z.y0 + alto * 0.13];
        const oltre = (a, b, k) => [b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k];
        // I fianchi del vulcano: due travi che si incrociano al cratere, una pesante e una leggera.
        const piedi = [[z.x0 - 24, z.y0 + alto * (0.58 + r() * 0.1)], [z.x1 + 24, z.y0 + alto * (0.52 + r() * 0.1)]];
        const travi = piedi.map((p, k) => ({ a: p, b: oltre(p, apice, 0.1 + r() * 0.14), w: (k === 0) === (verso > 0) ? 38 : 12 }));
        // Il disco sta dal lato della trave leggera, con un arco intorno e un asse che lo attraversa.
        const disco = { x: sc.xc + verso * (185 + r() * 70), y: z.y0 + alto * (0.1 + r() * 0.05), r: 92 + r() * 30 };
        const arco = { r: disco.r + 28, da: r() * GIRO, lungo: Math.PI * (0.85 + r() * 0.5), w: 15 };
        const inclina = -verso * (0.5 + r() * 0.25), asse = [disco.x - Math.cos(inclina) * 620, disco.y - Math.sin(inclina) * 620, disco.x + Math.cos(inclina) * 260, disco.y + Math.sin(inclina) * 260];
        const quadri = [0, 1, 2].map((k) => [verso > 0 ? z.x0 + 6 + k * 46 : z.x1 - 34 - k * 46, z.y1 - 46 - k * 46, 28]);
        // Con tante scosse i tiranti sono solo delle più forti.
        const vive = sc.dati.scosse.map((s, i) => i).filter((i) => !sc.dati.scosse[i].zitta);
        const conTirante = new Set(vive.length > 36 ? vive.sort((a, b) => sc.dati.scosse[b].forza - sc.dati.scosse[a].forza || a - b).slice(0, 30) : vive);
        const ev = sc.dati.scosse.map((s, i) => {
          const [ex, ey] = posto(sc, s, alto * 0.25, 60);
          return { ex, ey, r: (9 + 31 * s.forza) * (0.38 + 0.62 * sc.fitta), anelli: s.banda, w: (2 + 5.5 * s.forza) * (0.45 + 0.55 * sc.fitta),
            tirante: conTirante.has(i), forza: s.forza, zitta: s.zitta, accesa: accesa(s) };
        });
        return { ev, apice, travi, disco, arco, asse, quadri };
      },
      fondo(g, sc, m) {
        const c = sc.col, z = sc.zona;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        g.lineCap = 'butt';
        g.strokeStyle = tinta(c.segno); g.lineWidth = 4;
        g.beginPath(); g.moveTo(m.asse[0], m.asse[1]); g.lineTo(m.asse[2], m.asse[3]); g.stroke();
        g.fillStyle = tinta(c.sole); g.beginPath(); g.arc(m.disco.x, m.disco.y, m.disco.r, 0, GIRO); g.fill();
        g.strokeStyle = tinta(c.accento); g.lineWidth = m.arco.w;
        g.beginPath(); g.arc(m.disco.x, m.disco.y, m.arco.r, m.arco.da, m.arco.da + m.arco.lungo); g.stroke();
        g.strokeStyle = tinta(c.segno);
        for (const t of m.travi) { g.lineWidth = t.w; g.beginPath(); g.moveTo(t.a[0], t.a[1]); g.lineTo(t.b[0], t.b[1]); g.stroke(); }
        g.fillStyle = tinta(c.segno); g.fillRect(z.x0 - 24, z.y1 - 9, z.x1 - z.x0 + 48, 18);
        g.fillStyle = tinta(c.accento);
        for (const [x, y, lato] of m.quadri) g.fillRect(x, y, lato, lato);
      },
      // Il tirante scende dal cratere fino alla scossa.
      scossa(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta || !e.tirante) return;
        const q = esce(a * 1.6);
        g.strokeStyle = tinta(sc.col.segno); g.lineWidth = e.w; g.lineCap = 'butt';
        g.beginPath(); g.moveTo(m.apice[0], m.apice[1]); g.lineTo(m.apice[0] + (e.ex - m.apice[0]) * q, m.apice[1] + (e.ey - m.apice[1]) * q); g.stroke();
      },
      // I dischi stanno sopra tutti i tiranti.
      cima(g, sc, m, av, v) {
        const c = sc.col;
        m.ev.forEach((e, i) => {
          const a = av ? av[i] : 1;
          if (a <= 0) return;
          if (e.zitta) { anello(g, sc, e.ex, e.ey, 13 * rimbalza(a * 3)); return; }
          const R = e.r * rimbalza(stringi((a - 0.25) / 0.75) * 2.4) * (1 + 0.45 * battuta(v, i, 4, 1.2));
          if (R < 0.3) return;
          g.strokeStyle = tinta(c.segno); g.lineWidth = Math.max(2, R * 0.15);
          for (let k = 1; k <= e.anelli; k++) { g.beginPath(); g.arc(e.ex, e.ey, R + k * (4 + R * 0.34), 0, GIRO); g.stroke(); }
          g.beginPath(); g.arc(e.ex, e.ey, R, 0, GIRO);
          g.fillStyle = colore(sc, e); g.fill();
          g.strokeStyle = tinta(NERO); g.lineWidth = Math.max(2, R * 0.13); g.stroke();
        });
      },
      vita(g, sc, m, av, v) {
        const c = sc.col;
        if (v.suona) {                                 // mentre il brano suona un tratto chiaro gira lungo l'arco
          const dove = m.arco.da + ((v.t * 0.9) % 1) * m.arco.lungo, lungo = 0.32 + 0.3 * v.battito;
          g.strokeStyle = tinta(c.luce); g.lineWidth = m.arco.w; g.lineCap = 'butt';
          g.beginPath(); g.arc(m.disco.x, m.disco.y, m.arco.r, dove, Math.min(m.arco.da + m.arco.lungo, dove + lungo)); g.stroke();
        }
        m.ev.forEach((e, i) => {                       // sulla sua nota il tirante si accende e un segnale sale al cratere
          if (e.zitta || !e.tirante || !(v.forza[i] > 0) || (av && av[i] < 1)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 1.3) return;
          const p = v.forza[i] * Math.exp(-eta * 2.6), sale = Math.min(1, eta / 0.7);
          g.strokeStyle = tinta(c.luce, Math.min(1, p * 1.5)); g.lineWidth = e.w + 2; g.lineCap = 'butt';
          g.beginPath(); g.moveTo(m.apice[0], m.apice[1]); g.lineTo(e.ex, e.ey); g.stroke();
          if (sale < 1) {
            g.fillStyle = tinta(c.luce); g.beginPath();
            g.arc(e.ex + (m.apice[0] - e.ex) * sale, e.ey + (m.apice[1] - e.ey) * sale, 5 + e.w, 0, GIRO); g.fill();
          }
        });
      }
    },

    /* ---------- Campi di colore ---------- */
    campi: {
      nome: 'Campi di colore',
      scuote: 0.35,
      nota: 'Rettangoli dai bordi sfumati, sospesi sul colore della montagna. Ogni scossa è un campo: più è forte, più è grande. Le più forti ne hanno un secondo sopra. Sulla sua nota il campo respira.',
      modello(sc) {
        const z = sc.zona, r = sc.caso(61), alto = z.y1 - z.y0, verso = r() < 0.5 ? -1 : 1;
        const sole = { x: sc.xc + verso * (170 + r() * 100), y: z.y0 + alto * (0.07 + r() * 0.08), r: 66 + r() * 34 };
        const ombra = { y0: z.y1 - 70 - r() * 40, y1: z.y1 + 10 };
        const ev = sc.dati.scosse.map((s, i) => {
          const q = sc.caso(600 + i), [ex, ey] = posto(sc, s, 60, 70), scala = 0.36 + 0.64 * sc.fitta;
          const w = (70 + 250 * s.forza) * scala, h = w * (0.62 + q() * 0.2);
          // I veli: strati sempre più piccoli e più pieni, ognuno un po' fuori squadra, per un bordo che non si vede dove finisce.
          const veli = [];
          for (let k = 0; k < VELI; k++) veli.push([(q() - 0.5) * 7, (q() - 0.5) * 7, (q() - 0.5) * 8, (q() - 0.5) * 8]);
          return { ex, ey, w, h, veli, forza: s.forza, zitta: s.zitta, accesa: accesa(s),
            sopra: s.forza > 0.55 && sc.fitta > 0.4 };
        });
        return { ev, sole, ombra, verso };
      },
      // Un campo: dodici veli leggeri sovrapposti, dal più largo e tenue al più piccolo e pieno.
      campo(g, x, y, w, h, tono, alfa, veli, respiro) {
        const n = veli.length, sfuma = Math.min(w, h) * 0.3;
        g.fillStyle = tinta(tono, 1);
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1), dentro = sfuma * t, v = veli[k];
          const ww = w * respiro - dentro * 2 + v[2], hh = h * respiro - dentro * 2 + v[3];
          if (ww < 2 || hh < 2) continue;
          g.globalAlpha = alfa * (0.13 + 0.03 * t);
          const rx = x - ww / 2 + v[0], ry = y - hh / 2 + v[1], ra = Math.min(10 + sfuma * 0.3, ww / 2, hh / 2);
          g.beginPath();
          g.moveTo(rx + ra, ry); g.arcTo(rx + ww, ry, rx + ww, ry + hh, ra); g.arcTo(rx + ww, ry + hh, rx, ry + hh, ra);
          g.arcTo(rx, ry + hh, rx, ry, ra); g.arcTo(rx, ry, rx + ww, ry, ra); g.closePath();
          g.fill();
        }
        g.globalAlpha = 1;
      },
      disco(g, sole, tono, alfa, k) {
        const R = sole.r * k, d = g.createRadialGradient(sole.x, sole.y, 0, sole.x, sole.y, R * 1.35);
        d.addColorStop(0, tinta(tono, alfa)); d.addColorStop(0.62, tinta(tono, alfa * 0.92)); d.addColorStop(1, tinta(tono, 0));
        g.fillStyle = d; g.beginPath(); g.arc(sole.x, sole.y, R * 1.35, 0, GIRO); g.fill();
      },
      fondo(g, sc, m) {
        const c = sc.col, z = sc.zona;
        g.fillStyle = tinta(c.fondo); g.fillRect(0, 0, 1000, sc.A);
        this.disco(g, m.sole, c.sole, 0.95, 1);
        // La montagna è un campo: il suo bordo in alto segue il profilo, sfumato.
        const passi = 9;
        g.fillStyle = tinta(c.segno, 0.2);
        for (let k = 0; k < passi; k++) {
          g.save(); g.translate(0, (k / (passi - 1) - 0.5) * 44);
          percorsoRoccia(g, sc, false); g.fill();
          g.restore();
        }
        // Una fascia più scura in fondo, come il secondo campo dei quadri a due colori.
        const scura = mescola(c.segno, c.fondo, 0.55);
        this.campo(g, 500, (m.ombra.y0 + m.ombra.y1) / 2, 1080, m.ombra.y1 - m.ombra.y0, scura, 0.95, Array.from({ length: VELI }, () => [0, 0, 0, 0]), 1);
        // Il camino: un taglio verticale e sottile dalla cima alla base.
        g.fillStyle = tinta(c.fondo, 0.9); g.fillRect(sc.xc - 3, sc.sup(sc.xc) - 6, 6, z.y1 - sc.sup(sc.xc) + 6);
      },
      figura(g, sc, e, k, respiro, luce) {
        const tono = luce ? sc.col.luce : (e.accesa ? sc.col.luce : sc.col.accento);
        if (e.sopra) {
          const sec = mescola(tono, sc.col.segno, 0.55);
          this.campo(g, e.ex, e.ey - e.h * 0.5 - e.h * 0.3 - 10, e.w * 0.78, e.h * 0.5, sec, 0.85 * k, e.veli, respiro);
        }
        this.campo(g, e.ex, e.ey, e.w, e.h, tono, 0.95 * k, e.veli, respiro);
      },
      // Il campo si accende piano, come un velo che si posa.
      scossa(g, sc, m, i, a) {
        const e = m.ev[i];
        if (e.zitta) return;                           // il suo cerchio vuoto lo disegna "cima"
        const q = esce(a * 1.3);
        this.figura(g, sc, e, q, 0.9 + 0.1 * q, false);
      },
      // I cerchi vuoti delle scosse che non suonano stanno sopra tutti i campi.
      cima(g, sc, m, av) {
        m.ev.forEach((e, i) => {
          const a = av ? av[i] : 1;
          if (a > 0 && e.zitta) anello(g, sc, e.ex, e.ey, 14 * rimbalza(a * 3));
        });
      },
      vita(g, sc, m, av, v) {
        if (v.suona) this.disco(g, m.sole, sc.col.sole, 0.35 * (0.4 * v.battito + v.volume), 1.04 + 0.06 * v.battito);
        m.ev.forEach((e, i) => {                       // sulla sua nota il campo respira: si allarga un poco e si schiarisce
          if (e.zitta || !(v.forza[i] > 0) || (av && av[i] < 1)) return;
          const eta = v.t - v.quando[i];
          if (eta < 0 || eta > 2.2) return;
          const p = v.forza[i] * Math.exp(-eta * 1.8);
          if (p > 0.02) this.figura(g, sc, e, 0.55 * Math.min(1, p * 1.6), 1 + 0.07 * p * (1 + Math.cos(eta * 4)), true);
        });
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
