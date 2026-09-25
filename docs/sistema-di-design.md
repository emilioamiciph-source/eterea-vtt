# Il sistema di design di Eterea VTT

Questo documento non inventa niente: mette per iscritto le regole che
l'interfaccia già segue, e che finora vivevano solo nei commenti dei
file CSS. Serve a una cosa sola — che fra sei mesi, o con qualcuno che
dà una mano, l'interfaccia non cominci a divergere da sé stessa.

Le sorgenti sono tre, e si caricano **in quest'ordine**:

| file | di cosa risponde |
|---|---|
| `src/styles/global.css` | azzeramenti e comportamenti di base |
| `src/styles/tokens.css` | i valori: colori, scala, spazi, tempi |
| `src/styles/tipografia.css` | la gerarchia dei testi e i comandi |
| `src/styles/vetro.css` | **il materiale delle superfici, per ultimo** |

L'ordine non è un dettaglio: `vetro.css` si carica per ultimo e a parità
di specificità **vince lui**. Chi scrive una regola sulle superfici deve
scriverla lì, non altrove. Questo documento registra due punti in cui la
regola è stata violata, in fondo.

---

## 1. I tre principi

**Si legge il contenuto, non il contenitore.** Un riquadro è un velo di
luce bianca al 4% chiuso da un filo al 10%. Quasi non si vede, ed è il
punto. Prima ogni pannello aveva sfocatura, bagliore e ombra profonda:
tre effetti che gridavano insieme e schiacciavano il testo.

**Sopra un disegno non si è mai trasparenti.** Un pannello su fondo noto
può permettersi il velo. Sopra una mappa — che può essere una pergamena
chiara, una grotta nera, un bosco — no: il contrasto smetterebbe di
essere un valore e diventerebbe una variabile. Lì la superficie è piena e
a staccarla è l'ombra.

**Il colore del marchio non fa il lavoro dell'interfaccia.** Il rosso
cristallo è identità: marchio, dadi, vitalità, e l'unico momento in cui
entra in un pulsante è quando quel pulsante sta chiedendo conferma. Le
azioni si distinguono per riempimento e peso, non per tinta.

---

## 2. Tipografia — due famiglie, due mestieri

**Il Garamond racconta, l'Inter serve.**

| famiglia | token | mestiere |
|---|---|---|
| EB Garamond | `--font-display` | ciò che si **legge**: titoli, aperture, prosa narrativa |
| Inter | `--font-ui` · `--font-title` | ciò che si **usa**: comandi, etichette, campi, numeri, tabelle |
| Cinzel | `--font-serif` | ciò che è **marchio**: logo, nome della partita, pergamena |

**La regola per decidere:** se il testo dice qualcosa del *mondo di Agar*,
è Garamond. Se dice qualcosa dell'*applicazione*, è Inter.

Per un periodo il Garamond ha fatto tutto, e la parte alta funzionava:
titoli e aperture hanno la voce del gioco. Sotto no. Il Garamond ha
l'occhio piccolo — è la ragione per cui la scala era già stata alzata di
un settimo — ma a 12 e 13 pixel, dove vive metà dell'interfaccia,
nessun aumento basta: quel disegno non è fatto per quelle misure.

E le cifre. Il Garamond ha i numeri all'antica, alcuni alti e alcuni
bassi: bellissimi in una frase, sbagliati in una colonna. Un tavolo
virtuale è fatto di numeri incolonnati — vitalità, iniziativa, dadi,
armatura — e devono allinearsi. Dove ci sono numeri va anche
`font-variant-numeric: tabular-nums`.

`--font-title` si chiama «titolo» per ragioni storiche: i 146 punti che
lo usano sono nomi in elenco, etichette e valori di stato. Punta
all'Inter, e cambiano tutti insieme.

### La scala

| token | px | dove |
|---|---|---|
| `--t-micro` | 12 | didascalie, note a margine — **il minimo assoluto** |
| `--t-etichetta` | 13 | occhielli e pulsanti, maiuscolo spaziato |
| `--t-corpo` | 16 | prosa e interfaccia |
| `--t-corpo-lg` | 18 | sommari, testo d'apertura |
| `--t-guida` | 21 | |
| `--t-titolo` | 27 | |
| `--t-display` | 37 | |
| `--t-mostra` | 50 | aperture di sezione |

Una scala sola per tutte e due le famiglie: i gradini sono gli stessi,
cambia chi li abita. I tre grandi sono del Garamond, che a quelle misure
è a suo agio; i tre piccoli sono dell'Inter, che a 12 e 13 pixel è
ancora nitido dove il Garamond non lo era. **Sotto i 12px non si scrive
niente**: è una soglia, non un gusto.

### Pesi e interlinee

`--peso-prosa: 400` · `--peso-rilievo: 600` · `--peso-struttura: 700`

`--int-stretta: 1.08` per i titoli · `--int-media: 1.4` · `--int-larga:
1.62` per la prosa. Un carattere con grazie vuole più aria di un
lineare.

### I tre gradini

Ogni sezione si apre allo stesso modo:

```
OCCHIELLO       13px · 700 · maiuscolo · lettere a 0.18em · accento
Titolo          27–50px · 700 · interlinea 1.08 · bianco
Sommario        16–18px · 400 · interlinea 1.62 · grigio · max 62ch
```

Classi: `.occhiello`, i titoli `h1`–`h4`, `.sommario`. Impilati e
centrati diventano `.apertura`.

**Maiuscolo solo sulle etichette corte.** Una frase intera in maiuscolo
si legge peggio: i titoli restano in tondo.

### Numeri in evidenza

`.cifra` col numero grande e `.cifra__unita` con l'unità piccola
accanto. Vale per la vitalità come per l'iniziativa e i gradi di
successo.

---

## 3. Colore

### Marchio

| token | valore | riservato a |
|---|---|---|
| `--color-crystal-red` | `#C0192B` | marchio, dado-logo, vitalità, conferme |
| `--color-lilac-accent` | `#B9A4E3` | accento, occhielli, contorno di fuoco |
| `--color-purple-royal` | `#5B3FA0` | valore di marca, **non** usato come riempimento |
| `--color-silver-chrome` | `#C8CDD6` | cromo, bordi dei segnalini |

### Fondo e testo (modalità Mondo, predefinita)

```
--bg          #16181F      quasi neutro, non viola
--bg-alt      #1B1E26
--text        #FFFFFF
--text-muted  #CCCCCC
--border      rgba(255,255,255,0.10)
```

Il fondo neutro sembra un passo indietro ed è il contrario: su un fondo
già viola, il viola e il rosso del marchio si perdevano.

### Semantica

`--outcome-success: #46b98a` · `--outcome-fail: #c0526b` — esito di una
prova, mai decorazione.

### La regola sullo «scelto»

Lo stato *scelto* non è un gradiente acceso con l'alone: è un
**riempimento chiaro e piatto**, `rgba(255,255,255,0.14)`. Sui comandi
più importanti diventa bianco pieno con testo `#14161C`. Sono quasi
trenta punti nell'interfaccia e passano tutti da `--action-grad` e
`--purple-royal`: si cambiano in un posto solo.

---

## 4. Superfici — il cuore del sistema

Tre livelli, e la scelta dipende da **cosa c'è sotto**, non da quanto è
importante il pannello.

### Livello 1 — velo, su fondo noto

```css
background: var(--velo);    /* bianco al 4% */
border: var(--filo);        /* bianco al 10% */
border-radius: var(--radius-vetro);  /* 14px */
box-shadow: none;
```

Un pannello fermo, su un fondo che conosciamo, **non ha ombra**.
Definito in `vetro.css` per l'elenco di selettori che lo adotta.

### Livello 2 — quasi pieno, per le barrette sopra la mappa

```css
background: rgba(20, 22, 29, 0.96);
border: var(--ctrl-sopra-bordo);
box-shadow: 0 14px 40px rgba(0, 0, 0, 0.6);
backdrop-filter: none;
```

Barrette sottili: `.tv-pannelli`, `.tv-matita`. Poco testo, quindi un 4%
di trasparenza è tollerabile.

### Livello 3 — opaco, per ciò che si legge sopra la mappa

```css
background: #181A21;
border: var(--ctrl-sopra-bordo);
box-shadow: 0 14px 40px rgba(0,0,0,0.6);   /* 0 10px 30px per le lastre sottili */
backdrop-filter: none;
```

`.gv-ordine`, `.gv-musica`, `.gv-pannello-giocatore`, `.gv-head`,
`.gv-bar`, `.tv-riepilogo`.

**Perché opaco e non "quasi".** Anche un 4% lascia passare il bianco di
quello che sta sotto, e il testo si legge doppio. Una barretta se lo può
permettere, un pannello di lettura no.

**Perché l'ombra e non la sfocatura.** La sfocatura non cambia la
luminosità di quello che c'è sotto: la impasta. Su una pergamena chiara
un titolo bianco resta bianco su quasi-bianco. L'ombra invece stacca
senza dipendere dal fondo.

### Righe interne

Dentro un riquadro le zone si dividono con un filo, non con uno stacco
di colore: `border-bottom: var(--filo-tenue)`, niente riempimento,
niente raggio. Impilare opacità sporca tutto.

---

## 5. Comandi

Un comando deve staccarsi da qualunque cosa gli capiti dietro. I
pannelli stanno su un fondo noto e possono permettersi il velo; un
pulsante no: finisce sopra una mappa, un ritratto, una pergamena.

### Su fondo noto

```
--ctrl         rgba(255,255,255,0.09)     riempimento
--ctrl-caldo   rgba(255,255,255,0.16)     passaggio del puntatore
--ctrl-bordo   1px solid rgba(255,255,255,0.18)
```

### Sopra mappe e illustrazioni

```
--ctrl-sopra        rgba(18,20,26,0.88)
--ctrl-sopra-caldo  rgba(38,42,52,0.95)
--ctrl-sopra-bordo  1px solid rgba(255,255,255,0.28)
```

### Pulsanti

| variante | aspetto | quando |
|---|---|---|
| `.btn--primary` / `.btn--action` | bianco pieno, testo `#14161C` | la chiamata principale, una per schermata |
| `.btn--ghost` | riempimento `--ctrl`, filo `--ctrl-bordo` | tutto il resto |
| `.is-allerta` | rosso cristallo, pulsa | solo mentre chiede conferma |

Tipografia dei pulsanti: `--font-display`, `--t-etichetta`, peso 700,
maiuscolo, lettere a `0.14em`. Corti, si leggono come segnali.

### Stati

**Spento non vuol dire illeggibile.** `opacity` resta 1; cambiano
colore, filo e riempimento. Si deve continuare a capire *cosa farebbe*,
altrimenti non si capisce perché non si può premere.

**Fuoco:** `outline: 2px solid var(--accent)` con `outline-offset: 1px`.
Mai rimosso.

### Icone

Segni disegnati a mano, un tratto solo, del colore del testo che li
circonda (`src/components/comune/Icona.tsx`). Le uniche emoji rimaste in
tutta la piattaforma sono i quattro strumenti della griglia — mano,
matita, gomma, righello — dove servono a distinguerli a colpo d'occhio.

---

## 6. Spazio, raggi, movimento

**Ritmo di 6, non raddoppi:** 6 · 12 · 18 · 30 · 48 · 84.
Con i salti 8→16→32 ogni blocco respira uguale; le misure intermedie
servono.

**Larghezze:** `--colonna: 960px`, `--colonna-larga: 1400px`,
`--misura: 62ch` per la lettura.

**Raggi:** 8 per i campi, 14 per i riquadri, 999 per le pastiglie.

**Tempi:** 150ms per una reazione, 300ms per una transizione, 600ms per
un movimento raccontato. Ogni animazione ha il suo
`@media (prefers-reduced-motion: reduce)`.

---

## 7. Le due modalità

`[data-mode="mondo"]` è il buio dell'app. `[data-mode="tavolo"]` è la
pergamena chiara della scheda.

Chi dichiara una modalità **si ridipinge il testo da sé**:

```css
[data-mode] { color: var(--text); }
```

Senza questa riga il colore veniva ereditato da fuori, già calcolato, e
dentro un riquadro chiaro restava bianco su bianco. È successo davvero.

---

## 8. Le regole che non si negoziano

1. Nessun testo sotto **4.5:1** di contrasto sul suo fondo reale.
2. Sopra la mappa **non si è mai trasparenti**: opaco più ombra.
3. La sfocatura **non è** un modo per creare contrasto.
4. Il rosso cristallo non entra in un comando, tranne in `.is-allerta`.
5. Il fuoco da tastiera non si toglie mai.
6. Ogni animazione ha la sua uscita per `prefers-reduced-motion`.
7. Le regole sulle superfici si scrivono in `vetro.css`, che è l'ultimo
   a caricarsi e vince.

---

## 9. Stato del sistema — audit

Misurato su tutti i CSS dei componenti, esclusi i file dei token.

### Copertura dei token

| categoria | usa il sistema | scritto a mano |
|---|---|---|
| corpi di testo | 31 | **379** |
| colori (hex) | — | **195** |
| superfici (`rgba()`) | — | **383** |
| spaziature | 143 | **428** |

### La scala tipografica è dichiarata ma non usata

**43 misure diverse in uso, per 379 dichiarazioni. Solo il 3% cade su un
gradino della scala.**

| misura | px | volte | sulla scala |
|---|---|---|---|
| `0.72rem` | 11.5 | 30 | no |
| `0.8rem` | 12.8 | 28 | no |
| `0.9rem` | 14.4 | 25 | no |
| `0.7rem` | 11.2 | 22 | no |
| `0.78rem` | 12.5 | 21 | no |
| `1rem` | 16.0 | 13 | sì |

Undici virgola due, undici virgola cinque, undici virgola otto, dodici
virgola due, dodici virgola cinque: cinque misure dove la scala ne
prevede una. Nessuna di queste differenze è percepibile; tutte insieme
sono il motivo per cui due pannelli affiancati non sembrano mai
allineati.

### I conflitti fra i due file: chiusi

L'audit ne aveva trovati due; guardando meglio erano tre.

**`.btn--ghost` — era un difetto attivo in produzione.** Dichiarato tre
volte. `tipografia.css` lo rendeva opaco con il commento esplicito *«Non
trasparente: un contorno da solo sparisce sopra una mappa»*; `vetro.css`,
caricandosi dopo, lo riportava a trasparente con la sfocatura — lo stesso
6% più blur per cui la barra in alto era illeggibile sopra la mappa
chiara. E `.btn--ghost` sta sopra la mappa: *Ferma* nella musica,
*Ritira* nella coda. Risolto togliendo la dichiarazione da `vetro.css`.
Misurato dopo: `rgba(255,255,255,0.09)`, nessuna sfocatura, bordo al 18%.

**`.gv-popover`.** Due fondi diversi, entrambi opachi. È un pannello di
lettura che galleggia, quindi segue gli altri pannelli di lettura:
`#181A21` da `tipografia.css`.

**`.icon-btn` — sfuggito alla prima passata.** Raggio 10px in
`tipografia.css` e 12px in `vetro.css`. Due pixel, invisibili, ma è la
stessa deriva in miniatura. Anche il raggio dei comandi sta ora in un
file solo.

**Conflitti residui fra i due file: 0.**

### La regola che ne esce

**Una proprietà, un file.** Riempimento, bordo e raggio di un comando
sono la forma dello stesso oggetto: stare in due file diversi non serve
a niente e permette di divergere. `tipografia.css` possiede i comandi,
`vetro.css` possiede le superfici.

### Azioni, in ordine di resa

1. ~~Riallineare `.btn--ghost`~~ — **fatto**
2. ~~Sciogliere `.gv-popover` e `.icon-btn`~~ — **fatto**
3. **Portare i corpi di testo sulla scala** — 379 dichiarazioni, a
   sezioni, partendo dal tavolo. È il lavoro che più cambia la sensazione
   d'insieme, ed è la Fase 1 di
   [`redesign-flusso.md`](redesign-flusso.md).
4. **Portare le spaziature sul ritmo di 6** — 428 punti, il meno urgente:
   si fa quando si tocca un file per altri motivi.

I punti 2 e 4 non vanno fatti in un colpo solo. Un sistema si applica
mentre si passa, non con una riscrittura.
