/* ============================================================
   Il tiro in scena.

   Quando qualcuno lancia, i suoi dadi rotolano davanti a tutto il
   tavolo, non solo davanti a chi ha premuto il pulsante. La lastra
   compare al centro, i dadi girano, il risultato resta un istante e
   poi la scena si libera da sola.
   ============================================================ */
import { useEffect, useState } from 'react';
import { Die3D } from '@/components/dice/Die3D';
import { NumberDie3D } from '@/components/dice/NumberDie3D';
import { suonaDadi } from '@/lib/suoni';
import { tiroNumerico, valoriDi, logoDi, totaleDi, modificatoreDi, type Tiro } from './tiri';
import './tiro-in-scena.css';

/** Quanto resta a schermo dopo che i dadi si sono posati. */
const PERMANENZA = 4200;

export interface TiroInScenaProps {
  tiro: Tiro;
  /** immagine di chi ha tirato, per riconoscerlo a colpo d'occhio */
  ritratto?: string | null;
  onChiudi: () => void;
}

export function TiroInScena({ tiro, ritratto, onChiudi }: TiroInScenaProps) {
  const numerico = tiroNumerico(tiro);
  /* Con i dadi-logo conta solo se la faccia è logo o vuota: il numero è di
     sola apparenza. Con i dadi da 6 invece il valore è il risultato. */
  const dadi = numerico
    ? valoriDi(tiro).map((v) => ({ value: v, isLogo: v >= 4 }))
    : logoDi(tiro).map((logo) => ({ value: logo ? 5 : 2, isLogo: logo }));
  const somma = numerico ? totaleDi(tiro) : 0;
  const bonus = modificatoreDi(tiro);

  /* Un'identità che cambia a ogni tiro: fa ripartire la rotazione anche
     quando la lastra è già a schermo e ne arriva subito un altro. */
  const [giro, setGiro] = useState(1);

  useEffect(() => {
    setGiro((g) => g + 1);
    suonaDadi(dadi.length);
    const t = setTimeout(onChiudi, PERMANENZA);
    return () => clearTimeout(t);
    // il tiro cambia identità a ogni lancio ricevuto
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiro.id]);

  // tanti dadi, dadi più piccoli: la lastra non deve mai debordare
  const lato = dadi.length > 12 ? 42 : dadi.length > 8 ? 52 : dadi.length > 4 ? 62 : 74;

  return (
    <div className="tis" role="status" aria-live="polite" onClick={onChiudi}>
      <div className={`tis__lastra${tiro.ruolo === 'gm' ? ' is-gm' : ''}`}>
        <header className="tis__chi">
          {ritratto
            ? <img className="tis__ritratto" src={ritratto} alt="" />
            : <span className="tis__ritratto tis__ritratto--vuoto">{(tiro.nome || '?').charAt(0).toUpperCase()}</span>}
          <span className="tis__nome">{tiro.nome || 'Qualcuno'}</span>
          <span className="tis__verbo">tira {tiro.dadi} {numerico ? 'd6' : (tiro.dadi === 1 ? 'dado' : 'dadi')}</span>
        </header>

        {/* che cosa sta tentando: è la prima cosa da leggere */}
        {tiro.nota && <p className="tis__prova">{tiro.nota}</p>}

        <div className="tis__dadi" style={{ ['--lato' as string]: `${lato}px` }}>
          {dadi.map((f, i) => (numerico
            ? <NumberDie3D key={`${giro}-${i}`} value={f.value} spinId={giro} delay={i * 80} size={lato} />
            : <Die3D key={`${giro}-${i}`} face={f} spinId={giro} delay={i * 80} />))}
        </div>

        <p className="tis__esito">
          {numerico
            ? <>
                <b>{somma}</b>
                <span>
                  {bonus !== 0
                    ? ` (${somma - bonus} su ${tiro.dadi} dadi ${bonus > 0 ? '+' : '−'} ${Math.abs(bonus)})`
                    : ` in totale su ${tiro.dadi} dadi`}
                </span>
              </>
            : <><b>{tiro.loghi}</b> {tiro.loghi === 1 ? 'logo' : 'loghi'} <span>su {tiro.dadi}</span></>}
        </p>
      </div>
    </div>
  );
}
