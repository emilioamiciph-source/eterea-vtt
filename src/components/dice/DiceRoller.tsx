import { useMemo, useState } from 'react';
import { Die3D } from './Die3D';
import {
  provaGdD,
  gddLabel,
  LIVELLO_LABEL,
  type ProvaResult,
} from '@/lib/dice';
import './dice.css';

function Stepper({
  label, value, min, max, onChange, hint,
}: {
  label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string;
}) {
  return (
    <div className="stepper">
      <div className="stepper__label">{label}{hint && <span className="stepper__hint">{hint}</span>}</div>
      <div className="stepper__ctrl">
        <button className="stepper__btn" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Diminuisci ${label}`}>−</button>
        <span className="stepper__val">{value}</span>
        <button className="stepper__btn" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Aumenta ${label}`}>+</button>
      </div>
    </div>
  );
}

export interface DiceRollerProps {
  /** dentro Apprendimento il titolo lo mette la pagina che lo ospita */
  senzaTesta?: boolean;
}

export function DiceRoller({ senzaTesta = false }: DiceRollerProps = {}) {
  const [caratteristica, setCaratteristica] = useState(3);
  const [pacchetto, setPacchetto] = useState(2);
  const [vantaggio, setVantaggio] = useState(0); // -3..+3
  const [energia, setEnergia] = useState(0);     // PE spesi = +1 dado ciascuno
  const [gdd, setGdd] = useState(2);

  const [spinId, setSpinId] = useState(0);
  const [result, setResult] = useState<ProvaResult | null>(null);
  const [revealed, setRevealed] = useState(false);

  const livelloTotale = caratteristica + pacchetto;
  const dadiEffettivi = Math.max(0, livelloTotale + vantaggio + energia);

  const faces = result?.faces ?? [];
  const cascadeMs = 70;

  const revealDelay = useMemo(() => 1250 + faces.length * cascadeMs, [faces.length]);

  function lancia() {
    const r = provaGdD(dadiEffettivi, gdd);
    setResult(r);
    setRevealed(false);
    setSpinId((s) => s + 1);
    window.setTimeout(() => setRevealed(true), revealDelay);
  }

  return (
    <section className="dice-roller" data-mode="mondo">
      {!senzaTesta && (
        <header className="dice-roller__head">
          <h2>Tiratore <span className="accent">Logo Dice</span></h2>
          <p className="dice-roller__sub">
            Conta i loghi. Superi il Grado di Difficoltà, superi la prova.
          </p>
        </header>
      )}

      <div className="dice-roller__grid">
        {/* ---- Pannello controlli ---- */}
        <div className="panel controls">
          <div className="controls__row">
            <Stepper label="Caratteristica" value={caratteristica} min={1} max={5} onChange={setCaratteristica} hint="1–5" />
            <Stepper label="Pacchetto di Studio" value={pacchetto} min={0} max={5} onChange={setPacchetto} hint="0–5" />
          </div>

          <div className="lt-badge">
            Livello Totale <strong>{livelloTotale}</strong>
          </div>

          <div className="controls__row">
            <Stepper label="Vantaggio / Svantaggio" value={vantaggio} min={-3} max={3} onChange={setVantaggio} hint="−3…+3" />
            <Stepper label="Punti Energia spesi" value={energia} min={0} max={12} onChange={setEnergia} hint="+1 dado" />
          </div>

          <div className="gdd">
            <div className="gdd__label">Grado di Difficoltà</div>
            <input
              type="range" min={0} max={6} value={gdd}
              onChange={(e) => setGdd(Number(e.target.value))}
              aria-label="Grado di Difficoltà"
            />
            <div className="gdd__value">
              <span className="gdd__num">{gdd}{gdd >= 6 ? '+' : ''}</span>
              <span className="gdd__term">{gddLabel(gdd)}</span>
            </div>
          </div>

          <div className="pool-summary">
            Tiri <strong>{dadiEffettivi}d</strong>
            <span className="pool-summary__break">
              {livelloTotale} LT{vantaggio ? ` ${vantaggio > 0 ? '+' : '−'}${Math.abs(vantaggio)} vant.` : ''}{energia ? ` +${energia} PE` : ''}
            </span>
          </div>

          <button className="btn btn--primary lancia" onClick={lancia}>
            Lancia {dadiEffettivi}d
          </button>
        </div>

        {/* ---- Tavolo dei dadi ---- */}
        <div className="panel dice-table">
          {faces.length === 0 ? (
            <div className="dice-table__empty">
              <div className="dice-preview">
                <Die3D face={{ value: 5, isLogo: true }} spinId={0} />
              </div>
              <p>Imposta la prova e lancia i dadi.</p>
            </div>
          ) : (
            <div className="dice-field">
              {faces.map((f, i) => (
                <Die3D key={`${spinId}-${i}`} face={f} spinId={spinId} delay={i * cascadeMs} />
              ))}
            </div>
          )}

          {result && (
            <div className={`result ${revealed ? 'result--show' : ''} ${result.success ? 'result--ok' : 'result--ko'}`}>
              <div className="result__loghi">
                <span className="result__count">{result.loghi}</span>
                <span className="result__of">logh{result.loghi === 1 ? 'o' : 'i'} · GdD {result.gdd}</span>
              </div>
              <div className="result__verdict">
                <span className="result__badge">{result.success ? 'SUPERATA' : 'FALLITA'}</span>
                <span className="result__livello">{LIVELLO_LABEL[result.livello]}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
