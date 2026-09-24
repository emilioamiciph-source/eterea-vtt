# Eterea VTT

Il tavolo virtuale del gioco di ruolo **Eterea**: schede compilabili, dadi,
compendio, combattimento, mappe con griglia e segnalini, musica del tavolo.
Narratore e giocatori stanno sulla stessa partita in tempo reale.

- **Applicazione** — React 18, TypeScript, Vite, Zustand, React Router (HashRouter)
- **Server** — Supabase: database, accesso, tempo reale, archivio file
- **Sito** — `etereagdr.com` è il sito WordPress; l'applicazione vive su un sottodominio

## Far partire il progetto

```bash
npm install
cp .env.example .env     # e incolla le chiavi del progetto Supabase
npm run dev              # http://localhost:4330
```

Senza `.env` l'applicazione parte lo stesso, ma resta sul dispositivo: niente
accesso, niente partite condivise.

## Le due compilazioni

Sono due mestieri diversi e da settembre 2026 sono davvero separate.

| | `npm run build` | `npm run build:online` |
|---|---|---|
| esce in | `dist/` | `dist-online/` |
| forma | un solo `index.html` | HTML + file con impronta |
| immagini | dentro l'HTML | file a parte |
| a cosa serve | doppio clic, senza rete | il sito su Netlify |

Il file unico si manda per posta e funziona ovunque; online sarebbe un
peso morto, perché un HTML deve restare sempre fresco e il browser se lo
riscaricherebbe intero a ogni apertura. La versione online emette invece
file il cui nome porta l'impronta del contenuto: si tengono in cache per
un anno, e la seconda apertura è quasi immediata.

Le regole di cache stanno in [`public/_headers`](public/_headers).

## Pubblicare

La cartella da pubblicare è **`dist-online/`**, mai `dist/`.

Da riga di comando, una volta collegato il sito:

```bash
npm run build:online && netlify deploy --prod --dir dist-online
```

Le chiavi Supabase non stanno nel repository: in produzione le tiene
Netlify, nelle variabili d'ambiente del sito.

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_SCHEDE_ESTERNE=1` (già in `.env.online`)

## Il database

Le migrazioni stanno in [`supabase/`](supabase/). Quella da rilanciare
quando qualcosa manca è `aggiorna-database.sql`: è scritta per essere
eseguita più volte senza danni, e in fondo ha una query che elenca cosa
risulta presente.

Dopo un cambio di dominio vanno rifatte due impostazioni in
*Authentication → URL Configuration*, altrimenti i link di conferma e di
recupero password puntano all'indirizzo vecchio:

- **Site URL** — l'indirizzo dell'applicazione
- **Redirect URLs** — lo stesso con `/**`, più `http://localhost:4330/**`

## Gli script

In [`scripts/`](scripts/) ci sono gli strumenti Python che ricavano la
scheda compilabile dai PDF originali: `schede-compilabili.py` aggiunge le
caselle, `schede-mappa.py` e `schede-semantica.py` stabiliscono dove
stanno e come si chiamano (`car.reattivita`, `pv.t`, `arma.1.bd` …). I
nomi sono il contratto fra la scheda e il motore di combattimento.

## Com'è fatto dentro

```
src/
  vtt/          il tavolo: mappa, segnalini, coda, turni, musica, dadi
  components/   scheda compilabile, compendio, creature, assistente
  data/         regole, creature, pregenerati, lettura della scheda
  store/        stato locale (Zustand, salvato sul dispositivo)
  schede/       schede sul server e allineamento
  games/        partite, membri, segnalini
  styles/       gerarchia dei testi e materiale delle superfici
```

Il codice e i commenti sono in italiano, come il gioco.
