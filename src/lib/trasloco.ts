/* ============================================================
   Il trasloco da tavolo.etereagdr.com a connection.etereagdr.com.

   Le schede seguono l'account, ma appunti del narratore, note sulla
   mappa, creature e combattimenti vivono nella memoria del browser, e
   quella è legata all'indirizzo: sul nuovo comparirebbero vuoti. Al
   primo avvio su connection l'app apre di nascosto il ponte sul
   vecchio indirizzo (vecchio-indirizzo/ponte.html), che le passa tutto
   quello che aveva.

   Si copia solo quello che qui manca: niente di quanto già fatto
   sull'indirizzo nuovo viene sovrascritto. Se il vecchio indirizzo non
   risponde ancora — per esempio finché sta su Netlify — non si segna
   niente e si riprova al prossimo avvio.

   Funziona perché per il browser i due indirizzi sono lo stesso sito,
   etereagdr.com: il ponte, anche dentro un iframe, legge la memoria
   vera di tavolo e non una copia vuota fatta apposta per l'iframe.
   ============================================================ */

const NUOVO = 'connection.etereagdr.com';
const VECCHIO = 'https://tavolo.etereagdr.com';
const FATTO = 'eterea-trasloco';
const ATTESA_MS = 10_000;

export function trasloca(): void {
  if (location.hostname !== NUOVO) return;
  try {
    if (localStorage.getItem(FATTO)) return;
  } catch {
    return;
  }

  const ponte = document.createElement('iframe');
  ponte.src = `${VECCHIO}/ponte.html`;
  ponte.hidden = true;
  ponte.tabIndex = -1;
  ponte.setAttribute('aria-hidden', 'true');

  const chiudi = () => {
    window.removeEventListener('message', ricevi);
    clearTimeout(attesa);
    ponte.remove();
  };
  const attesa = setTimeout(chiudi, ATTESA_MS);

  function ricevi(e: MessageEvent) {
    if (e.origin !== VECCHIO || e.source !== ponte.contentWindow || e.data?.tipo !== 'eterea-trasloco') return;
    chiudi();

    const dati: Record<string, unknown> = e.data.dati ?? {};
    let copiati = 0;
    for (const [chiave, valore] of Object.entries(dati)) {
      // La sessione di Supabase no: due copie dello stesso accesso si
      // annullerebbero al primo rinnovo. Si rientra con email e password.
      if (chiave.startsWith('sb-') || chiave === FATTO || typeof valore !== 'string') continue;
      if (localStorage.getItem(chiave) !== null) continue;
      try {
        localStorage.setItem(chiave, valore);
        copiati++;
      } catch {
        // memoria piena: si tiene quello che è entrato
      }
    }
    localStorage.setItem(FATTO, new Date().toISOString());

    // Gli stati salvati sono già stati letti all'avvio: si riparte una
    // volta sola per leggere anche quelli appena arrivati.
    if (copiati) location.reload();
  }

  window.addEventListener('message', ricevi);
  document.body.appendChild(ponte);
}
