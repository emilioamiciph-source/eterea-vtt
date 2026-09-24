/* ============================================================
   Conferma in due tempi.

   Il dialogo nativo del browser non è affidabile: in certi contesti è
   soppresso e restituisce «no» senza chiedere niente, è così che il
   Reset del combattimento sembrava rotto, premendolo non succedeva
   nulla. In più è una finestra di sistema in mezzo a un'interfaccia
   curata.

   Qui il pulsante si chiede conferma da solo: il primo clic lo mette
   in allerta, il secondo esegue. Se ci si ripensa basta aspettare,
   dopo qualche secondo torna com'era.
   ============================================================ */
import { useEffect, useRef, useState } from 'react';

export interface ConfermaProps {
  /** cosa fare quando la conferma arriva */
  onConferma: () => void;
  /** l'etichetta a riposo */
  children: React.ReactNode;
  /** l'etichetta quando sta chiedendo conferma */
  chiedi?: string;
  className?: string;
  title?: string;
  /** quanto resta in attesa prima di ripensarci da sé */
  attesa?: number;
  disabled?: boolean;
}

export function Conferma({
  onConferma, children, chiedi = 'Confermi?', className = 'btn btn--ghost btn--sm',
  title, attesa = 4000, disabled,
}: ConfermaProps) {
  const [inAllerta, setInAllerta] = useState(false);
  const scadenza = useRef<number>();

  useEffect(() => () => window.clearTimeout(scadenza.current), []);

  function premuto() {
    if (!inAllerta) {
      setInAllerta(true);
      window.clearTimeout(scadenza.current);
      scadenza.current = window.setTimeout(() => setInAllerta(false), attesa);
      return;
    }
    window.clearTimeout(scadenza.current);
    setInAllerta(false);
    onConferma();
  }

  return (
    <button
      type="button"
      className={`${className}${inAllerta ? ' is-allerta' : ''}`}
      title={inAllerta ? 'Premi di nuovo per confermare' : title}
      aria-live="polite"
      disabled={disabled}
      onClick={premuto}
      onBlur={() => { window.clearTimeout(scadenza.current); setInAllerta(false); }}
    >{inAllerta ? chiedi : children}</button>
  );
}
