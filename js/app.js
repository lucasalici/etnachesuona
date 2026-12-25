/* L'Etna che suona · pagina
   Tiene insieme le tre scelte (il periodo, la musica, la stampa) e il gioco:
   la stampa si muove con il brano e si può suonare con le dita. */
(function () {
  'use strict';
  const Etna = window.Etna, G = Etna.GIORNO, $ = (id) => document.getElementById(id);
  const CHIAVE = 'etna-che-suona:';
  const VISTA = 90;   // i giorni sulla linea del tempo: sempre gli ultimi novanta
  const LUNGHEZZE = [[7, '1 settimana'], [14, '2 settimane'], [30, '1 mese'], [90, '3 mesi']];
  const DURATE = [[30, '30 secondi'], [60, '1 minuto'], [120, '2 minuti']];
  // Dove chiedere le scosse: l'INGV, direttamente.
  const BASI = [Etna.SERVIZIO];
  const VOCI = { campana: 'la campana', corda: 'la corda', tamburo: 'il tamburo', coro: 'il coro', legno: 'il legno', carillon: 'il carillon',
    piano: 'il piano elettrico', sintesi: 'il synth acido', velluto: 'il synth morbido', quadra: "l'onda quadra",
    marranzano: 'il marranzano', friscaletto: 'il friscaletto' };
  const senzaArticolo = (voce) => VOCI[voce].replace(/^(il |la |l')/, '');
  // Le voci del ritmo che fanno battere la stampa.
  const BATTITI = { cassa: 1, cassa8: 1, battito: 1 };
  const calmo = window.matchMedia('(prefers-reduced-motion: reduce)');
  const densita = () => Math.min(2, window.devicePixelRatio || 1);
  const incorniciata = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
  const crea = (tag, testo) => { const e = document.createElement(tag); if (testo !== undefined) e.textContent = testo; return e; };
  const secondi = () => performance.now() / 1000;

  /* ---------- Le scelte, ricordate da una visita all'altra ---------- */
  const scelte = { strumenti: 'orchestra', secondo: 'nessuno', ritmo: 'giorni', durata: 60, stile: 'linee', colore: 'nero-arancio-perla', formato: 'poster', seme: 1, lunga: 30, ripeti: false, giro: false };
  function ritrova() {
    try {
      const v = JSON.parse(localStorage.getItem(CHIAVE + 'scelte')) || {};
      // I nomi della prima versione, quando strumenti e ritmo erano una scelta sola.
      const prima = { tamburi: ['percussioni', 'giorni'], techno: ['acido', 'techno'] }[v.suono];
      if (!v.strumenti && v.suono) { v.strumenti = prima ? prima[0] : v.suono; v.ritmo = prima ? prima[1] : 'giorni'; }
      if (v.colore === 'carta') v.colore = 'perla';
      v.colore = Etna.VECCHI[v.colore] || v.colore;
      if (Etna.STRUMENTI[v.strumenti]) scelte.strumenti = v.strumenti;
      if (Etna.STRUMENTI[v.secondo] && v.secondo !== scelte.strumenti) scelte.secondo = v.secondo;
      if (Etna.RITMI[v.ritmo]) scelte.ritmo = v.ritmo;
      if (DURATE.some((d) => d[0] === v.durata)) scelte.durata = v.durata;
      if (Etna.STILI[v.stile]) scelte.stile = v.stile;
      if (String(v.colore).split('-').length === 3 && String(v.colore).split('-').every((n) => Etna.hexDi(n))) scelte.colore = v.colore;
      if (Etna.FORMATI[v.formato]) scelte.formato = v.formato;
      if (Number.isInteger(v.seme) && v.seme > 0 && v.seme < 100000) scelte.seme = v.seme;
      if (LUNGHEZZE.some((l) => l[0] === v.lunga)) scelte.lunga = v.lunga;
      scelte.ripeti = v.ripeti === true; scelte.giro = v.giro === true;
    } catch (e) { /* restano le scelte di partenza */ }
  }
  function ricorda() { try { localStorage.setItem(CHIAVE + 'scelte', JSON.stringify(scelte)); } catch (e) { /* senza memoria si va avanti lo stesso */ } }

  /* ---------- L'archivio e il periodo scelto ---------- */
  let archivio = Etna.daPacchetto(window.ETNA_DATI);
  if (archivio.da === null) archivio.da = archivio.a = Etna.giorno(Date.now()) - VISTA * G;
  let vista1 = archivio.a;      // dove finisce la linea del tempo
  let f0 = null;                // dove comincia il periodo scelto
  let segue = true;             // finché non lo sposti, il periodo segue l'ultimo giorno
  let dati = null;

  // Ciò che si muove: quando ha suonato ogni scossa, il battito, il volume, i punti toccati.
  const vita = { t: 0, suona: false, battito: 0, eta: 9, scuoti: 0, volume: 0, bassi: 0, onda: null, quando: null, forza: null, tocchi: [] };

  const vista0 = () => Math.max(vista1 - VISTA * G, archivio.da);
  const giorniVista = () => Math.max(1, Math.round((vista1 - vista0()) / G));
  const lunga = () => Math.min(scelte.lunga, giorniVista());

  function ritaglia() {
    const L = lunga() * G;
    if (f0 === null || segue) f0 = vista1 - L;
    f0 = Math.max(vista0(), Math.min(vista1 - L, Etna.giorno(f0)));
    dati = Etna.finestra(archivio, f0, f0 + L);
    vita.quando = new Float64Array(dati.scosse.length); vita.forza = new Float32Array(dati.scosse.length);
  }

  /* ---------- Testi ---------- */
  const profondita = (s) => s.prof < 0 ? 'sopra il livello del mare' : 'a ' + Etna.numero(s.prof) + ' km di profondità';
  const quante = (n) => n === 1 ? '1 scossa' : n.toLocaleString('it-IT') + ' scosse';
  const haSecondo = () => scelte.secondo !== 'nessuno' && scelte.secondo !== scelte.strumenti;

  function testi() {
    const n = dati.scosse.length, [dal, al] = Etna.periodo(dati.t0, dati.t1), quando = Etna.dal(dal) + ' ' + Etna.al(al);
    let frase;
    if (!n) frase = "Nessuna scossa registrata sull'Etna " + quando + '. Resta il respiro di fondo.';
    else if (dati.totale > n) frase = quando[0].toUpperCase() + quando.slice(1) + " sull'Etna sono state registrate " + dati.totale.toLocaleString('it-IT') + ' scosse: qui suonano le ' + n + ' più forti.';
    else if (n === 1) frase = "Una scossa registrata sull'Etna " + quando + ' diventa un brano e una stampa.';
    else frase = n + (dati.massima < 3 ? ' piccole' : '') + " scosse registrate sull'Etna " + quando + ' diventano un brano e una stampa. La più forte è di magnitudo ' + Etna.numero(dati.massima) + '.';
    $('intro').textContent = frase;
    $('stampa').setAttribute('aria-label', 'Stampa in stile ' + Etna.STILI[scelte.stile].nome + ': ' + quante(n) + ' ' + quando + '. Toccala per suonarla.');
    const v0 = vista0(), box = $('tempo');
    box.setAttribute('aria-valuemax', String(giorniVista() - lunga()));
    box.setAttribute('aria-valuenow', String(Math.round((f0 - v0) / G)));
    box.setAttribute('aria-valuetext', quando + ', ' + quante(dati.totale));
    $('arco').textContent = dal + ' - ' + al + ' · ' + quante(dati.totale);
  }

  // Chi suona una scossa: uno strumento, o due.
  const chiSuona = (s) => { const voci = Etna.voci(scelte, s).map((v) => VOCI[v]); return voci.length > 1 ? 'Suonano ' + voci.join(' e ') + '.' : 'Suona ' + voci[0] + '.'; };
  const frase = (s) => Etna.data(s.t) + ': magnitudo ' + Etna.numero(s.mag) + ', ' + profondita(s) + '. ' + (s.luogo ? s.luogo + '. ' : '') +
    (s.zitta ? 'Qui la musica tace.' : chiSuona(s));

  function elenco() {
    $('righe').replaceChildren(...dati.scosse.map((s, i) => {
      const riga = crea('li'), b = crea('button'), dove = crea('span', s.luogo || 'Etna');
      b.type = 'button';
      dove.append(crea('small', (s.prof < 0 ? 'sopra il livello del mare' : Etna.numero(s.prof) + ' km') + ' · ' + (s.zitta ? 'in silenzio' : Etna.voci(scelte, s).map(senzaArticolo).join(' e '))));
      b.append(crea('span', Etna.data(s.t)), crea('b', Etna.numero(s.mag)), dove);
      b.addEventListener('click', () => {
        ferma();
        Etna.assaggia(dati, i, scelte);
        $('adesso').textContent = frase(s);
        accendi(i, s);
      });
      riga.append(b);
      return riga;
    }));
    $('nota-elenco').textContent = !dati.scosse.length ? 'In questo periodo non ci sono scosse.'
      : 'Tocca una riga per sentire la sua nota. Il numero grande è la magnitudo.' + (dati.totale > dati.scosse.length ? ' Sono le ' + dati.scosse.length + ' più forti su ' + dati.totale.toLocaleString('it-IT') + '.' : '');
  }

  /* ---------- La stampa e le miniature degli stili ---------- */
  const tela = Etna.creaTela($('stampa'));
  let av = null;
  const mini = Object.keys(Etna.STILI).map((stile) => {
    const bottone = crea('button'), canvas = crea('canvas');
    bottone.type = 'button'; bottone.setAttribute('role', 'radio');
    bottone.append(canvas, crea('span', Etna.STILI[stile].nome));
    bottone.addEventListener('click', () => { if (scelte.stile !== stile) { scelte.stile = stile; cambiaStampa(true); } });
    $('stili').append(bottone);
    return { stile, bottone, canvas, tela: Etna.creaTela(canvas) };
  });
  $('stili').addEventListener('keydown', (e) => {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    const nomi = mini.map((m) => m.stile), prossimo = mini[(nomi.indexOf(scelte.stile) + passo + nomi.length) % nomi.length];
    scelte.stile = prossimo.stile; cambiaStampa(true); prossimo.bottone.focus();
  });

  // La nitidezza della stampa sullo schermo. Se mentre il brano suona i fotogrammi rallentano, scende di mezzo punto.
  // Se dopo il calo il ritmo dei fotogrammi non migliora, il limite era altrove (per esempio il risparmio energetico
  // del telefono): la nitidezza torna com'era e non si riprova. Quando il brano si ferma torna comunque piena.
  let qualita = 2, quadroMedio = 0.016, quadriLenti = 0, ultimoQuadro = 0, prova = null, rinuncia = false;
  const nitidezza = () => Etna.LEGGERO ? Math.min(1, 720 / Math.max(1, $('stampa').clientWidth)) : Math.min(densita(), qualita);
  function nitidezzaPiena() { qualita = 2; quadriLenti = 0; quadroMedio = 0.016; prova = null; rinuncia = false; }

  // Prepara la stampa con le scelte di adesso. Con "passaggio" sfuma da quella di prima.
  function disegna(passaggio) {
    const c = $('stampa');
    if (passaggio && !calmo.matches) tela.passaggio();
    c.style.setProperty('--rapporto', Etna.FORMATI[scelte.formato].rapporto);
    tela.imposta(dati, scelte);
    tela.misura(c.clientWidth * nitidezza());
    quadro();
  }

  function miniature() {
    for (const m of mini) {
      m.canvas.style.aspectRatio = '1 / ' + Etna.FORMATI[scelte.formato].rapporto;
      m.tela.imposta(dati, Object.assign({}, scelte, { stile: m.stile, mini: true }));
      m.tela.misura(Math.max(60, m.canvas.clientWidth) * densita());
      m.tela.disegna(null, null, null);
    }
  }

  /* ---------- Il fotogramma: quello che si muove ---------- */
  let esecuzione = null, giro = 0, giri = 0, prossimaNota = 0, sentite = 0, tBattito = -9, tScuoti = -9, fScuoti = 0, vivoFino = 0, giroStili = 0;

  function anima() { if (!giro) giro = requestAnimationFrame(fotogramma); }
  // Disegna subito un fotogramma e, se qualcosa si sta muovendo, continua.
  function quadro() { cancelAnimationFrame(giro); giro = 0; fotogramma(); }

  function fotogramma() {
    giro = 0;
    // In modalità leggera al massimo una ventina di fotogrammi al secondo: il resto del processore serve al suono.
    if (Etna.LEGGERO && esecuzione && secondi() - ultimoQuadro < 0.045) { anima(); return; }
    const ora = secondi(), passato = ora - ultimoQuadro;
    let cursore = null;
    vita.t = ora; ultimoQuadro = ora;
    if (esecuzione && passato < 0.25) {
      quadroMedio += (passato - quadroMedio) * 0.1;
      if (prova) {                                          // dopo un calo di nitidezza: è servito?
        if (++prova.quadri > 50) {
          if (quadroMedio > prova.prima * 0.85) { qualita = prova.qualita; rinuncia = true; tela.misura($('stampa').clientWidth * nitidezza()); }
          prova = null; quadriLenti = 0;
        }
      } else if (!rinuncia && !Etna.LEGGERO) {
        quadriLenti = quadroMedio > 0.027 ? quadriLenti + 1 : Math.max(0, quadriLenti - 2);
        if (quadriLenti > 40 && nitidezza() > 1) {          // meno di 37 fotogrammi al secondo per un po': si prova con una stampa meno nitida
          prova = { prima: quadroMedio, qualita: nitidezza(), quadri: 0 };
          qualita = Math.max(1, nitidezza() - 0.5);
          tela.misura($('stampa').clientWidth * nitidezza());
        }
      }
    }
    if (esecuzione) {
      const s = esecuzione.tempo(), brano = esecuzione.brano, D = brano.durata, n = dati.scosse.length;
      if (esecuzione.giro !== giri) {                          // il brano è ripartito, un poco diverso: la stampa si riapre dal cratere
        giri = esecuzione.giro; prossimaNota = 0; sentite = 0; giroStili = 0;
        av.fill(0); vita.quando.fill(0); vita.forza.fill(0);
        tela.passaggio(); tela.ricomincia(); mostraGiro();
      }
      // Le note appena passate: accendono la loro scossa, fanno battere e scuotere la stampa.
      while (prossimaNota < brano.note.length && brano.note[prossimaNota].t <= s) {
        const nota = brano.note[prossimaNota++], quando = ora - (s - nota.t);
        if (nota.ruolo === 'ritmo') { if (BATTITI[nota.voce]) tBattito = quando; continue; }
        if (nota.scossa < 0 || nota.ruolo === 'silenzio') continue;
        if (nota.strato === 2 && nota.ruolo === 'nota') continue;   // il secondo strumento suona insieme al primo: la stampa si è già accesa
        vita.quando[nota.scossa] = quando; vita.forza[nota.scossa] = nota.ruolo === 'nota' ? nota.forza : nota.forza * 0.8;
        if (nota.ruolo === 'nota' && nota.forza > 0.45) { tScuoti = quando; fScuoti = nota.forza * Math.min(1, 40 / n); }   // con tante scosse la stampa si scuote meno
      }
      const comparsa = n > 150 ? 0.8 : n > 60 ? 1.2 : 1.8;   // con tante scosse ognuna compare più in fretta
      dati.scosse.forEach((e, i) => {
        const dopo = s - e.p * D;
        if (dopo <= 0) return;
        if (av[i] === 0) { sentite++; $('adesso').textContent = n > 40 ? Etna.data(e.t) + ': scossa ' + sentite + ' di ' + n + '.' : frase(e); }
        av[i] = calmo.matches ? 1 : Math.min(1, dopo / comparsa);
      });
      cursore = s / D;
      // Il giro degli stili: a intervalli regolari la stampa passa allo stile seguente.
      if (scelte.giro && !calmo.matches) {
        const tappa = Math.floor(s / Math.max(8, D / 5));
        if (tappa > giroStili) {
          giroStili = tappa;
          const nomi = Object.keys(Etna.STILI);
          scelte.stile = nomi[(nomi.indexOf(scelte.stile) + 1) % nomi.length];
          tela.passaggio(); tela.imposta(dati, scelte); comandi(); testi();
        }
      }
      if (!scelte.ripeti && s > brano.fine) {
        ferma('Finito. Prova altri strumenti, un altro ritmo o un altro stile.');
        return;
      }
    }
    vita.suona = !!esecuzione;
    vita.eta = ora - tBattito; vita.battito = esecuzione ? Math.exp(-Math.max(0, vita.eta) * 6) : 0;
    vita.scuoti = esecuzione ? fScuoti * Math.exp(-Math.max(0, ora - tScuoti) * 5) : 0;
    if (vita.scuoti < 0.01) vita.scuoti = 0;
    const m = Etna.misura();
    vita.volume += (m.volume - vita.volume) * 0.3; vita.bassi += (m.bassi - vita.bassi) * 0.3;
    vita.onda = esecuzione ? m.onda : null;
    while (vita.tocchi.length && ora - vita.tocchi[0].t0 > 1.2) vita.tocchi.shift();
    tela.disegna(esecuzione ? av : null, cursore, calmo.matches ? null : vita);
    const vivo = !!esecuzione || tela.vivo() || ora < vivoFino;
    spia(vivo);
    if (vivo) anima();
  }

  // La spia: se la stampa è fuori dallo schermo mentre si muove, una copia piccola resta in un angolo.
  let fuori = false;
  function spia(vivo) {
    const mostra = fuori && vivo, box = $('spia');
    if (box.hidden === mostra) box.hidden = !mostra;
    if (!mostra) return;
    $('spia-ferma').hidden = !esecuzione;
    const c = $('spia-tela'), grande = $('stampa'), W = 280, H = Math.round(W * grande.height / Math.max(1, grande.width));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    c.getContext('2d').drawImage(grande, 0, 0, W, H);
  }
  if (window.IntersectionObserver) {
    new IntersectionObserver((voci) => { fuori = !voci[voci.length - 1].isIntersecting; if (!fuori) $('spia').hidden = true; }, { threshold: 0.12 }).observe($('stampa'));
  }
  $('spia-torna').addEventListener('click', () => $('stampa').scrollIntoView({ behavior: calmo.matches ? 'auto' : 'smooth', block: 'center' }));
  $('spia-ferma').addEventListener('click', () => ferma('Fermato.'));

  /* ---------- Ascoltare ---------- */
  // Con il brano che si ripete: il giro in corso, con il suo strumento, sul comando e sotto.
  function mostraGiro() {
    const st = esecuzione && scelte.ripeti ? esecuzione.strumenti : null, riga = $('giro-ora');
    for (const b of $('strumenti').children) { if (st && b.value === st) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    riga.hidden = !st;
    if (st) riga.textContent = 'Giro ' + (giri + 1) + ': suona ' + Etna.STRUMENTI[st].nome.toLowerCase() + '.';
  }
  let sospeso = false;
  function ferma(messaggio) {
    if (!esecuzione) return;
    esecuzione.ferma(); esecuzione = null; mostraGiro();
    $('ascolta').textContent = 'Ascolta';
    document.body.classList.remove('suona');
    if (messaggio) $('adesso').textContent = messaggio;
    nitidezzaPiena();
    tela.misura($('stampa').clientWidth * nitidezza());
    quadro();
    if (sospeso) { sospeso = false; setTimeout(tutto, 0); }
  }
  // Senza "da" è il tasto: parte dall'inizio, oppure ferma. Con "da" riparte da quel punto del brano.
  function ascolta(da) {
    if (esecuzione && da === undefined) { ferma('Fermato.'); return; }
    const n = dati.scosse.length, daCapo = !da;
    try { esecuzione = Etna.suona(dati, scelte, da || 0, da === undefined ? 0 : giri); giri = esecuzione.giro; }
    catch (e) { esecuzione = null; $('adesso').textContent = 'Qui il suono non parte. Prova ad aprire la pagina in un altro browser.'; $('ascolta').textContent = 'Ascolta'; document.body.classList.remove('suona'); return; }
    prossimaNota = 0;
    while (prossimaNota < esecuzione.brano.note.length && esecuzione.brano.note[prossimaNota].t < (da || 0)) prossimaNota++;
    if (daCapo || !av || av.length !== n) {
      av = new Float32Array(n); sentite = 0; giroStili = 0; tela.ricomincia();
      vita.quando.fill(0); vita.forza.fill(0);
      $('adesso').textContent = n ? 'In ascolto…' : 'In ascolto: solo il respiro di fondo.';
    }
    $('ascolta').textContent = 'Ferma';
    document.body.classList.add('suona');
    mostraGiro();
    anima();
  }
  // Cambiare strumenti, ritmo o durata mentre suona: il brano riprende dallo stesso punto.
  function cambiaMusica() {
    ricorda(); elenco(); comandi();
    if (!esecuzione) return;
    const punto = Math.max(0, esecuzione.tempo()) / esecuzione.brano.durata * scelte.durata;
    esecuzione.ferma(); esecuzione = null;
    if (punto >= scelte.durata) { ascolta(0); return; }
    ascolta(Math.max(0.001, punto));
  }

  /* ---------- Suonare la stampa con le dita ---------- */
  let dito = null, inAttesa = null;
  // Accende sulla stampa il segno di una scossa (e ne fa partire i cerchi).
  function accendi(i, s) {
    const ora = secondi();
    vita.quando[i] = ora; vita.forza[i] = s.zitta ? 0.5 : Math.max(0.4, s.forza);
    vivoFino = Math.max(vivoFino, ora + 2.8); anima();
  }
  // Suona le note di un tocco: una per strumento scelto.
  function suona(note) {
    try {
      if (Etna.pronto()) { note.forEach(Etna.tocca); return; }
      Etna.contesto(); inAttesa = note;    // su iPhone il suono parte solo quando il dito si alza
    } catch (e) { /* senza suono resta il segno sulla stampa */ }
  }
  // Le scelte di adesso: con il brano che cambia strumento, chi suona sopra usa quello del giro.
  const suonano = () => esecuzione && esecuzione.strumenti && esecuzione.strumenti !== scelte.strumenti ? Object.assign({}, scelte, { strumenti: esecuzione.strumenti }) : scelte;
  function tocco(e, primo) {
    const p = tela.punto(e.clientX, e.clientY), i = tela.vicina(p.x, p.y, p.raggio), ora = secondi();
    if (i >= 0) {                           // sopra una scossa: suona la sua nota e dice che cos'è
      if (i === dito.scossa) return;
      const s = dati.scosse[i];
      dito.scossa = i; dito.grado = null;
      if (!s.zitta) suona(Etna.noteScossa(suonano(), s));
      if (!esecuzione) $('adesso').textContent = frase(s);
      accendi(i, s);
      return;
    }
    dito.scossa = -1;
    const note = Etna.noteLibere(suonano(), p.u, p.lato, 0.75);
    if (!primo && (note[0].grado === dito.grado || ora - dito.quando < 0.07)) return;   // una nota nuova solo quando cambia
    dito.grado = note[0].grado; dito.quando = ora;
    suona(note);
    vita.tocchi.push({ x: p.x, y: p.y, t0: ora });
    vivoFino = Math.max(vivoFino, ora + 1.3); anima();
  }
  $('stampa').addEventListener('pointerdown', (e) => {
    if (e.button) return;
    dito = { id: e.pointerId, scossa: -1, grado: null, quando: 0 };
    try { $('stampa').setPointerCapture(e.pointerId); } catch (err) { /* non serve su tutti i browser */ }
    tocco(e, true);
  });
  $('stampa').addEventListener('pointermove', (e) => { if (dito && dito.id === e.pointerId) tocco(e, false); });
  ['pointerup', 'pointercancel'].forEach((nome) => $('stampa').addEventListener(nome, (e) => {
    if (inAttesa && nome === 'pointerup') { try { Etna.contesto(); inAttesa.forEach(Etna.tocca); } catch (err) { /* senza suono */ } }
    inAttesa = null;
    if (dito && dito.id === e.pointerId) dito = null;
  }));
  // Il clic è il gesto che ogni browser accetta per dare il via al suono.
  $('stampa').addEventListener('click', () => { try { Etna.contesto(); } catch (err) { /* senza suono */ } });

  /* ---------- La linea del tempo: gli ultimi trenta giorni ---------- */
  function storia() {
    const c = $('storia'), box = $('tempo'), w = box.clientWidth, h = box.clientHeight, d = densita();
    if (!w) return;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const g = c.getContext('2d'), v0 = vista0(), giorni = giorniVista(), px = w / giorni, conta = Etna.conteggi(archivio, v0, vista1), base = h - 24;
    const T = Etna.TONI;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    let massimo = 1;
    for (let i = 0; i < giorni; i++) massimo = Math.max(massimo, conta.quante[i]);
    for (let i = 0; i < giorni; i++) {
      if (!conta.quante[i]) continue;
      const alta = Math.max(4, Math.sqrt(conta.quante[i] / massimo) * (base - 12));
      g.fillStyle = conta.forte[i] >= Etna.SOGLIA_SILENZIO ? T.perla : 'rgba(226,123,69,' + (0.6 + 0.4 * Math.min(1, Math.max(0, conta.forte[i]) / 3)) + ')';
      g.fillRect(i * px + (px > 4 ? 1 : 0), base - alta, Math.max(1, px - (px > 4 ? 2 : 0)), alta);
    }
    g.fillStyle = 'rgba(232,223,206,0.5)'; g.fillRect(0, base, w, 1);
    // Le etichette: i lunedì.
    g.font = '13px "Instrument Sans", system-ui, sans-serif'; g.textBaseline = 'alphabetic';
    let libero = 0;
    for (let t = Math.ceil(v0 / G) * G; t < vista1; t += G) {
      if (new Date(t).getUTCDay() !== 1) continue;
      const x = (t - v0) / G * px, testo = Etna.data(t), largo = g.measureText(testo).width;
      g.fillStyle = 'rgba(232,223,206,0.5)'; g.fillRect(x, base, 1, 5);
      if (x + 3 < libero || x + 3 + largo > w) continue;
      g.fillStyle = T.perla; g.fillText(testo, x + 3, h - 6); libero = x + largo + 12;
    }
    // Il riquadro del periodo scelto: giallo, come tutto ciò che è vivo.
    const x0 = (f0 - v0) / G * px, lw = Math.max(3, lunga() * px);
    g.fillStyle = 'rgba(245,179,1,0.16)'; g.fillRect(x0, 0, lw, base);
    g.strokeStyle = T.giallo; g.lineWidth = 2; g.strokeRect(x0 + 1, 1, lw - 2, base - 1);
  }

  let presa = 0, trascina = false;
  function sposta(nuovo) {
    const L = lunga() * G, stretto = Math.max(vista0(), Math.min(vista1 - L, Etna.giorno(nuovo)));
    if (stretto === f0) return;
    f0 = stretto; segue = false;
    periodoCambiato();
  }
  function sottoIlDito(e) {
    const r = $('tempo').getBoundingClientRect();
    return (e.clientX - r.left) / r.width * giorniVista();
  }
  $('tempo').addEventListener('pointerdown', (e) => {
    const box = $('tempo'), g = sottoIlDito(e), inizio = (f0 - vista0()) / G;
    presa = g >= inizio && g <= inizio + lunga() ? g - inizio : lunga() / 2;
    trascina = true;
    try { box.setPointerCapture(e.pointerId); } catch (err) { /* non serve su tutti i browser */ }
    sposta(vista0() + Math.round(g - presa) * G);
  });
  $('tempo').addEventListener('pointermove', (e) => { if (trascina) sposta(vista0() + Math.round(sottoIlDito(e) - presa) * G); });
  ['pointerup', 'pointercancel'].forEach((nome) => $('tempo').addEventListener(nome, () => { trascina = false; }));
  $('tempo').addEventListener('keydown', (e) => {
    const L = lunga(), passo = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -L, PageUp: L }[e.key];
    if (e.key === 'Home') { e.preventDefault(); sposta(vista0()); return; }
    if (e.key === 'End') { e.preventDefault(); sposta(vista1); return; }
    if (!passo) return;
    e.preventDefault();
    sposta(f0 + passo * (e.shiftKey ? 7 : 1) * G);
  });

  /* ---------- Aggiornare tutto ---------- */
  let attesa = 0, lento = 0;
  // A ogni spostamento del periodo: subito l'essenziale, il resto appena ci si ferma.
  function periodoCambiato() {
    if (attesa) return;
    attesa = requestAnimationFrame(() => {
      attesa = 0;
      ferma(); ritaglia(); disegna(); storia(); testi();
      clearTimeout(lento);
      lento = setTimeout(() => { miniature(); elenco(); comandi(); }, 160);
    });
  }
  function tutto() { ferma(); ritaglia(); disegna(); storia(); testi(); miniature(); elenco(); comandi(); }
  function cambiaStampa(passaggio) { ricorda(); disegna(passaggio); miniature(); comandi(); testi(); }

  function premuti(id, valore) { for (const b of $(id).children) b.setAttribute('aria-pressed', String(b.value === String(valore))); }
  function comandi() {
    for (const m of mini) { m.bottone.setAttribute('aria-checked', String(m.stile === scelte.stile)); m.bottone.tabIndex = m.stile === scelte.stile ? 0 : -1; }
    // Una lunghezza si può scegliere se i giorni noti la coprono.
    let scelta = LUNGHEZZE[0][0];
    for (const [giorni] of LUNGHEZZE) if (giorni <= scelte.lunga && giorni <= giorniVista()) scelta = giorni;
    for (const b of $('lunghezze').children) { b.setAttribute('aria-pressed', String(+b.value === scelta)); b.disabled = +b.value > giorniVista(); }
    premuti('strumenti', scelte.strumenti); premuti('secondi', scelte.secondo); premuti('ritmi', scelte.ritmo); premuti('durate', scelte.durata);
    const tre = scelte.colore.split('-');
    RUOLI.forEach(([id], k) => {
      premuti(id, tre[k]);
      for (const b of $(id).children) b.disabled = k > 0 && b.value === tre[0];    // il colore della carta non si vede sulla carta
    });
    $('nota-colori').textContent = RUOLI.map(([, nome], k) => nome + ': ' + Etna.nomeColore(tre[k]).toLowerCase()).join('. ') + '.';
    RUOLI.forEach(([id], k) => { const c = $(id + '-sfuma'); if (c && document.activeElement !== c) c.value = String(posizione(tre[k])); });
    premuti('formati', scelte.formato);
    for (const b of $('secondi').children) b.disabled = b.value === scelte.strumenti;   // il secondo strumento è sempre un altro
    $('ripeti').setAttribute('aria-pressed', String(scelte.ripeti)); $('giro').setAttribute('aria-pressed', String(scelte.giro));
    $('nota-strumenti').textContent = Etna.STRUMENTI[scelte.strumenti].nota;
    $('nota-ritmo').textContent = Etna.RITMI[scelte.ritmo].nota;
    $('nota-ripeti').hidden = !scelte.ripeti;
    $('nota-ripeti').textContent = 'Il brano riparte senza pausa, sul tempo, e a ogni giro cambia poco: echi, ritorni, ritmo leggero e respiro di fondo. Ogni tanto, a caso, cambia anche il primo strumento. Le note delle scosse restano quelle vere.';
    mostraGiro();
    $('nota-stile').textContent = Etna.STILI[scelte.stile].nota + ' Variazione ' + scelte.seme + '.';
    if (!incorniciata) $('nota-scarica').textContent = notaFormato();
  }

  // Un bottone per ogni voce di un elenco di scelte.
  function bottoni(id, voci, scegli) {
    for (const [valore, nome, prima] of voci) {
      const b = crea('button'); b.type = 'button'; b.value = String(valore);
      if (prima) b.append(prima);
      b.append(nome);
      b.addEventListener('click', () => scegli(valore));
      $(id).append(b);
    }
  }

  // I tre ruoli del colore, nell'ordine in cui stanno in scelte.colore.
  const RUOLI = [['fondi', 'Fondo'], ['disegni', 'Disegno'], ['scosse-colore', 'Scosse']];
  const TINTE = Etna.SFUMATURA;    // in ordine cromatico, come sul cursore
  const unoDi = (elenco) => elenco[Math.floor(Math.random() * elenco.length)];
  // Un colore che sulla carta scelta si vede.
  const siVede = (fondo, tranne) => unoDi(TINTE.filter((n) => n !== fondo && n !== tranne && Etna.contrasto(n, fondo) >= 2.2));
  function coloriACaso() {
    const f = unoDi(TINTE.filter((n) => TINTE.filter((m) => Etna.contrasto(m, n) >= 2.2).length > 1)), d = siVede(f);
    return [f, d, siVede(f, d)].join('-');
  }
  // Dove sta un colore sul cursore: il punto della sfumatura che gli somiglia di più.
  function posizione(n) {
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), a = rgb(Etna.hexDi(n));
    let meglio = 0, distanza = Infinity;
    for (let v = 0; v <= 1000; v += 5) {
      const d = rgb(Etna.hexDi(Etna.sfuma(v / 1000))).reduce((t, x, i) => t + (x - a[i]) * (x - a[i]), 0);
      if (d < distanza) { distanza = d; meglio = v; }
    }
    return meglio;
  }
  // Mentre il cursore scorre si ridisegna solo la stampa grande; miniature e scritte quando lo lasci.
  let coloreInCoda = 0;
  function sfumaColore(k, v) {
    const tre = scelte.colore.split('-');
    tre[k] = Etna.sfuma(v / 1000); scelte.colore = tre.join('-');
    if (!coloreInCoda) coloreInCoda = requestAnimationFrame(() => { coloreInCoda = 0; disegna(); });
  }
  function cambiaColore(k, n) {
    const tre = scelte.colore.split('-');
    if (tre[k] === n) return;
    tre[k] = n;
    if (k === 0) for (const j of [1, 2]) if (tre[j] === n) tre[j] = siVede(n, tre[3 - j]);
    scelte.colore = tre.join('-'); cambiaStampa(true);
  }

  // Mescola: strumenti, ritmo, stile, colore e variazione a caso. Il periodo resta quello.
  function mescola() {
    const aCaso = (elenco, adesso) => { const altri = elenco.filter((x) => x !== adesso); return altri[Math.floor(Math.random() * altri.length)]; };
    scelte.strumenti = aCaso(Object.keys(Etna.STRUMENTI), scelte.strumenti);
    scelte.secondo = Math.random() < 0.5 ? 'nessuno' : aCaso(Object.keys(Etna.STRUMENTI), scelte.strumenti);   // una volta su due, uno strumento solo
    scelte.ritmo = aCaso(Object.keys(Etna.RITMI).filter((r) => r !== 'nessuno'), scelte.ritmo);
    scelte.stile = aCaso(Object.keys(Etna.STILI), scelte.stile);
    scelte.colore = coloriACaso();
    scelte.seme = 1 + Math.floor(Math.random() * 99);
    cambiaStampa(true); cambiaMusica();
    if (!esecuzione) $('adesso').textContent = Etna.STRUMENTI[scelte.strumenti].nome + (haSecondo() ? ' con ' + Etna.STRUMENTI[scelte.secondo].nome : '') +
      ', ritmo ' + Etna.RITMI[scelte.ritmo].nome.toLowerCase() + ', stile ' + Etna.STILI[scelte.stile].nome + '.';
  }

  /* ---------- Chiedere all'INGV i giorni che mancano ---------- */
  function stato(testo) { $('stato-dati').textContent = testo; }
  const fino = () => Etna.al(Etna.data(archivio.a - 1, true));
  const prendi = (indirizzo) => {
    const stop = new AbortController(), orologio = setTimeout(() => stop.abort(), 20000);
    return fetch(indirizzo, { signal: stop.signal }).finally(() => clearTimeout(orologio));
  };

  // Il browser tiene da parte l'ultimo mese che ha visto: serve quando l'INGV non risponde.
  function salvaArchivio() {
    try {
      const da = Math.max(archivio.da, archivio.a - VISTA * G);
      localStorage.setItem(CHIAVE + 'archivio', JSON.stringify({ quando: Date.now(), da, a: archivio.a,
        scosse: archivio.scosse.filter((s) => s.t >= da).map((s) => [s.t, s.lon, s.prof, s.mag, s.luogo]) }));
    } catch (e) { /* si richiederà alla prossima visita */ }
  }
  // Se il browser ha giorni più recenti di quelli inclusi nel sito, si aggiungono a quelli.
  function ritrovaArchivio() {
    try {
      const c = JSON.parse(localStorage.getItem(CHIAVE + 'archivio'));
      if (!c || !Array.isArray(c.scosse) || !Number.isFinite(c.da) || !Number.isFinite(c.a) || c.a <= c.da) return;
      if (c.a <= archivio.a || c.a > Etna.giorno(Date.now()) + G) return;
      const scosse = c.scosse.map((r) => ({ t: r[0], lon: r[1], prof: r[2], mag: r[3], luogo: String(r[4] || '') }))
        .filter((s) => [s.t, s.lon, s.prof, s.mag].every(Number.isFinite));
      if (!Etna.unisci(archivio, scosse, c.da, c.a)) {   // c'è un buco in mezzo: valgono i giorni più recenti
        archivio = Etna.nuovoArchivio();
        Etna.unisci(archivio, scosse, c.da, c.a);
      }
    } catch (e) { /* restano le scosse incluse nel sito */ }
  }

  // All'apertura: i giorni che mancano fino a ieri. Gli ultimi tre già noti si richiedono, perché l'INGV rivede le scosse recenti.
  async function aggiorna() {
    const oggi = Etna.giorno(Date.now()), prima = archivio;
    ritrovaArchivio();
    let riuscito = true;
    if (oggi > archivio.a) {
      stato('Chiedo a INGV gli ultimi giorni…');
      const da = Math.max(oggi - VISTA * G, archivio.a - 3 * G);
      try {
        const scosse = await Etna.scarica(prendi, BASI, da, oggi);
        if (da > archivio.a) archivio = Etna.nuovoArchivio();   // i giorni noti sono troppo vecchi: si riparte dagli ultimi tre mesi
        Etna.unisci(archivio, scosse, da, oggi);
        salvaArchivio();
      } catch (e) { riuscito = false; }
    }
    stato(riuscito ? 'Dati INGV fino ' + fino() + '.'
      : incorniciata ? 'Qui dentro la pagina non può chiedere i giorni nuovi a INGV: trovi le scosse fino ' + fino() + '.'
      : 'INGV adesso non risponde: qui trovi le scosse fino ' + fino() + '.');
    if (archivio === prima && archivio.a === vista1) return;
    vista1 = archivio.a;
    if (esecuzione) sospeso = true; else tutto();
  }

  /* ---------- Scaricare ---------- */
  function notaFormato() {
    const f = Etna.FORMATI[scelte.formato], misura = f.px[0] + ' × ' + f.px[1] + ' pixel';
    return (scelte.formato === 'poster' ? 'Poster: un PNG da ' + misura + ', buono per una stampa 50 × 70.'
      : scelte.formato === 'telefono' ? 'Telefono: un PNG da ' + misura + ' senza scritte, da usare come sfondo.'
      : 'Instagram: un PNG da ' + misura + ', formato 4:5.') + ' Il brano è un file WAV con gli strumenti e il ritmo scelti.';
  }
  const nomeFile = (coda) => { const g = (t) => new Date(t).toISOString().slice(0, 10); return 'etna-' + g(dati.t0) + '_' + g(dati.t1 - 1) + '-' + coda; };
  function salva(blob, nome) {
    const a = crea('a'), indirizzo = URL.createObjectURL(blob);
    a.href = indirizzo; a.download = nome; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(indirizzo), 30000);
  }
  // Sul telefono apre il menu di condivisione (da lì si salva tra le foto), altrove scarica il file.
  function consegna(blob, nome) {
    const file = typeof File === 'function' ? new File([blob], nome, { type: blob.type }) : null;
    if (file && window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch((e) => { if (!e || e.name !== 'AbortError') salva(blob, nome); });
    } else salva(blob, nome);
  }
  async function scaricaImmagine() {
    const f = Etna.FORMATI[scelte.formato], bottone = $('immagine');
    bottone.disabled = true; $('nota-scarica').textContent = "Preparo l'immagine…";
    await new Promise((fatto) => setTimeout(fatto, 30));
    let blob = null;
    for (const larghezza of [f.px[0], 3000, 2000]) {      // se il dispositivo non regge la misura piena, si scende
      if (larghezza > f.px[0]) continue;
      try {
        const c = Etna.esporta(dati, scelte, larghezza);
        blob = await new Promise((fatto) => c.toBlob(fatto, 'image/png'));
        c.width = c.height = 1;
      } catch (e) { blob = null; }
      if (blob) break;
    }
    bottone.disabled = false;
    if (!blob) { $('nota-scarica').textContent = "Non riesco a preparare l'immagine su questo dispositivo."; return; }
    consegna(blob, nomeFile(scelte.stile + '-' + scelte.colore + '-' + scelte.formato + '.png'));
    $('nota-scarica').textContent = notaFormato();
  }
  async function scaricaBrano() {
    const bottone = $('brano');
    bottone.disabled = true; $('nota-scarica').textContent = 'Preparo il brano: ci vuole qualche secondo…';
    try {
      const registrazione = await Etna.registra(dati, scelte);
      consegna(Etna.wav(registrazione), nomeFile(scelte.strumenti + (haSecondo() ? '-' + scelte.secondo : '') + (scelte.ritmo === 'nessuno' ? '' : '-' + scelte.ritmo) + '.wav'));
      $('nota-scarica').textContent = notaFormato();
    } catch (e) { $('nota-scarica').textContent = 'Non riesco a preparare il brano su questo dispositivo.'; }
    bottone.disabled = false;
  }

  /* ---------- Le schede: un pannello di comandi alla volta ---------- */
  const linguette = Array.from($('schede').children);
  function apriScheda(t) {
    for (const b of linguette) {
      const aperta = b === t;
      b.setAttribute('aria-selected', String(aperta)); b.tabIndex = aperta ? 0 : -1;
      $(b.getAttribute('aria-controls')).hidden = !aperta;
    }
    // Ciò che era nascosto non aveva misure: la linea del tempo e le miniature si disegnano adesso.
    storia(); miniature();
  }
  for (const b of linguette) b.addEventListener('click', () => apriScheda(b));
  $('schede').addEventListener('keydown', (e) => {
    const i = linguette.indexOf(e.target), n = linguette.length;
    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (i < 0 || j === undefined) return;
    e.preventDefault(); apriScheda(linguette[j]); linguette[j].focus();
  });

  /* ---------- Si parte ---------- */
  ritrova();
  const strumenti = Object.keys(Etna.STRUMENTI).map((n) => [n, Etna.STRUMENTI[n].nome]);
  bottoni('lunghezze', LUNGHEZZE, (giorni) => { const centro = f0 + lunga() * G / 2; scelte.lunga = giorni; ricorda(); if (!segue) f0 = centro - Math.min(giorni, giorniVista()) * G / 2; tutto(); });
  bottoni('strumenti', strumenti, (n) => { scelte.strumenti = n; if (scelte.secondo === n) scelte.secondo = 'nessuno'; cambiaMusica(); });
  bottoni('secondi', [['nessuno', 'Nessuno']].concat(strumenti), (n) => { scelte.secondo = n; cambiaMusica(); });
  bottoni('ritmi', Object.keys(Etna.RITMI).map((n) => [n, Etna.RITMI[n].nome]), (n) => { scelte.ritmo = n; cambiaMusica(); });
  bottoni('durate', DURATE, (d) => { scelte.durata = d; cambiaMusica(); });
  RUOLI.forEach(([id], k) => {
    bottoni(id, TINTE.map((n) => {
      const campione = crea('span'); campione.className = 'campione'; campione.style.background = Etna.TAVOLOZZA[n][1];
      return [n, '', campione];
    }), (n) => cambiaColore(k, n));
    const cursore = crea('input');
    cursore.type = 'range'; cursore.id = id + '-sfuma'; cursore.className = 'sfuma';
    cursore.min = '0'; cursore.max = '1000'; cursore.step = '5';
    cursore.setAttribute('aria-label', 'Sfumatura: ' + RUOLI[k][1].toLowerCase());
    cursore.style.setProperty('--sfumatura', 'linear-gradient(to right, ' + Etna.SFUMATURA.map((n) => Etna.hexDi(n)).join(', ') + ')');
    cursore.addEventListener('input', () => sfumaColore(k, +cursore.value));
    cursore.addEventListener('change', () => cambiaStampa());
    $(id).after(cursore);
    for (const b of $(id).children) { const nome = Etna.TAVOLOZZA[b.value][0]; b.title = nome; b.setAttribute('aria-label', nome); }
  });
  bottoni('formati', Object.keys(Etna.FORMATI).map((n) => [n, Etna.FORMATI[n].nome]), (n) => { scelte.formato = n; cambiaStampa(); });

  $('ascolta').addEventListener('click', () => ascolta());
  $('mescola').addEventListener('click', mescola);
  $('ripeti').addEventListener('click', () => { scelte.ripeti = !scelte.ripeti; ricorda(); comandi(); });
  $('giro').addEventListener('click', () => { scelte.giro = !scelte.giro; ricorda(); comandi(); });
  $('varia').addEventListener('click', () => { scelte.seme++; cambiaStampa(true); });
  $('immagine').addEventListener('click', scaricaImmagine);
  $('brano').addEventListener('click', scaricaBrano);
  // La barra spaziatrice fa partire e ferma il brano, quando non stai usando un altro comando.
  document.addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const dove = e.target, tipo = dove && dove.tagName;
    if (tipo === 'BUTTON' || tipo === 'INPUT' || tipo === 'SELECT' || tipo === 'TEXTAREA' || tipo === 'A' || (dove && dove.id === 'tempo')) return;
    e.preventDefault(); ascolta();
  });
  if (incorniciata) {
    $('bottoni-scarica').hidden = true;
    $('nota-scarica').textContent = 'Qui la pagina è dentro un riquadro, e i download sono bloccati. Aprila da sola per scaricare immagine e brano.';
  }

  tutto();
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load('400 56px "Russo One"'), document.fonts.load('13px "Instrument Sans"')]).then(() => { if (!esecuzione) { disegna(); storia(); } }, () => {});
  }
  if (window.ResizeObserver) {
    let ritardo = 0;
    const osserva = new ResizeObserver(() => { clearTimeout(ritardo); ritardo = setTimeout(() => { disegna(); storia(); miniature(); }, 80); });
    osserva.observe($('vetrina')); osserva.observe($('tempo'));
  }
  aggiorna();
})();
