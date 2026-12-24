'use strict';
// La stampa si disegna su un canvas, che qui non c'è: si provano i colori, le misure e i modelli degli stili,
// cioè tutto quello che decide dove finisce ogni scossa.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../sito/js/dati.js');
require('../sito/js/partitura.js');
require('../sito/js/stampa.js');
require('../sito/js/stili-arte.js');
const Etna = globalThis.Etna, G = Etna.GIORNO;
const ARTE = ['lirico', 'espressionismo', 'suprematismo', 'costruttivismo'];

function periodo(quante) {
  const a = Etna.nuovoArchivio(), da = Date.UTC(2026, 0, 1), scosse = [];
  for (let i = 0; i < quante; i++) scosse.push({ t: da + ((i * 7919) % 2999) / 2999 * 30 * G, lon: 14.8 + (i % 9) * 0.05, prof: (i * 13) % 27 - 1, mag: i === 3 ? 3.9 : 0.6 + (i % 23) / 10, luogo: '' });
  Etna.unisci(a, scosse, da, da + 30 * G);
  return Etna.finestra(a, da, da + 30 * G);
}

test('i colori si mescolano in tre ruoli e la luce delle scosse forti si vede sempre sulla carta', () => {
  const nomi = Object.keys(Etna.TAVOLOZZA);
  assert.equal(nomi.length, 11);
  for (const f of nomi) {
    const c = Etna.colori([f, 'magma', 'perla'].join('-'));
    assert.equal(c.fondo, Etna.TAVOLOZZA[f][1]);
    assert.ok(Object.values(Etna.TAVOLOZZA).some(([, hex]) => hex === c.luce), f);
    assert.notEqual(c.luce, c.fondo, f);
  }
  assert.deepEqual(Etna.colori('nero'), Etna.colori('nero-arancio-perla'));
  assert.deepEqual(Etna.colori('colore-che-manca'), Etna.colori('nero'));
});

test("nove stili: i primi cinque e i quattro dei movimenti dell'arte, ognuno con il necessario per disegnarsi", () => {
  assert.deepEqual(Object.keys(Etna.STILI), ['linee', 'lavico', 'materico', 'bauhaus', 'onde'].concat(ARTE));
  assert.deepEqual(ARTE.map((s) => Etna.STILI[s].nome), ['Astrattismo lirico', 'Espressionismo astratto', 'Suprematismo', 'Costruttivismo']);
  for (const [nome, s] of Object.entries(Etna.STILI)) {
    assert.ok(s.nome && s.nota && typeof s.modello === 'function', nome);
    assert.ok(typeof s.tutto === 'function' || (typeof s.fondo === 'function' && typeof s.scossa === 'function'), nome);
  }
});

test('in ogni stile, formato e variazione ogni scossa ha il suo punto dentro la stampa', () => {
  for (const quante of [0, 1, 8, 120]) {
    const dati = periodo(quante);
    for (const stile of Object.keys(Etna.STILI)) for (const formato of Object.keys(Etna.FORMATI)) for (const seme of [1, 2, 37]) {
      const sc = Etna.creaScena(dati, { formato, colore: 'nero', seme }), m = Etna.STILI[stile].modello(sc), chi = [stile, formato, seme, quante].join(' ');
      assert.equal(m.ev.length, dati.scosse.length, chi);
      m.ev.forEach((e, i) => {
        assert.ok(Number.isFinite(e.ex) && Number.isFinite(e.ey), chi);
        assert.ok(e.ex >= 0 && e.ex <= 1000 && e.ey >= 0 && e.ey <= sc.A, chi + ' punto ' + i + ': ' + e.ex + ', ' + e.ey);
        assert.equal(!!e.zitta, dati.scosse[i].zitta, chi);
      });
    }
  }
});

test("negli stili dell'arte valgono le regole di tutta la stampa: il giorno da sinistra a destra, la profondità dall'alto in basso", () => {
  for (const quante of [8, 120]) {
    const dati = periodo(quante);
    for (const stile of ARTE) for (const formato of Object.keys(Etna.FORMATI)) {
      const sc = Etna.creaScena(dati, { formato, colore: 'perla', seme: 4 }), ev = Etna.STILI[stile].modello(sc).ev, chi = stile + ' ' + formato;
      for (let a = 0; a < ev.length; a++) for (let b = a + 1; b < ev.length; b++) {
        const A = dati.scosse[a], B = dati.scosse[b];
        assert.equal(Math.sign(ev[b].ex - ev[a].ex), Math.sign(B.p - A.p), chi + ': giorni');
        assert.equal(Math.sign(Math.round((ev[b].ey - ev[a].ey) * 1e6)), Math.sign(B.u - A.u), chi + ': profondità');
      }
      for (const e of ev) assert.ok(e.ex >= sc.zona.x0 && e.ex <= sc.zona.x1 && e.ey >= sc.zona.y0 && e.ey <= sc.zona.y1, chi + ': dentro la zona del disegno');
    }
  }
});

test("nell'astrattismo lirico la linea tocca le scosse in ordine di tempo, e con tante scosse solo le più forti", () => {
  const poche = Etna.STILI.lirico.modello(Etna.creaScena(periodo(8), { formato: 'poster', colore: 'perla', seme: 1 })).ev;
  const voci = poche.filter((e) => e.tratto);
  assert.equal(voci.length, poche.filter((e) => !e.zitta).length);
  voci.forEach((e, k) => {
    assert.deepEqual(e.tratto.slice(6), [e.ex, e.ey]);                               // ogni tratto finisce sulla sua scossa
    if (k) assert.deepEqual(e.tratto.slice(0, 2), [voci[k - 1].ex, voci[k - 1].ey]);  // e parte dalla precedente
  });
  assert.equal(poche.filter((e) => e.coda).length, 1);
  const tante = Etna.STILI.lirico.modello(Etna.creaScena(periodo(120), { formato: 'poster', colore: 'perla', seme: 1 })).ev;
  assert.equal(tante.filter((e) => e.tratto).length, 26);
  const piuDebole = Math.min(...tante.filter((e) => e.tratto).map((e) => e.forza));
  assert.ok(tante.filter((e) => !e.tratto && !e.zitta).every((e) => e.forza <= piuDebole));
});

test('la stessa variazione dà la stessa scena, una diversa la cambia', () => {
  const dati = periodo(8), opz = { formato: 'poster', colore: 'perla', seme: 5 };
  const punti = (o) => Etna.STILI.lavico.modello(Etna.creaScena(dati, o)).ev.map((e) => [e.ex, e.ey, e.vena.length]);
  assert.deepEqual(punti(opz), punti(opz));
  assert.notEqual(Etna.creaScena(dati, opz).xc, Etna.creaScena(dati, Object.assign({}, opz, { seme: 6 })).xc);
});

test('i formati hanno le misure dichiarate', () => {
  for (const f of Object.values(Etna.FORMATI)) assert.ok(Math.abs(f.px[1] / f.px[0] - f.rapporto) < 0.01);
  assert.equal(Etna.FORMATI.telefono.piede, false);
});
