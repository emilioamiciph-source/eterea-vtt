# Eterea VTT

Il tavolo virtuale del gioco di ruolo **Eterea**: schede compilabili, dadi,
compendio, combattimento, mappe con griglia e segnalini, musica del tavolo.
Narratore e giocatori stanno sulla stessa partita in tempo reale.

- **Applicazione** — React 18, TypeScript, Vite, Zustand, React Router (HashRouter)
- **Server** — Supabase: database, accesso, tempo reale, archivio file
- **Sito** — `etereagdr.com` è il sito WordPress; l'applicazione vive su un sottodominio

**In linea:** https://tavolo.etereagdr.com &nbsp;·&nbsp; **Codice:** [emilioamiciph-source/eterea-vtt](https://github.com/emilioamiciph-source/eterea-vtt)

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

```bash
git push
```

Netlify è agganciato al ramo `main`: a ogni invio ricompila e pubblica da
sé, leggendo comando e cartella da [`netlify.toml`](netlify.toml). La
cartella è **`dist-online/`**, mai `dist/`.

La configurazione della versione online sta in
[`.env.online`](.env.online), versionato: indirizzo del progetto Supabase
e chiave *publishable*. Non è una svista — quella chiave è fatta per stare
nel browser, è già dentro il javascript che il sito serve a chiunque, e a
proteggere i dati sono le regole RLS in [`supabase/`](supabase/). Tenerla
qui rende la compilazione riproducibile da chiunque cloni il progetto.

Il `.env` invece resta fuori: serve solo allo sviluppo in locale.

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

## Il sistema di design

Le regole visive — scala tipografica, colori, i tre livelli di superficie,
i comandi e i loro stati — stanno in
[`docs/sistema-di-design.md`](docs/sistema-di-design.md), insieme a un
audit di quanto il codice le rispetta davvero.

---

Pubblicato da Netlify a ogni `git push` sul ramo `main`.
