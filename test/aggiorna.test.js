'use strict';
// Prova lo script che aggiorna i dati contro un servizio finto in locale: nessuna richiesta esce davvero.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { execFile } = require('node:child_process');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'aggiorna-dati.js');
const INTESTAZIONE = '#EventID|Time|Latitude|Longitude|Depth/Km|Author|Catalog|Contributor|ContributorID|MagType|Magnitude|MagAuthor|EventLocationName|EventType';

function servizio(rispondi) {
  return new Promise((pronto) => {
    const s = http.createServer(rispondi);
    s.listen(0, '127.0.0.1', () => pronto(s));
  });
}
function lancia(porta, file, giorni) {
  const ambiente = Object.assign({}, process.env, { ETNA_SERVIZIO: 'http://127.0.0.1:' + porta + '/query', ETNA_FILE: file });
  delete ambiente.ETNA_GIORNI;
  if (giorni) ambiente.ETNA_GIORNI = String(giorni);
  return new Promise((fatto) => {
    execFile(process.execPath, [SCRIPT], { env: ambiente }, (errore, uscita, avvisi) => fatto({ codice: errore ? errore.code : 0, uscita, avvisi }));
  });
}

test('scrive il file con le scosse ricevute', async () => {
  const chieste = [];
  const s = await servizio((domanda, risposta) => {
    const q = new URL(domanda.url, 'http://x').searchParams;
    chieste.push(q.get('starttime'));
    const quando = new Date(Date.parse(q.get('starttime') + 'Z') + 3600e3).toISOString().slice(0, 19);
    risposta.writeHead(200, { 'Content-Type': 'text/plain' });
    risposta.end(INTESTAZIONE + '\n9|' + quando + '.120000|37.7|15.01|4.5|A||||ML|1.7|--|3 km N Prova (CT)|earthquake\n');
  });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'etna-')), 'scosse.js');
  const esito = await lancia(s.address().port, file, 400);
  s.close();
  assert.equal(esito.codice, 0, esito.avvisi);
  assert.equal(chieste.length, 3);                                   // 400 giorni, sei mesi alla volta
  const mondo = {};
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { globalThis: mondo });
  assert.equal(mondo.ETNA_DATI.scosse.length, 3);
  assert.deepEqual(Object.keys(mondo.ETNA_DATI.scosse[0]), ['quando', 'lon', 'profondita', 'magnitudo', 'luogo']);
  assert.equal(mondo.ETNA_DATI.scosse[0].luogo, '3 km N Prova (CT)');
  assert.equal((Date.parse(mondo.ETNA_DATI.al) - Date.parse(mondo.ETNA_DATI.dal)) / 864e5, 400);
});

test('senza altre indicazioni include gli ultimi trenta giorni, con una richiesta sola', async () => {
  let richieste = 0;
  const s = await servizio((domanda, risposta) => { richieste++; risposta.writeHead(204); risposta.end(); });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'etna-')), 'scosse.js');
  const esito = await lancia(s.address().port, file);
  s.close();
  assert.equal(esito.codice, 0, esito.avvisi);
  assert.equal(richieste, 1);
  const mondo = {};
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { globalThis: mondo });
  assert.equal(mondo.ETNA_DATI.scosse.length, 0);
  assert.equal((Date.parse(mondo.ETNA_DATI.al) - Date.parse(mondo.ETNA_DATI.dal)) / 864e5, 30);
});

test('se il servizio non risponde, il file di prima resta e lo script non fallisce', async () => {
  const s = await servizio((domanda, risposta) => { risposta.writeHead(503); risposta.end('fuori servizio'); });
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'etna-')), 'scosse.js');
  fs.writeFileSync(file, 'prima');
  const esito = await lancia(s.address().port, file);
  s.close();
  assert.equal(esito.codice, 0);
  assert.match(esito.avvisi, /Dati non aggiornati/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'prima');
});
