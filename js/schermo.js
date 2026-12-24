/* L'Etna che suona · stampa a tutto schermo
   La stampa copre la pagina; dove il browser lo permette si nascondono anche le sue barre. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const radice = document.documentElement;
  function apri(si) {
    radice.classList.toggle('pieno', si);
    $('intero').textContent = si ? 'Chiudi' : 'Schermo intero';
    $('intero').setAttribute('aria-pressed', String(si));
    // Il riquadro di alcune app non concede lo schermo intero vero: resta la stampa che copre la pagina.
    try {
      const p = si ? radice.requestFullscreen && radice.requestFullscreen() : document.fullscreenElement && document.exitFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* va bene così */ }
  }
  $('intero').addEventListener('click', () => apri(!radice.classList.contains('pieno')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && radice.classList.contains('pieno')) apri(false); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && radice.classList.contains('pieno')) apri(false); });
  // Ascolta anche da qui: stesso comando e stessa scritta del bottone grande.
  $('ascolta-qui').addEventListener('click', () => $('ascolta').click());
  new MutationObserver(() => { $('ascolta-qui').textContent = $('ascolta').textContent; }).observe($('ascolta'), { childList: true });
})();
