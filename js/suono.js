/* L'Etna che suona · suono
   Gli strumenti sono costruiti nel browser con la Web Audio API:
   nessun file audio, nessun campione. Ogni voce riceve una nota della partitura.
   Lo stile è ambient: note che entrano piano, una stanza grande, echi a tempo, ritmi lontani e ovattati. */
(function (root) {
  'use strict';
  const Etna = (root.Etna = root.Etna || {});
  // Tutta la musica va a 90 battiti al minuto: un sedicesimo dura un sesto di secondo.
  const SEDICESIMO = 60 / (Etna.BPM || 90) / 4;

  // Numeri casuali ripetibili: stesso seme, stessa sequenza.
  function casuale(seme) {
    let a = seme >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const memoria = new Map();
  const tieni = (chiave, crea) => { if (!memoria.has(chiave)) memoria.set(chiave, crea()); return memoria.get(chiave); };

  function rumore(ctx) {
    return tieni('rumore:' + ctx.sampleRate, () => {
      const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = casuale(7);
      for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
      return b;
    });
  }

  // La "stanza": sette secondi di rumore che si spegne e si scurisce, usati come riverbero. È una stanza grande.
  function stanza(ctx) {
    return tieni('stanza:' + ctx.sampleRate, () => {
      const sr = ctx.sampleRate, n = Math.floor(sr * (Etna.LEGGERO ? 1.8 : 7)), prima = Math.floor(sr * 0.03), b = ctx.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c), r = casuale(101 + c);
        let basso = 0;
        for (let i = prima; i < n; i++) {
          const x = (i - prima) / (n - prima);
          basso += (0.42 * Math.pow(1 - x, 1.5) + 0.03) * ((r() * 2 - 1) - basso);
          d[i] = basso * Math.pow(1 - x, 3.2);
        }
      }
      return b;
    });
  }

  function daLato(ctx, dove, lato) {
    if (!lato || !ctx.createStereoPanner) return dove;
    const p = ctx.createStereoPanner();
    p.pan.value = lato; p.connect(dove);
    return p;
  }

  // Il banco: dove arrivano tutte le voci prima di uscire.
  // "ingresso" è per gli strumenti: passa dalla stanza e da due echi a tempo, uno a sinistra ogni tre sedicesimi
  // e uno a destra ogni battito, che si rimandano il suono l'un l'altro.
  // "asciutto" è per casse, bassi e piatti: restano nitidi, con un po' di stanza perché suonino lontani.
  // Ognuno ha il suo limitatore, così la cassa non abbassa le note delle scosse. In fondo un filtro toglie
  // un po' di acuti e un muro evita la distorsione. Un "occhio" misura il suono per le animazioni.
  Etna.creaBanco = function (ctx) {
    const ingresso = ctx.createGain(), asciutto = ctx.createGain(), riverbero = ctx.createConvolver(), umido = ctx.createGain(), ritorni = ctx.createGain(),
      limite = ctx.createDynamicsCompressor(), limiteRitmo = ctx.createDynamicsCompressor(), tono = ctx.createBiquadFilter(), muro = ctx.createDynamicsCompressor(), uscita = ctx.createGain();
    const mandata = ctx.createGain(), ecoS = ctx.createDelay(2), ecoD = ctx.createDelay(2), scuroS = ctx.createBiquadFilter(), scuroD = ctx.createBiquadFilter(),
      rimandoS = ctx.createGain(), rimandoD = ctx.createGain(), echi = ctx.createGain(), echiInStanza = ctx.createGain(), stanzaRitmo = ctx.createGain();
    riverbero.buffer = stanza(ctx);
    umido.gain.value = 0.6;
    mandata.gain.value = 0.26; ecoS.delayTime.value = SEDICESIMO * 3; ecoD.delayTime.value = SEDICESIMO * 4;
    scuroS.type = scuroD.type = 'lowpass'; scuroS.frequency.value = 2400; scuroD.frequency.value = 1800;
    rimandoS.gain.value = rimandoD.gain.value = 0.42; echi.gain.value = 0.85; echiInStanza.gain.value = 0.4; stanzaRitmo.gain.value = 0.3;
    limite.threshold.value = -16; limite.knee.value = 12; limite.ratio.value = 4; limite.attack.value = 0.008; limite.release.value = 0.4;
    limiteRitmo.threshold.value = -14; limiteRitmo.knee.value = 10; limiteRitmo.ratio.value = 3; limiteRitmo.attack.value = 0.006; limiteRitmo.release.value = 0.2;
    tono.type = 'highshelf'; tono.frequency.value = 5200; tono.gain.value = -3.5;
    muro.threshold.value = -2.5; muro.knee.value = 2; muro.ratio.value = 20; muro.attack.value = 0.002; muro.release.value = 0.15;
    // gli strumenti: diretti, nella stanza e negli echi
    ingresso.connect(limite); ingresso.connect(riverbero); ingresso.connect(mandata);
    mandata.connect(ecoS); mandata.connect(ecoD);
    ecoS.connect(scuroS); scuroS.connect(rimandoS); rimandoS.connect(ecoD);
    ecoD.connect(scuroD); scuroD.connect(rimandoD); rimandoD.connect(ecoS);
    scuroS.connect(daLato(ctx, echi, -0.6)); scuroD.connect(daLato(ctx, echi, 0.6));
    echi.connect(ritorni); echi.connect(echiInStanza); echiInStanza.connect(riverbero);
    riverbero.connect(umido); umido.connect(ritorni); ritorni.connect(limite);
    // il ritmo
    asciutto.connect(limiteRitmo); asciutto.connect(stanzaRitmo); stanzaRitmo.connect(riverbero);
    limite.connect(tono); limiteRitmo.connect(tono); tono.connect(muro);
    muro.connect(uscita); uscita.connect(ctx.destination);
    uscita.gain.value = 0.85;
    let occhio = null, frequenze = null, onda = null;
    if (ctx.createAnalyser && !(root.OfflineAudioContext && ctx instanceof root.OfflineAudioContext)) {
      occhio = ctx.createAnalyser(); occhio.fftSize = 512; occhio.smoothingTimeConstant = 0.6;
      muro.connect(occhio);
      frequenze = new Uint8Array(occhio.frequencyBinCount); onda = new Uint8Array(occhio.fftSize);
    }
    return {
      ingresso, asciutto, ritorni,
      // Quanto suona adesso: volume e bassi tra 0 e 1, più la forma dell'onda.
      misura() {
        if (!occhio) return { volume: 0, bassi: 0, onda: null };
        occhio.getByteFrequencyData(frequenze); occhio.getByteTimeDomainData(onda);
        let tutto = 0;
        for (let i = 0; i < frequenze.length; i++) tutto += frequenze[i];
        return { volume: Math.min(1, tutto / frequenze.length / 55), bassi: Math.min(1, (frequenze[0] + frequenze[1] + frequenze[2]) / 3 / 220), onda };
      },
      chiudi() {
        try {
          uscita.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
          setTimeout(() => { try { uscita.disconnect(); } catch (e) { /* già chiuso */ } }, 400);
        } catch (e) { /* già chiuso */ }
      }
    };
  };

  // Nelle finestre di silenzio tacciono anche le code: riverbero ed echi scendono a zero e poi tornano piano.
  // "inizio" è l'istante in cui comincia il brano, "da" il punto da cui parte (0 se dall'inizio).
  function taci(ctx, banco, inizio, brano, da) {
    const g = banco.ritorni.gain, ora = inizio + (da || 0);
    for (const w of brano.silenzi) {
      const giu = inizio + w[0] - 0.2, zero = inizio + w[0] + 0.6, su = inizio + w[1], pieno = inizio + w[1] + 1.2;
      if (pieno <= ora) continue;
      if (giu > ora) { g.setValueAtTime(1, giu); g.linearRampToValueAtTime(0, zero); }
      else g.setValueAtTime(0, Math.max(0, ora));
      g.setValueAtTime(0, Math.max(su, ora + 0.01)); g.linearRampToValueAtTime(1, Math.max(pieno, ora + 0.3));
    }
  }

  // Una busta: il volume sale e poi scende piano.
  function busta(ctx, dove, t, picco, sale, scende) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(Math.max(picco, 0.0002), t + sale);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sale + scende);
    g.connect(dove);
    return g;
  }

  function onda(ctx, dove, tipo, hz, t, fine) {
    const o = ctx.createOscillator();
    o.type = tipo; o.frequency.value = hz; o.connect(dove); o.start(t); o.stop(fine);
    return o;
  }

  // Un soffio di rumore passato in un filtro: la base di piatti, rullanti e battimani.
  function soffio(ctx, dove, t, tipo, hz, q, picco, sale, scende, da) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = rumore(ctx); f.type = tipo; f.frequency.value = hz; f.Q.value = q;
    s.connect(f); f.connect(busta(ctx, dove, t, picco, sale, scende));
    s.start(t, da || 0); s.stop(t + sale + scende + 0.05);
  }

  // Rapporti, volumi e durate dei suoni parziali di una campana.
  const CAMPANA = [[0.56, 1, 1], [0.92, 1, 0.65], [1.19, 2.67, 0.325], [1.7, 1.67, 0.35], [2, 1.46, 0.25], [2.74, 1.33, 0.2],
    [3, 1.33, 0.15], [0.563, 0.67, 0.9], [0.923, 1.8, 0.55], [3.76, 1, 0.1], [4.07, 1.33, 0.075]];

  const VOCI = {
    /* ----- gli strumenti delle scosse ----- */
    campana(ctx, dove, t, n) {
      const lunga = (3.4 + n.forza * 4.2) * (n.breve ? 0.55 : 1), parziali = n.breve || Etna.LEGGERO ? 6 : CAMPANA.length;
      for (let i = 0; i < parziali; i++) {
        const hz = n.hz * CAMPANA[i][0], dura = Math.max(0.3, lunga * CAMPANA[i][2]);
        if (hz > 8000) continue;
        onda(ctx, busta(ctx, dove, t, n.forza * CAMPANA[i][1] * 0.058, 0.008, dura), 'sine', hz, t, t + dura + 0.1);
      }
    },

    // Corda pizzicata: un giro di rumore che si ripete e si addolcisce a ogni passaggio.
    corda(ctx, dove, t, n) {
      const sr = ctx.sampleRate, N = Math.max(8, Math.round(sr / n.hz - 0.5));
      const buffer = tieni('corda:' + sr + ':' + N, () => {
        const lunghezza = Math.floor(sr * 4), b = ctx.createBuffer(1, lunghezza, sr), d = b.getChannelData(0), r = casuale(N * 7919);
        let p = 0, media = 0, massimo = 0;
        for (let i = 0; i < N; i++) { p = 0.55 * (r() * 2 - 1) + 0.45 * p; d[i] = p; media += p / N; }
        for (let i = 0; i < N; i++) { d[i] -= media; massimo = Math.max(massimo, Math.abs(d[i])); }
        for (let i = 0; i < N; i++) d[i] /= massimo || 1;
        for (let i = N; i < lunghezza; i++) d[i] = 0.4985 * (d[i - N] + d[i - N - (i > N ? 1 : 0)]);
        const sfuma = Math.floor(sr * 0.4);
        for (let i = 0; i < sfuma; i++) d[lunghezza - 1 - i] *= i / sfuma;
        return b;
      });
      const sorgente = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), g = ctx.createGain();
      sorgente.buffer = buffer; sorgente.playbackRate.value = n.hz * (N + 0.5) / sr;
      filtro.type = 'lowpass'; filtro.frequency.value = 800 + 3400 * n.forza; filtro.Q.value = 0.3;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n.forza * 0.5, t + 0.006);   // la corda entra senza scatto
      if (n.breve) g.gain.setTargetAtTime(0, t + 0.5, 0.35);
      sorgente.connect(filtro); filtro.connect(g); g.connect(dove);
      sorgente.start(t); sorgente.stop(t + (n.breve ? 2 : 4));
    },

    tamburo(ctx, dove, t, n) {
      const coda = (0.6 + n.forza * 1.8) * (n.breve ? 0.6 : 1);
      const o = onda(ctx, busta(ctx, dove, t, n.forza * 0.56, 0.01, coda), 'triangle', n.hz, t, t + coda + 0.2);
      o.frequency.setValueAtTime(n.hz * 1.9, t);
      o.frequency.exponentialRampToValueAtTime(n.hz, t + 0.14);
      // Due suoni più alti e corti, perché il tamburo si senta anche dagli altoparlanti piccoli.
      onda(ctx, busta(ctx, dove, t, n.forza * 0.2, 0.006, 0.3), 'sine', n.hz * 2, t, t + 0.42);
      onda(ctx, busta(ctx, dove, t, n.forza * 0.1, 0.005, 0.1), 'sine', n.hz * 3.3, t, t + 0.2);
      soffio(ctx, dove, t, 'lowpass', 700, 0.7, n.forza * 0.2, 0.006, 0.16, (n.hz * 0.013) % 1.5);   // la pelle, appena sfiorata
      // Il rombo: rumore grave che sale e scende, solo sulla nota principale.
      if (n.ruolo === 'nota' && !n.breve) soffio(ctx, dove, t, 'lowpass', 130, 1.5, n.forza * 0.8, 0.6, 2.4 + n.forza * 3, 0.3);
    },

    legno(ctx, dove, t, n) {
      for (const [rapporto, volume, dura] of [[1, 1, 0.09], [2.42, 0.4, 0.05]]) {
        onda(ctx, busta(ctx, dove, t, n.forza * 0.4 * volume, 0.004, dura), 'sine', n.hz * rapporto, t, t + dura + 0.05);
      }
    },

    carillon(ctx, dove, t, n) {
      const corta = n.breve ? 0.6 : 1;
      for (const [rapporto, volume, dura] of [[1, 1, 1.9], [4, 0.24, 0.35], [6.27, 0.07, 0.12]]) {
        onda(ctx, busta(ctx, dove, t, n.forza * 0.42 * volume, 0.005, dura * corta), 'sine', n.hz * 2 * rapporto, t, t + dura * corta + 0.1);
      }
    },

    // Coro: tre onde ruvide appena scordate, ammorbidite da un filtro che si apre e si richiude.
    coro(ctx, dove, t, n) {
      const sale = n.breve ? 0.5 : 1.1, tiene = (0.7 + n.forza * 1.7) * (n.breve ? 0.4 : 1), scende = n.breve ? 1.4 : 2.8, fine = t + sale + tiene + scende;
      const filtro = ctx.createBiquadFilter(), vocale = ctx.createBiquadFilter(), g = ctx.createGain();
      filtro.type = 'lowpass'; filtro.Q.value = 0.8;
      filtro.frequency.setValueAtTime(350, t);
      filtro.frequency.linearRampToValueAtTime(700 + 800 * n.forza, t + sale);
      filtro.frequency.linearRampToValueAtTime(380, fine);
      vocale.type = 'peaking'; vocale.frequency.value = 780; vocale.Q.value = 2.2; vocale.gain.value = 7;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(n.forza * 0.08, t + sale);
      g.gain.setValueAtTime(n.forza * 0.08, t + sale + tiene);
      g.gain.linearRampToValueAtTime(0, fine);
      filtro.connect(vocale); vocale.connect(g); g.connect(dove);
      for (const scarto of [-9, 0, 8]) onda(ctx, filtro, 'sawtooth', n.hz, t, fine + 0.1).detune.value = scarto;
    },

    // Piano elettrico: un'onda che ne fa vibrare un'altra, sempre meno man mano che la nota si spegne.
    piano(ctx, dove, t, n) {
      const dura = (1.5 + n.forza * 1.8) * (n.breve ? 0.5 : 1), portante = ctx.createOscillator(), modulante = ctx.createOscillator(), quanto = ctx.createGain();
      portante.frequency.value = n.hz; modulante.frequency.value = n.hz;
      quanto.gain.setValueAtTime(n.hz * (0.4 + 1.1 * n.forza), t);
      quanto.gain.exponentialRampToValueAtTime(n.hz * 0.05, t + dura * 0.6);
      modulante.connect(quanto); quanto.connect(portante.frequency);
      portante.connect(busta(ctx, dove, t, n.forza * 0.4, 0.008, dura));
      portante.start(t); modulante.start(t); portante.stop(t + dura + 0.1); modulante.stop(t + dura + 0.1);
      onda(ctx, busta(ctx, dove, t, n.forza * 0.035, 0.004, 0.3), 'sine', n.hz * 7, t, t + 0.4);   // il tintinnio in alto
    },

    // Synth acido, ma piano: due onde ruvide e un filtro che si apre con calma e si richiude.
    sintesi(ctx, dove, t, n) {
      const filtro = ctx.createBiquadFilter(), dura = n.breve ? 0.35 : 0.5 + n.forza * 0.8;
      filtro.type = 'lowpass'; filtro.Q.value = 4.5;
      filtro.frequency.setValueAtTime(260, t);
      filtro.frequency.linearRampToValueAtTime(420 + 2400 * n.forza, t + 0.05);
      filtro.frequency.exponentialRampToValueAtTime(240, t + dura);
      filtro.connect(busta(ctx, dove, t, n.forza * 0.26, 0.025, dura + 0.15));
      onda(ctx, filtro, 'sawtooth', n.hz / 2, t, t + dura + 0.3);
      onda(ctx, filtro, 'square', n.hz / 2, t, t + dura + 0.3).detune.value = 7;
    },

    // Synth morbido: quattro onde scordate che entrano e escono piano.
    velluto(ctx, dove, t, n) {
      const sale = n.breve ? 0.6 : 1.4, tiene = (0.9 + n.forza * 2.1) * (n.breve ? 0.4 : 1), scende = n.breve ? 1.6 : 3.4, fine = t + sale + tiene + scende;
      const filtro = ctx.createBiquadFilter(), g = ctx.createGain();
      filtro.type = 'lowpass'; filtro.Q.value = 1.2;
      filtro.frequency.setValueAtTime(420, t);
      filtro.frequency.linearRampToValueAtTime(850 + 1100 * n.forza, t + sale + tiene * 0.5);
      filtro.frequency.linearRampToValueAtTime(420, fine);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(n.forza * 0.065, t + sale);
      g.gain.setValueAtTime(n.forza * 0.065, t + sale + tiene);
      g.gain.linearRampToValueAtTime(0, fine);
      filtro.connect(g); g.connect(dove);
      for (const scarto of [-12, -5, 6, 11]) onda(ctx, filtro, 'sawtooth', n.hz / (scarto < 0 ? 1 : 2), t, fine + 0.1).detune.value = scarto;
    },

    // 8 bit: un'onda quadra che sale e scende tra la nota, la sua quinta e l'ottava, un passo ogni trentaduesimo.
    // Un filtro le toglie gli spigoli.
    quadra(ctx, dove, t, n) {
      const passo = SEDICESIMO / 2, dura = n.breve ? passo * 4 : passo * Math.round(6 + n.forza * 6), o = ctx.createOscillator(), filtro = ctx.createBiquadFilter(), salti = [1, 1.4983, 2, 1.4983];
      o.type = 'square'; filtro.type = 'lowpass'; filtro.frequency.value = 2400; filtro.Q.value = 0.5;
      for (let k = 0; k * passo < dura; k++) o.frequency.setValueAtTime(n.hz * salti[k % 4], t + k * passo);
      o.connect(filtro); filtro.connect(busta(ctx, dove, t, n.forza * 0.22, 0.008, dura));
      o.start(t); o.stop(t + dura + 0.05);
    },

    // Marranzano: un bordone fermo sul La, e la nota si sente come un armonico che il filtro mette in risalto.
    marranzano(ctx, dove, t, n) {
      const dura = (1 + n.forza * 1.4) * (n.breve ? 0.5 : 1), fondo = 110, scelto = Math.min(4000, fondo * Math.max(3, Math.round(n.hz * 3 / fondo)));
      const o = ctx.createOscillator(), filtro = ctx.createBiquadFilter(), g = busta(ctx, dove, t, n.forza * 1.7, 0.006, dura);
      o.type = 'sawtooth'; o.frequency.value = fondo;
      filtro.type = 'bandpass'; filtro.Q.value = 11;
      filtro.frequency.setValueAtTime(scelto * 1.8, t);
      for (let k = 0; k < 4; k++) {   // il "boing": la bocca apre e chiude a tempo
        filtro.frequency.exponentialRampToValueAtTime(scelto, t + k * SEDICESIMO + 0.09);
        filtro.frequency.exponentialRampToValueAtTime(scelto * 1.35, t + (k + 1) * SEDICESIMO);
      }
      o.connect(filtro); filtro.connect(g);
      o.start(t); o.stop(t + dura + 0.1);
      onda(ctx, busta(ctx, dove, t, n.forza * 0.07, 0.006, dura * 0.7), 'triangle', fondo * 2, t, t + dura);
    },

    // Friscaletto: una nota chiara di canna, con il fiato all'attacco e un vibrato che arriva piano.
    friscaletto(ctx, dove, t, n) {
      const sale = 0.09, dura = (0.9 + n.forza * 1.3) * (n.breve ? 0.5 : 1), hz = n.hz * 2, fine = t + sale + dura + 0.1;
      const vib = ctx.createOscillator(), quanto = ctx.createGain();
      vib.frequency.value = 5.5; quanto.gain.setValueAtTime(0, t); quanto.gain.linearRampToValueAtTime(hz * 0.012, t + 0.5);
      vib.connect(quanto); vib.start(t); vib.stop(fine);
      for (const [rapporto, volume, tipo] of [[1, 0.26, 'sine'], [1, 0.07, 'triangle'], [3, 0.018, 'sine']]) {
        const o = onda(ctx, busta(ctx, dove, t, n.forza * volume, sale, dura), tipo, hz * rapporto, t, fine);
        quanto.connect(o.frequency);
      }
      soffio(ctx, dove, t, 'bandpass', Math.min(7000, hz * 2), 2.5, n.forza * 0.09, 0.02, 0.22, 0.6);
    },

    /* ----- i ritmi: morbidi, radi, lontani ----- */
    tamburello(ctx, dove, t, n) {
      soffio(ctx, dove, t, 'bandpass', 7200, 2, n.forza * 0.2, 0.004, 0.09, 0.2);   // i sonagli
      if (n.forza > 0.6) onda(ctx, busta(ctx, dove, t, n.forza * 0.14, 0.004, 0.12), 'triangle', 190, t, t + 0.18);   // la pelle
    },

    battito(ctx, dove, t, n) {
      onda(ctx, busta(ctx, dove, t, n.forza * 0.16, 0.01, 0.4), 'sine', n.hz, t, t + 0.5);
    },

    // La cassa è un tonfo morbido, senza scatto iniziale.
    cassa(ctx, dove, t, n) {
      const o = onda(ctx, busta(ctx, dove, t, n.forza * 0.4, 0.008, 0.42), 'sine', 46, t, t + 0.55);
      o.frequency.setValueAtTime(105, t);
      o.frequency.exponentialRampToValueAtTime(46, t + 0.13);
      // Per gli altoparlanti piccoli, che i bassi non li rendono: una nota più alta e breve e un tocco appena accennato.
      const su = onda(ctx, busta(ctx, dove, t, n.forza * 0.2, 0.006, 0.09), 'triangle', 120, t, t + 0.15);
      su.frequency.setValueAtTime(300, t);
      su.frequency.exponentialRampToValueAtTime(120, t + 0.06);
      soffio(ctx, dove, t, 'bandpass', 900, 0.7, n.forza * 0.07, 0.004, 0.03, 0.1);
    },

    battimani(ctx, dove, t, n) {
      soffio(ctx, dove, t, 'bandpass', 1100, 0.7, n.forza * 0.38, 0.012, 0.2, 0.9);
      soffio(ctx, dove, t + 0.018, 'bandpass', 1500, 0.9, n.forza * 0.16, 0.008, 0.08, 0.3);
    },

    rullante(ctx, dove, t, n) {
      soffio(ctx, dove, t, 'bandpass', 2200, 0.6, n.forza * 0.2, 0.006, 0.18, 0.4);
      const o = onda(ctx, busta(ctx, dove, t, n.forza * 0.18, 0.005, 0.12), 'triangle', 150, t, t + 0.18);
      o.frequency.setValueAtTime(185, t);
      o.frequency.exponentialRampToValueAtTime(150, t + 0.07);
    },

    chiuso(ctx, dove, t, n) { soffio(ctx, dove, t, 'bandpass', 6500, 1.1, n.forza * 0.2, 0.004, 0.06, 0.7); },
    aperto(ctx, dove, t, n) { soffio(ctx, dove, t, 'bandpass', 5500, 0.9, n.forza * 0.14, 0.02, 0.32, 1.1); },
    sonaglio(ctx, dove, t, n) { soffio(ctx, dove, t, 'bandpass', 4600, 1.5, n.forza * 0.13, 0.018, 0.07, 0.5); },
    // Sulle scosse più forti: un soffio lungo che sale piano e si spegne.
    piattone(ctx, dove, t, n) { soffio(ctx, dove, t, 'bandpass', 3800, 0.5, n.forza * 0.11, 0.35, 2.2, 0.15); },

    bordo(ctx, dove, t, n) {
      onda(ctx, busta(ctx, dove, t, n.forza * 0.2, 0.003, 0.05), 'sine', 1100, t, t + 0.09);
      soffio(ctx, dove, t, 'bandpass', 2000, 1, n.forza * 0.08, 0.003, 0.03, 0.6);
    },

    // Una goccia: una nota chiara che scende appena e rimbalza negli echi.
    campanaccio(ctx, dove, t, n) {
      const o = onda(ctx, busta(ctx, dove, t, n.forza * 0.16, 0.004, 0.22), 'sine', 880, t, t + 0.3);
      o.frequency.setValueAtTime(990, t);
      o.frequency.exponentialRampToValueAtTime(880, t + 0.06);
    },

    // Il basso è rotondo: un'onda pura con poca ruvidezza sopra, che entra piano e dura quasi due sedicesimi.
    basso(ctx, dove, t, n) {
      const filtro = ctx.createBiquadFilter(), dura = SEDICESIMO * 1.8;
      filtro.type = 'lowpass'; filtro.Q.value = 1;
      filtro.frequency.setValueAtTime(700, t);
      filtro.frequency.exponentialRampToValueAtTime(260, t + dura);
      filtro.connect(busta(ctx, dove, t, n.forza * 0.28, 0.02, dura));
      onda(ctx, filtro, 'sine', n.hz, t, t + dura + 0.1);
      const sopra = ctx.createGain(); sopra.gain.value = 0.3; sopra.connect(filtro);
      onda(ctx, sopra, 'sawtooth', n.hz * 2, t, t + dura + 0.1);   // un'ottava sopra e un po' ruvida, per gli altoparlanti piccoli
    },

    basso8(ctx, dove, t, n) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass'; filtro.frequency.value = 900; filtro.Q.value = 0.5;
      filtro.connect(busta(ctx, dove, t, n.forza * 0.18, 0.006, 0.2));
      onda(ctx, filtro, 'square', n.hz * 2, t, t + 0.26);
    },

    cassa8(ctx, dove, t, n) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = 'lowpass'; filtro.frequency.value = 700; filtro.Q.value = 0.5;
      filtro.connect(busta(ctx, dove, t, n.forza * 0.3, 0.005, 0.16));
      const o = onda(ctx, filtro, 'square', 55, t, t + 0.22);
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.09);
    },

    rullo8(ctx, dove, t, n) { soffio(ctx, dove, t, 'lowpass', 3200, 0.5, n.forza * 0.14, 0.004, 0.12, 1.3); }
  };

  // Queste voci non passano dagli echi: vanno all'ingresso asciutto, che ha solo un po' di stanza.
  const ASCIUTTE = { tamburello: 1, cassa: 1, basso: 1, cassa8: 1, basso8: 1, chiuso: 1, sonaglio: 1, rullo8: 1 };

  Etna.suonaNota = function (ctx, banco, n, t) {
    const voce = VOCI[n.voce];
    if (!voce || n.forza <= 0) return;
    voce(ctx, daLato(ctx, ASCIUTTE[n.voce] ? banco.asciutto : banco.ingresso, n.lato), Math.max(t, ctx.currentTime), n);
  };

  // Il fondo: una nota grave che respira, un soffio di rumore e, più in alto, quattro note sottili che vanno e vengono.
  // Tace nelle finestre di silenzio. "t" è l'istante in cui comincia a suonare, "da" il punto del brano da cui parte.
  Etna.avviaFondo = function (ctx, dove, t, brano, da) {
    da = da || 0;
    // Quando il brano si ripete il respiro di fondo passa dall'uno all'altro giro con una dissolvenza di cinque secondi.
    const coda = brano.ripeti ? 5 : 8, tutta = (brano.ripeti ? brano.lunghezza : brano.durata) + coda, durata = tutta - da;
    if (!brano.fondo || durata < 0.5) return;
    const g0 = (brano.variazione | 0) % 4, taglio = [340, 300, 385, 325][g0], lentoHz = [0.07, 0.055, 0.085, 0.062][g0], fiatoHz = [520, 480, 565, 500][g0];
    const passi = Math.ceil(durata * 4) + 1, curva = new Float32Array(passi);
    for (let i = 0; i < passi; i++) {
      const s = da + i / 4;
      let v = Math.min(1, s / 5, Math.max(0, (tutta - s) / coda), da ? i / 4 / 0.5 : 1);
      for (const w of brano.silenzi) v *= s < w[0] - 0.6 ? 1 : s < w[0] ? (w[0] - s) / 0.6 : s < w[1] ? 0 : Math.min(1, (s - w[1]) / 2.5);
      curva[i] = v;
    }
    const g = ctx.createGain(), filtro = ctx.createBiquadFilter(), lento = ctx.createOscillator(), quanto = ctx.createGain(), nota = ctx.createGain();
    g.gain.setValueCurveAtTime(curva, t, durata);
    g.connect(dove);
    filtro.type = 'lowpass'; filtro.frequency.value = taglio;
    lento.frequency.value = lentoHz; quanto.gain.value = 170; lento.connect(quanto); quanto.connect(filtro.frequency);
    lento.start(t); lento.stop(t + durata);
    nota.gain.value = 0.019 * brano.fondo; filtro.connect(nota); nota.connect(g);
    for (const hz of [55, 110.3, 164.8]) onda(ctx, filtro, 'sawtooth', hz, t, t + durata);
    // Il respiro.
    const fiato = ctx.createBufferSource(), banda = ctx.createBiquadFilter(), volume = ctx.createGain(), su = ctx.createOscillator(), giu = ctx.createGain();
    fiato.buffer = rumore(ctx); fiato.loop = true;
    banda.type = 'bandpass'; banda.frequency.value = fiatoHz; banda.Q.value = 0.9;
    volume.gain.value = 0.012 * brano.fondo;
    su.frequency.value = 0.11; giu.gain.value = 0.008 * brano.fondo; su.connect(giu); giu.connect(volume.gain);
    fiato.connect(banda); banda.connect(volume); volume.connect(g);
    fiato.start(t); fiato.stop(t + durata); su.start(t); su.stop(t + durata);
    // L'aria: la, mi, la, mi, ognuna con una gemella appena scordata e il suo respiro lento.
    const aria = ctx.createGain();
    aria.gain.value = 0.0085 * brano.fondo; aria.connect(g);
    [[220, 0.031], [329.63, 0.043], [440, 0.057], [659.26, 0.037]].forEach(([hz, respiro], k) => {
      const v = ctx.createGain(), l = ctx.createOscillator(), q = ctx.createGain(), lato = daLato(ctx, aria, k % 2 ? 0.5 : -0.5);
      v.gain.value = 0.5 / (1 + k * 0.35); q.gain.value = 0.45 / (1 + k * 0.35); l.frequency.value = respiro;
      l.connect(q); q.connect(v.gain); v.connect(lato);
      l.start(t); l.stop(t + durata);
      onda(ctx, v, 'sine', hz, t, t + durata);
      onda(ctx, v, 'sine', hz * 1.003, t, t + durata);
    });
  };

  let contesto = null, attivo = null, libero = null;
  Etna.contesto = function () {
    if (!contesto) {
      // Sulle TV un margine audio più largo evita che il suono gracchi.
      contesto = new (root.AudioContext || root.webkitAudioContext)(Etna.LEGGERO ? { latencyHint: 'playback' } : undefined);
      // Su iPhone, così il brano si sente anche con il tasto del silenzioso inserito.
      try { if (root.navigator && root.navigator.audioSession) root.navigator.audioSession.type = 'playback'; } catch (e) { /* non tutti i browser lo permettono */ }
    }
    if (contesto.state !== 'running' && contesto.state !== 'closed') { try { const via = contesto.resume(); if (via && via.catch) via.catch(() => {}); } catch (e) { /* riproverà al prossimo tocco */ } }
    return contesto;
  };
  // Vero quando il browser ha già dato il via al suono (su iPhone succede solo dopo aver alzato il dito).
  Etna.pronto = function () { return !!contesto && contesto.state === 'running'; };

  // Il banco per suonare a mano: resta aperto tra una nota e l'altra.
  function bancoLibero() {
    const ctx = Etna.contesto();
    if (!libero) libero = Etna.creaBanco(ctx);
    return libero;
  }

  // Suona il brano dal vivo. Le note vengono programmate poco prima del loro momento.
  // "da" fa partire il brano da un punto qualsiasi: serve per cambiare strumenti o ritmo senza ricominciare.
  // "giro" è il giro da cui si parte (0 il brano com'è). Con "ripeti" acceso il brano non finisce: due secondi prima
  // della fine parte il giro seguente, agganciato sul tempo, con qualche variazione e, ogni tanto, un altro strumento.
  // L'esecuzione dice a che giro è e con quale strumento.
  Etna.suona = function (dati, opz, da, giro) {
    da = Math.max(0, da || 0);
    const ctx = Etna.contesto();
    // Un giro: il suo brano, il suo banco di effetti e il punto in cui è arrivato a programmare le note.
    const nuovo = (variazione, inizio, daQui, strumenti) => {
      const brano = Etna.componi(dati, Object.assign({}, opz, { variazione, strumenti })), banco = Etna.creaBanco(ctx);
      Etna.avviaFondo(ctx, banco.ingresso, inizio + daQui, brano, daQui);
      taci(ctx, banco, inizio, brano, daQui);
      let prossima = 0;
      while (prossima < brano.note.length && brano.note[prossima].t < daQui) prossima++;
      return { brano, banco, inizio, variazione, strumenti, prossima };
    };
    let corrente = nuovo(giro | 0, ctx.currentTime + (da ? 0.1 : 0.25) - da, da, opz.strumenti), seguente = null, fallito = false;
    // Ogni tanto, a caso, il primo strumento cambia: dopo circa uno o due minuti e mezzo, a un giro intero. Mai il secondo strumento né lo stesso.
    const quantiGiri = () => Math.max(1, Math.round((60 + Math.random() * 90) / corrente.brano.lunghezza));
    const altro = (attuale) => { const nomi = Object.keys(Etna.STRUMENTI).filter((n) => n !== attuale && n !== opz.secondo); return nomi[Math.floor(Math.random() * nomi.length)]; };
    let restano = quantiGiri();
    const programma = (g) => {
      const fin = ctx.currentTime - g.inizio + 2.5, note = g.brano.note;
      while (g.prossima < note.length && note[g.prossima].t <= fin) {
        Etna.suonaNota(ctx, g.banco, note[g.prossima], g.inizio + note[g.prossima].t);
        g.prossima++;
      }
    };
    // Quando il giro seguente arriva, diventa quello corrente. Quello di prima finisce le sue code.
    const passa = () => {
      if (!seguente || ctx.currentTime < seguente.inizio) return;
      const vecchio = corrente;
      corrente = seguente; seguente = null;
      setTimeout(() => vecchio.banco.chiudi(), 12000);
    };
    const avanti = () => {
      const ora = ctx.currentTime;
      if (opz.ripeti && !seguente && !fallito && ora - corrente.inizio > corrente.brano.lunghezza - 2.5) {
        try {
          let strumenti = corrente.strumenti;
          if (--restano <= 0) { strumenti = altro(strumenti); restano = quantiGiri(); }
          seguente = nuovo(corrente.variazione + 1, corrente.inizio + corrente.brano.lunghezza, 0, strumenti);
        }
        catch (e) { fallito = true; }   // senza il giro seguente il brano finisce da solo
      }
      if (!opz.ripeti && seguente) { seguente.banco.chiudi(); seguente = null; }   // ripeti spento: il giro in corso è l'ultimo
      programma(corrente);
      if (seguente) programma(seguente);
      passa();
    };
    avanti();
    const orologio = setInterval(avanti, 120);
    const questo = { get banco() { return corrente.banco; }, get inizio() { return corrente.inizio; }, sedicesimo: corrente.brano.sedicesimo };
    attivo = questo;
    return {
      get brano() { return corrente.brano; },
      get giro() { passa(); return corrente.variazione; },
      get strumenti() { passa(); return corrente.strumenti; },
      tempo: () => { passa(); return ctx.currentTime - corrente.inizio; },
      // Con "dolce" le note già partite finiscono la loro coda: serve quando il brano si ripete.
      ferma(dolce) {
        clearInterval(orologio);
        if (attivo === questo) attivo = null;
        if (seguente) { seguente.banco.chiudi(); seguente = null; }
        if (dolce) setTimeout(() => corrente.banco.chiudi(), 12000); else corrente.banco.chiudi();
      }
    };
  };

  // Una nota suonata a mano, adesso. Se il brano sta suonando, la nota aspetta il prossimo sedicesimo
  // (al massimo un settimo di secondo): così chi suona sopra il brano resta a tempo.
  Etna.tocca = function (nota) {
    const ctx = Etna.contesto(), banco = attivo ? attivo.banco : bancoLibero();
    let t = ctx.currentTime + 0.01;
    if (attivo && attivo.sedicesimo) {
      const passo = attivo.sedicesimo, sulTempo = attivo.inizio + Math.ceil((t - attivo.inizio) / passo) * passo;
      if (sulTempo - t < 0.14) t = sulTempo;
    }
    Etna.suonaNota(ctx, banco, nota, t);
    return t - ctx.currentTime;
  };

  // Quanto suona adesso, per le animazioni.
  Etna.misura = function () {
    const banco = attivo ? attivo.banco : libero;
    return banco ? banco.misura() : { volume: 0, bassi: 0, onda: null };
  };

  // Fa sentire una scossa sola, con i suoi echi.
  Etna.assaggia = function (dati, indice, opz) {
    const note = Etna.componi(dati, opz).note.filter((n) => n.scossa === indice && (n.ruolo === 'nota' || n.ruolo === 'eco'));
    if (!note.length) return false;
    const ctx = Etna.contesto(), banco = bancoLibero();
    for (const n of note) Etna.suonaNota(ctx, banco, n, ctx.currentTime + 0.05 + n.t - note[0].t);
    return true;
  };

  // Registra il brano senza suonarlo, per salvarlo in un file.
  // Dove il browser lo permette le note vengono preparate due secondi alla volta: con un ritmo sono centinaia,
  // e metterle tutte in fila prima di cominciare rallenta molto la registrazione.
  Etna.registra = function (dati, opz) {
    const brano = Etna.componi(dati, Object.assign({}, opz, { ripeti: false, variazione: 0 })), sr = 44100, Fuori = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    const ctx = new Fuori(2, Math.ceil(sr * (brano.fine + 0.5)), sr), banco = Etna.creaBanco(ctx), note = brano.note, passo = 2;
    Etna.avviaFondo(ctx, banco.ingresso, 0.1, brano);
    taci(ctx, banco, 0.1, brano, 0);
    let prossima = 0;
    const metti = (fin) => { while (prossima < note.length && note[prossima].t <= fin) { Etna.suonaNota(ctx, banco, note[prossima], 0.1 + note[prossima].t); prossima++; } };
    if (typeof ctx.suspend === 'function' && typeof ctx.resume === 'function' && note.length > 200) {
      metti(passo);
      for (let t = passo; t < brano.fine; t += passo) ctx.suspend(t).then(() => { metti(t + passo); ctx.resume(); });
    } else metti(Infinity);
    return ctx.startRendering();
  };

  // Trasforma la registrazione in un file WAV a 16 bit.
  Etna.wav = function (registrazione) {
    const canali = registrazione.numberOfChannels, n = registrazione.length, sr = registrazione.sampleRate;
    const dati = [];
    let picco = 0;
    for (let c = 0; c < canali; c++) {
      dati.push(registrazione.getChannelData(c));
      for (let i = 0; i < n; i++) picco = Math.max(picco, Math.abs(dati[c][i]));
    }
    const guadagno = picco > 0 ? 0.89 / picco : 1, peso = n * canali * 2, v = new DataView(new ArrayBuffer(44 + peso));
    const scrivi = (dove, testo) => { for (let i = 0; i < testo.length; i++) v.setUint8(dove + i, testo.charCodeAt(i)); };
    scrivi(0, 'RIFF'); v.setUint32(4, 36 + peso, true); scrivi(8, 'WAVE'); scrivi(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, canali, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * canali * 2, true); v.setUint16(32, canali * 2, true); v.setUint16(34, 16, true);
    scrivi(36, 'data'); v.setUint32(40, peso, true);
    let dove = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < canali; c++) {
      v.setInt16(dove, Math.round(Math.max(-1, Math.min(1, dati[c][i] * guadagno)) * 32767), true);
      dove += 2;
    }
    return new Blob([v], { type: 'audio/wav' });
  };
})(typeof window !== 'undefined' ? window : globalThis);
