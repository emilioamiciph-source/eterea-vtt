/* ============================================================
   LANCIATORE · la sezione dadi accanto alla mappa.

   Si sceglie che dadi tirare, quelli col logo o dei normali d6,
   quanti, e che cosa si sta tentando; poi si tira e si guarda il
   risultato. Nessun grado di difficoltà, nessun calcolo: la prova la
   valuta chi sta giocando.
   ============================================================ */
import { useState } from 'react';
import { Die3D } from './Die3D';
import { NumberDie3D } from './NumberDie3D';
import { rollLogoPool, countLoghi, type LogoFace } from '@/lib/dice';
import { suonaDadi, suoniAccesi, accendiSuoni } from '@/lib/suoni';
import './lanciatore.css';

const MAX = 16;

/** Che dadi si stanno tirando. */
export type TipoDadi = 'logo' | 'numeri';

/** Quello che esce da un lancio, pronto per il registro del tavolo. */
export interface EsitoTiro {
  tipo: TipoDadi;
  facce: LogoFace[];
  /** il nome che il lanciatore ha dato alla prova */
  nota: string;
  /** bonus da sommare al totale: esiste solo per i dadi da 6 */
  modificatore: number;
  /** il narratore può tenere il risultato per sé */
  celato: boolean;
}

export interface LanciatoreProps {
  /** avvisato a ogni lancio: serve al registro condiviso del tavolo */
  onTiro?: (esito: EsitoTiro) => void;
  /** solo il narratore può nascondere i propri tiri */
  puoNascondere?: boolean;
}

export function Lanciatore({ onTiro, puoNascondere = false }: LanciatoreProps = {}) {
  const [tipo, setTipo] = useState<TipoDadi>('logo');
  const [dadi, setDadi] = useState(3);
  const [modificatore, setModificatore] = useState(0);
  const [celato, setCelato] = useState(false);
  const [facce, setFacce] = useState<LogoFace[]>([]);
  const [tipoUscito, setTipoUscito] = useState<TipoDadi>('logo');
  const [modUscito, setModUscito] = useState(0);
  const [nota, setNota] = useState('');
  const [notaUscita, setNotaUscita] = useState('');
  const [spin, setSpin] = useState(0);
  const [audio, setAudio] = useState(suoniAccesi());

  function tira() {
    const esito = rollLogoPool(dadi);
    const testo = nota.trim();
    /* Il bonus vale solo sui dadi da 6: sui dadi-logo si contano i loghi,
       e sommarci un numero non vorrebbe dire niente. */
    const bonus = tipo === 'numeri' ? modificatore : 0;
    setFacce(esito);
    setTipoUscito(tipo);
    setModUscito(bonus);
    setNotaUscita(testo);
    setSpin((s) => s + 1);
    suonaDadi(dadi);
    onTiro?.({ tipo, facce: esito, nota: testo, modificatore: bonus, celato: puoNascondere && celato });
    /* Il nome vale per quella prova soltanto: lasciarlo lì farebbe passare
       il tiro successivo per la stessa cosa. */
    setNota('');
  }

  function cambiaAudio() {
    const nuovo = !audio;
    accendiSuoni(nuovo);
    setAudio(nuovo);
    if (nuovo) suonaDadi(2);   // un assaggio, per sentire che è tornato
  }

  const loghi = facce.length ? countLoghi(facce) : null;
  const somma = facce.reduce((t, f) => t + f.value, 0);
  /* i dadi rimpiccioliscono al crescere del numero, così restano
     tutti dentro la colonna senza mai scorrere di lato */
  const lato = facce.length > 12 ? 40 : facce.length > 8 ? 48 : facce.length > 4 ? 58 : 68;

  return (
    <div className="lanc">
      <div className="lanc__tipi" role="group" aria-label="Tipo di dadi">
        <button className={`lanc__tipo${tipo === 'logo' ? ' is-on' : ''}`} onClick={() => setTipo('logo')}>
          Dadi logo
        </button>
        <button className={`lanc__tipo${tipo === 'numeri' ? ' is-on' : ''}`} onClick={() => setTipo('numeri')}>
          Dadi da 6
        </button>
      </div>

      <label className="lanc__nome">
        <span className="lanc__lbl">Che cosa stai tentando</span>
        <input
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') tira(); }}
          placeholder="Es. Scalare il muro, Attacco con l'ascia…"
          maxLength={80}
        />
      </label>

      <div className="lanc__scelta">
        <span className="lanc__lbl">Dadi da tirare</span>
        <div className="lanc__stepper">
          <button onClick={() => setDadi((n) => Math.max(1, n - 1))} disabled={dadi <= 1} aria-label="Un dado in meno">−</button>
          <b>{dadi}</b>
          <button onClick={() => setDadi((n) => Math.min(MAX, n + 1))} disabled={dadi >= MAX} aria-label="Un dado in più">+</button>
        </div>
      </div>

      <label className="lanc__spunta">
        <input type="checkbox" checked={audio} onChange={cambiaAudio} />
        <span>Suono dadi</span>
      </label>

      <div className="lanc__rapidi">
        {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
          <button key={n} className={`lanc__rapido${dadi === n ? ' is-on' : ''}`} onClick={() => setDadi(n)}>{n}</button>
        ))}
      </div>

      {/* Il bonus si somma al totale, e riguarda solo i dadi da 6. */}
      {tipo === 'numeri' && (
        <div className="lanc__scelta">
          <span className="lanc__lbl">Bonus al risultato</span>
          <div className="lanc__stepper">
            <button onClick={() => setModificatore((n) => n - 1)} aria-label="Un punto in meno">−</button>
            <b>{modificatore >= 0 ? `+${modificatore}` : modificatore}</b>
            <button onClick={() => setModificatore((n) => n + 1)} aria-label="Un punto in più">+</button>
          </div>
        </div>
      )}

      {puoNascondere && (
        <label className="lanc__celato">
          <input type="checkbox" checked={celato} onChange={(e) => setCelato(e.target.checked)} />
          <span>Nascondi il risultato ai giocatori</span>
        </label>
      )}

      <button className="btn btn--primary lanc__tira" onClick={tira}>
        Tira {dadi}d{tipo === 'numeri' ? '6' : ''}
        {tipo === 'numeri' && modificatore !== 0 ? (modificatore > 0 ? ` +${modificatore}` : ` ${modificatore}`) : ''}
      </button>

      <div className="lanc__tavolo">
        {facce.length === 0 ? (
          <p className="lanc__vuoto">Scegli quanti dadi e tirali: qui vedrai il risultato.</p>
        ) : (
          <>
            {notaUscita && <p className="lanc__prova">{notaUscita}</p>}
            <div className="lanc__dadi" style={{ ['--lato' as string]: `${lato}px` }}>
              {facce.map((f, i) => (tipoUscito === 'numeri'
                ? <NumberDie3D key={`${spin}-${i}`} value={f.value} spinId={spin} delay={i * 70} size={lato} />
                : <Die3D key={`${spin}-${i}`} face={f} spinId={spin} delay={i * 70} />))}
            </div>
            <p className="lanc__esito">
              {tipoUscito === 'numeri' ? (
                <>
                  <b>{somma + modUscito}</b>
                  <span>
                    {modUscito !== 0
                      ? ` (${somma} su ${facce.length} dadi ${modUscito > 0 ? '+' : '−'} ${Math.abs(modUscito)})`
                      : ` in totale su ${facce.length} dadi`}
                  </span>
                </>
              ) : (
                <>
                  <b>{loghi}</b> {loghi === 1 ? 'logo' : 'loghi'} <span>su {facce.length} dadi</span>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
