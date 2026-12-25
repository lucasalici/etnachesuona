/* L'Etna che suona · dati
   Legge le scosse dal servizio dell'INGV, le tiene in un archivio
   e ritaglia il periodo da suonare. Funziona nel browser e in Node. */
(function (root) {
  'use strict';
  const Etna = (root.Etna = root.Etna || {});
  const GIORNO = 864e5;

  Etna.GIORNO = GIORNO;
  // Modalità leggera per le TV, che hanno processori lenti: meno riverbero, meno suoni parziali, disegno meno fitto.
  // Si forza con ?leggero=1 nell'indirizzo, si spegne con ?leggero=0.
  Etna.LEGGERO = (function () {
    const n = root.navigator, dove = String((root.location && root.location.search) || '');
    if (/[?&]leggero=0/.test(dove)) return false;
    if (/[?&]leggero=1/.test(dove)) return true;
    const ua = String((n && n.userAgent) || '');
    if (/Android ?TV|GoogleTV|Google TV|SmartTV|SMART-TV|HbbTV|BRAVIA|AFT[A-Z]|Tizen|Web0S|CrKey|TV Bro/i.test(ua)) return true;
    // Un Android senza schermo da toccare è quasi sempre una TV o un box.
    return /Android/i.test(ua) && !!root.matchMedia && !root.matchMedia('(any-pointer: coarse)').matches;
  })();
  Etna.SERVIZIO = 'https://webservices.ingv.it/fdsnws/event/1/query';
  // Il riquadro intorno all'Etna in cui cerchiamo le scosse.
  Etna.RIQUADRO = { minlat: 37.5, maxlat: 37.95, minlon: 14.75, maxlon: 15.25 };
  // Oltre questa profondità (km) la nota non scende più.
  Etna.PROFONDITA_MAX = 30;
  // Da questa magnitudo in su una scossa non diventa musica.
  Etna.SOGLIA_SILENZIO = 3.5;
  // Quante scosse entrano al massimo in un brano: se sono di più restano le più forti.
  Etna.MAX_SCOSSE = 400;

  Etna.giorno = function (t) { return Math.floor(t / GIORNO) * GIORNO; };

  // Una data in italiano, sempre nel tempo universale (quello dei dati).
  Etna.data = function (t, conAnno) {
    const o = { timeZone: 'UTC', day: 'numeric', month: 'short' };
    if (conAnno) o.year = 'numeric';
    return new Intl.DateTimeFormat('it-IT', o).format(t);
  };
  // Inizio e fine di un periodo: l'anno compare anche all'inizio se il periodo ne tocca due.
  Etna.periodo = function (t0, t1) {
    const dueAnni = new Date(t0).getUTCFullYear() !== new Date(t1 - 1).getUTCFullYear();
    return [Etna.data(t0, dueAnni), Etna.data(t1 - 1, true)];
  };
  // "dal 5 dic", ma "dall'8 dic": davanti a 1, 8 e 11 l'italiano vuole l'apostrofo.
  Etna.dal = function (data) { return (/^(1|8|11)\D/.test(data) ? "dall'" : 'dal ') + data; };
  Etna.al = function (data) { return (/^(1|8|11)\D/.test(data) ? "all'" : 'al ') + data; };
  Etna.numero = function (n) { return n.toLocaleString('it-IT', { maximumFractionDigits: 1 }); };

  // L'indirizzo che chiede al servizio le scosse del riquadro tra t0 e t1, al massimo "limite".
  Etna.indirizzo = function (base, t0, t1, limite) {
    const r = Etna.RIQUADRO, iso = (t) => new Date(t).toISOString().slice(0, 19);
    return base + (base.indexOf('?') < 0 ? '?' : '&') + 'starttime=' + iso(t0) + '&endtime=' + iso(t1) +
      '&minlat=' + r.minlat + '&maxlat=' + r.maxlat + '&minlon=' + r.minlon + '&maxlon=' + r.maxlon +
      '&format=text&limit=' + (limite || 2000);
  };

  const COLONNE = ['eventid', 'time', 'latitude', 'longitude', 'depth/km', 'author', 'catalog', 'contributor',
    'contributorid', 'magtype', 'magnitude', 'magauthor', 'eventlocationname', 'eventtype'];

  // Il servizio risponde con una riga per scossa e le colonne separate da "|".
  Etna.leggiTestoINGV = function (testo) {
    let colonne = COLONNE;
    const scosse = [], viste = new Set();
    for (const riga of String(testo).split(/\r?\n/)) {
      if (!riga.trim()) continue;
      if (riga[0] === '#') { colonne = riga.slice(1).split('|').map((c) => c.trim().toLowerCase()); continue; }
      const celle = riga.split('|');
      const cella = (nome) => { const i = colonne.indexOf(nome); return i < 0 ? '' : (celle[i] || '').trim(); };
      const tipo = cella('eventtype');
      if (tipo && tipo !== 'earthquake') continue;
      const t = Date.parse(cella('time').slice(0, 19) + 'Z');
      const lon = parseFloat(cella('longitude')), prof = parseFloat(cella('depth/km')), mag = parseFloat(cella('magnitude'));
      if (![t, lon, prof, mag].every(Number.isFinite)) continue;
      if (lon < -180 || lon > 180 || prof < -10 || prof > 800 || mag < -3 || mag > 10) continue;
      const chiave = t + '|' + lon + '|' + mag;
      if (viste.has(chiave)) continue;
      viste.add(chiave);
      scosse.push({ t, lon, prof, mag, luogo: cella('eventlocationname').slice(0, 80) });
    }
    return scosse.sort((a, b) => a.t - b.t);
  };

  // Scarica le scosse tra t0 e t1 provando gli indirizzi uno dopo l'altro.
  // Se la risposta è piena fino al limite, divide il periodo in due e riprova.
  Etna.scarica = async function (prendi, basi, t0, t1, limite, livello) {
    limite = limite || 2000;
    livello = livello || 0;
    let errore = null;
    for (const base of basi) {
      try {
        const risposta = await prendi(Etna.indirizzo(base, t0, t1, limite));
        if (risposta.status === 204) return [];
        if (!risposta.ok) throw new Error('risposta ' + risposta.status);
        const testo = (await risposta.text()).trim();
        if (testo[0] !== '#') throw new Error('risposta non riconosciuta');
        const scosse = Etna.leggiTestoINGV(testo);
        if (scosse.length >= limite && livello < 8 && t1 - t0 > GIORNO) {
          const mezzo = Etna.giorno((t0 + t1) / 2);
          const prima = await Etna.scarica(prendi, [base], t0, mezzo, limite, livello + 1);
          const dopo = await Etna.scarica(prendi, [base], mezzo, t1, limite, livello + 1);
          return prima.concat(dopo.filter((s) => s.t >= mezzo));
        }
        return scosse;
      } catch (e) { errore = e; }
    }
    throw errore || new Error('nessun indirizzo da provare');
  };

  // L'archivio: le scosse in ordine di tempo e il tratto di calendario che coprono.
  Etna.nuovoArchivio = function () { return { scosse: [], da: null, a: null }; };

  Etna.unisci = function (archivio, scosse, da, a) {
    if (archivio.da !== null && (da > archivio.a || a < archivio.da)) return false; // lascerebbe un buco
    const viste = new Set();
    archivio.scosse = archivio.scosse.filter((s) => s.t < da || s.t >= a)
      .concat(scosse.filter((s) => s.t >= da && s.t < a))
      .filter((s) => { const k = s.t + '|' + s.lon + '|' + s.mag; if (viste.has(k)) return false; viste.add(k); return true; })
      .sort((x, y) => x.t - y.t);
    archivio.da = archivio.da === null ? da : Math.min(archivio.da, da);
    archivio.a = archivio.a === null ? a : Math.max(archivio.a, a);
    return true;
  };

  // Il file data/scosse.js usa nomi per esteso: qui diventa archivio.
  Etna.daPacchetto = function (pacchetto) {
    const archivio = Etna.nuovoArchivio();
    if (!pacchetto || !Array.isArray(pacchetto.scosse)) return archivio;
    const da = Date.parse(pacchetto.dal), a = Date.parse(pacchetto.al);
    if (!Number.isFinite(da) || !Number.isFinite(a) || a <= da) return archivio;
    Etna.unisci(archivio, pacchetto.scosse.map((s) => ({
      t: Date.parse(s.quando), lon: s.lon, prof: s.profondita, mag: s.magnitudo, luogo: s.luogo || ''
    })).filter((s) => [s.t, s.lon, s.prof, s.mag].every(Number.isFinite)), da, a);
    return archivio;
  };

  Etna.inPacchetto = function (scosse, da, a, fonte) {
    const iso = (t) => new Date(t).toISOString().slice(0, 19) + 'Z';
    return { fonte: fonte || 'INGV, Osservatorio Nazionale Terremoti', aggiornato: iso(Date.now()), dal: iso(da), al: iso(a),
      scosse: scosse.map((s) => ({ quando: iso(s.t), lon: s.lon, profondita: s.prof, magnitudo: s.mag, luogo: s.luogo })) };
  };

  // Ritaglia un periodo e prepara ogni scossa per il brano e per la stampa.
  Etna.finestra = function (archivio, t0, t1) {
    let dentro = archivio.scosse.filter((s) => s.t >= t0 && s.t < t1);
    const totale = dentro.length;
    if (totale > Etna.MAX_SCOSSE) {
      const soglia = dentro.map((s) => s.mag).sort((a, b) => b - a)[Etna.MAX_SCOSSE - 1];
      let pari = Etna.MAX_SCOSSE - dentro.filter((s) => s.mag > soglia).length;
      dentro = dentro.filter((s) => s.mag > soglia || (s.mag === soglia && pari-- > 0));
    }
    let massima = null;
    const scosse = dentro.map((s) => {
      const prof = Math.min(Etna.PROFONDITA_MAX, Math.max(0, s.prof));
      if (massima === null || s.mag > massima) massima = s.mag;
      return {
        t: s.t, lon: s.lon, prof: s.prof, mag: s.mag, luogo: s.luogo,
        p: (s.t - t0) / (t1 - t0),                                      // quando, da 0 a 1 nel periodo
        u: Math.sqrt(prof / Etna.PROFONDITA_MAX),                       // quanto è profonda, da 0 a 1
        forza: Math.min(1, Math.max(0.12, (s.mag + 0.5) / 3.5)),        // quanto è forte, da 0 a 1
        lato: Math.max(-0.8, Math.min(0.8, (s.lon - 15) * 4)),          // ovest a sinistra, est a destra
        banda: s.prof < 3 ? 0 : s.prof < 10 ? 1 : 2,                    // superficie, mezzo, fondo
        zitta: s.mag >= Etna.SOGLIA_SILENZIO
      };
    });
    return { scosse, t0, t1, giorni: (t1 - t0) / GIORNO, totale, massima };
  };

  // Quante scosse per giorno, per disegnare la linea del tempo.
  Etna.conteggi = function (archivio, t0, t1) {
    const giorni = Math.max(1, Math.round((t1 - t0) / GIORNO)), quante = new Uint16Array(giorni), forte = new Float32Array(giorni).fill(-9);
    for (const s of archivio.scosse) {
      if (s.t < t0 || s.t >= t1) continue;
      const g = Math.min(giorni - 1, Math.floor((s.t - t0) / GIORNO));
      quante[g]++;
      if (s.mag > forte[g]) forte[g] = s.mag;
    }
    return { giorni, quante, forte };
  };
})(typeof window !== 'undefined' ? window : globalThis);
