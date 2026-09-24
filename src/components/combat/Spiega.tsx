/* ============================================================
   La casella che spiega cosa sta succedendo.

   Il combattimento di Eterea ha quattro fasi e parecchie regole: chi
   ci arriva la prima volta vede una griglia di campi e non sa da dove
   cominciare. Questa casella sta in cima a ogni fase e dice, in una
   frase, cosa si sta facendo e cosa ci si aspetta da lui.

   Si può chiudere, e una volta chiusa non torna: chi ha imparato non
   deve rileggerla a ogni partita.
   ============================================================ */
import { useState } from 'react';

export interface SpiegaProps {
  /** identificativo per ricordarsi che è già stata chiusa */
  id: string;
  titolo: string;
  children: React.ReactNode;
  /** la riga che cambia con lo stato: cosa sta succedendo proprio ora */
  ora?: React.ReactNode;
}

const CHIAVE = 'eterea-spiegazioni-chiuse';

const chiuse = (): string[] => {
  try { return JSON.parse(localStorage.getItem(CHIAVE) || '[]'); } catch { return []; }
};

export function Spiega({ id, titolo, children, ora }: SpiegaProps) {
  const [visibile, setVisibile] = useState(() => !chiuse().includes(id));
  if (!visibile) return null;

  function chiudi() {
    setVisibile(false);
    try { localStorage.setItem(CHIAVE, JSON.stringify([...new Set([...chiuse(), id])])); } catch { /* spazio pieno: pazienza */ }
  }

  return (
    <aside className="spiega" role="note">
      <div className="spiega__testa">
        <span className="occhiello spiega__occhiello">
          {titolo}
        </span>
        <button className="spiega__via" onClick={chiudi} title="Ho capito, non mostrarla più" aria-label="Chiudi la spiegazione">✕</button>
      </div>
      <p className="spiega__testo">{children}</p>
      {ora && <p className="spiega__ora">{ora}</p>}
    </aside>
  );
}

/** Riporta tutte le spiegazioni: serve al pulsante «rivedi le spiegazioni». */
export function riapriSpiegazioni() {
  try { localStorage.removeItem(CHIAVE); } catch { /* niente da fare */ }
}

/** Quante ne sono state chiuse: il pulsante compare solo se ce n'è almeno una. */
export const spiegazioniChiuse = () => chiuse().length;
