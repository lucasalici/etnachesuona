# L'Etna che suona

Le scosse registrate sull'Etna negli ultimi trenta giorni diventano un brano ambient e una stampa che si muove con la musica. Scegli i giorni sulla linea del tempo, uno o due strumenti, un ritmo e uno stile. Poi ascolti, suoni la stampa con le dita e scarichi l'immagine o il brano.

I dati sono dell'INGV, Osservatorio Nazionale Terremoti. Non è uno strumento scientifico né di allerta.

## Metterlo online con Netlify

**Senza GitHub.** Trascina la cartella `sito` nella pagina dei deploy di Netlify. Non c'è niente da compilare: sono file HTML, CSS e JavaScript.

**Con GitHub.** Carica tutto il progetto in un repository e collegalo a Netlify. Il file `netlify.toml` dice già di pubblicare la cartella `sito` e, a ogni pubblicazione, di rinfrescare le scosse incluse con `scripts/aggiorna-dati.js`.

Per provarlo sul computer basta aprire `sito/index.html` con un doppio clic.

## Da dove arrivano le scosse

1. Dentro il sito c'è `sito/data/scosse.js`, con trenta giorni già pronti. La pagina parte da lì, anche senza rete.
2. All'apertura la pagina chiede all'INGV solo i giorni che mancano fino a ieri. Su Netlify la richiesta passa da `/api/scosse`, che il file `sito/_redirects` gira al servizio dell'INGV. Altrove la pagina prova a chiedere all'INGV direttamente.
3. Se la richiesta non riesce, la pagina resta sui giorni che ha e lo scrive sotto la linea del tempo. Il browser tiene da parte l'ultimo mese che ha visto e alla visita dopo riparte da lì.

La linea del tempo mostra sempre e solo gli ultimi trenta giorni. Lo storico di un anno, le frecce per cambiare anno e il caricamento di un file a mano non ci sono più.

Per rinfrescare i trenta giorni inclusi nel sito serve Node 18 o più recente:

    node scripts/aggiorna-dati.js

## Come i dati diventano suono e stampa

| Dato | Nel brano | Nella stampa |
|---|---|---|
| Giorno e ora | quando arriva la nota | posizione da sinistra a destra |
| Profondità | altezza: più profonda, più grave | posizione dall'alto in basso |
| Magnitudo | volume e numero di echi | grandezza del segno; da 2 in su, il colore più acceso |
| Longitudine | lato: ovest a sinistra, est a destra | |

Sono scelte artistiche la scala musicale, gli strumenti, i ritmi, il tempo, il respiro di fondo, le note che ritornano più piano, il profilo della montagna, il sole e il modo in cui ogni stile si muove.

**Il tempo.** Tutta la musica va a 90 battiti al minuto (`BPM` in `sito/js/partitura.js`), in stile ambient: riverbero lungo, echi a tempo, ritmi morbidi, una coda di dieci secondi. Note, echi e ritmi cadono sui sedicesimi: per starci, ogni nota si sposta al massimo di un dodicesimo di secondo.

**Le scosse forti.** Da magnitudo 3,5 in su una scossa può aver fatto danni. Qui non diventa musica: strumenti e ritmo tacciono per qualche secondo, il riverbero si spegne e sulla stampa resta un cerchio vuoto. La soglia è `SOGLIA_SILENZIO` in `sito/js/dati.js`.

**Strumenti** (dieci): Orchestra, Campane, Corde, Piano elettrico, Coro, Carillon, Legni e tamburi, Synth acido, Synth morbido, 8 bit. Suonano le scosse.

**Secondo strumento** (facoltativo): uno qualsiasi degli altri nove. Suona ogni scossa insieme al primo, un po' più piano, e negli echi i due si alternano. Usa la scala del primo, così restano intonati. Dove le due voci coincidono (per esempio Campane e Orchestra sulle scosse in superficie) la nota suona una volta sola.

**Ritmi** (otto): Nessuno, Battito dei giorni, Techno, House, Electro, Dub, Breakbeat, 8 bit. Stanno sotto le scosse, tutti a 90 battiti al minuto: i nomi dicono la figura, il suono resta morbido e lontano.

Strumenti e ritmi sono costruiti nel browser con la Web Audio API, senza file audio.

**Stili della stampa** (nove). I primi cinque: Linee, Lavico, Materico, Bauhaus, Onde. Gli altri quattro prendono il vocabolario di quattro movimenti dell'arte astratta, senza copiare nessun quadro:

- **Astrattismo lirico**: macchie d'acquerello e una linea sola che passa da una scossa all'altra in ordine di tempo.
- **Espressionismo astratto**: ogni scossa è uno schizzo di colore con le sue gocce e le sue colature.
- **Suprematismo**: barre che galleggiano in diagonale. Più la scossa è forte, più la barra è lunga; più è profonda, più è spessa.
- **Costruttivismo**: travi, dischi e un tirante da ogni scossa al cratere. Un anello in più intorno al disco per le scosse a media profondità, due per le profonde.

Undici colori da mescolare in tre ruoli (fondo, disegno, scosse): i quattro toni di partenza (nero, arancio, giallo uovo, perla) e sette presi dal vulcano. Sono in `TAVOLOZZA`, in `sito/js/stampa.js`; il colore delle scosse più forti si sceglie da solo per staccare dal fondo. Tre formati: poster 50 × 70, sfondo per il telefono, Instagram 4:5.

A parità di dati e di variazione, brano e stampa escono sempre uguali.

## Il testo sull'Etna

La sezione «Il battito dell'Etna» in `sito/index.html` racconta il vulcano e i terremoti che hanno fatto danni, con i collegamenti alle fonti (INGV, UNESCO, studi sui terremoti del 1914, 1952, 1984, 2002 e 2018). Due cose da sapere prima di ritoccarla:

- Il «battito» è un'immagine. Il fenomeno vero si chiama tremore vulcanico, e questa pagina non lo usa: i dati sono solo le scosse. I 90 battiti al minuto cadono al centro della fascia in cui l'INGV misura il tremore (da 0,5 a 2,5 oscillazioni al secondo), ma sono una scelta musicale.
- L'Etna è un vulcano attivo. Il testo evita di chiamarlo pacifico o «gigante buono» perché le fonti dicono altro, e i numeri su morti, feriti e sfollati sono quelli degli studi collegati.

## Giocare

- **La stampa si muove con il brano.** Ogni nota accende il segno della sua scossa. A ogni battito la stampa ha un sussulto, e le note più forti la scuotono. In più ogni stile ha il suo movimento: le linee ondeggiano, la lava sale lungo le vene, le crepe si accendono, le figure del Bauhaus saltano, le onde si allargano, le macchie dell'acquerello si illuminano, gli schizzi rilanciano le gocce, le linee del neoplasticismo si accendono, le barre del suprematismo oscillano, lungo i tiranti del costruttivismo un segnale sale al cratere.
- **La stampa si suona.** Un tocco è una nota con gli strumenti scelti (due note, se c'è il secondo strumento): in alto le acute, in basso le gravi, a sinistra e a destra il lato da cui la senti. Sopra il segno di una scossa suona la sua nota e compare la sua scheda. Trascinando si suona una frase. Con il mouse si trascina in ogni direzione; con il dito in orizzontale, perché in verticale la pagina scorre.
- **Si cambia senza fermare.** Strumenti, ritmo e durata cambiano mentre il brano va, dallo stesso punto. Le note suonate a mano sopra il brano aspettano il sedicesimo dopo (al massimo un settimo di secondo).
- **Mescola** sceglie a caso strumenti, ritmo, stile, colore e variazione; una volta su due aggiunge un secondo strumento. **Ripeti** fa ricominciare il brano. **Giro degli stili** fa passare la stampa da uno stile all'altro mentre suona.
- **Il passaggio.** Quando cambi stile, colore o variazione, la stampa nuova si apre dal cratere come un cerchio che si allarga.
- **La spia.** Se la stampa esce dallo schermo mentre si muove, una copia piccola resta in basso a destra, con il tasto per fermare.
- **La barra spaziatrice** fa partire e ferma il brano.
- Chi ha chiesto al sistema di ridurre il movimento vede la stampa disegnarsi senza animazioni.

Su un telefono la pagina si può aggiungere alla schermata iniziale e si apre come un'app (`sito/app.webmanifest`). Serve comunque la rete per aprirla.

## Cosa c'è dentro

    sito/                 quello che va online
      index.html
      css/stile.css
      js/dati.js          legge le scosse, tiene l'archivio, ritaglia il periodo
      js/partitura.js     trasforma le scosse in note: strumenti, secondo strumento e ritmi (senza audio)
      js/suono.js         le voci, il banco con riverbero ed echi, la registrazione del brano
      js/stampa.js        i colori, i formati, la tela e i primi cinque stili
      js/stili-arte.js    i cinque stili presi dai movimenti dell'arte astratta
      js/app.js           la pagina: periodo, musica, stampa, gioco, download
      data/scosse.js      le scosse incluse
      fonts/              i caratteri, con le loro licenze
      icone/              le icone per il telefono
      app.webmanifest     nome, colori e icone della pagina quando è un'app
      _redirects          il passaggio /api/scosse verso l'INGV (Netlify)
      _headers            intestazioni di sicurezza e memoria dei caratteri (Netlify)
    scripts/aggiorna-dati.js
    test/                 le prove automatiche
    netlify.toml

## Cambiare le cose

- **Un'altra zona.** `RIQUADRO` in `sito/js/dati.js` è il rettangolo di latitudine e longitudine in cui si cercano le scosse. Con altri numeri la pagina suona Stromboli, i Campi Flegrei o qualunque zona d'Italia coperta dall'INGV. In quel caso va riscritto anche il testo sull'Etna.
- **Più giorni.** `VISTA` e `LUNGHEZZE` in cima a `sito/js/app.js` dicono quanti giorni stanno sulla linea del tempo e quali lunghezze si possono scegliere; `ETNA_GIORNI` dice allo script quanti includerne.
- **Un altro tempo.** `BPM` in `sito/js/partitura.js`. Echi, ritmi e note suonate a mano lo seguono.
- **Colori.** `TONI` e `COLORI` in `sito/js/stampa.js`: quattro toni e, per ogni colore, chi fa il fondo, il segno, l'accento, la luce e il sole. I toni della pagina sono in cima a `sito/css/stile.css`.
- **Un nuovo strumento.** Una voce in `VOCI` (`sito/js/suono.js`) e una riga in `STRUMENTI` (`sito/js/partitura.js`). Vale subito anche come secondo strumento.
- **Un nuovo ritmo.** Una riga in `RITMI` (`sito/js/partitura.js`): per ogni voce, sedici passi. `x` è un tocco pieno, `o` uno leggero, un numero è una nota del basso.
- **Un nuovo stile.** Un oggetto in `STILI` con `modello`, `fondo` e `scossa`; `cima` disegna ciò che deve stare sopra tutto, `vita` è il movimento mentre il brano suona. Gli attrezzi comuni sono in `Etna.attrezzi`. Le misure sono in millesimi della larghezza.

## Prove

    npm test

Quarantuno prove su lettura dei dati, partitura, modelli della stampa e script di aggiornamento. Non installano niente e non fanno richieste in rete.

## Cosa non è stato provato

- La pubblicazione vera su Netlify e il passaggio `/api/scosse` verso l'INGV. In sviluppo la pagina è stata provata contro un servizio finto in locale, con lo stesso formato di risposta.
- La richiesta diretta dal browser all'INGV, che dipende dai permessi del loro servizio.
- Il suono è stato misurato (volume, tempi, equilibrio tra le fasce di frequenza, assenza di distorsione), non ascoltato. Vale soprattutto per il carattere ambient e per l'impasto tra primo e secondo strumento: i volumi relativi sono numeri in `VOCI` e `SECONDA`, facili da ritoccare a orecchio.
- Le animazioni sono state controllate fotogramma per fotogramma e contando i fotogrammi al secondo, non guardate in movimento.
- iPhone e Android veri: solo l'emulazione del browser. Su iPhone il primo tocco sulla stampa suona quando il dito si alza.
- Firefox non è stato provato. Dove il browser non permette di preparare le note un po' alla volta, la registrazione del brano con un ritmo richiede più tempo.

## Licenze e crediti

- **Codice:** licenza MIT, nel file `LICENSE`.
- **Dati:** Istituto Nazionale di Geofisica e Vulcanologia, Osservatorio Nazionale Terremoti, distribuiti con licenza CC BY 4.0, che chiede di citare la fonte. Per un uso commerciale di stampe o brani conviene verificare le condizioni con l'INGV.
- **Caratteri:** Big Shoulders Display e Instrument Sans, licenza SIL Open Font License 1.1 (testi in `sito/fonts`).

## In English

Mount Etna's earthquakes from the last thirty days become an ambient piece at 90 bpm and a print that moves with it. Pick the days on the timeline, one or two instruments, a rhythm and one of ten visual styles; listen, play the print with your fingers, and download the image or the audio. Static site with no build step and no dependencies; data from INGV (CC BY 4.0). Drop the `sito` folder on Netlify to publish it.
