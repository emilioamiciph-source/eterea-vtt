# Eterea · Kit per lo sviluppo del sito vetrina

Questo documento raccoglie tutto quello che serve per costruire il sito di
**Eterea** con Claude Code: che cosa raccontare, con quale voce, con quali
immagini, in quali pagine, e quali strumenti offrire a chi gioca. Va letto
per intero prima di scrivere codice. Le parti segnate **DA COMPILARE**
aspettano un dato che il gruppo non ha ancora fissato.

Fonti: *Brand Profile* di Seven Fools Publishing, documento di strategia
Kickstarter, *Moodboard video*, quickstarter e manuale (Drive del
progetto), e il codice del tavolo virtuale in questo repository.

---

## 1. Il progetto in breve

> **Un GDR di esplorazione in un mondo rinascimentale costruito sulle
> rovine di una civiltà tecnologica aliena.**

| | |
|---|---|
| Prodotto | *Eterea*, manuale di gioco di ruolo da tavolo (ambientazione + regolamento) |
| Editore | **Seven Fools Publishing** (SFP) — gruppo indipendente, 7 persone, Italia |
| Genere | techno-fantasy / magitech, esplorazione post-apocalittica, tono grimdark |
| Mondo | **Agar**, anno 1010 d.G.C. (dopo la Grande Catastrofe) |
| Obiettivo del sito | portare i visitatori a **(1)** scaricare la demo gratuita, **(2)** entrare nella community Discord, **(3)** sostenere la campagna **Kickstarter** |
| Dominio | `etereagdr.com` (oggi WordPress) · tavolo virtuale su `tavolo.etereagdr.com` |

### Il mondo in quattro righe (per i testi del sito)

Mille anni dopo la Grande Catastrofe, Agar rinasce in forme che ricordano
il Trecento europeo. Sotto le sabbie delle Lande Desertiche dormono i resti
della tecnologia **astridea**: artefatti, golem, macchine che sembrano
prodigi. Recuperarli è la via per crescere, ma ogni manufatto chiede un
prezzo: l'**Eterea**, l'energia vitale, entra in conflitto con il metallo
alieno. I giocatori sono **Cercatori**, non eroi predestinati.

Luoghi citabili: **La Guardia** (città di frontiera, locanda *Il Predone*),
le **Lande Desertiche**, **Pietracava**, **Lignea**, **Rocciatorre**, i
**Colli Brumosi**, il fiume **Misha**.
Stirpi: Umani, **Indariani**, **Nebule**, Nani unicorno, Gnomi, Arborea.
Classi: Guerriero, **Cercatore**, **Cavaliere Etereo**, Ladro, Esploratore,
Maestro del flusso, Monaco dei Picchi.

### Perché è diverso (i punti da mettere in pagina)

- **Logo Dice System** — il sistema di regole proprietario.
- **Sviluppo orizzontale** — non si insegue il numero più alto: due medici
  possono essere uno alchimista e l'altro ingegnere astrideo.
- **Tecno-lore integrata** — se la lore dice che una tecnologia è
  instabile, l'instabilità è nel tiro di dado.
- **Il ciclo delle sostanze** — alchimia tecnica dalla materia prima alla
  somministrazione, con conseguenze sistemiche.
- **Bestiario come evoluzione forzata** — ogni creatura è un errore
  evolutivo causato dagli Astridei.

---

## 2. Pubblico

| profilo | età | cosa cerca | cosa lo respinge |
|---|---|---|---|
| **Collezionista / Super Backer** | 35–50 | edizioni deluxe, manuali illustrati, oggetti da collezione; credibilità del progetto | grafica povera, presentazione poco professionale |
| **Master creativo** | 28–40 | ambientazioni ricche di fazioni e luoghi giocabili, sistemi chiari | regolamenti troppo complessi, mondi difficili da usare |
| **Designer / Indie explorer** | 23–38 | concept forti, identità visiva distintiva, PDF | "varianti" di sistemi esistenti |

Non sono neofiti. Il sito li tratta da persone colte e attente ai dettagli.

---

## 3. Voce e tono

**Sempre:** evocativa · solenne · diretta. Professionale-calda. Si parla al
**noi**. Chi legge è un **Cercatore** o un viaggiatore, mai un "cliente".
**Mai:** infantile · commerciale · aggressiva.

- Umorismo raro, sottile, cinico. Nessun meme, nessuna rottura della quarta parete.
- Niente hype vuoto ("Incredibile!", "Affrettatevi!"). Punteggiatura precisa.
- Emoji quasi assenti; al massimo glifi sobri (⚙ 🧭).
- Il lore come **documento ritrovato**: estratti di diari, schemi annotati.
- Le regole si spiegano come la taratura di una macchina: il *perché*, non solo il *come*.
- Lasciare spazi vuoti: non spiegare tutto.

In una frase: *un'accademia scientifica rinascimentale che ha appena
scoperto una tecnologia divina e terrificante.*

Esempi di CTA coerenti: «Scarica il quickstarter», «Unisciti alla spedizione
su Discord», «Sostieni la campagna», «Preparati alla spedizione».

---

## 4. Identità visiva

Presa da `src/styles/tokens.css` (fonte di verità del marchio, già usata
dal tavolo virtuale). Il sito deve usare gli stessi valori.

### Colori — modalità *Mondo* (scura, cosmica): quella del sito

| token | hex | uso |
|---|---|---|
| `--color-cosmos-deep` | `#0E0A1A` | fondo principale |
| `--color-cosmos-mid` | `#1B1230` | superfici, sezioni alternate |
| `--color-purple-royal` | `#5B3FA0` | profondità, sfumature |
| `--color-glow-eterea` | `#A24BE0` | bagliore dell'Eterea (con parsimonia) |
| `--color-lilac-accent` | `#B9A4E3` | link, dettagli, occhielli |
| `--color-silver-chrome` | `#C8CDD6` | testo secondario, filetti metallici |
| `--color-crystal-red` | `#C0192B` | **solo** marchio e CTA primaria (Kickstarter) |

Modalità *Tavolo* (chiara, pergamena) per pagine di lettura lunga o
download: fondo `#E7E4DE`, testo `#1B1622`.

### Caratteri — "il Garamond racconta, l'Inter serve"

| famiglia | ruolo |
|---|---|
| **Cinzel** | marchio: logo, grandi titoli di sezione in maiuscolo |
| **EB Garamond** | ciò che si legge: titoli, aperture, prosa sul mondo |
| **Inter** | ciò che si usa: navigazione, pulsanti, etichette, moduli, numeri |

Tutte e tre su Google Fonts. Sotto i 12px non si scrive.

### Materiali e atmosfera

Inchiostro, ruggine, ozono, ombre. Nebulosa viola-blu, metallo astrideo con
luci lilla, vegetazione che invade le macchine, pergamena. Illustrazione a
tratto inchiostrato e colorata (vedi §5). Niente fantasy "standard", niente
colori solari. Principi del sistema di design in
[`docs/sistema-di-design.md`](../docs/sistema-di-design.md): si legge il
contenuto e non il contenitore; sopra un'illustrazione le superfici sono
piene, non trasparenti; il rosso è identità, non interfaccia.

---

## 5. Illustrazioni e file forniti

Tutti i file sono in [`asset/`](asset/), già ottimizzati per il web.

### Marchio — `asset/brand/`

| file | uso |
|---|---|
| `eterea-logo.png` / `.webp` | logo completo, hero e footer |
| `logo-grande.webp` | logo a grande formato |
| `logo-barra.webp` | logo orizzontale per la barra di navigazione |
| `eterea-symbol.png` / `.webp` | simbolo (favicon, sigillo, separatori) |
| `simbolo-piccolo.webp` | simbolo ridotto |
| `eterea-logo-mail.png` | logo per le email / newsletter |

<p>
<img src="asset/brand/eterea-logo.webp" height="110" alt="Logo Eterea">
<img src="asset/brand/eterea-symbol.webp" height="110" alt="Simbolo Eterea">
</p>

Varianti ulteriori sul Drive (logo rosso, logo bianco, sola scritta,
"stampo"): cartella *Logo Eterea*.

### Ambienti e sfondi — `asset/illustrazioni/ambienti/`

| file | contenuto | uso suggerito |
|---|---|---|
| `hero-dashboard.webp` | Lysah, un Astrideo e un golem su nebulosa; metà sinistra vuota | **hero della home** (testo a sinistra) |
| `abitacolo-vista.webp` | due Cercatori nell'abitacolo di una macchina astridea, montagne oltre il vetro (verticale) | sezione *Il Mondo*, pagina Kickstarter |
| `sfondo-nebulosa.webp` | nebulosa | fondi di sezione, pagine interne |
| `pergamena-scheda.jpg` | texture pergamena | pagine in modalità *Tavolo*, download |

<p>
<img src="asset/illustrazioni/ambienti/hero-dashboard.webp" height="200" alt="Hero">
<img src="asset/illustrazioni/ambienti/abitacolo-vista.webp" height="200" alt="Abitacolo">
<img src="asset/illustrazioni/ambienti/sfondo-nebulosa.webp" height="200" alt="Nebulosa">
</p>

L'originale dell'abitacolo ad alta risoluzione (10 MB) è in
`src/assets/art/originali/abitacolo.jpg`.

### Personaggi pregenerati — `asset/illustrazioni/personaggi/`

Sono i quattro personaggi del quickstarter: ideali per la sezione *Il Gioco*
(classi) e per la pagina *Demo*.

| file | nome | stirpe | classe |
|---|---|---|---|
| `pg-rauk.jpg` | Rauk | Indariano | Guerriero |
| `pg-tharion.jpg` | Tharion | Nebule | Cercatore |
| `pg-arkhavel.jpg` | Arkhavel | Umano | Cavaliere Etereo |
| `pg-lysah.jpg` | Lysah | Nebule | Ladro |

<p>
<img src="asset/illustrazioni/personaggi/pg-rauk.jpg" height="170" alt="Rauk">
<img src="asset/illustrazioni/personaggi/pg-tharion.jpg" height="170" alt="Tharion">
<img src="asset/illustrazioni/personaggi/pg-arkhavel.jpg" height="170" alt="Arkhavel">
<img src="asset/illustrazioni/personaggi/pg-lysah.jpg" height="170" alt="Lysah">
</p>

### Creature — `asset/illustrazioni/creature/`

Per la sezione *Bestiario* (anteprima di 6–8 creature, con scheda breve
scritta "da naturalista"). Schede complete in `src/data/creatures.ts`.

`cr-adamas` · `cr-astrideo` · `cr-cervoiena` · `cr-estren` ·
`cr-golem-guardiano` · `cr-handart` · `cr-ibrido` · `cr-mangiaombra` ·
`cr-metalupo` · `cr-scagliaossa` · `cr-trub` · `cr-vidrah` · `cr-walgur`

<p>
<img src="asset/illustrazioni/creature/cr-golem-guardiano.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-astrideo.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-mangiaombra.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-vidrah.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-scagliaossa.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-cervoiena.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-metalupo.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-walgur.jpg" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-adamas.webp" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-estren.webp" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-handart.webp" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-ibrido.webp" height="130" alt="">
<img src="asset/illustrazioni/creature/cr-trub.webp" height="130" alt="">
</p>

### Mappe — `asset/mappe/`

| file | uso |
|---|---|
| `agar-mappa-mondo.webp` | mappa di Agar: sezione *Il Mondo*, base per la mappa interattiva. In `public/mappe/` ci sono anche i 16 riquadri ad alta definizione (`agar-00` … `agar-33`) |
| `tavolo-predefinito.webp` | mappa di esempio del tavolo virtuale |

<img src="asset/mappe/agar-mappa-mondo.webp" height="220" alt="Mappa di Agar">

### Scheda del personaggio — `asset/scheda/`

Anteprime delle pagine della scheda (desktop e mobile), per la pagina *Il
Gioco* e *Demo*. PDF completi in `src/assets/schede/`.

<p>
<img src="asset/scheda/desktop-1.webp" height="170" alt="">
<img src="asset/scheda/desktop-2.webp" height="170" alt="">
<img src="asset/scheda/mobile-1.webp" height="170" alt="">
</p>

### Social e condivisione — `asset/social/`

| file | uso |
|---|---|
| `anteprima-condivisione.jpg` | immagine Open Graph / Twitter card |
| `banner-mail.jpg` | testata di newsletter ed email |

### Musica

Temi originali in `public/musiche/` (`eterea-theme.m4a`, `la-quiete.m4a`,
`la-lunga-marcia.m4a`, `invasione.m4a`). Utilizzabili nel video o come
ambiente **solo su richiesta** dell'utente (mai in autoplay).

---

## 6. Video

Il video definitivo sarà allegato più avanti: istruzioni e tabella dei
formati in [`asset/video/LEGGIMI.md`](asset/video/LEGGIMI.md).

Dove va nel sito:
- **Home**: loop muto e leggero in sfondo alla hero (con `poster` e
  alternativa statica `hero-dashboard.webp` per chi ha
  `prefers-reduced-motion`), e pulsante «Guarda il trailer» che apre il
  video *Evocativo* (~2 min, 16:9) in un lettore incorporato.
- **Kickstarter**: video *Evocativo* in apertura della pagina.
- **Chi siamo / Il Gioco**: video *Documentary* (3–5 min).
- **Social**: *ADV Reel* 4:5 (non nel sito).

Il video non si ospita nel repository: YouTube/Vimeo incorporato con
caricamento differito (si carica l'iframe solo al clic).

---

## 7. Ispirazione

### Sito di riferimento di un prodotto analogo

**[Numenera — numenera.com](https://numenera.com)** (Monte Cook Games) —
**proposta, da confermare**.
È il parallelo più stretto: un GDR finanziato su Kickstarter, ambientato in
un mondo che vive sulle rovine di civiltà tecnologiche perdute, dove la
tecnologia sembra magia e i giocatori esplorano e recuperano artefatti.
Da guardare per: come presenta il mondo prima delle regole, la vetrina
dei prodotti, il percorso verso il negozio e la community.

Altri riferimenti utili per la direzione:
- [Free League Publishing](https://freeleaguepublishing.com) — *Symbaroum*,
  *Coriolis*: pagine prodotto con forte identità visiva, pre-lancio
  Kickstarter ben strutturati.
- [Mörk Borg](https://morkborg.com) — identità radicale, dimostra che la
  grafica stessa può essere il posizionamento.

**DA COMPILARE:** se il gruppo ha già in mente un sito preciso, sostituirlo
qui sopra.

### Immagini di ispirazione per il design

Vanno in [`asset/ispirazione/`](asset/ispirazione/). Il `LEGGIMI.md` di
quella cartella elenca i moodboard già presenti sul Drive (visivo,
testuale, hero, copertina, tema orizzontale) con i link per scaricarli.

---

## 8. Alberatura del sito

```
etereagdr.com
│
├── /                          HOME
│   ├── Hero: logo, claim, video/loop, CTA «Sostieni su Kickstarter» + «Scarica la demo»
│   ├── Barra stato campagna (prelancio → countdown → % finanziato → concluso)
│   ├── Il mondo in una schermata (testo + abitacolo)
│   ├── Cinque ragioni (Logo Dice System, sviluppo orizzontale, tecno-lore, sostanze, bestiario)
│   ├── Anteprima personaggi (4 pregenerati)
│   ├── Anteprima bestiario (carosello)
│   ├── Gioca subito: demo + tavolo virtuale
│   ├── Ultimi diari dello sviluppatore
│   └── Community: Discord + social + iscrizione newsletter
│
├── /mondo                     IL MONDO DI AGAR
│   ├── /mondo/storia          La Grande Catastrofe, gli Astridei, l'anno 1010 d.G.C.
│   ├── /mondo/luoghi          La Guardia, Lande Desertiche, Pietracava, Lignea, Rocciatorre…
│   ├── /mondo/stirpi          Umani, Indariani, Nebule, Nani unicorno, Gnomi, Arborea
│   ├── /mondo/bestiario       schede-anteprima delle creature
│   ├── /mondo/mappa           mappa interattiva di Agar (web app, §9)
│   └── /mondo/glossario       Eterea, astrideo, Cercatore, d.G.C.… (il pubblico ama i glossari)
│
├── /gioco                     IL GIOCO
│   ├── Cos'è un GdR (breve, per il pubblico secondario)
│   ├── Logo Dice System       come funziona, con esempio di tiro
│   ├── Classi e sviluppo      Guerriero, Cercatore, Cavaliere Etereo, Ladro…
│   ├── Tecnologia ed Eterea   il rischio degli artefatti
│   ├── Sostanze e alchimia
│   └── La scheda del personaggio   anteprime + download PDF
│
├── /manuale                   IL MANUALE
│   ├── Copertina, formato, numero di pagine, contenuti per capitolo  (DA COMPILARE)
│   ├── Sfogliabile: 4–6 pagine d'anteprima
│   └── Edizioni: digitale · standard · deluxe/collezione   (DA COMPILARE)
│
├── /kickstarter               LA CAMPAGNA
│   ├── Video evocativo
│   ├── Stato: prelancio (pulsante «Avvisami al lancio» su Kickstarter) / attiva / conclusa
│   ├── Livelli di sostegno (pledge) con illustrazione          (DA COMPILARE)
│   ├── Stretch goal (sbloccati / prossimi)                      (DA COMPILARE)
│   ├── Calendario: prelancio, lancio, fine, consegne            (DA COMPILARE)
│   ├── FAQ: spedizioni, tempi, lingue, digitale vs fisico
│   └── Dopo la campagna: late pledge / pre-ordine
│
├── /demo                      DEMO GRATUITA (quickstarter)
│   ├── Cosa contiene: regole essenziali, avventura a Pietracava, 4 pregenerati
│   ├── Download (in cambio dell'email → newsletter, consenso esplicito)
│   └── «Giocala online» → tavolo virtuale
│
├── /gioca                     GIOCA ONLINE  → tavolo.etereagdr.com
│   ├── Cos'è il tavolo, per Narratore e giocatori
│   ├── Come si inizia (tutorial in 3 passi)
│   └── Accedi / Crea una partita
│
├── /diario                    DIARIO DELLO SVILUPPATORE (blog)
│   ├── Categorie: Regole · Mondo · Arte · Dietro le quinte · Campagna
│   └── /diario/[articolo]
│
├── /community                 COMMUNITY
│   ├── Discord (canale principale)
│   ├── Instagram · Facebook · YouTube · TikTok
│   ├── Newsletter
│   └── Contenuti dalla community (in futuro: personaggi, avventure, arte dei backer)
│
├── /chi-siamo                 SEVEN FOOLS PUBLISHING
│   ├── Manifesto, mission, vision
│   ├── Il gruppo (7 persone)                                  (DA COMPILARE: nomi/ruoli pubblicabili)
│   └── Video documentary
│
├── /stampa                    MEDIA KIT
│   ├── Scheda del progetto, comunicato, loghi, illustrazioni in alta, contatti
│
├── /contatti
└── /legale                    privacy · cookie · termini · note sui diritti delle illustrazioni
```

Navigazione principale (massimo 6 voci): **Il Mondo · Il Gioco · Kickstarter
· Demo · Diario · Community**, più il pulsante rosso **Sostieni** sempre
visibile e un collegamento **Gioca online**. Footer: social, newsletter,
chi siamo, stampa, contatti, legale.

### Percorso del visitatore (funnel)

1. **Scoperta** — social (Reel), passaparola, ricerca → Home / articolo del Diario.
2. **Interesse** — Il Mondo, Bestiario, video.
3. **Coinvolgimento** — scarica la demo (email) / entra su Discord / prova il tavolo.
4. **Conversione** — pagina Kickstarter → Kickstarter.
5. **Fedeltà** — newsletter, Diario, community.

Ogni pagina finisce con una sola CTA principale, coerente con la fase.

### Link social e campagna

| canale | link |
|---|---|
| Kickstarter | **DA COMPILARE** (pagina prelancio) |
| Discord | **DA COMPILARE** (invito permanente) |
| Instagram | **DA COMPILARE** |
| Facebook | **DA COMPILARE** |
| YouTube | **DA COMPILARE** |
| TikTok | **DA COMPILARE** |
| Newsletter | **DA COMPILARE** (servizio: es. Brevo / MailerLite) |
| Email di contatto | **DA COMPILARE** |

Centralizzare questi link in un unico file di configurazione del sito
(es. `src/config/link.ts`), mai scritti a mano nelle pagine.

---

## 9. Web app per l'esperienza di gioco

| app | stato | dove | note |
|---|---|---|---|
| **Tavolo virtuale** (mappa, segnalini, dadi, schede, turni, musica, compendio, combattimento, tutorial) | **esiste** | questo repository · `tavolo.etereagdr.com` | il sito ci rimanda da *Gioca online* e *Demo* |
| **Scheda compilabile** | esiste dentro il tavolo | `src/components/scheda/` | offrire anche il PDF scaricabile |
| **Mappa di Agar** navigabile con note | esiste dentro il tavolo | `src/agar/` | estrarla come componente pubblico per `/mondo/mappa` |
| **Lanciatore di dadi** (Logo Dice System) | esiste dentro il tavolo | `src/components/dice/` | versione pubblica in `/gioco`: spiega il sistema facendolo provare |
| **Bestiario / compendio** consultabile | esiste dentro il tavolo | `src/components/compendium/`, `src/data/creatures.ts` | versione pubblica ridotta per `/mondo/bestiario` |
| **Creatore di personaggio** guidato | da fare | — | stirpe → classe → pacchetti di studio → scheda PDF; ottimo come lead magnet |
| **Area backer** | da fare, dopo la campagna | — | download dei PDF, stato spedizioni |

Il sito vetrina e il tavolo restano **due applicazioni separate**: il sito
deve essere leggero e indicizzabile, il tavolo è un'app con accesso.
Condividono token di design, font e asset.

---

## 10. Indicazioni tecniche per lo sviluppo

- **Oggi** `etereagdr.com` è WordPress. Decidere se rifarlo o affiancarlo
  (**DA DECIDERE**). Proposta: sito statico (Astro o Vite + React, come il
  tavolo) su **Netlify**, già in uso per il tavolo; il Diario in Markdown.
- **Lingue:** italiano al lancio; inglese necessario per Kickstarter
  (struttura `/en/` prevista da subito).
- **Prestazioni:** immagini in WebP/AVIF con `srcset`, hero sotto i 300 KB,
  video mai in autoplay con audio, font in `font-display: swap`.
- **Accessibilità:** contrasto AA sul fondo scuro, testi alternativi per
  ogni illustrazione, navigazione da tastiera, `prefers-reduced-motion`.
- **SEO:** titoli e descrizioni per pagina, Open Graph con
  `anteprima-condivisione.jpg`, dati strutturati `Product`/`Book` per il
  manuale. Parole chiave: vedi il foglio *Keyword per GDR Magitech su
  Kickstarter* sul Drive.
- **Privacy:** consenso esplicito per la newsletter e per i cookie di
  analisi; nessun tracciamento prima del consenso.
- **Mobile first:** buona parte del traffico arriverà dai Reel.

---

## 11. Cose che mancano (da fornire)

- [ ] Video definitivo (→ `asset/video/`)
- [ ] Immagini di ispirazione per il design (→ `asset/ispirazione/`)
- [ ] Conferma o sostituzione del sito di riferimento (§7)
- [ ] Link Kickstarter, Discord, social, newsletter (§8)
- [ ] Livelli di sostegno, stretch goal, date della campagna
- [ ] Formato e contenuti del manuale, copertina definitiva
- [ ] Nomi e ruoli pubblicabili del gruppo
- [ ] PDF della demo/quickstarter da mettere in download
- [ ] Scelta: rifare o affiancare il WordPress attuale
