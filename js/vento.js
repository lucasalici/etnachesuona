/* L'Etna che suona col vento · dati
   Chiede a Open-Meteo il vento sulla cima dell'Etna e ne fa una nota ogni sei ore.
   Si carica dopo dati.js e partitura.js e ne sostituisce la parte sui dati. */
(function (root) {
  'use strict';
  const Etna = root.Etna, G = Etna.GIORNO, ORE = 36e5;
  const stringi = (x, a, b) => Math.max(a, Math.min(b, x));

  Etna.SERVIZIO = 'https://api.open-meteo.com/v1/forecast?latitude=37.751&longitude=14.993&elevation=3300' +
    '&hourly=wind_speed_10m,wind_direction_10m,temperature_2m,precipitation,snowfall&past_days=92&forecast_days=1&timezone=UTC';
  Etna.MAX_FOLATE = 400;
  Etna.SOGLIA_SILENZIO = 1e9;

  const PUNTI = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];
  Etna.da = (gradi) => PUNTI[Math.round(gradi / 45) % 8];

  // Le ore del servizio diventano blocchi di sei ore: velocità e temperatura medie, direzione media, pioggia e neve sommate.
  Etna.blocchi = function (h) {
    const mappa = new Map();
    h.time.forEach((quando, i) => {
      const v = h.wind_speed_10m[i], d = h.wind_direction_10m[i], c = h.temperature_2m[i];
      if (![v, d, c].every(Number.isFinite)) return;
      const t = Math.floor(Date.parse(quando + ':00Z') / (6 * ORE)) * 6 * ORE;
      const b = mappa.get(t) || { t, n: 0, v: 0, x: 0, y: 0, c: 0, pioggia: 0, neve: 0 };
      b.n++; b.v += v; b.c += c; b.pioggia += h.precipitation[i] || 0; b.neve += h.snowfall[i] || 0;
      b.x += v * Math.sin(d * Math.PI / 180); b.y += v * Math.cos(d * Math.PI / 180);
      mappa.set(t, b);
    });
    return [...mappa.values()].map((b) => Etna.blocco(b.t, b.v / b.n,
      (Math.atan2(b.x, b.y) * 180 / Math.PI + 360) % 360, b.c / b.n, b.pioggia, b.neve)).sort((a, b) => a.t - b.t);
  };
  // lon e mag servono al resto della pagina: mag è la velocità in scala ridotta (grandezza del segno).
  Etna.blocco = (t, vel, dir, temp, pioggia, neve) => ({ t, vel, dir, temp, pioggia, neve, lon: 15, mag: vel / 12, prof: 0, luogo: '' });

  // Prima il file che GitHub aggiorna ogni giorno; se manca o è vecchio, la richiesta diretta a Open-Meteo.
  Etna.ARCHIVIO = 'https://raw.githubusercontent.com/lucasalici/etnachesuona/main/data/vento.json';
  Etna.scarica = async function (prendi, basi, t0, t1) {
    let meglio = [], errore = null;
    for (const base of basi) {
      try {
        const risposta = await prendi(base);
        if (!risposta.ok) throw new Error('errore ' + risposta.status);
        const dati = await risposta.json();
        const blocchi = Etna.blocchi(dati.hourly).filter((b) => b.t >= t0 && b.t < t1);
        if (!blocchi.length) throw new Error('nessun dato');
        const ultimo = (l) => l.length ? l[l.length - 1].t : 0;
        if (ultimo(blocchi) > ultimo(meglio)) meglio = blocchi;
        if (ultimo(meglio) >= t1 - 2 * G) break;
      } catch (e) { errore = e; }
    }
    if (!meglio.length) throw errore || new Error('nessun dato');
    return meglio;
  };

  // Poche note, lente: fino a una settimana una ogni 12 ore, fino a un mese una al giorno, oltre una ogni due giorni.
  Etna.raggruppa = function (blocchi, t0, passo) {
    const gruppi = new Map();
    for (const s of blocchi) {
      const k = Math.floor((s.t - t0) / passo);
      if (!gruppi.has(k)) gruppi.set(k, []);
      gruppi.get(k).push(s);
    }
    return [...gruppi].map(([k, g]) => {
      const media = (f) => g.reduce((t, s) => t + f(s), 0) / g.length, somma = (f) => g.reduce((t, s) => t + f(s), 0);
      const x = somma((s) => s.vel * Math.sin(s.dir * Math.PI / 180)), y = somma((s) => s.vel * Math.cos(s.dir * Math.PI / 180));
      return Object.assign(Etna.blocco(t0 + k * passo, media((s) => s.vel), (Math.atan2(x, y) * 180 / Math.PI + 360) % 360,
        media((s) => s.temp), somma((s) => s.pioggia), somma((s) => s.neve)), { ore: passo / ORE });
    });
  };
  Etna.finestra = function (archivio, t0, t1) {
    let massima = null;
    const giorni = (t1 - t0) / G, passo = giorni <= 7 ? 12 * ORE : giorni <= 30 ? G : 2 * G;
    const note = Etna.raggruppa(archivio.folate.filter((s) => s.t >= t0 && s.t < t1), t0, passo);
    const folate = note.map((s, i) => {
      // Ogni nota si appoggia alle due vicine: il vento cambia piano, senza salti.
      const vel = (s.vel * 2 + (note[i - 1] || s).vel + (note[i + 1] || s).vel) / 4;
      s = Object.assign({}, s, { vel, mag: vel / 12 });
      const piena = stringi(s.vel / 40, 0, 1), u = 0.85 - 0.3 * piena;   // registro medio-grave: con più vento sale un poco
      if (massima === null || s.vel > massima) massima = s.vel;
      return Object.assign({}, s, { p: (s.t - t0) / (t1 - t0), u, prof: 30 * u * u, forza: stringi(s.vel / 35, 0.12, 1),
        lato: 0.8 * Math.sin(s.dir * Math.PI / 180), banda: s.vel < 10 ? 2 : s.vel < 22 ? 1 : 0, zitta: false });
    });
    return { folate, t0, t1, giorni: (t1 - t0) / G, totale: folate.length, massima };
  };

  // Sulla linea del tempo ogni barra è la velocità media di un giorno.
  Etna.conteggi = function (archivio, t0, t1) {
    const giorni = Math.max(1, Math.round((t1 - t0) / G)), somma = new Float32Array(giorni), n = new Uint16Array(giorni);
    for (const s of archivio.folate) {
      if (s.t < t0 || s.t >= t1) continue;
      const g = Math.min(giorni - 1, Math.floor((s.t - t0) / G)); somma[g] += s.vel; n[g]++;
    }
    const quante = new Float32Array(giorni), forte = new Float32Array(giorni);
    for (let g = 0; g < giorni; g++) if (n[g]) { quante[g] = somma[g] / n[g]; forte[g] = quante[g] / 12; }
    return { giorni, quante, forte };
  };

  // La temperatura media del periodo sceglie i colori.
  Etna.coloriDelFreddo = function (dati) {
    if (!dati.folate.length) return 'nero-arancio-perla';
    const media = dati.folate.reduce((t, s) => t + s.temp, 0) / dati.folate.length;
    return media < 2 ? 'ionio-perla-giallo' : media < 10 ? 'nero-arancio-perla' : 'arancio-nero-perla';
  };

  // Pioggia e neve: tocchi leggeri sopra le note.
  const componi = Etna.componi;
  Etna.componi = function (dati, opz) {
    const brano = componi(dati, opz);
    const tocco = (t, voce, hz, forza, lato) => brano.note.push({ t: Math.round(t / brano.sedicesimo) * brano.sedicesimo,
      voce, hz, forza, lato, folata: -1, ruolo: 'ritmo', breve: false, strato: 1 });
    dati.folate.forEach((s, i) => {
      const t = s.p * brano.durata;
      if (s.neve > 1) tocco(t + brano.sedicesimo * 2, 'carillon', 880, 0.22, -s.lato);
      else if (s.pioggia > 5) tocco(t + brano.sedicesimo * (1 + i % 3), 'campanaccio', 880, 0.3, -s.lato);
    });
    brano.note.sort((a, b) => a.t - b.t);
    return brano;
  };
  // Meno echi e nessun ritorno: restano le note e il loro spazio.
  for (const S of Object.values(Etna.STRUMENTI)) { S.echi *= 0.4; S.ritorni = 0; }
  const O = Etna.STRUMENTI.orchestra;
  O.voci = ['campana', 'corda', 'coro']; O.coroGrave = false;
  O.nota = 'Campane quando il vento è forte, corde quando è medio, coro quando è calmo.';
  Etna.STRUMENTI.campane.nota = 'Solo campane, con una coda lunga. Più il vento è calmo, più la campana è grande.';
  Etna.STRUMENTI.percussioni.nota = 'Solo percussioni: legni con il vento forte, tamburi quando si calma.';
  Etna.STRUMENTI.acido.nota = 'Un sintetizzatore con il filtro che si apre e si richiude con la forza del vento.';
  Etna.STRUMENTI.marranzano.nota = 'Lo scacciapensieri siciliano: un bordone che vibra e cambia voce con il vento.';
  Etna.RITMI.nessuno.nota = 'Solo il respiro di fondo sotto il vento.';

})(typeof window !== 'undefined' ? window : globalThis);
