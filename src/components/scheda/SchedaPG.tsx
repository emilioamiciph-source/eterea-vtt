import { useMemo, useState } from 'react';
import { useCharacters, pregenToPersonaggio, blankPersonaggio, randomPersonaggio } from '@/store/characters';
import { PREGEN } from '@/data/pregen';
import {
  CARATTERISTICHE, CARATTERISTICA_LABEL, CONTENITORI, CONTENITORE_LABEL,
  type Personaggio, type CaratteristicaKey, type ContenitoreKey, type ItemInv, type ArmaSlot, type CapacitaInnata,
} from '@/data/types';
import { Die3D } from '@/components/dice/Die3D';
import { provaGdD, gddLabel, LIVELLO_LABEL, type ProvaResult } from '@/lib/dice';
import './scheda.css';
import { Conferma } from '@/components/comune/Conferma';
import { Icona } from '@/components/comune/Icona';

/* ---------- Campi riutilizzabili ---------- */
function Num({ label, value, onChange, min = 0, max = 999, w }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; w?: number }) {
  return (
    <label className="nf" style={w ? { width: w } : undefined}>
      <span>{label}</span>
      <input type="number" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value === '' ? 0 : Math.max(min, Math.min(max, Number(e.target.value))))} />
    </label>
  );
}
function Txt({ label, value, onChange, w, ph }: { label: string; value: string; onChange: (v: string) => void; w?: number; ph?: string }) {
  return (
    <label className="nf" style={w ? { width: w } : undefined}>
      <span>{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={ph} />
    </label>
  );
}
function StringList({ label, values, onChange }: { label: string; values: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="nf nf--grow">
      <span>{label}</span>
      <input value={values.join(', ')} onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} placeholder="separati da virgola" />
    </label>
  );
}

/* ---------- Tiro dadi del proprio PG ---------- */
function SchedaRoller({ pg, onSpendPE }: { pg: Personaggio; onSpendPE: (n: number) => void }) {
  const [carKey, setCarKey] = useState<CaratteristicaKey>('reattivita');
  const [pacchIdx, setPacchIdx] = useState<number>(-1);
  const [vantaggio, setVantaggio] = useState(0);
  const [pe, setPe] = useState(0);
  const [gdd, setGdd] = useState(2);
  const [spinId, setSpinId] = useState(0);
  const [result, setResult] = useState<ProvaResult | null>(null);
  const [revealed, setRevealed] = useState(false);

  const carVal = pg.caratteristiche[carKey] ?? 0;
  const pacchLvl = pacchIdx >= 0 ? pg.pacchetti[pacchIdx]?.livello ?? 0 : 0;
  const lt = carVal + pacchLvl;
  const peUsed = Math.min(pe, pg.energia);
  const dadi = Math.max(0, lt + vantaggio + peUsed);
  const faces = result?.faces ?? [];
  const cascade = 65;

  function lancia() {
    const r = provaGdD(dadi, gdd);
    setResult(r); setRevealed(false); setSpinId((s) => s + 1);
    if (peUsed > 0) onSpendPE(peUsed);
    setPe(0);
    window.setTimeout(() => setRevealed(true), 1250 + dadi * cascade);
  }

  return (
    <div className="sroller">
      <div className="sroller__controls">
        <label className="sfld">Caratteristica
          <select value={carKey} onChange={(e) => setCarKey(e.target.value as CaratteristicaKey)}>
            {CARATTERISTICHE.map((k) => <option key={k} value={k}>{CARATTERISTICA_LABEL[k]} ({pg.caratteristiche[k]})</option>)}
          </select>
        </label>
        <label className="sfld">Pacchetto di Studio
          <select value={pacchIdx} onChange={(e) => setPacchIdx(Number(e.target.value))}>
            <option value={-1}>« nessuno »</option>
            {pg.pacchetti.map((p, i) => <option key={i} value={i}>{p.nome} ({p.livello})</option>)}
          </select>
        </label>
        <div className="sroller__mods">
          <label className="sfld sfld--mini">Vant.<input type="number" min={-3} max={3} value={vantaggio} onChange={(e) => setVantaggio(Number(e.target.value))} /></label>
          <label className="sfld sfld--mini">PE (max {pg.energia})<input type="number" min={0} max={pg.energia} value={pe} onChange={(e) => setPe(Math.min(pg.energia, Math.max(0, Number(e.target.value))))} /></label>
          <label className="sfld sfld--mini">GdD<input type="number" min={0} max={6} value={gdd} onChange={(e) => setGdd(Number(e.target.value))} /></label>
        </div>
      </div>
      <div className="sroller__go">
        <div className="sroller__lt">Livello Totale <b>{lt}</b> → tiri <b>{dadi}d</b> · GdD {gdd} <span className="muted">({gddLabel(gdd)})</span></div>
        <button className="btn btn--primary" onClick={lancia}>Lancia</button>
      </div>
      {faces.length > 0 && <div className="sroller__dice">{faces.map((f, i) => <Die3D key={`${spinId}-${i}`} face={f} spinId={spinId} delay={i * cascade} />)}</div>}
      {result && (
        <div className={`result ${revealed ? 'result--show' : ''} ${result.success ? 'result--ok' : 'result--ko'}`}>
          <div className="result__loghi"><span className="result__count">{result.loghi}</span><span className="result__of">logh{result.loghi === 1 ? 'o' : 'i'} · GdD {result.gdd}</span></div>
          <div className="result__verdict"><span className="result__badge">{result.success ? 'SUPERATA' : 'FALLITA'}</span><span className="result__livello">{LIVELLO_LABEL[result.livello]}</span></div>
        </div>
      )}
    </div>
  );
}

function ResourceBar({ label, cur, max, color, onCur, onMax }: { label: string; cur: number; max: number; color: string; onCur: (v: number) => void; onMax: (v: number) => void }) {
  return (
    <div className="res">
      <div className="res__top"><span>{label}</span>
        <span className="res__num">{cur} / <input className="res__maxin" type="number" min={0} value={max} onChange={(e) => onMax(Number(e.target.value))} /></span>
      </div>
      <div className="res__row">
        <button className="hp__btn" onClick={() => onCur(cur - 1)}>−</button>
        <div className="hp__bar"><div className="hp__fill" style={{ width: `${Math.max(0, Math.min(100, max ? (cur / max) * 100 : 0))}%`, background: color }} /></div>
        <button className="hp__btn" onClick={() => onCur(Math.min(max, cur + 1))}>+</button>
      </div>
    </div>
  );
}

/* ---------- Inventario ---------- */
function Contenitore({ k, items, onChange }: { k: ContenitoreKey; items: ItemInv[]; onChange: (items: ItemInv[]) => void }) {
  const setItem = (i: number, patch: Partial<ItemInv>) => onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  return (
    <div className="panel cont">
      <div className="cont__head"><h5>{CONTENITORE_LABEL[k]}</h5>
        <button className="btn btn--ghost btn--sm" onClick={() => onChange([...items, { qta: '1', oggetto: '', ing: 0 }])}>+ Oggetto</button>
      </div>
      {items.length === 0 ? <p className="muted small">Vuoto.</p> : (
        <div className="cont__list">
          <div className="cont__row cont__row--h"><span>N°</span><span>Oggetto</span><span>Ing.</span><span /></div>
          {items.map((it, i) => (
            <div className="cont__row" key={i}>
              <input className="c-qta" value={it.qta} onChange={(e) => setItem(i, { qta: e.target.value })} />
              <input className="c-ogg" value={it.oggetto} onChange={(e) => setItem(i, { oggetto: e.target.value })} placeholder="Oggetto" />
              <input className="c-ing" type="number" value={it.ing} onChange={(e) => setItem(i, { ing: Number(e.target.value) })} />
              <button className="icon-btn icon-btn--danger" onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Scheda ---------- */
function Scheda({ pg }: { pg: Personaggio }) {
  const { update, remove } = useCharacters();
  const [page, setPage] = useState<'stat' | 'inv'>('stat');
  const set = (patch: Partial<Personaggio>) => update(pg.id, patch);
  const setCar = (k: CaratteristicaKey, v: number) => set({ caratteristiche: { ...pg.caratteristiche, [k]: Math.max(0, v) } });
  const setArma = (i: number, patch: Partial<ArmaSlot>) => set({ armi: pg.armi.map((a, j) => (j === i ? { ...a, ...patch } : a)) });

  const addPacch = () => set({ pacchetti: [...pg.pacchetti, { nome: '', livello: 1 }] });
  const setPacch = (i: number, patch: Partial<{ nome: string; livello: number }>) => set({ pacchetti: pg.pacchetti.map((p, k) => (k === i ? { ...p, ...patch } : p)) });
  const addInnata = () => set({ capacitaInnate: [...pg.capacitaInnate, { nome: '', lv: 0, bl: '' }] });
  const setInnata = (i: number, patch: Partial<CapacitaInnata>) => set({ capacitaInnate: pg.capacitaInnate.map((c, k) => (k === i ? { ...c, ...patch } : c)) });

  return (
    <div className="scheda">
      {/* Testata */}
      <div className="panel scheda__head">
        <div className="scheda__idblock">
          <input className="scheda__nome" value={pg.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Nome personaggio" />
          <input className="scheda__giocatore" value={pg.nomeGiocatore} onChange={(e) => set({ nomeGiocatore: e.target.value })} placeholder="Nome giocatore" />
        </div>
        <div className="scheda__meta">
          <Txt label="Stirpe" value={pg.stirpe} onChange={(v) => set({ stirpe: v })} w={120} />
          <Txt label="Classe" value={pg.classe} onChange={(v) => set({ classe: v })} w={120} />
          <Txt label="Genere" value={pg.genere} onChange={(v) => set({ genere: v })} w={90} />
          <Num label="Età" value={typeof pg.eta === 'number' ? pg.eta : 0} onChange={(v) => set({ eta: v })} w={64} />
        </div>
        <Conferma className="icon-btn icon-btn--danger scheda__del" title={`Elimina ${pg.nome}`} chiedi="Elimino?" onConferma={() => remove(pg.id)}><Icona nome="cestino" /></Conferma>
      </div>

      <nav className="scheda__pages">
        <button className={`ctab ${page === 'stat' ? 'is-active' : ''}`} onClick={() => setPage('stat')}>Statistiche</button>
        <button className={`ctab ${page === 'inv' ? 'is-active' : ''}`} onClick={() => setPage('inv')}>Inventario & Biografia</button>
      </nav>

      {page === 'stat' && (
        <div className="scheda__grid">
          {/* Colonna 1 */}
          <div className="scheda__col">
            <div className="panel">
              <h4 className="scheda__h">Caratteristiche</h4>
              <div className="car-edit">
                {CARATTERISTICHE.map((k) => (
                  <div className="ce" key={k}>
                    <span className="ce__k">{CARATTERISTICA_LABEL[k]}</span>
                    <div className="ce__ctrl">
                      <button onClick={() => setCar(k, (pg.caratteristiche[k] ?? 0) - 1)}>−</button>
                      <span className="ce__v">{pg.caratteristiche[k]}</span>
                      <button onClick={() => setCar(k, (pg.caratteristiche[k] ?? 0) + 1)}>+</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="spec-grid">
                <Num label="Fortuna" value={pg.fortuna} onChange={(v) => set({ fortuna: v })} />
                <Num label="Fama" value={pg.fama} onChange={(v) => set({ fama: v })} />
                <Num label="Trauma" value={pg.trauma} onChange={(v) => set({ trauma: v })} />
                <Num label="Monete oro" value={pg.monO} onChange={(v) => set({ monO: v })} />
                <Num label="Monete arg." value={pg.monA} onChange={(v) => set({ monA: v })} />
                <Num label="Cibo" value={pg.cibo} onChange={(v) => set({ cibo: v })} />
                <Num label="Acqua" value={pg.acqua} onChange={(v) => set({ acqua: v })} />
                <Num label="Malus" value={pg.malus} onChange={(v) => set({ malus: v })} />
              </div>
            </div>
          </div>

          {/* Colonna 2 */}
          <div className="scheda__col">
            <div className="panel">
              <h4 className="scheda__h">Risorse e stato</h4>
              <ResourceBar label="Punti Vitalità" cur={pg.vitalita} max={pg.vitalitaMax} color="linear-gradient(90deg,#7d0f1c,var(--crystal-red))" onCur={(v) => set({ vitalita: v })} onMax={(v) => set({ vitalitaMax: v })} />
              <ResourceBar label="Punti Energia" cur={pg.energia} max={pg.energiaMax} color="linear-gradient(90deg,#3a2a66,var(--glow-eterea))" onCur={(v) => set({ energia: v })} onMax={(v) => set({ energiaMax: v })} />
              <div className="spec-grid">
                <Num label="Iniziativa" value={pg.iniziativa} onChange={(v) => set({ iniziativa: v })} min={-99} />
                <Num label="Movimento" value={pg.movimento} onChange={(v) => set({ movimento: v })} />
                <Num label="Schivata" value={pg.schivata} onChange={(v) => set({ schivata: v })} />
                <Num label="Munizioni" value={pg.munizioni} onChange={(v) => set({ munizioni: v })} />
              </div>
              <div className="scheda__conds">
                {(['stanco', 'stordito', 'sanguinante'] as const).map((k) => (
                  <button key={k} className={`cond ${pg.condizioni[k] ? 'cond--on' : ''}`} onClick={() => set({ condizioni: { ...pg.condizioni, [k]: !pg.condizioni[k] } })}>
                    {k === 'stanco' ? 'Stanco' : k === 'stordito' ? 'Stordito' : 'Sanguinante'}
                  </button>
                ))}
              </div>
            </div>

            <div className="panel">
              <h4 className="scheda__h">Tiro dadi del PG</h4>
              <SchedaRoller pg={pg} onSpendPE={(n) => set({ energia: Math.max(0, pg.energia - n) })} />
            </div>

            <div className="panel">
              <h4 className="scheda__h">Progressione</h4>
              <div className="spec-grid">
                <Num label="Punti Esperienza" value={pg.puntiEsperienza} onChange={(v) => set({ puntiEsperienza: v })} />
                <Num label="Libri" value={pg.libri} onChange={(v) => set({ libri: v })} />
                <Num label="Punti Studio" value={pg.puntiStudio} onChange={(v) => set({ puntiStudio: v })} />
                <Txt label="Maestro" value={pg.maestro} onChange={(v) => set({ maestro: v })} />
              </div>
            </div>
          </div>

          {/* Colonna 3 */}
          <div className="scheda__col">
            <div className="panel">
              <h4 className="scheda__h">Armi</h4>
              {pg.armi.map((a, i) => (
                <div className="arma" key={i}>
                  <div className="arma__top">
                    <input className="arma__nome" value={a.nome} onChange={(e) => setArma(i, { nome: e.target.value })} placeholder={`Arma ${['I', 'II', 'III'][i]}`} />
                    <Num label="Lv" value={a.lv} onChange={(v) => setArma(i, { lv: v })} w={54} />
                  </div>
                  <div className="arma__stats">
                    <Num label="B.D." value={a.bd} onChange={(v) => setArma(i, { bd: v })} min={-9} w={54} />
                    <Num label="Crit." value={a.crit} onChange={(v) => setArma(i, { crit: v })} w={54} />
                    <Txt label="Por." value={a.por} onChange={(v) => setArma(i, { por: v })} w={60} />
                    <Txt label="F.G." value={a.fg} onChange={(v) => setArma(i, { fg: v })} w={60} />
                  </div>
                </div>
              ))}
            </div>

            <div className="panel">
              <div className="scheda__h scheda__h--row">Pacchetti di Studio <button className="btn btn--ghost btn--sm" onClick={addPacch}>+</button></div>
              <div className="pacch-list">
                {pg.pacchetti.length === 0 && <p className="muted small">Nessun pacchetto.</p>}
                {pg.pacchetti.map((p, i) => (
                  <div className="pacch" key={i}>
                    <input className="pacch__nome" value={p.nome} onChange={(e) => setPacch(i, { nome: e.target.value })} placeholder="Nome" />
                    <input className="pacch__lvl" type="number" min={0} max={5} value={p.livello} onChange={(e) => setPacch(i, { livello: Number(e.target.value) })} />
                    <button className="icon-btn icon-btn--danger" onClick={() => set({ pacchetti: pg.pacchetti.filter((_, k) => k !== i) })}>✕</button>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel">
              <div className="scheda__h scheda__h--row">Capacità Innate <button className="btn btn--ghost btn--sm" onClick={addInnata}>+</button></div>
              {pg.capacitaInnate.length === 0 && <p className="muted small">Nessuna.</p>}
              {pg.capacitaInnate.map((c, i) => (
                <div className="innata" key={i}>
                  <input className="innata__nome" value={c.nome} onChange={(e) => setInnata(i, { nome: e.target.value })} placeholder="Nome" />
                  <input className="innata__lv" type="number" value={c.lv} onChange={(e) => setInnata(i, { lv: Number(e.target.value) })} title="Livello" />
                  <input className="innata__bl" value={c.bl} onChange={(e) => setInnata(i, { bl: e.target.value })} placeholder="Bl" title="Bl" />
                  <button className="icon-btn icon-btn--danger" onClick={() => set({ capacitaInnate: pg.capacitaInnate.filter((_, k) => k !== i) })}>✕</button>
                </div>
              ))}
              <div className="cap-lists">
                <StringList label="Capacità di Stirpe" values={pg.capacitaStirpe} onChange={(v) => set({ capacitaStirpe: v })} />
                <StringList label="Capacità Speciali" values={pg.capacitaSpeciali} onChange={(v) => set({ capacitaSpeciali: v })} />
                <label className="nf nf--grow">Manovre di Combattimento
                  <input value={pg.manovreCombattimento} onChange={(e) => set({ manovreCombattimento: e.target.value })} />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {page === 'inv' && (
        <div className="scheda__invpage">
          <div className="panel">
            <h4 className="scheda__h">Aspetto e origini</h4>
            <div className="spec-grid spec-grid--wide">
              <Txt label="Occhi" value={pg.occhi} onChange={(v) => set({ occhi: v })} />
              <Txt label="Capelli" value={pg.capelli} onChange={(v) => set({ capelli: v })} />
              <Txt label="Peso" value={pg.peso} onChange={(v) => set({ peso: v })} />
              <Txt label="Altezza" value={pg.altezza} onChange={(v) => set({ altezza: v })} />
              <Txt label="Data" value={pg.data} onChange={(v) => set({ data: v })} />
              <Txt label="Origini" value={pg.origini} onChange={(v) => set({ origini: v })} />
              <Txt label="Luogo" value={pg.luogo} onChange={(v) => set({ luogo: v })} />
            </div>
            <label className="ta"><span>Aspetto fisico</span><textarea value={pg.aspettoFisico} onChange={(e) => set({ aspettoFisico: e.target.value })} rows={2} /></label>
          </div>

          <div className="scheda__bio">
            <label className="ta"><span>Biografia</span><textarea value={pg.biografia} onChange={(e) => set({ biografia: e.target.value })} rows={4} /></label>
            <label className="ta"><span>Alleati e nemici</span><textarea value={pg.alleati} onChange={(e) => set({ alleati: e.target.value })} rows={3} /></label>
            <label className="ta"><span>Psicosi</span><textarea value={pg.psicosi} onChange={(e) => set({ psicosi: e.target.value })} rows={2} /></label>
          </div>

          <div className="panel scheda__ingombro">
            <Num label="Malus per l'ingombro" value={pg.malusIngombro} onChange={(v) => set({ malusIngombro: v })} />
          </div>

          <div className="inv-grid">
            {CONTENITORI.map((k) => (
              <Contenitore key={k} k={k} items={pg.inventario[k] ?? []} onChange={(items) => set({ inventario: { ...pg.inventario, [k]: items } })} />
            ))}
          </div>

          <label className="ta"><span>Note</span><textarea value={pg.note} onChange={(e) => set({ note: e.target.value })} rows={3} /></label>
        </div>
      )}
    </div>
  );
}

export function SchedaPG() {
  const { characters, activeId, add, setActive } = useCharacters();
  const [xp, setXp] = useState(300);
  const active = useMemo(() => characters.find((c) => c.id === activeId) ?? characters[0], [characters, activeId]);

  return (
    <section className="schedapg" data-mode="tavolo">
      <header className="schedapg__head">
        <h2>Scheda Personaggio</h2>
        <p className="schedapg__sub">Pregenerati del manuale, creazione da zero o generazione casuale con Punti Esperienza a scelta.</p>
      </header>

      {characters.length === 0 ? (
        <div className="panel schedapg__empty">
          <p>Nessuna scheda. Importa un pregenerato, creane una da zero o generane una casuale.</p>
          <div className="schedapg__import">
            {PREGEN.map((p) => <button key={p.nome} className="btn btn--ghost btn--sm" onClick={() => add(pregenToPersonaggio(p))}>{p.nome} · {p.classe}</button>)}
            <button className="btn btn--ghost btn--sm" onClick={() => add(blankPersonaggio())}>+ Scheda vuota</button>
          </div>
          <div className="schedapg__random">
            <span>Genera casuale con</span>
            <input type="number" min={0} step={50} value={xp} onChange={(e) => setXp(Math.max(0, Number(e.target.value)))} />
            <span>Punti Esperienza</span>
            <button className="btn btn--primary btn--sm" onClick={() => add(randomPersonaggio(xp))}>Genera scheda casuale</button>
          </div>
        </div>
      ) : (
        <>
          <nav className="schedapg__tabs">
            {characters.map((c) => <button key={c.id} className={`ctab ${c.id === active?.id ? 'is-active' : ''}`} onClick={() => setActive(c.id)}>{c.nome || '(senza nome)'}</button>)}
            <div className="schedapg__add">
              <select defaultValue="" onChange={(e) => { const p = PREGEN.find((x) => x.nome === e.target.value); if (p) add(pregenToPersonaggio(p)); e.target.value = ''; }}>
                <option value="" disabled>+ Importa pregen…</option>
                {PREGEN.map((p) => <option key={p.nome} value={p.nome}>{p.nome}</option>)}
              </select>
              <button className="btn btn--ghost btn--sm" onClick={() => add(blankPersonaggio())}>+ Vuota</button>
              <span className="schedapg__rnd-inline">
                <input type="number" min={0} step={50} value={xp} onChange={(e) => setXp(Math.max(0, Number(e.target.value)))} title="Punti Esperienza" />
                <button className="btn btn--primary btn--sm" onClick={() => add(randomPersonaggio(xp))}>Casuale</button>
              </span>
            </div>
          </nav>
          {active && <Scheda pg={active} />}
        </>
      )}
    </section>
  );
}
