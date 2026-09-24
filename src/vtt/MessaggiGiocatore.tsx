/* ============================================================
   La casella del giocatore: i messaggi che il narratore ha scritto
   a lui e a nessun altro. Si apre da sola quando ne arriva uno.
   ============================================================ */
import { useEffect, useRef } from 'react';
import type { Messaggio } from './messaggi';

const ORA = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const quando = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : ORA.format(d);
};

export interface MessaggiGiocatoreProps {
  messaggi: Messaggio[];
  aperto: boolean;
  onApri: (v: boolean) => void;
  /** avvisa che questi sono stati letti */
  onLetti: (ids: string[]) => void;
}

export function MessaggiGiocatore({ messaggi, aperto, onApri, onLetti }: MessaggiGiocatoreProps) {
  const daLeggere = messaggi.filter((m) => !m.letto);
  const visto = useRef<string | null>(null);

  /* All'arrivo di un messaggio nuovo la casella si apre: un avviso che
     bisogna andare a cercare non è un avviso. */
  useEffect(() => {
    const ultimo = daLeggere[0]?.id ?? null;
    if (ultimo && ultimo !== visto.current) {
      visto.current = ultimo;
      onApri(true);
    }
  }, [daLeggere, onApri]);

  /* Aperta la casella, quello che c'è dentro è letto. */
  useEffect(() => {
    if (!aperto) return;
    const ids = messaggi.filter((m) => !m.letto).map((m) => m.id);
    if (ids.length) onLetti(ids);
  }, [aperto, messaggi, onLetti]);

  if (messaggi.length === 0) return null;

  if (!aperto) {
    return (
      <button className={`msg-linguetta${daLeggere.length ? ' is-nuovo' : ''}`} onClick={() => onApri(true)}>
        Dal narratore
        {daLeggere.length > 0 && <span className="msg-badge">{daLeggere.length}</span>}
      </button>
    );
  }

  return (
    <section className="msg" aria-label="Messaggi dal narratore">
      <header className="msg__testa">
        <h4>Solo per te</h4>
        <button className="icon-btn" title="Chiudi" onClick={() => onApri(false)}>✕</button>
      </header>
      <ul className="msg__elenco">
        {messaggi.map((m) => (
          <li key={m.id} className="msg__voce">
            <p>{m.testo}</p>
            <span className="msg__ora">{quando(m.creato)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
