# Le mail di Supabase

Qui stanno i modelli delle due mail che Supabase manda da solo. Il
pannello di Supabase ne tiene una copia: **la versione giusta è questa**,
e quando cambia si ricopia là.

| file | in Supabase (Authentication → Emails → Templates) |
|---|---|
| `conferma-iscrizione.html` | Confirm signup |
| `recupera-password.html` | Reset password |

## Come si aggiornano

1. **Prima il deploy.** Le immagini (`public/mail/`) le scaricano i client
   di posta da `tavolo.etereagdr.com/mail/`: se la mail nuova arriva prima
   delle immagini nuove, si vede rotta.
2. In Supabase si **svuota tutto il campo** del corpo e si incolla il file
   intero, da `<!DOCTYPE html>` a `</html>`. Niente testo prima o dopo:
   una volta ci era finito il modello inglese di Supabase e un pezzo di
   istruzioni, e arrivavano dentro la mail.
3. L'oggetto va nel suo campo, non nel corpo.
4. Si prova con una mail vera (iscrizione con un indirizzo di prova,
   «password dimenticata» dal proprio).

## Le immagini

| file | misura | dove |
|---|---|---|
| `public/mail/eterea-testata.jpg` | 1200 × 420 | testata dell'iscrizione, con la sfumatura verso la scheda già dentro |
| `public/mail/eterea-logo.png` | 440 × 250 | logo, mostrato a 200–220 px |
| `public/mail/eterea-banner.jpg` | 1200 × 420 | la testata vecchia: resta per le mail già spedite |

Sono il doppio della misura a cui si vedono, per gli schermi retina, e
non di più. Se un client blocca le immagini non c'è modo di forzarlo: la
mail è costruita per restare leggibile anche senza (blocco color
nebulosa al posto della testata, «Eterea» in argento al posto del logo).
