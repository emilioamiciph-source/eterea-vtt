# Simulatore di prove · blocco per WordPress

Un riquadro per la pagina «Il gioco» di etereagdr.com: estrae una prova dagli esempi
del Quickstarter 1.1, mostra il Grado di Difficoltà e il Livello Totale del
personaggio, e fa lanciare i Dadi Logo per vedere l'esito.

- `blocco-gutenberg.html`: il codice da incollare (HTML, stile e script in un solo pezzo).
- `immagini/`: le sei immagini che il blocco usa.

## Come metterlo sul sito

1. **Carica le immagini.** In WordPress apri *Media → Aggiungi nuovo file media* e carica
   i sei file della cartella `immagini/` senza rinominarli.
2. **Controlla gli indirizzi.** Il blocco li cerca in
   `https://etereagdr.com/wp-content/uploads/2026/11/`. Se le carichi a novembre 2026
   sono già giusti. Altrimenti apri un'immagine nella Libreria media, copia
   *URL del file* e correggi la riga `var CARTELLA = …` in cima allo script.
3. **Incolla il blocco.** Apri la pagina «Il gioco», aggiungi un blocco
   *HTML personalizzato* e incolla tutto il contenuto di `blocco-gutenberg.html`.
4. **Salva e guarda l'anteprima.** Nell'editor il blocco mostra il codice; il riquadro
   vero si vede con *Anteprima* o sulla pagina pubblicata.

## Se qualcosa non va

- **Il riquadro resta vuoto e lo script sparisce dopo il salvataggio.** Solo un
  amministratore può salvare uno script in un blocco HTML. Accedi come amministratore
  e incollalo di nuovo. Su un'installazione multisito serve il super amministratore.
- **Il riquadro compare solo dopo aver mosso il mouse.** Un plugin di cache sta
  ritardando gli script (in WP Rocket: *Ritarda l'esecuzione di JavaScript*).
  Aggiungi `eterea-prova` alle esclusioni.
- **Immagini mancanti.** Gli indirizzi in `IMMAGINI` non corrispondono a quelli della
  Libreria media: rivedi il punto 2.
- **Impaginazione compatta su computer.** Sotto i 720 pixel di larghezza il riquadro
  passa all'impaginazione da telefono. Se la colonna del tema è più stretta, metti il
  blocco HTML dentro un blocco *Gruppo* impostato su *Larghezza ampia*.

## Cose da sapere

- **Tharion** per ora compare senza figura: manca il ritaglio del disegno giusto.
  Quando c'è, caricalo come `eterea-prova-tharion.webp` e compila la riga `tharion`
  in `IMMAGINI`.
- **Caratteri.** EB Garamond e Inter arrivano da Google Fonts. Se il sito li ospita già,
  o preferisci non contattare Google, togli le tre righe `<link>` in cima: il blocco
  usa i caratteri del sito con lo stesso nome, oppure Georgia e i caratteri di sistema.
- **Situazioni.** Sono nell'elenco `SITUAZIONI` dello script: personaggio, azione,
  GdD, punteggi e le quattro frasi per gli esiti. Per aggiungerne una basta copiarne
  una esistente e cambiarla.
- **Regole.** Un esito lieve permette di ritentare con GdD +1. I Punti Energia non
  entrano mai nel simulatore, come in questa versione del gioco.
