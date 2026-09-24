import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  useCombat, unitFromPersonaggio, unitFromCreatura, unitFromScheda, blankUnit, maxAzioni,
  type CombatUnit, type CombatPhase, type Condizioni,
} from '@/store/combat';
import { useScheda, PERSONALE } from '@/store/scheda';
import { leggiScheda, schedaGiocabile } from '@/data/scheda-lettura';
import { schedeDellaPartita } from '@/schede/api';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useCharacters, pregenToPersonaggio } from '@/store/characters';
import { useAllCreatures } from '@/store/creatures';
import { PREGEN } from '@/data/pregen';
import { CARATTERISTICHE, CARATTERISTICA_LABEL, type CaratteristicaKey } from '@/data/types';
import { ARMOR_PIECES } from '@/data/game';
import { provaGdD, gddLabel } from '@/lib/dice';
import { NumberDie3D } from '@/components/dice/NumberDie3D';
import { AttackResolver } from './AttackResolver';
import { Spiega, riapriSpiegazioni, spiegazioniChiuse } from './Spiega';
import './combat.css';
import { Conferma } from '@/components/comune/Conferma';
import { Icona } from '@/components/comune/Icona';

const PHASES: { id: CombatPhase; label: string }[] = [
  { id: 'setup', label: '1 · Partecipanti' },
  { id: 'sorpresa', label: '2 · Sorpresa' },
  { id: 'iniziativa', label: '3 · Iniziativa' },
  { id: 'combat', label: '4 · Combattimento' },
];

const COND_LABEL: Record<keyof Condizioni, string> = { stanco: 'Stanco', stordito: 'Stordito', sanguinante: 'Sanguinante' };

/* ---------------- Card partecipante (setup, editabile) ---------------- */
function SetupCard({ u }: { u: CombatUnit }) {
  const { updateUnit, updateCar, updateArma, removeUnit } = useCombat();
  const c = u.caratteristiche;
  return (
    <div className={`ucard panel ucard--${u.fazione}`}>
      <div className="ucard__head">
        {u.immagine && <img className="ucard__art" src={u.immagine} alt={u.nome} />}
        <input className="ucard__nome" value={u.nome} onChange={(e) => updateUnit(u.id, { nome: e.target.value })} />
        <select className="ucard__faz" value={u.fazione} onChange={(e) => updateUnit(u.id, { fazione: e.target.value as 'pg' | 'png' })}>
          <option value="pg">PG</option><option value="png">PnG</option>
        </select>
        <button className="icon-btn icon-btn--danger" onClick={() => removeUnit(u.id)}><Icona nome="cestino" /></button>
      </div>
      <div className="ucard__cars">
        {(['reattivita', 'velocita', 'percezione', 'vigore'] as const).map((k) => (
          <label key={k} className="mini"><span>{k.slice(0, 4)}</span><input type="number" value={c[k]} onChange={(e) => updateCar(u.id, k, Number(e.target.value))} /></label>
        ))}
        <label className="mini"><span>C.Agil</span><input type="number" value={u.corsaAgilita} onChange={(e) => updateUnit(u.id, { corsaAgilita: Number(e.target.value) })} /></label>
        <label className="mini"><span>Arm.</span><input type="number" value={u.armatura} onChange={(e) => updateUnit(u.id, { armatura: Number(e.target.value) })} /></label>
      </div>
      <div className="ucard__res">
        <label className="mini"><span>Vitalità</span><input type="number" value={u.vitalitaMax} onChange={(e) => updateUnit(u.id, { vitalitaMax: Number(e.target.value), vitalita: Number(e.target.value) })} /></label>
        <label className="mini"><span>Energia</span><input type="number" value={u.energiaMax} onChange={(e) => updateUnit(u.id, { energiaMax: Number(e.target.value), energia: Number(e.target.value) })} /></label>
        <span className="mini mini--ro"><span>Iniz.</span><b>+{u.iniziativaBonus}</b></span>
      </div>
      <div className="ucard__arma">
        <input className="a-nome" value={u.armi[0]?.nome ?? ''} onChange={(e) => updateArma(u.id, 0, { nome: e.target.value })} placeholder="Arma principale" />
        <label className="mini"><span>Lv</span><input type="number" value={u.armi[0]?.lv ?? 0} onChange={(e) => updateArma(u.id, 0, { lv: Number(e.target.value) })} /></label>
        <label className="mini"><span>B.D.</span><input type="number" value={u.armi[0]?.bd ?? 0} onChange={(e) => updateArma(u.id, 0, { bd: Number(e.target.value) })} /></label>
        <label className="mini"><span>Crit</span><input type="number" value={u.armi[0]?.crit ?? 0} onChange={(e) => updateArma(u.id, 0, { crit: Number(e.target.value) })} /></label>
      </div>
    </div>
  );
}

/* ---------------- Partecipanti presi dalle schede ---------------- */
function DaSchede() {
  const addUnit = useCombat((s) => s.addUnit);
  const pushLog = useCombat((s) => s.pushLog);
  const schede = useScheda((s) => s.schede);
  const { id: gameId } = useParams<{ id: string }>();
  const [altrui, setAltrui] = useState<{ id: string; nome: string; valori: Record<string, string> }[]>([]);
  const [scelta, setScelta] = useState('');

  // le schede degli altri giocatori della partita (le vede il narratore)
  useEffect(() => {
    if (!gameId || !isSupabaseConfigured) return;
    let vivo = true;
    schedeDellaPartita(gameId)
      .then((v) => vivo && setAltrui(v.map((r) => ({
        id: r.id, nome: r.nome || r.valori?.['id.nome'] || 'Scheda senza nome', valori: r.valori ?? {},
      }))))
      .catch(() => {});
    return () => { vivo = false; };
  }, [gameId]);

  // la propria: quella in uso nella partita in corso, altrimenti la personale
  const attive = useScheda((s) => s.attive);
  const idMia = attive[gameId ?? ''] ?? attive[PERSONALE];
  const mia = idMia ? schede[idMia] : undefined;
  const miaLetta = mia ? leggiScheda(mia.valori) : null;

  function aggiungi(valori: Record<string, string>, alternativo?: string) {
    const letta = leggiScheda(valori);
    const u = unitFromScheda(letta, alternativo);
    addUnit(u);
    pushLog(`${u.nome} entra in combattimento dalla sua scheda: Reatt. ${u.caratteristiche.reattivita}, Vit. ${u.vitalita}/${u.vitalitaMax}, armatura ${u.armatura}${u.armi[0]?.nome ? `, ${u.armi[0].nome} (Lv ${u.armi[0].lv}, B.D. +${u.armi[0].bd})` : ''}.`);
  }

  if (!miaLetta && altrui.length === 0) return null;

  return (
    <div className="addbar__grp addbar__grp--schede">
      <span className="rlbl">Dalle schede</span>
      {miaLetta && schedaGiocabile(miaLetta) && (
        <button className="btn btn--action btn--sm" onClick={() => aggiungi(mia!.valori)}>
          {miaLetta.nome || 'La mia scheda'}
        </button>
      )}
      {altrui.length > 0 && (
        <>
          <select value={scelta} onChange={(e) => setScelta(e.target.value)}>
            <option value="">« schede della partita »</option>
            {altrui.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
          <button className="btn btn--ghost btn--sm" disabled={!scelta} onClick={() => {
            const a = altrui.find((x) => x.id === scelta);
            if (a) aggiungi(a.valori, a.nome);
          }}>+ Aggiungi</button>
        </>
      )}
    </div>
  );
}

/* ---------------- Fase Setup ---------------- */
function SetupPhase() {
  const { units, addUnit, setPhase } = useCombat();
  const characters = useCharacters((s) => s.characters);
  const creatures = useAllCreatures();
  const [pgSel, setPgSel] = useState('');
  const [crSel, setCrSel] = useState('');

  return (
    <div className="phase">
      <Spiega id="setup" titolo="Chi combatte">
        Metti al tavolo i personaggi e le creature che si affrontano. Puoi prenderli
        dalle schede vere, dai personaggi del manuale o dal pool creature, oppure
        crearne uno generico e scriverci i valori a mano. Ogni riquadro è un
        combattente: reattività e velocità decidono l'iniziativa, l'armatura
        assorbe i danni. Quando ci sono tutti, si passa alla sorpresa.
      </Spiega>
      <div className="addbar panel">
        <DaSchede />
        <div className="addbar__grp">
          <span className="rlbl">PG</span>
          <select value={pgSel} onChange={(e) => setPgSel(e.target.value)}>
            <option value="">« scegli un personaggio »</option>
            <optgroup label="Personaggi del manuale">
              {PREGEN.map((p) => <option key={p.nome} value={`pregen:${p.nome}`}>{p.nome} · {p.classe}</option>)}
            </optgroup>
            {characters.length > 0 && (
              <optgroup label="Le tue schede">
                {characters.map((c) => <option key={c.id} value={`char:${c.id}`}>{c.nome}</option>)}
              </optgroup>
            )}
          </select>
          <button className="btn btn--ghost btn--sm" disabled={!pgSel} onClick={() => {
            if (pgSel.startsWith('pregen:')) {
              const p = PREGEN.find((x) => x.nome === pgSel.slice(7));
              if (p) addUnit(unitFromPersonaggio(pregenToPersonaggio(p)));
            } else if (pgSel.startsWith('char:')) {
              const c = characters.find((x) => x.id === pgSel.slice(5));
              if (c) addUnit(unitFromPersonaggio(c));
            }
          }}>+ Aggiungi</button>
          <button className="btn btn--ghost btn--sm" onClick={() => addUnit(blankUnit('pg'))}>+ PG generico</button>
        </div>
        <div className="addbar__grp">
          <span className="rlbl">PnG</span>
          <select value={crSel} onChange={(e) => setCrSel(e.target.value)}>
            <option value="">« scegli una creatura / PnG »</option>
            {creatures.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <button className="btn btn--ghost btn--sm" onClick={() => { const c = creatures.find((x) => x.id === crSel); if (c) addUnit(unitFromCreatura(c)); }} disabled={!crSel}>+ Aggiungi</button>
          <button className="btn btn--ghost btn--sm" onClick={() => addUnit(blankUnit('png'))}>+ PnG generico</button>
        </div>
      </div>

      {units.length === 0 ? (
        <div className="panel phase__empty">Aggiungi PG e PnG al combattimento. I loro valori restano modificabili qui.</div>
      ) : (
        <div className="ucard-grid">{units.map((u) => <SetupCard key={u.id} u={u} />)}</div>
      )}

      {units.length >= 1 && (
        <div className="phase__nav">
          <button className="btn btn--ghost" onClick={() => setPhase('sorpresa')}>Vai alla Sorpresa →</button>
          <button className="btn btn--primary" onClick={() => setPhase('iniziativa')}>Salta all'Iniziativa →</button>
        </div>
      )}
    </div>
  );
}

/* ---------------- Fase Sorpresa ---------------- */
function SorpresaPhase() {
  const { units, setSorpreso, setPhase, pushLog } = useCombat();
  const [faz, setFaz] = useState<'pg' | 'png'>('pg');
  const [dadi, setDadi] = useState(3);
  const [gdd, setGdd] = useState(2);
  const [esito, setEsito] = useState<string | null>(null);

  function tira() {
    const r = provaGdD(dadi, gdd);
    const bersaglio = faz === 'pg' ? 'png' : 'pg';
    if (r.success) {
      units.filter((u) => u.fazione === bersaglio).forEach((u) => setSorpreso(u.id, true));
      setEsito(`Sorpresa riuscita (${r.loghi} loghi vs GdD ${gdd}), la fazione ${bersaglio.toUpperCase()} è colta di sorpresa: 0 loghi in difesa nel primo round.`);
      pushLog(`Attacco a sorpresa della fazione ${faz.toUpperCase()} riuscito: ${bersaglio.toUpperCase()} colto di sorpresa.`);
    } else {
      setEsito(`Sorpresa fallita (${r.loghi} loghi vs GdD ${gdd}). Nessuno è colto di sorpresa.`);
      pushLog(`Tentativo di sorpresa della fazione ${faz.toUpperCase()} fallito.`);
    }
  }

  return (
    <div className="phase">
      <Spiega id="sorpresa" titolo="Si comincia di sorpresa?">
        Una fazione può tentare di cogliere l'altra impreparata: si sceglie chi
        tenta, quanti dadi tira e quanto è difficile riuscirci. Se la prova passa,
        chi la subisce tira <b>zero loghi in difesa</b> per tutto il primo round,
        è il vantaggio più grande del combattimento. Se non c'è agguato, si salta
        e si va all'iniziativa.
      </Spiega>
      <div className="panel sorpresa">
        <p className="muted small">Prima dell'iniziativa, una fazione può cogliere l'altra di sorpresa. Prova = Caratteristica + Pacchetto di Studio (imposta i dadi risultanti) contro un GdD. In caso di successo, la fazione avversaria ottiene 0 loghi in difesa nel primo round.</p>
        <div className="rrow">
          <label className="sfld sfld--mini">Fazione che tenta
            <select value={faz} onChange={(e) => setFaz(e.target.value as 'pg' | 'png')}><option value="pg">PG</option><option value="png">PnG</option></select>
          </label>
          <label className="sfld sfld--mini">Dadi (Car. + Pacch.)<input type="number" min={0} value={dadi} onChange={(e) => setDadi(Number(e.target.value))} /></label>
          <label className="sfld sfld--mini">GdD<input type="number" min={0} max={6} value={gdd} onChange={(e) => setGdd(Number(e.target.value))} /></label>
          <div className="poolinfo">{gddLabel(gdd)}</div>
        </div>
        <button className="btn btn--primary" onClick={tira}>Tira sorpresa</button>
        {esito && <div className="sorpresa__esito">{esito}</div>}
      </div>
      <div className="phase__nav">
        <button className="btn btn--ghost" onClick={() => setPhase('setup')}>← Partecipanti</button>
        <button className="btn btn--primary" onClick={() => setPhase('iniziativa')}>Vai all'Iniziativa →</button>
      </div>
    </div>
  );
}

/* ---------------- Fase Iniziativa ---------------- */
function IniziativaPhase() {
  const { units, rollIniziativaOne, setIniziativa, confirmIniziativa, setPhase } = useCombat();
  const [spins, setSpins] = useState<Record<string, number>>({});
  const tuttiTirati = units.length > 0 && units.every((u) => u.iniziativa != null);

  const tira = (id: string) => { rollIniziativaOne(id); setSpins((s) => ({ ...s, [id]: (s[id] ?? 0) + 1 })); };

  return (
    <div className="phase">
      <Spiega id="iniziativa" titolo="In che ordine si agisce">
        Ognuno tira un dado e ci somma Reattività e Velocità: il totale più alto
        agisce per primo. Si tira uno per uno, così si vede il dado di ciascuno.
        Il totale si può correggere a mano se al tavolo avete deciso altrimenti.
        Confermando, l'ordine si blocca e comincia il primo round.
      </Spiega>
      <div className="panel">
        <p className="muted small">Tira l'iniziativa <b>uno per uno</b> (1d6 + Reattività + Velocità). Il dado si anima e mostra il risultato. Puoi correggere il totale a mano. Quando tutti hanno tirato, conferma l'ordine.</p>
        <div className="init-list">
          {units.map((u) => (
            <div key={u.id} className={`initrow ${u.iniziativa != null ? 'is-done' : ''}`}>
              <span className={`badge badge--${u.fazione === 'pg' ? 'pg' : 'png'}`}>{u.fazione === 'pg' ? 'PG' : 'PnG'}</span>
              <span className="initrow__nome">{u.nome}</span>
              <span className="initrow__bonus">bonus +{u.iniziativaBonus}</span>
              <div className="initrow__die"><NumberDie3D value={u.iniziativaD6} spinId={spins[u.id] ?? 0} size={44} /></div>
              {u.iniziativa == null ? (
                <button className="btn btn--primary btn--sm" onClick={() => tira(u.id)}>Tira 1d6</button>
              ) : (
                <div className="initrow__result">
                  <span className="initrow__calc">{u.iniziativaD6} + {u.iniziativaBonus} =</span>
                  <input className="initrow__val" type="number" value={u.iniziativa} onChange={(e) => setIniziativa(u.id, Number(e.target.value))} />
                  <button className="miniroll" title="Ritira" onClick={() => tira(u.id)}>↻</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="phase__nav">
        <button className="btn btn--ghost" onClick={() => setPhase('sorpresa')}>← Sorpresa</button>
        <button className="btn btn--primary" onClick={confirmIniziativa} disabled={!tuttiTirati}>Conferma ordine e inizia →</button>
      </div>
    </div>
  );
}

/* ---------------- Fase Combattimento ---------------- */
function CombatUnitRow({ u, active, onAttack }: { u: CombatUnit; active: boolean; onAttack: () => void }) {
  const { setVitalita, spendAzione, toggleCondizione, updateUnit, updateCar, updateArma } = useCombat();
  const [edit, setEdit] = useState(false);
  const max = maxAzioni(u);
  return (
    <div className={`crow-wrap ${edit ? 'is-editing' : ''}`}>
    <div className={`crow ${active ? 'crow--active' : ''} ${u.morto ? 'crow--dead' : ''} crow--${u.fazione === 'pg' ? 'pg' : 'creatura'}`}>
      <div className="init">{active && <span className="crow__turn">▶</span>}<span className="init__num">{u.iniziativa}</span></div>
      {u.immagine && <img className="crow__art" src={u.immagine} alt={u.nome} />}
      <div className="crow__main">
        <div className="crow__title">
          <span className="crow__name">{u.nome}</span>
          <span className={`badge badge--${u.fazione === 'pg' ? 'pg' : 'png'}`}>{u.fazione === 'pg' ? 'PG' : 'PnG'}</span>
          {u.sorpreso && <span className="badge badge--seed">sorpreso</span>}
          <span className="crow__arm" title="Valore armatura">{u.armatura}</span>
        </div>
        <div className="crow__hp">
          <button className="hp__btn" onClick={() => setVitalita(u.id, u.vitalita - 1)}>−</button>
          <div className="hp__bar"><div className="hp__fill" style={{ width: `${Math.max(0, Math.min(100, (u.vitalita / u.vitalitaMax) * 100))}%` }} /><span className="hp__label">{u.vitalita}/{u.vitalitaMax}{u.morto ? ' ☠' : ''}</span></div>
          <button className="hp__btn" onClick={() => setVitalita(u.id, Math.min(u.vitalitaMax, u.vitalita + 1))}>+</button>
        </div>
      </div>
      <div className="crow__side">
        <div className="azioni"><span className="azioni__lbl">Azioni</span>
          <div className="azioni__ctrl">
            <button className="azioni__btn" onClick={() => spendAzione(u.id, -1)} disabled={u.azioniUsate <= 0}>−</button>
            <span className={`azioni__val ${u.azioniUsate > 2 ? 'azioni__val--extra' : ''}`}>{u.azioniUsate}/{max}</span>
            <button className="azioni__btn" onClick={() => spendAzione(u.id, 1)} disabled={u.azioniUsate >= max}>+</button>
          </div>
        </div>
        <div className="conds">
          {(Object.keys(COND_LABEL) as (keyof Condizioni)[]).map((k) => (
            <button key={k} className={`cond ${u.condizioni[k] ? 'cond--on' : ''}`} title={COND_LABEL[k]} onClick={() => toggleCondizione(u.id, k)}>{COND_LABEL[k].slice(0, 2)}</button>
          ))}
        </div>
        <button className={`icon-btn ${edit ? 'is-on' : ''}`} title="Modifica statistiche" onClick={() => setEdit((v) => !v)}><Icona nome="matita" /></button>
        {active && !u.morto && <button className="btn btn--primary btn--sm" onClick={onAttack}>Attacca</button>}
      </div>
    </div>

    {edit && (
      <div className="crow-edit panel">
        <div className="crow-edit__grp">
          <span className="rlbl">Caratteristiche</span>
          <div className="crow-edit__cars">
            {CARATTERISTICHE.map((k) => (
              <label className="mini" key={k}>
                <span>{CARATTERISTICA_LABEL[k].slice(0, 4)}</span>
                <input type="number" value={u.caratteristiche[k] ?? 0} onChange={(e) => updateCar(u.id, k as CaratteristicaKey, Number(e.target.value))} />
              </label>
            ))}
          </div>
        </div>

        <div className="crow-edit__grp">
          <span className="rlbl">Armatura (dal manuale)</span>
          <div className="rrow">
            <select defaultValue="" onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) updateUnit(u.id, { armatura: v }); }}>
              <option value="" disabled>« scegli una protezione »</option>
              <option value={0}>Nessuna armatura (0)</option>
              {ARMOR_PIECES.map((a) => <option key={a.nome} value={a.protezione}>{a.nome} · {a.protezione} ({a.parti})</option>)}
            </select>
            <label className="mini"><span>Val.</span><input type="number" min={0} value={u.armatura} onChange={(e) => updateUnit(u.id, { armatura: Math.max(0, Number(e.target.value)) })} /></label>
          </div>
        </div>

        <div className="crow-edit__grp">
          <span className="rlbl">Valori di combattimento</span>
          <div className="rrow">
            <label className="mini"><span>C.Agil</span><input type="number" value={u.corsaAgilita} onChange={(e) => updateUnit(u.id, { corsaAgilita: Number(e.target.value) })} /></label>
            <label className="mini"><span>Liv.med</span><input type="number" value={u.livelloMedio} onChange={(e) => updateUnit(u.id, { livelloMedio: Number(e.target.value) })} /></label>
            <label className="mini"><span>Vit.max</span><input type="number" value={u.vitalitaMax} onChange={(e) => updateUnit(u.id, { vitalitaMax: Number(e.target.value) })} /></label>
            <label className="mini"><span>Energia</span><input type="number" value={u.energia} onChange={(e) => updateUnit(u.id, { energia: Number(e.target.value) })} /></label>
            <label className="mini"><span>Iniz.</span><input type="number" value={u.iniziativaBonus} onChange={(e) => updateUnit(u.id, { iniziativaBonus: Number(e.target.value) })} /></label>
          </div>
        </div>

        <div className="crow-edit__grp">
          <span className="rlbl">Arma principale</span>
          <div className="rrow">
            <input className="a-nome" value={u.armi[0]?.nome ?? ''} onChange={(e) => updateArma(u.id, 0, { nome: e.target.value })} placeholder="Nome arma" />
            <label className="mini"><span>Lv</span><input type="number" value={u.armi[0]?.lv ?? 0} onChange={(e) => updateArma(u.id, 0, { lv: Number(e.target.value) })} /></label>
            <label className="mini"><span>B.D.</span><input type="number" value={u.armi[0]?.bd ?? 0} onChange={(e) => updateArma(u.id, 0, { bd: Number(e.target.value) })} /></label>
            <label className="mini"><span>Crit</span><input type="number" value={u.armi[0]?.crit ?? 0} onChange={(e) => updateArma(u.id, 0, { crit: Number(e.target.value) })} /></label>
          </div>
        </div>
      </div>
    )}
    </div>
  );
}

function CombatPhaseView() {
  const { units, round, turnIndex, puntiSfida, setPuntiSfida, passo, setPhase } = useCombat();
  const [resolving, setResolving] = useState(false);
  const active = units[turnIndex];

  return (
    <div className="phase">
      <Spiega
        id="scontro"
        titolo="Come si svolge un turno"
        ora={active && (
          <>Ora tocca a <b>{active.nome}</b>: ha usato {active.azioniUsate} azioni su {maxAzioni(active)}.
          {' '}Premi <b>Attacca</b> per tirare, oppure <b>Passo →</b> per lasciare il turno a chi viene dopo.</>
        )}
      >
        A ogni turno si hanno <b>due azioni gratuite</b>; quelle in più costano
        Energia ai personaggi e Punti Sfida alle creature. Un attacco è un
        confronto: chi attacca tira i suoi dadi, chi difende tira i suoi, e vince
        chi fa più loghi. I loghi di scarto diventano danno, l'armatura ne toglie
        una parte. Tutto quello che succede finisce nello specchio dello scontro,
        in fondo.
      </Spiega>
      <div className="combat__bar panel">
        <div className="round-pill">Round <strong>{round}</strong></div>
        <div className="flow">
          <button className="btn btn--primary" onClick={passo}>Passo →</button>
        </div>
        <div className="sfida">
          <span className="sfida__lbl">Punti Sfida</span>
          <button className="sfida__btn" onClick={() => setPuntiSfida(puntiSfida - 1)} disabled={puntiSfida <= 0}>−</button>
          <span className="sfida__val">{puntiSfida}</span>
          <button className="sfida__btn" onClick={() => setPuntiSfida(puntiSfida + 1)}>+</button>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={() => setPhase('setup')} title="Torna al setup">Setup</button>
      </div>

      {active && resolving && <AttackResolver attacker={active} onClose={() => setResolving(false)} />}

      <div className="crow-list">
        {units.map((u, i) => <CombatUnitRow key={u.id} u={u} active={i === turnIndex} onAttack={() => setResolving(true)} />)}
      </div>

      {active && !active.morto && <div className="turn-hint">Tocca a <strong>{active.nome}</strong>, {active.azioniUsate}/{maxAzioni(active)} azioni usate.</div>}
    </div>
  );
}

/* ---------------- Root ---------------- */
export interface CombatTrackerProps {
  /** dentro Apprendimento il titolo lo mette la pagina che lo ospita */
  senzaTesta?: boolean;
}

export function CombatTracker({ senzaTesta = false }: CombatTrackerProps = {}) {
  const { phase, clearAll, log } = useCombat();
  /* Riaprendo le spiegazioni la pagina deve ridisegnarsi: il loro stato
     vive in localStorage, che da solo non avvisa nessuno. */
  const [, setRiletto] = useState(0);
  return (
    <section className="combat" data-mode="mondo">
      {!senzaTesta && (
        <header className="combat__head">
          <h2>Combattimento</h2>
          <p className="combat__sub">
            La palestra del combattimento, fuori dalla partita: Setup, Sorpresa, Iniziativa, Round e
            Prove, passo per passo secondo il manuale. Qui si prova senza conseguenze al tavolo.
          </p>
        </header>
      )}

      <nav className="phase-steps">
        {PHASES.map((p) => <span key={p.id} className={`pstep ${p.id === phase ? 'is-active' : ''}`}>{p.label}</span>)}
        {spiegazioniChiuse() > 0 && (
          <button
            className="btn btn--ghost btn--sm"
            title="Rimostra le caselle che spiegano ogni fase"
            onClick={() => { riapriSpiegazioni(); setRiletto((n) => n + 1); }}
          >Spiegazioni</button>
        )}
        <Conferma
          className="btn btn--ghost btn--sm phase-steps__reset"
          title="Azzera partecipanti, round e specchio dello scontro"
          chiedi="Azzero tutto?"
          onConferma={clearAll}
        >Reset</Conferma>
      </nav>

      {phase === 'setup' && <SetupPhase />}
      {phase === 'sorpresa' && <SorpresaPhase />}
      {phase === 'iniziativa' && <IniziativaPhase />}
      {phase === 'combat' && <CombatPhaseView />}

      {log.length > 0 && (
        <details className="combat__log panel" open>
          <summary>Specchio dello scontro ({log.length})</summary>
          <ul>{log.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </details>
      )}
    </section>
  );
}
