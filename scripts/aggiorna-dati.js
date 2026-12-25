#!/usr/bin/env node
/* Aggiorna data/scosse.js con le scosse degli ultimi 90 giorni, chieste all'INGV.
   Uso:   node scripts/aggiorna-dati.js
          node scripts/aggiorna-dati.js --al=2026-12-25    (fissa l'ultimo giorno, escluso)
   Serve Node 18 o più recente. Non ci sono pacchetti da installare.
   Fonte dei dati: INGV, Osservatorio Nazionale Terremoti (licenza CC BY 4.0). */
'use strict';
const fs = require('fs');
const path = require('path');

require('../js/dati.js');
const Etna = globalThis.Etna;

const GIORNI = 90;
const FILE = path.join(__dirname, '..', 'data', 'scosse.js');
const INTESTAZIONE =
  '/* Le scosse incluse nel sito. Fonte: INGV, Osservatorio Nazionale Terremoti (licenza CC BY 4.0).\n' +
  '   Lo script scripts/aggiorna-dati.js riscrive questo file. Gli orari sono nel tempo universale. */\n';

function ultimoGiorno() {
  const arg = process.argv.find((a) => a.startsWith('--al='));
  if (!arg) return Etna.giorno(Date.now());
  const t = Date.parse(arg.slice(5) + 'T00:00:00Z');
  if (!Number.isFinite(t)) throw new Error('Data non valida: usa --al=AAAA-MM-GG');
  return t;
}

async function prendi(indirizzo) {
  return fetch(indirizzo, { signal: AbortSignal.timeout(60000) });
}

(async () => {
  const a = ultimoGiorno();
  const da = a - GIORNI * Etna.GIORNO;
  console.log('Chiedo all\'INGV le scosse dal ' + new Date(da).toISOString().slice(0, 10) +
    ' al ' + new Date(a).toISOString().slice(0, 10) + ' (escluso)…');
  const scosse = await Etna.scarica(prendi, [Etna.SERVIZIO], da, a);
  const p = Etna.inPacchetto(scosse, da, a);
  const righe = p.scosse.map((s) => '    ' + JSON.stringify(s)).join(',\n');
  const testo = INTESTAZIONE +
    'globalThis.ETNA_DATI = {\n' +
    '  "fonte": ' + JSON.stringify(p.fonte) + ',\n' +
    '  "aggiornato": ' + JSON.stringify(p.aggiornato) + ',\n' +
    '  "dal": ' + JSON.stringify(p.dal) + ',\n' +
    '  "al": ' + JSON.stringify(p.al) + ',\n' +
    '  "scosse": [\n' + righe + '\n  ]\n};\n';
  fs.writeFileSync(FILE, testo, 'utf8');
  console.log('Scritto data/scosse.js: ' + p.scosse.length + ' scosse.');
})().catch((e) => { console.error('Non sono riuscito ad aggiornare i dati: ' + e.message); process.exit(1); });
