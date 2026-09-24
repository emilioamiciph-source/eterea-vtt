/* ============================================================
   L'assistente: una guida che sta in un angolo.

   Sta in basso a destra e non chiede attenzione: chiuso è un disco
   grande quanto un pollice, aperto è un pannello che si apre verso
   l'alto e non copre nulla di ciò che stai usando.

   Sa in che sezione ti trovi e apre con le domande giuste per
   quella stanza. Le risposte sono scritte, non generate: valgono
   anche senza rete e non possono dire una cosa falsa sul gioco.

   Dove NON compare: dentro una partita e nel tavolo di prova, che
   occupano tutto lo schermo e hanno già i loro comandi in quell'angolo.
   ============================================================ */
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Mascotte } from './Mascotte';
import { APERTURA, VOCI, sezioneDa, type Voce } from './dialoghi';
import './assistente.css';

/** Una battuta della conversazione. */
interface Battuta {
  da: 'assistente' | 'tu';
  testo: string[];
  vaiA?: Voce['vaiA'];
}

const MEMO_PRESENTATO = 'eterea-assistente-presentato';

export function Assistente() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const sezione = sezioneDa(pathname);

  const [aperto, setAperto] = useState(false);
  const [battute, setBattute] = useState<Battuta[]>([]);
  const [proposte, setProposte] = useState<string[]>([]);
  const [richiama, setRichiama] = useState(false);
  const coda = useRef<HTMLDivElement>(null);

  /* Il tavolo di prova prende tutto lo schermo: lì l'assistente si toglie
     di mezzo, altrimenti si sovrapporrebbe ai comandi della mappa. */
  const nascosto = pathname.startsWith('/apprendimento/tavolo');

  /* Entrando in una stanza nuova la conversazione riparte da lì: le
     domande di prima riguardavano un'altra cosa. */
  useEffect(() => {
    const a = APERTURA[sezione];
    setBattute([{ da: 'assistente', testo: [a.testo] }]);
    setProposte(a.voci);
  }, [sezione]);

  /* Una volta sola, alla prima visita, alza la mano: poi non lo fa più. */
  useEffect(() => {
    if (nascosto) return;
    try {
      if (localStorage.getItem(MEMO_PRESENTATO) === 'si') return;
    } catch { return; }
    const t = window.setTimeout(() => setRichiama(true), 1400);
    return () => window.clearTimeout(t);
  }, [nascosto]);

  /* Ogni risposta nuova va portata in vista, senza strappi. */
  useEffect(() => {
    if (!aperto) return;
    coda.current?.scrollTo({ top: coda.current.scrollHeight, behavior: 'smooth' });
  }, [battute, aperto]);

  useEffect(() => {
    if (!aperto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAperto(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aperto]);

  function apri() {
    setAperto(true);
    setRichiama(false);
    try { localStorage.setItem(MEMO_PRESENTATO, 'si'); } catch { /* niente */ }
  }

  function chiedi(id: string) {
    const v = VOCI[id];
    if (!v) return;
    setBattute((b) => [
      ...b,
      { da: 'tu', testo: [v.domanda] },
      { da: 'assistente', testo: v.risposta, vaiA: v.vaiA },
    ]);
    /* Dopo una risposta si propone dove andare avanti; se l'argomento è
       chiuso si torna alle domande della stanza. */
    setProposte(v.poi?.length ? v.poi : APERTURA[sezione].voci.filter((x) => x !== id));
  }

  function ricomincia() {
    const a = APERTURA[sezione];
    setBattute([{ da: 'assistente', testo: [a.testo] }]);
    setProposte(a.voci);
  }

  if (nascosto) return null;

  return (
    <div className={`asst${aperto ? ' is-aperto' : ''}`}>
      {aperto && (
        <section className="asst__pannello" role="dialog" aria-label="Assistente di Eterea">
          <header className="asst__testa">
            <Mascotte lato={34} />
            <span className="asst__chi">
              <b>Assistente</b>
              <small>guida di Eterea</small>
            </span>
            <button className="asst__ricomincia" onClick={ricomincia} title="Torna alle domande di questa sezione">Ricomincia</button>
            <button className="asst__via" onClick={() => setAperto(false)} aria-label="Chiudi l'assistente">✕</button>
          </header>

          <div className="asst__coda" ref={coda}>
            {battute.map((b, i) => (
              <div key={i} className={`asst__battuta asst__battuta--${b.da}`}>
                {b.testo.map((p, k) => <p key={k}>{p}</p>)}
                {b.vaiA && (
                  <button
                    className="asst__vai"
                    onClick={() => { nav(b.vaiA!.percorso); setAperto(false); }}
                  >{b.vaiA.etichetta}</button>
                )}
              </div>
            ))}
          </div>

          {proposte.length > 0 && (
            <div className="asst__proposte">
              {proposte.map((id) => VOCI[id] && (
                <button key={id} className="asst__proposta" onClick={() => chiedi(id)}>
                  {VOCI[id].domanda}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      <button
        className={`asst__disco${richiama && !aperto ? ' is-richiama' : ''}`}
        onClick={() => (aperto ? setAperto(false) : apri())}
        aria-expanded={aperto}
        aria-label={aperto ? "Chiudi l'assistente" : "Apri l'assistente"}
        title={aperto ? "Chiudi l'assistente" : 'Ti serve una mano?'}
      >
        <Mascotte lato={58} saluta={richiama && !aperto} />
      </button>
    </div>
  );
}
