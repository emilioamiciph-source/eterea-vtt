/* ============================================================
   SCHEDA PERSONAGGIO · le due schede originali, compilabili
   La grafica è quella dei PDF forniti, pagina per pagina; sopra ogni
   casella c'è un vero campo HTML, così si scrive su telefono, tablet e
   computer (il visualizzatore PDF del browser non lo permette).

   Ogni casella ha un nome di gioco (car.reattivita, arma.1.bd …):
   le due schede mostrano perciò gli stessi dati, e il combattimento
   può leggerli.
   ============================================================ */
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import mappa from '@/data/schede-campi.json';
import semantica from '@/data/schede-semantica.json';
import { useScheda, classeSchermo, type ClasseSchermo, type FormatoScheda } from '@/store/scheda';
import { PannelloImmagine } from './PannelloImmagine';
import { PAGINA_URL } from './pagine';
import './scheda-compilabile.css';
import { Conferma } from '@/components/comune/Conferma';

type Campo = { id: string; t: 't' | 'm' | 's'; x: number; y: number; w: number; h: number };
type Salto = { a: number; x: number; y: number; w: number; h: number };
type Pagina = { img: string; w: number; h: number; campi: Campo[]; salti: Salto[] };

const SCHEDE = mappa as unknown as Record<FormatoScheda, Pagina[]>;
const NOMI = semantica as unknown as Record<FormatoScheda, Record<string, string>>;

const INFO: Record<FormatoScheda, { titolo: string; sub: string; corpo: number }> = {
  mobile: {
    titolo: 'Scheda mobile',
    sub: 'Sette pagine verticali con menù di navigazione. Pensata per il telefono.',
    corpo: 0.0299,
  },
  desktop: {
    titolo: 'Scheda desktop',
    sub: 'Due facciate A4 complete. Pensata per schermo grande e stampa.',
    corpo: 0.0195,
  },
};

/* ---------------------------------------------------------------- campi */

const CampoTesto = memo(function CampoTesto({
  campo, chiave, iniziale, salva, stile, bloccata,
}: {
  campo: Campo; chiave: string; iniziale: string;
  salva: (k: string, v: string) => void; stile: React.CSSProperties; bloccata?: boolean;
}) {
  const multi = campo.t === 'm';
  const comuni = {
    className: `sc-campo${multi ? ' sc-campo--multi' : ''}`,
    style: stile,
    defaultValue: iniziale,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => salva(chiave, e.target.value),
    'aria-label': chiave,
    title: chiave,
    autoComplete: 'off' as const,
    spellCheck: false,
    readOnly: bloccata,
  };
  return multi ? <textarea {...comuni} /> : <input type="text" enterKeyHint="next" {...comuni} />;
});

const CampoSpunta = memo(function CampoSpunta({
  chiave, iniziale, salva, stile, bloccata,
}: {
  chiave: string; iniziale: string;
  salva: (k: string, v: string) => void; stile: React.CSSProperties; bloccata?: boolean;
}) {
  const [on, setOn] = useState(iniziale === '1');
  return (
    <button
      type="button" role="checkbox" aria-checked={on} aria-label={chiave} title={chiave}
      className={`sc-spunta${on ? ' is-on' : ''}`} style={stile}
      disabled={bloccata}
      onClick={() => { if (bloccata) return; const v = !on; setOn(v); salva(chiave, v ? '1' : ''); }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5 9.5 18 20 6" /></svg>
    </button>
  );
});

/* ---------------------------------------------------------------- pagina */

function PaginaScheda({
  pagina, indice, formato, iniziali, salva, vaiA, prima, onMancante, bloccata,
}: {
  pagina: Pagina; indice: number; formato: FormatoScheda;
  iniziali: Record<string, string>; salva: (k: string, v: string) => void;
  vaiA: (n: number) => void; prima: boolean;
  onMancante: (indirizzo: string) => void;
  /** sola lettura: la scheda è di un altro */
  bloccata?: boolean;
}) {
  const corpo = INFO[formato].corpo;
  const nomi = NOMI[formato];

  return (
    <section className="sc-pagina" id={`sc-p${indice}`} style={{ aspectRatio: `${pagina.w} / ${pagina.h}` }}>
      <img
        className="sc-pagina__art" src={PAGINA_URL[pagina.img]}
        alt={`Scheda, pagina ${indice + 1}`}
        loading={prima ? 'eager' : 'lazy'} decoding="async" draggable={false}
        onError={(e) => onMancante((e.target as HTMLImageElement).getAttribute('src') || pagina.img)}
      />

      {pagina.salti.map((s, i) => (
        <button
          key={`s${i}`} type="button" className="sc-salto"
          style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }}
          onClick={() => vaiA(s.a)} aria-label={`Vai alla pagina ${s.a + 1}`}
        />
      ))}

      {pagina.campi.map((c) => {
        const chiave = nomi[c.id] ?? c.id;
        const stile: React.CSSProperties = {
          left: `${c.x * 100}%`, top: `${c.y * 100}%`,
          width: `${c.w * 100}%`, height: `${c.h * 100}%`,
          fontSize: `${corpo * 100}cqw`,
        };
        return c.t === 's'
          ? <CampoSpunta key={c.id} chiave={chiave} iniziale={iniziali[chiave] ?? ''} salva={salva} stile={stile} bloccata={bloccata} />
          : <CampoTesto key={c.id} campo={c} chiave={chiave} iniziale={iniziali[chiave] ?? ''} salva={salva} stile={stile} bloccata={bloccata} />;
      })}
    </section>
  );
}

/* ------------------------------------------------ la scheda di un altro */

/** Firma leggera dei valori: cambia solo quando cambia qualcosa davvero. */
function firma(valori: Record<string, string>): string {
  let h = 0;
  for (const k of Object.keys(valori).sort()) {
    const s = `${k}=${valori[k]};`;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return String(h);
}

export interface SchedaInLetturaProps {
  valori: Record<string, string>;
  /** quale impaginazione mostrare */
  formato?: FormatoScheda;
  /** mostrata in testa alla scheda (pulsanti del pannello che la ospita) */
  azioniInTesta?: React.ReactNode;
}

/**
 * La scheda originale di un altro giocatore, esattamente com'è la sua:
 * stessa grafica, stesse caselle, stessi valori — ma in sola lettura,
 * perché è roba sua. I valori arrivano già aggiornati dal tavolo: i campi
 * non sono controllati, quindi il foglio si rimonta quando cambiano.
 */
export function SchedaInLettura({ valori, formato = 'mobile', azioniInTesta }: SchedaInLetturaProps) {
  const [mancante, setMancante] = useState<string | null>(null);
  const contenitore = useRef<HTMLDivElement>(null);
  const pagine = SCHEDE[formato];
  const rev = useMemo(() => firma(valori), [valori]);
  const compilate = Object.values(valori).filter((v) => v !== '').length;

  const vaiA = useCallback((n: number) => {
    contenitore.current?.querySelector(`#sc-p${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);
  const niente = useCallback(() => {}, []);

  return (
    <div className={`sc sc--${formato} sc--lettura`}>
      <header className="sc__bar sc__bar--lettura">
        {azioniInTesta}
        {pagine.length > 1 && (
          <nav className="sc__pagine" aria-label="Pagine della scheda">
            {pagine.map((_, i) => <button key={i} className="sc-pg" onClick={() => vaiA(i)}>{i + 1}</button>)}
          </nav>
        )}
        <span className="sc__stato">{compilate} caselle compilate</span>
      </header>

      {mancante && (
        <p className="sc__manca">
          ︎ Il disegno della scheda non è stato trovato: <code>{mancante}</code>.
        </p>
      )}

      <div className="sc__fogli" ref={contenitore} key={rev}>
        {pagine.map((p, i) => (
          <PaginaScheda
            key={p.img} pagina={p} indice={i} formato={formato}
            iniziali={valori} salva={niente} vaiA={vaiA} prima={i === 0}
            onMancante={setMancante} bloccata
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- vista */

export interface EditorSchedaProps {
  /** mostrato in barra, di solito il pulsante «torna all'elenco» */
  azioniInTesta?: React.ReactNode;
  /** nasconde la colonna dell'immagine (al tavolo lo spazio è poco) */
  compatta?: boolean;
  /**
   * Al tavolo la scheda vive in una colonna stretta: se ci sta male, si
   * propone di aprirla a tutto schermo invece di lasciarla illeggibile.
   */
  onIngrandisci?: () => void;
}

/** Sotto questa larghezza una facciata A4 diventa illeggibile. */
const LARGHEZZA_MINIMA_A4 = 620;

/** Si aggiorna quando la finestra passa da stretta a larga e viceversa. */
function useClasseSchermo(): ClasseSchermo {
  const [classe, setClasse] = useState<ClasseSchermo>(classeSchermo);
  useEffect(() => {
    const guarda = () => setClasse(classeSchermo());
    window.addEventListener('resize', guarda);
    return () => window.removeEventListener('resize', guarda);
  }, []);
  return classe;
}

export function SchedaCompilabile({ azioniInTesta, compatta = false, onIngrandisci }: EditorSchedaProps = {}) {
  const classe = useClasseSchermo();
  /* Quanto spazio ha davvero la scheda: la finestra può essere larga
     mentre la colonna che la contiene è stretta. */
  const guscio = useRef<HTMLDivElement>(null);
  const [larghezza, setLarghezza] = useState(0);
  useEffect(() => {
    const el = guscio.current;
    if (!el) return;
    const ro = new ResizeObserver(([v]) => setLarghezza(Math.round(v.contentRect.width)));
    ro.observe(el);
    setLarghezza(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  const formato = useScheda((s) => s.formati[classe]);
  const apertaId = useScheda((s) => s.aperta);
  const scheda = useScheda((s) => (s.aperta ? s.schede[s.aperta] : undefined));
  const scegliFormato = useScheda((s) => s.scegliFormato);
  const scrivi = useScheda((s) => s.scrivi);
  const svuotaScheda = useScheda((s) => s.svuota);
  const revisione = useScheda((s) => s.revisione);
  const contenitore = useRef<HTMLDivElement>(null);
  /* Se il disegno della pagina non arriva, la scheda sembrerebbe vuota:
     meglio dirlo, e dire da quale indirizzo lo stava cercando. */
  const [mancante, setMancante] = useState<string | null>(null);
  const [ingrandimento, setIngrandimento] = useState(1);

  const suggerito: FormatoScheda = classe === 'stretto' ? 'mobile' : 'desktop';

  /* I campi non sono controllati: si leggono una volta sola, così scrivere
     resta immediato anche con 268 caselle nella stessa pagina. */
  const iniziali = useMemo(
    () => ({ ...(apertaId ? useScheda.getState().schede[apertaId]?.valori : {}) }),
    [apertaId, revisione],
  );

  const salva = useCallback((k: string, v: string) => scrivi(k, v), [scrivi]);

  const vaiA = useCallback((n: number) => {
    contenitore.current?.querySelector(`#sc-p${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [formato, apertaId]);

  /* Se la scheda aperta sparisce (per esempio riallineata dal server con un
     altro identificativo) si torna all'elenco invece di restare su una
     pagina vuota. */
  const chiudi = useScheda((s) => s.apri);
  useEffect(() => {
    if (apertaId && !scheda) chiudi(null);
  }, [apertaId, scheda, chiudi]);

  if (!scheda) {
    return <p className="sc__vuoto">Nessuna scheda aperta.</p>;
  }

  /* --- scelta iniziale del formato --- */
  if (!formato) {
    return (
      <div className="sc sc--scelta">
        {azioniInTesta && <div className="sc__bar sc__bar--scelta">{azioniInTesta}</div>}
        <header className="sc__head">
          <h2>{scheda.nome}</h2>
          <p className="sc__sub">Scegli con quale impaginazione aprirla: i dati sono gli stessi.</p>
        </header>
        <div className="sc-scelta">
          {(['mobile', 'desktop'] as FormatoScheda[]).map((f) => (
            <button key={f} className={`sc-card${suggerito === f ? ' sc-card--sugg' : ''}`} onClick={() => scegliFormato(f)}>
              <span className="sc-card__tit">{INFO[f].titolo}</span>
              <span className="sc-card__sub">{INFO[f].sub}</span>
              {suggerito === f && <span className="sc-card__badge">adatta a questo schermo</span>}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const pagine = SCHEDE[formato];
  const compilate = Object.values(iniziali).filter((v) => v !== '').length;

  /* Una facciata A4 in una colonna da 400px ha caselle alte 10px e testo
     da 7px: si vede, ma non si legge e non si scrive. */
  const troppoStretta = compatta && larghezza > 0 && larghezza < LARGHEZZA_MINIMA_A4 && formato === 'desktop';

  return (
    <div className={`sc sc--${formato}${compatta ? ' sc--compatta' : ''}`} ref={guscio}>
      <header className="sc__bar">
        {azioniInTesta}

        <div className="sc__seg">
          {(['mobile', 'desktop'] as FormatoScheda[]).map((f) => (
            <button key={f} className={`sc-seg${formato === f ? ' is-on' : ''}`} onClick={() => scegliFormato(f)}>
             {f === 'mobile' ? 'Mobile' : 'Desktop'}
            </button>
          ))}
        </div>

        {pagine.length > 1 && (
          <nav className="sc__pagine" aria-label="Pagine della scheda">
            {pagine.map((_, i) => <button key={i} className="sc-pg" onClick={() => vaiA(i)}>{i + 1}</button>)}
          </nav>
        )}

        <div className="sc__lente" role="group" aria-label="Ingrandimento della scheda">
          <button onClick={() => setIngrandimento((z) => Math.max(1, +(z - 0.25).toFixed(2)))} disabled={ingrandimento <= 1} aria-label="Rimpicciolisci">−</button>
          <span>{Math.round(ingrandimento * 100)}%</span>
          <button onClick={() => setIngrandimento((z) => Math.min(3, +(z + 0.25).toFixed(2)))} disabled={ingrandimento >= 3} aria-label="Ingrandisci">+</button>
        </div>

        <div className="sc__act">
          <button className="btn btn--action btn--sm" onClick={() => window.print()}>Stampa / PDF</button>
          <Conferma
            className="btn btn--ghost btn--sm"
            title="Cancella tutto ciò che è scritto su questa scheda"
            chiedi="Cancello tutto?"
            onConferma={svuotaScheda}
          >Svuota</Conferma>
        </div>
      </header>

      <p className="sc__stato">{compilate} caselle compilate</p>

      {troppoStretta && (
        <p className="sc__consiglio sc__consiglio--stretta">
          Qui la facciata A4 è larga {larghezza}px: le caselle diventano illeggibili.
          {onIngrandisci && <button onClick={onIngrandisci}>Apri a tutto schermo</button>}
          <button onClick={() => scegliFormato('mobile')}>Passa alla scheda mobile</button>
        </p>
      )}

      {!troppoStretta && formato !== suggerito && (
        <p className="sc__consiglio">
          {classe === 'stretto'
            ? 'Su uno schermo così stretto la scheda A4 diventa minuscola.'
            : 'Su uno schermo grande la scheda a sette pagine spreca spazio.'}
          {' '}
          <button onClick={() => scegliFormato(suggerito)}>
            Passa alla scheda {suggerito === 'mobile' ? 'mobile' : 'desktop'}
          </button>
        </p>
      )}

      {mancante && (
        <p className="sc__manca">
          ︎ Il disegno della scheda non è stato trovato: <code>{mancante}</code>.
          I dati ci sono, manca l'immagine, sul sito pubblicato va caricata
          tutta la cartella, non il solo <code>index.html</code>.
        </p>
      )}

      <div className="sc__corpo">
        {!compatta && <PannelloImmagine scheda={scheda} />}
        <div
          className={`sc__fogli${ingrandimento > 1 ? ' is-ingrandita' : ''}`}
          ref={contenitore}
          style={{ ['--sc-zoom' as string]: ingrandimento }}
          key={`${formato}-${scheda.id}-${revisione}`}
        >
          {pagine.map((p, i) => (
            <PaginaScheda
              key={p.img} pagina={p} indice={i} formato={formato}
              iniziali={iniziali} salva={salva} vaiA={vaiA} prima={i === 0}
              onMancante={setMancante}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
