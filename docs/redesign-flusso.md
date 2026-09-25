# Redesign — il flusso

Riferimento visivo: **AlchemyRPG**. Non per copiarne la grafica, ma per
tre scelte strutturali che quel prodotto fa bene e che qui mancano:

1. **Il contenuto sta a sinistra, l'immagine a destra.** Il testo su una
   colonna stretta e leggibile; l'illustrazione occupa il resto e non
   deve reggere nessuna riga di testo.
2. **Ogni sezione ha un'atmosfera propria.** L'ambientazione arriva dallo
   sfondo, non dai riquadri.
3. **Serif per la voce del gioco, lineare per i comandi.** Il salto fra
   le due famiglie è ciò che fa sembrare progettata una pagina.

Le regole di sistema stanno in [`sistema-di-design.md`](sistema-di-design.md).
Qui c'è solo l'ordine dei lavori.

---

## Fase 0 — la fondazione tipografica ✅ fatta

Tutto il resto poggia qui, quindi è venuta prima.

- **Inter** affiancato a EB Garamond e Cinzel
- `--font-ui` e `--font-title` → Inter; `--font-display` resta Garamond
- `--t-micro` da 11 a **12px**: sotto i 12 non si scrive, è una soglia di
  accessibilità
- occhielli, pulsanti e `.cifra` passano al lineare, con
  `tabular-nums` sui numeri
- 146 punti cambiati riportando **un solo alias**, senza toccarli

**Effetto immediato:** le etichette a 12–13px del tavolo, le pastiglie di
stato e i numeri sui segnalini erano il punto più debole
dell'interfaccia. Ora sono nitidi, e i numeri incolonnano.

---

## Fase 1 — la scala, sezione per sezione

Il problema misurato nell'audit: **43 misure diverse per 379
dichiarazioni, il 3% sulla scala**. Undici virgola due, undici virgola
cinque, undici virgola otto, dodici virgola due. Nessuna di quelle
differenze si vede da sola; tutte insieme sono il motivo per cui due
pannelli affiancati non sembrano mai allineati.

Si porta ogni `font-size` sul gradino più vicino, **una sezione per
volta**, partendo dalla più densa:

| ordine | file | dichiarazioni |
|---|---|---|
| 1 | `vtt/gameview.css` | il tavolo, la schermata più densa |
| 2 | `components/scheda/` | la scheda del personaggio |
| 3 | `components/combat/` | il combattimento |
| 4 | `components/compendium/` | il compendio |
| 5 | il resto | mentre ci si passa |

Non si fa in un colpo solo. Un sistema si applica mentre si passa.

---

## Fase 2 — accesso e registrazione

**Lo schema c'è già** e funziona: `.ing-sx` col modulo, `.ing-dx` con
l'immagine, griglia `minmax(320px, 46%) 1fr`. È il modello da propagare,
non da rifare.

Cosa manca:

- **il modulo è troppo lungo** — nome, email, password tutti insieme
  all'ingresso. Chi torna vuole solo entrare
- **l'immagine a destra è un mockup di dispositivi**, non il mondo. Lì
  dovrebbe esserci Agar: `hero-dashboard.jpg` (1700×1133) o un ritratto
  grande fra i diciotto disponibili
- **il payoff** è una riga sola dove potrebbe esserci l'apertura a tre
  gradini: occhiello, titolo serif, sommario

---

## Fase 3 — la home, e il modello per tutte le sezioni

Il pannello di controllo **ha già** il layout diviso, con l'illustrazione
delle creature a destra. Va estratto come schema riutilizzabile:

```
┌───────────────────────────┬─────────────────────┐
│  occhiello                │                     │
│  Titolo serif             │     illustrazione   │
│  sommario                 │     a tutta altezza │
│                           │                     │
│  contenuto                │     nessun testo    │
│  colonna ≤ 62ch           │     sopra           │
└───────────────────────────┴─────────────────────┘
```

**La regola sulle immagini:** nessun testo sopra un'illustrazione senza
una superficie propria. È la stessa regola delle superfici — sopra un
disegno non si è mai trasparenti — applicata al layout invece che ai
pannelli. L'immagine sta accanto al testo, non sotto.

Quando serve uno sfondo a tutta pagina, il testo ci sta sopra solo con
una velatura che porti il contrasto oltre 4.5:1, misurato, non a occhio.

### Le immagini disponibili

| cartella | cosa c'è | uso |
|---|---|---|
| `src/assets/art/` | 18 fra creature e personaggi, 520×735 | colonna destra, schede |
| `src/assets/art/hero-dashboard.jpg` | 1700×1133 | l'unica grande: aperture |
| `public/mappe/agar-base.webp` | 2048² | sfondi d'atmosfera, molto velati |
| `src/assets/brand/` | marchio, simbolo, pergamena | testate |

**Manca il materiale grande.** Diciotto ritratti da 520×735 fanno una
colonna, non uno sfondo a tutta pagina. Su Drive c'è `disegni giusti` e
`totale file`: è lì che vale la pena guardare prima di fare la Fase 3 sul
serio.

---

## Fase 4 — la decisione aperta sul compendio

Oggi la prosa del compendio è passata all'Inter insieme al resto
dell'interfaccia. Ma il compendio **non è interfaccia**: sono le regole
di Agar, ed è l'unico posto dove si legge a lungo.

Per la regola del sistema — *se dice qualcosa del mondo di Agar, è
Garamond* — quella colonna dovrebbe tornare serif. Tre righe di
eccezione, applicate alla sola colonna di lettura:

```css
.cp-testo p, .cp-testo li { font-family: var(--font-display); font-size: var(--t-corpo-lg); }
```

**Da decidere**, non da dare per scontato: è una scelta su come si legge
il tuo manuale, non su come funziona l'app.

---

## Fase 5 — il pulsante fantasma ✅ fatta

`.btn--ghost` era dichiarato tre volte e vinceva quella sbagliata: 6% di
trasparenza e sfocatura, lo stesso difetto della barra in alto, su un
comando che sta sopra la mappa. Tolta la dichiarazione da `vetro.css`.
Misurato dopo: `rgba(255,255,255,0.09)`, nessuna sfocatura, bordo al 18%.

Nel farlo sono usciti altri due disallineamenti fra i due file —
`.gv-popover` e `.icon-btn`, quest'ultimo sfuggito alla prima passata.
Chiusi anche quelli: **conflitti residui 0**.

Ne esce una regola: **una proprietà, un file**. Riempimento, bordo e
raggio di un comando sono la forma dello stesso oggetto; in due file
diversi possono solo divergere.

---

## Ordine consigliato

```
Fase 0   fondazione tipografica          ✅
Fase 5   pulsante fantasma               ✅ fatta
Fase 4   decisione sul compendio         tua
Fase 2   accesso                         una schermata sola, resa alta
Fase 3   schema a due colonne            dopo aver visto le immagini su Drive
Fase 1   la scala, sezione per sezione   continuo, mentre si passa
```
