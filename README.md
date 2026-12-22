# Eterea VTT

Il tavolo virtuale del gioco di ruolo **Eterea**: schede compilabili, dadi,
compendio, combattimento, mappe con griglia e segnalini, musica del tavolo.
Narratore e giocatori stanno sulla stessa partita in tempo reale.

- **Applicazione** — React 18, TypeScript, Vite, Zustand, React Router (HashRouter)
- **Server** — Supabase: database, accesso, tempo reale, archivio file
- **Sito** — `etereagdr.com` è il sito WordPress; l'applicazione vive su un sottodominio
  da GitHub Pages

**In linea:** https://connection.etereagdr.com (GitHub Pages) &nbsp;·&nbsp; **Codice:** [emilioamiciph-source/eterea-vtt](https://github.com/emilioamiciph-source/eterea-vtt)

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
| a cosa serve | doppio clic, senza rete | il sito, su GitHub Pages |

Il file unico si manda per posta e funziona ovunque; online sarebbe un
peso morto, perché un HTML deve restare sempre fresco e il browser se lo
riscaricherebbe intero a ogni apertura. La versione online emette invece
file il cui nome porta l'impronta del contenuto: si tengono in cache per
un anno, e la seconda apertura è quasi immediata.

Le regole di cache stanno in [`public/.htaccess`](public/.htaccess).

## Pubblicare

Il sito sta su **GitHub Pages**, che risponde a `connection.etereagdr.com`:
il tavolo è statico e parla da solo con Supabase, quindi gli basta un
servizio che serva file in HTTPS. L'hosting Register era la prima idea, ma
il piano «WordPress Start Managed» serve un solo sito dalla cartella `/www`
e non accetta altri sottodomini (pannello verificato il 22/12/2026). Si
pubblica a mano, quando c'è qualcosa da far vedere: un push su `main` non
pubblica niente.

Da GitHub, anche dal telefono: scheda **Actions → Pubblica su GitHub Pages
→ Run workflow**. Compila `dist-online/`, la carica su Pages e poi controlla
dal vivo che `connection.etereagdr.com` serva proprio quella compilazione
([`.github/workflows/pages.yml`](.github/workflows/pages.yml)).

Cosa c'è dietro, una volta sola: nel DNS di Register un record **CNAME**
`connection → emilioamiciph-source.github.io`; nelle impostazioni del
repository (Settings → Pages) la fonte «GitHub Actions», il dominio
personalizzato `connection.etereagdr.com` e «Enforce HTTPS». Il certificato
lo emette GitHub da sé. Pages serve tutto con dieci minuti di cache: i file
in `assets/` hanno comunque l'impronta nel nome, e `index.html` si rinfresca
da solo entro dieci minuti dalla pubblicazione.

La cartella è **`dist-online/`**, mai `dist/`.

### L'hosting Register (strada chiusa)

Il workflow **Pubblica** (FTP, [`scripts/pubblica.js`](scripts/pubblica.js),
[`public/.htaccess`](public/.htaccess)) resta nel repository: servirebbe se
un giorno l'hosting potesse dare a `connection` una cartella sua. Oggi non
può, e i segreti FTP non sono configurati.

### Il vecchio indirizzo

Fino a novembre 2026 il tavolo stava su `tavolo.etereagdr.com`. Quel
sottodominio ora serve solo [`vecchio-indirizzo/`](vecchio-indirizzo/):
una pagina che rimanda a `connection` portandosi dietro partita e link di
Supabase, e un ponte da cui l'app nuova, al primo avvio, recupera quello
che il browser teneva sotto l'indirizzo vecchio — appunti, note sulla
mappa, creature, combattimenti ([`src/lib/trasloco.ts`](src/lib/trasloco.ts)).
Tutti gli altri percorsi rimandano allo stesso file su `connection`, così
le anteprime già mandate e le immagini delle email restano al loro posto.
Si carica con *Actions → Pubblica → pubblica il rimando da tavolo*.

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

Pubblicato a mano su GitHub Pages, quando c'è qualcosa da far vedere.
