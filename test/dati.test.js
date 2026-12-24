'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../sito/js/dati.js');
const Etna = globalThis.Etna, G = Etna.GIORNO;

const INTESTAZIONE = '#EventID|Time|Latitude|Longitude|Depth/Km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName|EventType';
const riga = (quando, lon, prof, mag, luogo, tipo) => ['1', quando, '37.7', lon, prof, 'A', '', '', '', 'ML', mag, '--', luogo || 'Prova (CT)', tipo || 'earthquake'].join('|');
const risposta = (stato, testo) => ({ status: stato, ok: stato >= 200 && stato < 300, text: async () => testo });
const giorno = (testo) => Date.parse(testo + 'T00:00:00Z');

test('legge il testo del servizio, scarta le righe storte e mette in ordine', () => {
  const scosse = Etna.leggiTestoINGV([INTESTAZIONE,
    riga('2026-12-21T17:57:17.920000', '15.147', '7.4', '1.4', "Sant'Alfio (CT)"),
    riga('2026-12-06T02:51:14.790000', '15.019', '0.4', '2.1'),
    riga('2026-12-07T10:00:00', '15.0', '1.0', '1.0', 'Cava', 'quarry blast'),
    'riga senza senso',
    riga('2026-12-08T10:00:00', 'x', '1.0', '1.0'),
    riga('2026-12-06T02:51:14.790000', '15.019', '0.4', '2.1')].join('\n'));
  assert.equal(scosse.length, 2);
  assert.deepEqual(scosse.map((s) => s.mag), [2.1, 1.4]);
  assert.equal(scosse[1].luogo, "Sant'Alfio (CT)");
  assert.equal(new Date(scosse[0].t).toISOString(), '2026-12-06T02:51:14.000Z');
});

test('segue i nomi delle colonne anche se cambiano ordine', () => {
  const scosse = Etna.leggiTestoINGV('#Magnitude|Time|Longitude|Depth/Km|EventLocationName\n2.5|2026-01-02T03:04:05|14.9|12|Bronte');
  assert.deepEqual(scosse, [{ t: Date.parse('2026-01-02T03:04:05Z'), lon: 14.9, prof: 12, mag: 2.5, luogo: 'Bronte' }]);
});

test('scarica: prova gli indirizzi in ordine e capisce quando non ci sono scosse', async () => {
  const chiesti = [];
  const prendi = async (indirizzo) => {
    chiesti.push(indirizzo);
    if (indirizzo.startsWith('primo')) return risposta(404, '<html>non trovato</html>');
    return risposta(200, INTESTAZIONE + '\n' + riga('2026-03-01T00:00:01', '15', '3', '1.2'));
  };
  const scosse = await Etna.scarica(prendi, ['primo', 'secondo'], giorno('2026-03-01'), giorno('2026-03-02'));
  assert.equal(scosse.length, 1);
  assert.ok(chiesti[0].startsWith('primo?starttime=2026-03-01T00:00:00&endtime=2026-03-02T00:00:00&minlat=37.5'));
  assert.ok(chiesti[1].startsWith('secondo?'));
  assert.deepEqual(await Etna.scarica(async () => risposta(204, ''), ['x'], 0, G), []);
  await assert.rejects(Etna.scarica(async () => risposta(200, '<html>una pagina qualsiasi</html>'), ['x'], 0, G));
  await assert.rejects(Etna.scarica(async () => { throw new Error('rete'); }, ['x', 'y'], 0, G), /rete/);
});

test('scarica: se la risposta è piena fino al limite, divide il periodo e non perde scosse', async () => {
  const tutte = [];
  for (let i = 0; i < 25; i++) tutte.push(giorno('2026-05-01') + i * 0.3 * G + 1000);
  let richieste = 0;
  const prendi = async (indirizzo) => {
    richieste++;
    const q = new URL('http://x/' + indirizzo.slice(indirizzo.indexOf('?'))).searchParams;
    const t0 = Date.parse(q.get('starttime') + 'Z'), t1 = Date.parse(q.get('endtime') + 'Z');
    const dentro = tutte.filter((t) => t >= t0 && t <= t1).reverse().slice(0, +q.get('limit'));
    if (!dentro.length) return risposta(204, '');
    return risposta(200, INTESTAZIONE + '\n' + dentro.map((t) => riga(new Date(t).toISOString().slice(0, 19), '15', '3', '1')).join('\n'));
  };
  const scosse = await Etna.scarica(prendi, ['api'], giorno('2026-05-01'), giorno('2026-05-09'), 10);
  assert.equal(scosse.length, 25);
  assert.ok(richieste > 1);
  assert.deepEqual(scosse.map((s) => s.t), [...scosse.map((s) => s.t)].sort((a, b) => a - b));
});

test("l'archivio sostituisce il tratto ricaricato, toglie i doppioni e rifiuta i buchi", () => {
  const archivio = Etna.nuovoArchivio(), s = (g, mag) => ({ t: giorno(g) + 5000, lon: 15, prof: 2, mag, luogo: '' });
  assert.ok(Etna.unisci(archivio, [s('2026-01-02', 1), s('2026-01-05', 1)], giorno('2026-01-01'), giorno('2026-01-10')));
  assert.ok(Etna.unisci(archivio, [s('2026-01-05', 1.3), s('2026-01-12', 2), s('2026-01-12', 2)], giorno('2026-01-04'), giorno('2026-01-20')));
  assert.deepEqual(archivio.scosse.map((x) => x.mag), [1, 1.3, 2]);
  assert.deepEqual([archivio.da, archivio.a], [giorno('2026-01-01'), giorno('2026-01-20')]);
  assert.equal(Etna.unisci(archivio, [], giorno('2026-03-01'), giorno('2026-03-05')), false);
});

test('il periodo scelto prepara ogni scossa per brano e stampa', () => {
  const archivio = Etna.nuovoArchivio(), da = giorno('2026-02-01'), a = giorno('2026-03-03');
  Etna.unisci(archivio, [
    { t: da + 15 * G, lon: 14.9, prof: 0.4, mag: 1.1, luogo: 'a' },
    { t: da + 20 * G, lon: 15.2, prof: 18.8, mag: 3.6, luogo: 'b' },
    { t: da + 29 * G, lon: 15.0, prof: -1.2, mag: 0.2, luogo: 'c' }], da, a);
  const d = Etna.finestra(archivio, da, a);
  assert.equal(d.giorni, 30);
  assert.equal(d.massima, 3.6);
  assert.deepEqual(d.scosse.map((s) => s.banda), [0, 2, 0]);
  assert.deepEqual(d.scosse.map((s) => s.zitta), [false, true, false]);
  assert.equal(d.scosse[0].p, 0.5);
  assert.equal(d.scosse[2].u, 0);
  assert.ok(d.scosse[0].lato < 0 && d.scosse[1].lato > 0);
  for (const s of d.scosse) assert.ok(s.p >= 0 && s.p < 1 && s.u >= 0 && s.u <= 1 && s.forza > 0 && s.forza <= 1);
  assert.equal(Etna.finestra(archivio, da, da + 7 * G).scosse.length, 0);
});

test('con troppe scosse restano le più forti', () => {
  const archivio = Etna.nuovoArchivio(), da = giorno('2026-02-01'), a = da + 10 * G, tante = [];
  for (let i = 0; i < Etna.MAX_SCOSSE + 50; i++) tante.push({ t: da + i * 1000, lon: 15, prof: 3, mag: i < 50 ? 0.5 : 1 + (i % 7) / 10, luogo: '' });
  Etna.unisci(archivio, tante, da, a);
  const d = Etna.finestra(archivio, da, a);
  assert.equal(d.totale, Etna.MAX_SCOSSE + 50);
  assert.equal(d.scosse.length, Etna.MAX_SCOSSE);
  assert.ok(d.scosse.every((s) => s.mag >= 1));
});

test('le date del periodo portano l’anno due volte solo quando serve', () => {
  assert.deepEqual(Etna.periodo(giorno('2026-11-23'), giorno('2026-12-23')), ['23 nov', '22 dic 2026']);
  assert.deepEqual(Etna.periodo(giorno('2025-12-23'), giorno('2026-12-23')), ['23 dic 2025', '22 dic 2026']);
});

test('il file dei dati incluso nel sito si legge e copre il periodo dichiarato', () => {
  require('../sito/data/scosse.js');
  const archivio = Etna.daPacchetto(globalThis.ETNA_DATI);
  assert.ok(archivio.da < archivio.a);
  assert.equal(archivio.scosse.length, globalThis.ETNA_DATI.scosse.length);
  assert.ok(archivio.scosse.every((s) => s.t >= archivio.da && s.t < archivio.a));
  assert.deepEqual(Etna.daPacchetto(Etna.inPacchetto(archivio.scosse, archivio.da, archivio.a)).scosse, archivio.scosse);
});

test("davanti a 1, 8 e 11 la preposizione prende l'apostrofo", () => {
  assert.equal(Etna.dal('5 dic') + ' ' + Etna.al('11 dic 2026'), "dal 5 dic all'11 dic 2026");
  assert.equal(Etna.dal('8 gen') + ' ' + Etna.al('18 gen 2026'), "dall'8 gen al 18 gen 2026");
  assert.equal(Etna.dal('1 mar') + ' ' + Etna.al('10 mar 2026'), "dall'1 mar al 10 mar 2026");
});

test("l'indirizzo chiede le scosse del riquadro dell'Etna, in formato testo e con un tetto", () => {
  const indirizzo = Etna.indirizzo(Etna.SERVIZIO, giorno('2026-11-23'), giorno('2026-12-23'));
  assert.equal(indirizzo, 'https://webservices.ingv.it/fdsnws/event/1/query?starttime=2026-11-23T00:00:00&endtime=2026-12-23T00:00:00&minlat=37.5&maxlat=37.95&minlon=14.75&maxlon=15.25&format=text&limit=2000');
  assert.ok(Etna.indirizzo('api/scosse?x=1', 0, G, 50).startsWith('api/scosse?x=1&starttime=1970-01-01T00:00:00'));
  assert.ok(Etna.indirizzo('api/scosse', 0, G, 50).endsWith('&limit=50'));
});
