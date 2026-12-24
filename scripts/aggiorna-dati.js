#!/usr/bin/env node
/* L'Etna che suona · aggiorna i dati inclusi nel sito
   Scarica dall'INGV le scosse degli ultimi trenta giorni e riscrive sito/data/scosse.js.
   Serve Node 18 o più recente, senza installare niente:

     node scripts/aggiorna-dati.js

   Se l'INGV non risponde, il file di prima resta com'è e lo script finisce senza errore:
   così una pubblicazione su Netlify non si blocca per questo.

   Variabili facoltative:
     ETNA_GIORNI    quanti giorni includere (30 se manca: sono quelli che la pagina mostra)
     ETNA_SERVIZIO  un altro indirizzo del servizio (serve alle prove)
     ETNA_FILE      un altro file da scrivere (serve alle prove) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
require('../sito/js/dati.js');

const Etna = globalThis.Etna, G = Etna.GIORNO;
const FILE = process.env.ETNA_FILE || path.join(__dirname, '..', 'sito', 'data', 'scosse.js');
const GIORNI = Math.max(7, Math.min(3660, Number(process.env.ETNA_GIORNI) || 30));
const SERVIZIO = process.env.ETNA_SERVIZIO || Etna.SERVIZIO;

async function principale() {
  const a = Etna.giorno(Date.now()), da = a - GIORNI * G, archivio = Etna.nuovoArchivio();
  const prendi = (indirizzo) => fetch(indirizzo, {
    headers: { 'User-Agent': 'etna-che-suona (aggiornamento dei dati)' },
    signal: AbortSignal.timeout(30000)
  });
  // Sei mesi alla volta, una richiesta dopo l'altra.
  for (let t = da; t < a; t += 183 * G) {
    const fine = Math.min(a, t + 183 * G);
    Etna.unisci(archivio, await Etna.scarica(prendi, [SERVIZIO], t, fine), t, fine);
  }
  const pacchetto = Etna.inPacchetto(archivio.scosse, da, a);
  const righe = pacchetto.scosse.map((s) => '    ' + JSON.stringify(s)).join(',\n');
  fs.writeFileSync(FILE,
    '/* Le scosse incluse nel sito. Fonte: INGV, Osservatorio Nazionale Terremoti (licenza CC BY 4.0).\n' +
    '   Lo script scripts/aggiorna-dati.js riscrive questo file. Gli orari sono nel tempo universale. */\n' +
    'globalThis.ETNA_DATI = {\n' +
    '  "fonte": ' + JSON.stringify(pacchetto.fonte) + ',\n' +
    '  "aggiornato": ' + JSON.stringify(pacchetto.aggiornato) + ',\n' +
    '  "dal": ' + JSON.stringify(pacchetto.dal) + ',\n' +
    '  "al": ' + JSON.stringify(pacchetto.al) + ',\n' +
    '  "scosse": [\n' + righe + '\n  ]\n};\n');
  console.log('Scritte ' + pacchetto.scosse.length + ' scosse dal ' + Etna.data(da, true) + ' al ' + Etna.data(a - 1, true) + ' in ' + FILE);
}

principale().catch((errore) => {
  console.warn('Dati non aggiornati (' + errore.message + '). Resta il file di prima.');
});
