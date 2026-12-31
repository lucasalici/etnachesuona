/* L'Etna che suona · attrezzi comuni: date, numeri e archivio. */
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

  // L'archivio: le folate in ordine di tempo e il tratto di calendario che coprono.
  Etna.nuovoArchivio = function () { return { folate: [], da: null, a: null }; };

  Etna.unisci = function (archivio, folate, da, a) {
    if (archivio.da !== null && (da > archivio.a || a < archivio.da)) return false; // lascerebbe un buco
    const viste = new Set();
    archivio.folate = archivio.folate.filter((s) => s.t < da || s.t >= a)
      .concat(folate.filter((s) => s.t >= da && s.t < a))
      .filter((s) => { const k = s.t + '|' + s.lon + '|' + s.mag; if (viste.has(k)) return false; viste.add(k); return true; })
      .sort((x, y) => x.t - y.t);
    archivio.da = archivio.da === null ? da : Math.min(archivio.da, da);
    archivio.a = archivio.a === null ? a : Math.max(archivio.a, a);
    return true;
  };

})(typeof window !== 'undefined' ? window : globalThis);
