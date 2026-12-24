'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../sito/js/dati.js');
require('../sito/js/partitura.js');
require('../sito/data/scosse.js');
const Etna = globalThis.Etna, G = Etna.GIORNO;

const STRUMENTI = Object.keys(Etna.STRUMENTI), RITMI = Object.keys(Etna.RITMI);

// Un mese di prova, sempre lo stesso: non dipende dal file dei dati inclusi, che lo script di aggiornamento riscrive.
function unMese() {
  const a = Etna.nuovoArchivio(), da = Date.UTC(2026, 10, 23), fine = da + 30 * G;
  Etna.unisci(a, [
    { t: da + 0.4 * G, lon: 14.9, prof: 2.6, mag: 1.1, luogo: 'a' },
    { t: da + 1.6 * G, lon: 15.1, prof: 1.4, mag: 1.5, luogo: 'b' },
    { t: da + 13.1 * G, lon: 15.0, prof: 0.4, mag: 2.1, luogo: 'c' },
    { t: da + 13.7 * G, lon: 15.05, prof: 6.5, mag: 1.1, luogo: 'd' },
    { t: da + 21.3 * G, lon: 14.95, prof: 4.8, mag: 2.1, luogo: 'e' },
    { t: da + 24.2 * G, lon: 14.85, prof: 18.8, mag: 2.4, luogo: 'f' },
    { t: da + 26.5 * G, lon: 15.15, prof: 6.1, mag: 1.1, luogo: 'g' },
    { t: da + 28.7 * G, lon: 15.15, prof: 7.4, mag: 1.4, luogo: 'h' }], da, fine);
  return Etna.finestra(a, da, fine);
}
const mese = unMese();

function conUnaForte() {
  const a = Etna.nuovoArchivio(), da = Date.UTC(2026, 0, 1), fine = da + 30 * G;
  Etna.unisci(a, [
    { t: da + 5 * G, lon: 15, prof: 2, mag: 1.5, luogo: '' },
    { t: da + 15 * G, lon: 15, prof: 5, mag: 4.1, luogo: '' },
    { t: da + 15.2 * G, lon: 15, prof: 5, mag: 2, luogo: '' },
    { t: da + 25 * G, lon: 15, prof: 12, mag: 2.2, luogo: '' }], da, fine);
  return Etna.finestra(a, da, fine);
}

test('ci sono dieci strumenti e otto ritmi, ognuno con nome e descrizione', () => {
  assert.equal(STRUMENTI.length, 10);
  assert.equal(RITMI.length, 8);
  for (const s of STRUMENTI) { const S = Etna.STRUMENTI[s]; assert.ok(S.nome && S.nota && Etna.SCALE[S.scala] && S.voci.length === 3, s); }
  for (const r of RITMI) {
    const R = Etna.RITMI[r];
    assert.ok(R.nome && R.nota && R.fondo > 0, r);
    if (R.passi) for (const passi of Object.values(R.passi)) assert.equal(passi.length, 16, r);
  }
});

test('ogni coppia di strumenti e ritmo produce un brano ordinato e dentro i tempi', () => {
  for (const strumenti of STRUMENTI) for (const ritmo of RITMI) for (const durata of [30, 60, 120]) {
    const brano = Etna.componi(mese, { strumenti, ritmo, durata, seme: 1 }), chi = strumenti + ' + ' + ritmo;
    assert.ok(brano.note.length >= mese.scosse.length, chi);
    assert.equal(brano.fine, durata + 10);                     // dieci secondi di coda per riverbero ed echi
    let prima = -1;
    for (const n of brano.note) {
      assert.ok(n.t >= prima && n.t >= 0 && n.t <= durata + 1.5, chi + ' tempo ' + n.t);
      assert.ok(n.forza > 0 && n.forza <= 1 && Number.isFinite(n.hz) && n.hz > 20, chi + ' nota');
      assert.ok(n.lato >= -0.8 && n.lato <= 0.8);
      prima = n.t;
    }
    for (let i = 0; i < mese.scosse.length; i++) assert.ok(brano.note.some((n) => n.scossa === i && n.ruolo === 'nota'), chi + ' scossa ' + i);
  }
});

test('stessi dati e stessa variazione, stesso brano', () => {
  const opz = { strumenti: 'orchestra', ritmo: 'giorni', durata: 60, seme: 3 };
  assert.deepEqual(Etna.componi(mese, opz), Etna.componi(mese, opz));
  assert.notDeepEqual(Etna.componi(mese, opz).note, Etna.componi(mese, Object.assign({}, opz, { seme: 4 })).note);
});

test("nell'orchestra ogni profondità ha il suo strumento", () => {
  const brano = Etna.componi(mese, { strumenti: 'orchestra', ritmo: 'nessuno', durata: 60, seme: 1 });
  mese.scosse.forEach((s, i) => {
    const voci = brano.note.filter((n) => n.scossa === i && n.ruolo === 'nota').map((n) => n.voce);
    assert.ok(voci.includes(['campana', 'corda', 'tamburo'][s.banda]));
    assert.equal(voci.includes('coro'), s.banda === 2);
  });
});

test('più la scossa è profonda, più la nota è grave', () => {
  const brano = Etna.componi(mese, { strumenti: 'campane', ritmo: 'nessuno', durata: 60, seme: 1 });
  const altezze = mese.scosse.map((s, i) => [s.prof, brano.note.find((n) => n.scossa === i && n.ruolo === 'nota').hz]).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < altezze.length; i++) assert.ok(altezze[i][1] <= altezze[i - 1][1]);
});

test('una scossa forte non suona, e dopo di lei tacciono anche gli strumenti e il ritmo', () => {
  const dati = conUnaForte();
  for (const strumenti of STRUMENTI) for (const ritmo of RITMI) {
    const brano = Etna.componi(dati, { strumenti, ritmo, durata: 60, seme: 1 }), forte = dati.scosse[1].p * 60, chi = strumenti + ' + ' + ritmo;
    assert.equal(brano.silenzi.length, 1);
    assert.equal(brano.note.filter((n) => n.voce === 'silenzio').length, 1);
    assert.equal(brano.note.filter((n) => n.scossa === 1 && n.voce !== 'silenzio').length, 0);
    assert.equal(brano.note.filter((n) => n.voce !== 'silenzio' && n.t >= forte - 0.4 && n.t <= forte + 2.5).length, 0, chi);
    assert.ok(brano.note.some((n) => n.scossa === 3 && n.ruolo === 'nota'), chi);
  }
});

test('senza ritmo non ci sono voci di ritmo; il battito dei giorni ne ha uno al giorno', () => {
  const senza = Etna.componi(mese, { strumenti: 'corde', ritmo: 'nessuno', durata: 60, seme: 1 });
  assert.equal(senza.note.filter((n) => n.ruolo === 'ritmo').length, 0);
  assert.equal(senza.bpm, 90);                                  // il tempo c'è anche senza ritmo: le note cadono lo stesso sulla griglia
  const giorni = Etna.componi(mese, { strumenti: 'corde', ritmo: 'giorni', durata: 60, seme: 1 }).note.filter((n) => n.voce === 'battito');
  assert.equal(giorni.length, 30);
  let lunedi = 0;
  for (let t = mese.t0; t < mese.t1; t += G) if (new Date(t).getUTCDay() === 1) lunedi++;
  assert.equal(giorni.filter((n) => n.hz === 110).length, lunedi);  // i lunedì del mese, più gravi
});

test('tutta la musica va a 90 battiti al minuto: ritmi, scosse ed echi cadono sui sedicesimi', () => {
  assert.equal(Etna.BPM, 90);
  const brano = Etna.componi(mese, { strumenti: 'acido', ritmo: 'techno', durata: 60, seme: 1 });
  assert.equal(brano.bpm, 90);
  assert.ok(Math.abs(brano.sedicesimo - 1 / 6) < 1e-12);
  const casse = brano.note.filter((n) => n.voce === 'cassa').map((n) => n.t);
  assert.equal(casse.length, 90);                               // un minuto, una cassa per battito
  for (let i = 1; i < casse.length; i++) assert.ok(Math.abs(casse[i] - casse[i - 1] - 60 / 90) < 1e-9);
  for (const strumenti of STRUMENTI) for (const ritmo of RITMI) for (const durata of [30, 60, 120]) {
    const b = Etna.componi(mese, { strumenti, ritmo, durata, seme: 2 }), chi = strumenti + ' + ' + ritmo;
    assert.equal(b.bpm, 90, chi);
    for (const n of b.note) assert.ok(Math.abs(n.t / b.sedicesimo - Math.round(n.t / b.sedicesimo)) < 1e-6, chi + ' fuori griglia a ' + n.t);
  }
  for (const ritmo of RITMI.filter((r) => Etna.RITMI[r].passi)) {
    const b = Etna.componi(mese, { strumenti: 'orchestra', ritmo, durata: 60, seme: 1 });
    assert.deepEqual([...new Set(b.note.filter((n) => n.ruolo === 'ritmo' && n.voce !== 'piattone').map((n) => n.voce))].sort(), Object.keys(Etna.RITMI[ritmo].passi).sort(), ritmo);
  }
});

test('per stare a tempo nessuna nota si sposta più di un dodicesimo di secondo', () => {
  const brano = Etna.componi(mese, { strumenti: 'campane', ritmo: 'nessuno', durata: 60, seme: 1 });
  mese.scosse.forEach((s, i) => {
    const nota = brano.note.find((n) => n.scossa === i && n.ruolo === 'nota');
    assert.ok(Math.abs(nota.t - s.p * 60) <= 1 / 12 + 1e-9, 'scossa ' + i);
  });
});

test('il tempo del brano si conosce anche senza comporlo', () => {
  for (const ritmo of RITMI) for (const durata of [30, 60, 120]) {
    const opz = { strumenti: 'orchestra', ritmo, durata, seme: 1 }, t = Etna.tempo(mese, opz), b = Etna.componi(mese, opz);
    assert.equal(t.bpm, b.bpm);
    assert.equal(t.sedicesimo, b.sedicesimo);
    assert.equal(t.battito, b.battito);
  }
});

test('la nota di una scossa suonata a mano è la stessa che ha nel brano', () => {
  for (const strumenti of STRUMENTI) {
    const brano = Etna.componi(mese, { strumenti, ritmo: 'nessuno', durata: 60, seme: 1 });
    mese.scosse.forEach((s, i) => {
      const nelBrano = brano.note.find((n) => n.scossa === i && n.ruolo === 'nota'), aMano = Etna.notaScossa(strumenti, s);
      assert.deepEqual([aMano.voce, aMano.hz, aMano.forza, aMano.lato], [nelBrano.voce, nelBrano.hz, nelBrano.forza, nelBrano.lato], strumenti);
    });
  }
});

test('con un secondo strumento ogni scossa ha due voci insieme, e negli echi si alternano', () => {
  const solo = Etna.componi(mese, { strumenti: 'campane', ritmo: 'nessuno', durata: 60, seme: 1 });
  const due = Etna.componi(mese, { strumenti: 'campane', secondo: 'piano', ritmo: 'nessuno', durata: 60, seme: 1 });
  mese.scosse.forEach((s, i) => {
    const note = due.note.filter((n) => n.scossa === i && n.ruolo === 'nota');
    assert.deepEqual(note.map((n) => [n.voce, n.strato]), [['campana', 1], ['piano', 2]]);
    assert.equal(note[0].t, note[1].t);                         // insieme
    assert.equal(note[0].hz, note[1].hz);                       // stessa nota, sulla scala del primo
    assert.ok(Math.abs(note[1].forza - note[0].forza * 0.75) < 1e-12);   // un po' più piano
    const echi = due.note.filter((n) => n.scossa === i && n.ruolo === 'eco').map((n) => n.voce);
    echi.forEach((voce, k) => assert.equal(voce, k % 2 ? 'campana' : 'piano', 'scossa ' + i + ', eco ' + k));
  });
  // Le note del primo strumento restano dove erano: il secondo si aggiunge e prende un eco su due.
  assert.deepEqual(due.note.filter((n) => n.strato === 1 && n.ruolo !== 'eco'), solo.note.filter((n) => n.ruolo !== 'eco'));
  assert.equal(due.note.filter((n) => n.ruolo === 'eco').length, solo.note.filter((n) => n.ruolo === 'eco').length);
  assert.ok(due.note.every((n) => n.strato === 1 || n.strato === 2));
});

test('senza secondo strumento, o con lo stesso del primo, il brano non cambia', () => {
  const base = { strumenti: 'corde', ritmo: 'dub', durata: 60, seme: 3 };
  const solo = Etna.componi(mese, base);
  for (const secondo of [undefined, 'nessuno', 'corde', 'non esiste']) assert.deepEqual(Etna.componi(mese, Object.assign({ secondo }, base)), solo, String(secondo));
  assert.ok(solo.note.every((n) => n.strato === 1));
});

test('ogni coppia di strumenti produce un brano a tempo; dove le due voci coincidono suona una volta sola', () => {
  for (const strumenti of STRUMENTI) for (const secondo of STRUMENTI) {
    const b = Etna.componi(mese, { strumenti, secondo, ritmo: 'house', durata: 60, seme: 1 }), chi = strumenti + ' + ' + secondo;
    for (const n of b.note) assert.ok(Number.isFinite(n.hz) && n.hz > 20 && n.forza > 0 && n.forza <= 1 && Math.abs(n.t / b.sedicesimo - Math.round(n.t / b.sedicesimo)) < 1e-6, chi);
    mese.scosse.forEach((s, i) => {
      const voci = b.note.filter((n) => n.scossa === i && n.ruolo === 'nota').map((n) => n.voce);
      assert.equal(new Set(voci).size, voci.length, chi + ': una voce doppia sulla scossa ' + i);
      const attese = Etna.voci({ strumenti, secondo }, s);       // le stesse che la pagina scrive nella scheda della scossa
      if (Etna.STRUMENTI[strumenti].coroGrave && s.banda === 2 && !attese.includes('coro')) attese.push('coro');
      assert.deepEqual(voci, attese, chi);
    });
  }
});

test('le note suonate a mano sono una per strumento, e quelle di una scossa sono le stesse del brano', () => {
  const opz = { strumenti: 'orchestra', secondo: 'carillon', ritmo: 'nessuno', durata: 60, seme: 1 }, brano = Etna.componi(mese, opz);
  mese.scosse.forEach((s, i) => {
    const aMano = Etna.noteScossa(opz, s), nelBrano = brano.note.filter((n) => n.scossa === i && n.ruolo === 'nota' && n.voce !== 'coro');
    assert.deepEqual(aMano.map((n) => [n.voce, n.hz, n.forza, n.lato, n.strato]), nelBrano.map((n) => [n.voce, n.hz, n.forza, n.lato, n.strato]));
  });
  const libere = Etna.noteLibere(opz, 0.1, -0.4, 0.75);
  assert.deepEqual(libere.map((n) => [n.voce, n.strato, n.lato]), [['campana', 1, -0.4], ['carillon', 2, -0.4]]);
  assert.equal(libere[0].grado, libere[1].grado);
  assert.equal(Etna.noteLibere({ strumenti: 'coro' }, 0.5, 0, 0.75).length, 1);
  assert.deepEqual(Etna.notaLibera('coro', 0.5, 0, 0.75), Etna.noteLibere({ strumenti: 'coro' }, 0.5, 0, 0.75)[0]);
});

test('sulla stampa, in alto le note sono acute e in basso gravi', () => {
  for (const strumenti of STRUMENTI) {
    let prima = Infinity;
    for (let u = 0; u <= 1.0001; u += 0.05) {
      const n = Etna.notaLibera(strumenti, u, 0.3);
      assert.ok(Number.isFinite(n.hz) && n.hz > 20 && n.forza > 0 && n.lato === 0.3, strumenti);
      if (new Set(Etna.STRUMENTI[strumenti].voci).size === 1) { assert.ok(n.hz <= prima, strumenti + ' a ' + u); prima = n.hz; }
    }
  }
});

test('un periodo affollato si asciuga da solo', () => {
  const a = Etna.nuovoArchivio(), da = Date.UTC(2026, 0, 1), tante = [];
  for (let i = 0; i < 300; i++) tante.push({ t: da + i * 0.09 * G, lon: 15, prof: (i * 7) % 20, mag: 1 + (i % 10) / 10, luogo: '' });
  Etna.unisci(a, tante, da, da + 30 * G);
  const brano = Etna.componi(Etna.finestra(a, da, da + 30 * G), { strumenti: 'orchestra', ritmo: 'giorni', durata: 60, seme: 1 });
  assert.equal(brano.note.filter((n) => n.ruolo === 'eco' || n.ruolo === 'ritorno').length, 0);
  assert.ok(brano.note.every((n) => n.breve));
});

test('un periodo lungo batte le settimane, non i giorni, e il tempo resta lo stesso', () => {
  const a = Etna.nuovoArchivio(), da = Date.UTC(2025, 0, 1);
  Etna.unisci(a, [{ t: da + 100 * G, lon: 15, prof: 3, mag: 1, luogo: '' }], da, da + 365 * G);
  const anno = Etna.finestra(a, da, da + 365 * G), brano = Etna.componi(anno, { strumenti: 'percussioni', ritmo: 'giorni', durata: 60, seme: 1 });
  assert.equal(brano.unita, 7);
  assert.ok(brano.note.filter((n) => n.voce === 'battito').length <= 53);
  for (const ritmo of RITMI.filter((r) => Etna.RITMI[r].passi)) {
    assert.equal(Etna.tempo(anno, { ritmo, durata: 60 }).bpm, 90, ritmo);
  }
});

test('i dati inclusi nel sito diventano un brano', () => {
  const archivio = Etna.daPacchetto(globalThis.ETNA_DATI), dati = Etna.finestra(archivio, Math.max(archivio.da, archivio.a - 30 * G), archivio.a);
  const brano = Etna.componi(dati, { strumenti: 'orchestra', ritmo: 'techno', durata: 60, seme: 1 });
  assert.ok(brano.note.length > 0 && brano.note.every((n) => Number.isFinite(n.t) && Number.isFinite(n.hz)));
});
