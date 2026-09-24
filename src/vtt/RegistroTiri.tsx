/* ============================================================
   La finestra condivisa dei tiri, sotto il lanciatore.
   Mostra ogni lancio del tavolo: chi ha tirato, quanti dadi,
   com'è uscito e quanti loghi.
   ============================================================ */
import {
  SPIEGAZIONE, tiroNumerico, valoriDi, logoDi, totaleDi, modificatoreDi,
  type Tiro, type MotivoLocale,
} from './tiri';
import { Icona } from '@/components/comune/Icona';

const ORA = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });

function quando(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : ORA.format(d);
}

export interface RegistroTiriProps {
  tiri: Tiro[];
  condiviso: boolean;
  motivo?: MotivoLocale;
  /** solo il narratore può ripulire il registro */
  onSvuota?: () => void;
}

export function RegistroTiri({ tiri, condiviso, motivo, onSvuota }: RegistroTiriProps) {
  return (
    <section className="rt" aria-label="Tiri del tavolo">
      <header className="rt__head">
        <h4>Tiri del tavolo</h4>
        <span className={`rt__stato${condiviso ? ' is-on' : ''}`}>
          {condiviso ? 'in tempo reale' : 'solo su questo schermo'}
        </span>
        {onSvuota && tiri.length > 0 && (
          <button className="rt__svuota" onClick={onSvuota} title="Ripulisci il registro"><Icona nome="scopa" /><Icona nome="scopa" /></button>
        )}
      </header>

      {!condiviso && motivo && (
        <p className="rt__avviso">︎ {SPIEGAZIONE[motivo]}</p>
      )}

      {tiri.length === 0 ? (
        <p className="rt__vuoto">Nessun tiro ancora. Compariranno qui quelli di tutti i partecipanti.</p>
      ) : (
        <ul className="rt__lista">
          {tiri.map((t) => (
            <li key={t.id} className={`rt__voce${t.ruolo === 'gm' ? ' is-gm' : ''}${t.celato ? ' is-celato' : ''}`}>
              <div className="rt__riga">
                <span className="rt__chi">{t.nome || 'Qualcuno'}</span>
                {t.celato && <span className="rt__solotu" title="Questo tiro non è uscito dal tuo schermo">solo tu</span>}
                <span className="rt__ora">{quando(t.creato)}</span>
              </div>
              {t.nota && <span className="rt__prova">{t.nota}</span>}
              <div className="rt__riga rt__riga--esito">
                {tiroNumerico(t) ? (
                  <>
                    <span className="rt__facce" aria-hidden="true">
                      {valoriDi(t).map((v, i) => <i key={i} className="rt__numero">{v}</i>)}
                    </span>
                    <span className="rt__conto">
                      <b>{totaleDi(t)}</b>
                      {modificatoreDi(t) !== 0
                        ? <em className="rt__bonus">{modificatoreDi(t) > 0 ? `+${modificatoreDi(t)}` : modificatoreDi(t)}</em>
                        : null}
                      /{t.dadi}d6
                    </span>
                  </>
                ) : (
                  <>
                    <span className="rt__facce" aria-hidden="true">
                      {logoDi(t).map((logo, i) => (
                        <i key={i} className={`rt__faccia${logo ? ' is-logo' : ''}`} />
                      ))}
                    </span>
                    <span className="rt__conto">
                      <b>{t.loghi}</b>/{t.dadi}
                    </span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
