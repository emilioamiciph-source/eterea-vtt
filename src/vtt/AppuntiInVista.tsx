/* ============================================================
   Gli appunti mostrati: la lastra che compare sul tavolo quando il
   narratore decide di far leggere qualcosa a tutti. La vedono i
   giocatori, e la vede anche lui, così sa che cosa stanno leggendo.
   ============================================================ */
import type { AppuntoPubblico } from './appunti';

export interface AppuntiInVistaProps {
  appunti: AppuntoPubblico[];
  aperto: boolean;
  onApri: (v: boolean) => void;
}

export function AppuntiInVista({ appunti, aperto, onApri }: AppuntiInVistaProps) {
  if (appunti.length === 0) return null;

  if (!aperto) {
    return (
      <button className="apv-linguetta" onClick={() => onApri(true)}>
        {appunti.length === 1 ? 'Un appunto del narratore' : `${appunti.length} appunti del narratore`}
      </button>
    );
  }

  return (
    <section className="apv" aria-label="Appunti del narratore">
      <header className="apv__testa">
        <h4>Dal narratore</h4>
        <button className="icon-btn" title="Chiudi" onClick={() => onApri(false)}>✕</button>
      </header>
      <div className="apv__corpo">
        {appunti.map((a) => (
          <article className="apv__voce" key={a.id}>
            {a.titolo && <h5>{a.titolo}</h5>}
            {a.testo && <p>{a.testo}</p>}
            {a.immagini.map((url) => (
              <img key={url} className="apv__img" src={url} alt="" loading="lazy" />
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
