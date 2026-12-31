// Scarica da Open-Meteo il vento sulla cima dell'Etna e lo salva in data/vento.json.
import { writeFile, mkdir } from 'node:fs/promises';
const url = 'https://api.open-meteo.com/v1/forecast?latitude=37.751&longitude=14.993&elevation=3300' +
  '&hourly=wind_speed_10m,wind_direction_10m,temperature_2m,precipitation,snowfall&past_days=92&forecast_days=1&timezone=UTC';
for (let prova = 1; ; prova++) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('errore ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const { hourly } = await r.json();
    if (!hourly?.time?.length || !hourly.wind_speed_10m.some(Number.isFinite)) throw new Error('risposta senza vento');
    await mkdir('data', { recursive: true });
    await writeFile('data/vento.json', JSON.stringify({ fonte: 'Open-Meteo (CC BY 4.0)', aggiornato: new Date().toISOString(), hourly }));
    console.log('Salvate ' + hourly.time.length + ' ore');
    break;
  } catch (e) {
    console.error('Tentativo ' + prova + ': ' + e.message);
    if (prova === 5) process.exit(1);
    await new Promise((ok) => setTimeout(ok, prova * 60000));
  }
}
