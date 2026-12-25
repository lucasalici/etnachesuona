/* L'Etna che suona · partitura
   Trasforma un periodo di scosse in un elenco di note con il loro istante.
   Qui non c'è audio: solo le scelte musicali, sempre uguali a parità di dati.
   Le scelte sono tre: lo strumento che suona le scosse, un secondo strumento che gli risponde
   (se lo vuoi) e il ritmo che ci sta sotto.
   Il tempo è uno solo per tutta la musica: 90 battiti al minuto, in stile ambient. */
(function (root) {
  'use strict';
  const Etna = (root.Etna = root.Etna || {});

  // Tutta la musica va a questo tempo: note, echi e ritmi cadono sui suoi sedicesimi.
  Etna.BPM = 90;

  Etna.SCALE = {
    minore: [0, 3, 5, 7, 10],
    maggiore: [0, 2, 4, 7, 9],
    frigia: [0, 1, 3, 5, 7, 8, 10],
    dorica: [0, 2, 3, 5, 7, 9, 10]
  };

  // voci: lo strumento per le scosse in superficie, a media profondità e profonde.
  const tre = (voce) => [voce, voce, voce];
  Etna.STRUMENTI = {
    orchestra: { nome: 'Orchestra', nota: 'Campane per le scosse vicine alla superficie, corde a media profondità, tamburo e coro per le più profonde.',
      scala: 'minore', voci: ['campana', 'corda', 'tamburo'], coroGrave: true, echi: 1, ritorni: 3 },
    campane: { nome: 'Campane', nota: 'Solo campane, con una coda lunga. Più la scossa è profonda, più la campana è grande.',
      scala: 'minore', voci: tre('campana'), echi: 0.8, ritorni: 2 },
    corde: { nome: 'Corde', nota: 'Corde pizzicate su una scala frigia, dal colore mediterraneo.',
      scala: 'frigia', voci: tre('corda'), echi: 1.2, ritorni: 3 },
    piano: { nome: 'Piano elettrico', nota: 'Un piano elettrico dal suono rotondo, anni Settanta.',
      scala: 'dorica', voci: tre('piano'), echi: 1, ritorni: 3 },
    coro: { nome: 'Coro', nota: 'Voci lente che si gonfiano e si spengono.',
      scala: 'dorica', voci: tre('coro'), echi: 0.35, ritorni: 1 },
    carillon: { nome: 'Carillon', nota: 'Un carillon in scala maggiore: il più luminoso.',
      scala: 'maggiore', voci: tre('carillon'), echi: 1.2, ritorni: 3 },
    percussioni: { nome: 'Legni e tamburi', nota: 'Solo percussioni: legni in superficie, tamburi sempre più gravi scendendo.',
      scala: 'minore', voci: ['legno', 'tamburo', 'tamburo'], echi: 0.8, ritorni: 2 },
    acido: { nome: 'Synth acido', nota: 'Un sintetizzatore con il filtro che si apre e si richiude: più la scossa è forte, più si apre.',
      scala: 'frigia', voci: tre('sintesi'), echi: 0.7, ritorni: 2 },
    velluto: { nome: 'Synth morbido', nota: 'Tappeti larghi e lenti, da colonna sonora.',
      scala: 'minore', voci: tre('velluto'), echi: 0.4, ritorni: 1 },
    ottobit: { nome: '8 bit', nota: 'Onde quadre da vecchia console, con gli arpeggi dei videogiochi, ammorbidite.',
      scala: 'minore', voci: tre('quadra'), echi: 1, ritorni: 2 }
  };

  Etna.STRUMENTI.marranzano = { nome: 'Marranzano', nota: 'Lo scacciapensieri siciliano: un bordone che vibra e cambia voce a ogni scossa.',
    scala: 'frigia', voci: tre('marranzano'), echi: 0.7, ritorni: 2 };
  Etna.STRUMENTI.friscaletto = { nome: 'Friscaletto', nota: 'Il flauto di canna siciliano, con il fiato e un leggero vibrato.',
    scala: 'dorica', voci: tre('friscaletto'), echi: 0.8, ritorni: 2 };

  // Ogni ritmo è una battuta di sedici passi: "x" è un tocco pieno, "o" uno leggero,
  // un numero è una nota del basso (il grado della scala). Vanno tutti a 90 battiti al minuto
  // e sono pensati morbidi e radi: è il suono (in suono.js) a tenerli lontani e ovattati.
  Etna.RITMI = {
    nessuno: { nome: 'Nessuno', nota: 'Solo il respiro di fondo sotto le scosse.', fondo: 1 },
    giorni: { nome: 'Battito dei giorni', nota: 'Un tocco morbido al giorno, più grave il lunedì.', fondo: 0.95, giorni: 0.7 },
    techno: { nome: 'Techno', nota: 'Cassa morbida in quattro, un soffio in levare e un basso che pulsa piano.', fondo: 0.8,
      passi: { cassa: 'x...x...x...x...', chiuso: '..o...o...o...o.', basso: '..0...0...0...3.' } },
    house: { nome: 'House', nota: 'Cassa in quattro, battimani lontani e sonagli leggeri.', fondo: 0.8,
      passi: { cassa: 'x...x...x...x...', battimani: '....o.......o...', sonaglio: 'o.o.o.o.o.o.o.o.', aperto: '..o...o...o...o.', basso: '0..0....0..3....' } },
    electro: { nome: 'Electro', nota: 'Il passo spezzato delle prime drum machine, rallentato, con una goccia che rimbalza.', fondo: 0.7,
      passi: { cassa: 'x.....x...x.....', rullante: '....o.......o...', chiuso: 'o.o.o.o.o.o.o.o.', campanaccio: '..x.......o.....', basso: '0.....0...0.3...' } },
    dub: { nome: 'Dub', nota: 'Profondo e largo: basso lungo, tocco sul bordo e note che rimbalzano a lungo.', fondo: 0.9, ecoLungo: true,
      passi: { cassa: 'x.......x.......', bordo: '....x.......x...', chiuso: '..o...o...o...o.', basso: '0.......0..3....' } },
    breakbeat: { nome: 'Breakbeat', nota: 'Batteria spezzata, lenta e ovattata.', fondo: 0.7,
      passi: { cassa: 'x......o..x.....', rullante: '....x.......x..o', chiuso: 'o.o.o.o.o.o.o.o.', basso: '0.........0...3.' } },
    ottobit: { nome: '8 bit', nota: 'La batteria e il basso di una vecchia console, al rallentatore.', fondo: 0.5,
      passi: { cassa8: 'x.......x.......', rullo8: '....o.......o...', chiuso: '..o...o...o...o.', basso8: '0.3.4.7.0.3.4.7.' } },
    // La tarantella va in terzine: dodici passi per battuta invece di sedici.
    tarantella: { nome: 'Tarantella lenta', nota: 'Tamburello in terzine, come in una tarantella presa con calma.', fondo: 0.8, terzine: true,
      passi: { cassa: 'x.....x.....', tamburello: 'xooxooxooxoo', basso: '0.....4.....' } },
    triphop: { nome: 'Trip hop', nota: 'Passo lento e pesante, rullante indietro e basso scuro.', fondo: 0.85,
      passi: { cassa: 'x......o..x.....', rullante: '....x.......x...', chiuso: 'o.o.o.o.o.o.o.oo', basso: '0.....0...3..2..' } }
  };

  const strumento = (nome) => Etna.STRUMENTI[nome] || Etna.STRUMENTI.orchestra;
  // Il secondo strumento, se c'è ed è diverso dal primo. Suona un po' più piano.
  const secondoDi = (opz) => (opz && opz.secondo && opz.secondo !== opz.strumenti && Etna.STRUMENTI[opz.secondo]) || null;
  const SECONDA = 0.75;

  Etna.voce = function (strumenti, scossa) { return strumento(strumenti).voci[scossa.banda]; };
  // Le voci che suonano una scossa: quella del primo strumento e, se è un'altra, quella del secondo.
  Etna.voci = function (opz, scossa) {
    const prima = strumento(opz.strumenti).voci[scossa.banda], S2 = secondoDi(opz), seconda = S2 ? S2.voci[scossa.banda] : prima;
    return seconda === prima ? [prima] : [prima, seconda];
  };

  const FIGURE = [[0, 2, 4, 2], [0, 1, 2, 4], [0, 4, 2, 5], [0, -1, 2, 0]];
  const LEGGERI = { chiuso: 1, sonaglio: 1, aperto: 1 };   // i tocchi del ritmo che nei giri seguenti possono mancare o aggiungersi
  const PERIODI = [5, 7, 8, 11];

  function altezze(S) {
    const scala = Etna.SCALE[S.scala], gradi = scala.length * 3;
    const hz = (g) => { g = Math.max(0, Math.min(gradi - 1, g)); return 440 * Math.pow(2, (45 + 12 * Math.floor(g / scala.length) + scala[g % scala.length] - 69) / 12); };
    // u va da 0 (in superficie) a 1 (profonda): più profonda, più grave.
    const di = (voce, u, g) => voce === 'tamburo' ? 46 + (1 - u) * 70 : voce === 'legno' ? 600 + (1 - u) * 900 : hz(g);
    return { scala, gradi, hz, di, grado: (u) => Math.round((1 - u) * (gradi - 1)) };
  }

  // Le note di un punto, suonate adesso: una per strumento. Il secondo strumento usa la scala del primo, così restano intonati.
  function insieme(opz, banda, u, forza, lato) {
    const S = strumento(opz.strumenti), S2 = secondoDi(opz), A = altezze(S), grado = A.grado(u), voce = S.voci[banda];
    const nota = (v, f, strato) => ({ t: 0, voce: v, hz: A.di(v, u, grado), forza: f, lato, scossa: -1, ruolo: 'nota', breve: false, grado, strato });
    const note = [nota(voce, forza, 1)];
    if (S2 && S2.voci[banda] !== voce) note.push(nota(S2.voci[banda], forza * SECONDA, 2));
    return note;
  }

  // Le note di un tocco sulla stampa: stessa regola delle scosse, l'altezza dipende da dove tocchi.
  // u va da 0 (in alto, in superficie) a 1 (in basso, in profondità).
  Etna.noteLibere = function (opz, u, lato, forza) { return insieme(opz, u < 0.316 ? 0 : u < 0.577 ? 1 : 2, u, forza || 0.7, lato || 0); };
  // Le note di una scossa, da sole: le stesse che ha nel brano.
  Etna.noteScossa = function (opz, scossa) { return insieme(opz, scossa.banda, scossa.u, scossa.forza, scossa.lato); };
  // Con un solo strumento.
  Etna.notaLibera = function (strumenti, u, lato, forza) { return Etna.noteLibere({ strumenti }, u, lato, forza)[0]; };
  Etna.notaScossa = function (strumenti, scossa) { return Etna.noteScossa({ strumenti }, scossa)[0]; };

  // Il tempo del brano: sempre 90 battiti al minuto, quindi un sedicesimo ogni sesto di secondo.
  // Il battito dei giorni resta legato al calendario: un tocco al giorno; se i giorni corrono troppo, uno alla settimana o al mese.
  Etna.tempo = function (dati, opz) {
    const secondiAlGiorno = opz.durata / dati.giorni, unita = secondiAlGiorno >= 0.45 ? 1 : secondiAlGiorno * 7 >= 0.45 ? 7 : 30;
    const battuta = 60 / Etna.BPM;
    return { secondiAlGiorno, unita, battito: secondiAlGiorno * unita, battuta, sedicesimo: battuta / 4, bpm: Etna.BPM };
  };

  Etna.componi = function (dati, opz) {
    const S = strumento(opz.strumenti), S2 = secondoDi(opz), R = Etna.RITMI[opz.ritmo] || Etna.RITMI.nessuno;
    const D = opz.durata, seme = Math.abs(opz.seme | 0), A = altezze(S), note = [];
    // Il giro: 0 è il brano com'è, dal 1 in poi cambia un poco, sempre allo stesso modo per lo stesso giro.
    // Le note delle scosse non si toccano mai (altezza, istante e volume sono i dati): cambia ciò che sta intorno.
    const giro = Math.max(0, opz.variazione | 0);
    const dado = (a, b) => { const x = Math.sin((a + 1) * 12.9898 + (b + 1) * 78.233 + seme * 3.17 + giro * 41.13) * 43758.5453; return x - Math.floor(x); };

    // Ogni nota si sposta sul sedicesimo più vicino: al massimo un dodicesimo di secondo.
    const { unita, battito, battuta, sedicesimo, bpm } = Etna.tempo(dati, opz);
    // Un giro dura battute intere, così il ritmo che riparte non inciampa: 32 secondi per i 30, 61,3 per il minuto, 120 per i 2 minuti.
    const lunghezza = Math.ceil(D / sedicesimo / 16 - 1e-9) * 16 * sedicesimo;
    const fineNote = (opz.ripeti ? lunghezza : D) + 1.5;
    const aggancia = (t) => Math.round(t / sedicesimo) * sedicesimo;
    const passoEco = sedicesimo * 3;   // gli echi tornano ogni mezzo secondo
    const baseRitorno = Math.min(3, Math.max(1, battito));

    // Dopo una scossa forte la musica tace per un po'.
    const silenzi = dati.scosse.filter((s) => s.zitta).map((s) => [s.p * D - 0.4, s.p * D + Math.min(6, Math.max(2.5, battito * 2))]);
    const zitto = (t) => silenzi.some((w) => t >= w[0] && t <= w[1]);

    // Con tante scosse il brano si asciuga da solo: meno echi, niente ritorni, note più corte.
    const vive = dati.scosse.filter((s) => !s.zitta).length;
    const echi = S.echi * (vive > 150 ? 0 : vive > 60 ? 0.5 : 1) * (R.ecoLungo ? 1.6 : 1), ritorni = vive > 40 ? 0 : S.ritorni, breve = vive > 80;
    const smorza = R.ecoLungo ? 0.76 : 0.68, figura = FIGURE[(seme + giro) % 4];

    // "strato" dice chi suona: 1 il primo strumento (e il ritmo), 2 il secondo.
    const metti = (t, voce, altezza, forza, s, i, ruolo, strato, lato, libera) => {
      if (!libera) t = aggancia(t);
      if (t > fineNote || forza < 0.03 || zitto(t)) return;
      note.push({ t, voce, hz: altezza, forza, lato: lato !== undefined ? lato : s ? s.lato : 0, scossa: i, ruolo, breve, strato: strato || 1 });
    };

    dati.scosse.forEach((s, i) => {
      const t = s.p * D;
      if (s.zitta) { note.push({ t, voce: 'silenzio', hz: 0, forza: 0, lato: 0, scossa: i, ruolo: 'silenzio', breve, strato: 1 }); return; }
      const voce = S.voci[s.banda], grado = A.grado(s.u), voce2 = S2 && S2.voci[s.banda] !== voce ? S2.voci[s.banda] : null;
      metti(t, voce, A.di(voce, s.u, grado), s.forza, s, i, 'nota');
      // Il secondo strumento suona la stessa nota insieme al primo, un po' più piano.
      if (voce2) metti(t, voce2, A.di(voce2, s.u, grado), s.forza * SECONDA, s, i, 'nota', 2);
      if (S.coroGrave && s.banda === 2 && voce2 !== 'coro') metti(t, 'coro', A.hz(grado), s.forza * 0.8, s, i, 'nota');
      // Negli echi i due strumenti si alternano: risponde per primo il secondo.
      // Dal secondo giro gli echi cambiano numero, forza e lato; il giro 0 resta identico.
      const quantiEchi = Math.round(s.forza * 5 * echi * (giro ? 0.75 + 0.5 * dado(i, 1) : 1));
      for (let k = 1; k <= quantiEchi; k++) {
        const sua = voce2 && k % 2 === 1, v = sua ? voce2 : voce;
        const volume = giro ? 0.85 + 0.3 * dado(i * 7 + k, 2) : 1, lato = giro ? Math.max(-0.8, Math.min(0.8, s.lato + (dado(i * 5 + k, 3) - 0.5) * 0.7)) : undefined;
        metti(t + k * passoEco, v, A.di(v, s.u, grado + figura[k % 4]), s.forza * Math.pow(smorza, k) * volume, s, i, 'eco', sua ? 2 : 1, lato);
      }
      const periodo = baseRitorno * PERIODI[(i + seme + giro) % 4];
      for (let r = 1; r <= ritorni; r++) {
        if (t + r * periodo > (opz.ripeti ? lunghezza : D) - 0.5) break;
        metti(t + r * periodo, voce, A.di(voce, s.u, grado + (r % 2 ? 0 : figura[1])), s.forza * Math.pow(0.5, r), s, i, 'ritorno');
      }
      if (R.passi && s.forza > 0.65) metti(t, 'piattone', 5000, s.forza * 0.7, s, i, 'ritmo');   // un soffio lungo sulle scosse più forti
    });

    if (R.giorni) {
      const G = Etna.GIORNO, primo = Math.ceil(dati.t0 / (G * unita)) * G * unita;
      for (let g = primo; g < dati.t1; g += G * unita) {
        const lunedi = unita === 1 && new Date(g).getUTCDay() === 1;
        metti((g - dati.t0) / (dati.t1 - dati.t0) * D, 'battito', lunedi ? 110 : 220, R.giorni * (lunedi ? 1 : 0.6), null, -1, 'ritmo');
      }
    }

    if (R.passi) {
      const voci = Object.keys(R.passi);
      const quanti = R.terzine ? 12 : 16, passo = battuta * 4 / quanti;
      for (let k = 0; k * passo < (opz.ripeti ? lunghezza : D) - 1e-9; k++) {
        for (const voce of voci) {
          let segno = R.passi[voce][k % quanti];
          // Dal secondo giro i tocchi leggeri del ritmo cambiano un poco: qualcuno manca, qualcuno si aggiunge in levare.
          if (giro && segno === 'o' && dado(k, 11 + voce.length) < 0.2) continue;
          if (giro && segno === '.' && LEGGERI[voce] && k % 2 === 1 && dado(k, 21 + voce.length) < 0.07) segno = 'o';
          if (segno === '.') continue;
          if (voce === 'basso' || voce === 'basso8') {
            const g = +segno;   // il basso segue la scala dello strumento, due ottave sotto
            metti(k * passo, voce, 55 * Math.pow(2, (12 * Math.floor(g / A.scala.length) + A.scala[g % A.scala.length]) / 12), 0.6, null, -1, 'ritmo', 1, undefined, R.terzine);
          } else metti(k * passo, voce, 5000, segno === 'x' ? 0.9 : 0.45, null, -1, 'ritmo', 1, undefined, R.terzine);
        }
      }
    }

    note.sort((a, b) => a.t - b.t);
    // "fine" lascia dieci secondi alla coda: riverbero ed echi si spengono piano.
    return { note, durata: D, fine: D + 10, lunghezza, variazione: giro, ripeti: !!opz.ripeti, battito, unita, passoEco, silenzi, fondo: R.fondo, battuta, sedicesimo, bpm };
  };
})(typeof window !== 'undefined' ? window : globalThis);
