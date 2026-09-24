import { useMemo, useState } from 'react';
import { useCombat, type CombatUnit, maxAzioni } from '@/store/combat';
import {
  rollAttack, rollDefense, resolveContest, rollDamage,
  attackPool, MANOVRA_LABEL, MANOVRA_FORMULA, type Manovra, type AttackInput, type DefenseInput, type RollResult, type Contest, type DamageResult,
} from '@/lib/combat-engine';
import { LIVELLO_LABEL, classifica, type LogoFace } from '@/lib/dice';
import { Die3D } from '@/components/dice/Die3D';
import { suonaDadi } from '@/lib/suoni';
import { ARMOR_PIECES } from '@/data/game';

const MANOVRE: Manovra[] = ['colpo-potente', 'colpo-mirato', 'carica', 'stordire'];

/**
 * I dadi del tiro, che rotolano davvero.
 *
 * Prima erano pastiglie già ferme: il risultato compariva e basta, e non
 * si sentiva di averlo tirato. Sono gli stessi dadi del lanciatore, con
 * la stessa cascata, così il gesto qui vale quanto al tavolo.
 */
function DadiTirati({ faces, spinId }: { faces: LogoFace[]; spinId: number }) {
  if (faces.length === 0) return <span className="chips chips--empty">0 dadi</span>;
  return (
    <span className="dadi-tirati">
      {faces.map((f, i) => (
        <Die3D key={i} face={f} spinId={spinId} delay={i * 65} />
      ))}
    </span>
  );
}

export function AttackResolver({ attacker, onClose }: { attacker: CombatUnit; onClose: () => void }) {
  const { units, puntiSfida, applyDamage, setEnergia, setPuntiSfida, spendAzione, toggleCondizione, pushLog, passo, updateUnit } = useCombat();
  const bersagli = units.filter((u) => u.id !== attacker.id && !u.morto);

  const [step, setStep] = useState<'setup' | 'difesa' | 'danno' | 'concluso'>('setup');
  const [targetId, setTargetId] = useState(bersagli[0]?.id ?? '');
  const [armaIdx, setArmaIdx] = useState(0);
  const [abilitaIdx, setAbilitaIdx] = useState(-1); // -1 = usa il Lv dell'arma
  const [ranged, setRanged] = useState(false);
  const [manovre, setManovre] = useState<Manovra[]>([]);
  const [puntoVitale, setPuntoVitale] = useState(false);
  const [campoAtt, setCampoAtt] = useState(0);
  const [peAtt, setPeAtt] = useState(0);

  const [difesaTipo, setDifesaTipo] = useState<'parata' | 'schivata'>('schivata');
  const [difArmaLv, setDifArmaLv] = useState(0);
  const [campoDif, setCampoDif] = useState(0);
  const [peDif, setPeDif] = useState(0);
  const [difendiExtra, setDifendiExtra] = useState(false);

  const [attRes, setAttRes] = useState<RollResult | null>(null);
  const [defRes, setDefRes] = useState<RollResult | null>(null);
  /* Cambia a ogni lancio: è ciò che fa ripartire la rotazione dei dadi. */
  const [giroAtt, setGiroAtt] = useState(0);
  const [giroDif, setGiroDif] = useState(0);
  const [contest, setContest] = useState<Contest | null>(null);
  const [dmg, setDmg] = useState<DamageResult | null>(null);
  const [summary, setSummary] = useState('');

  const target = units.find((u) => u.id === targetId);
  const arma = attacker.armi[armaIdx];

  // Economia azioni attaccante
  const azioneN = attacker.azioniUsate + 1;
  const extraAtt = Math.max(0, azioneN - 2);
  const peMaxAtt = attacker.fazione === 'png' ? puntiSfida : attacker.energia;
  const peResiduo = Math.max(0, peMaxAtt - extraAtt); // PE disponibili per dadi extra dopo il costo azione

  const pacchScelto = abilitaIdx >= 0 ? attacker.pacchetti?.[abilitaIdx] : undefined;
  const attInput: AttackInput | null = useMemo(
    () => arma ? {
      attacker, arma, ranged, manovre, puntoVitale, campo: campoAtt, pe: peAtt, malusAzione: extraAtt,
      livelloAbilita: pacchScelto ? pacchScelto.livello : undefined,
      nomeAbilita: pacchScelto ? pacchScelto.nome : undefined,
    } : null,
    [attacker, arma, ranged, manovre, puntoVitale, campoAtt, peAtt, extraAtt, pacchScelto],
  );
  const valoreAttacco = attInput ? attackPool(attInput) : 0;

  // Economia azioni difensore
  const difMax = target ? maxAzioni(target) : 2;
  const difUsate = target?.azioniUsate ?? 0;
  const difHaFree = difUsate < 2;
  const difPuoExtra = !!target && !difHaFree && difUsate < difMax && !target.sorpreso;
  const difForzato0 = !!target && (target.sorpreso || difUsate >= difMax);
  const extraDif = Math.max(0, difUsate + 1 - 2);
  const difAuto0 = difForzato0 || (difPuoExtra && !difendiExtra);

  function spendResource(u: CombatUnit, n: number) {
    if (n <= 0) return;
    if (u.fazione === 'png') setPuntiSfida(puntiSfida - n);
    else setEnergia(u.id, u.energia - n);
  }

  function tiraAttacco() {
    if (!attInput || !target) return;
    const r = rollAttack(attInput);
    setAttRes(r);
    setGiroAtt((n) => n + 1);
    suonaDadi(r.faces.length);
    spendAzione(attacker.id, 1);
    spendResource(attacker, extraAtt + peAtt);
    setDifArmaLv(target.armi[0]?.lv ?? 0);
    setStep('difesa');
  }

  function tiraDifesa() {
    if (!attInput || !target || !attRes) return;
    const usaExtra = difPuoExtra && difendiExtra;
    const dInput: DefenseInput = {
      defender: target, tipo: difesaTipo, armaLv: difArmaLv, campo: campoDif, pe: peDif,
      malusAzione: usaExtra ? extraDif : 0, auto0: difAuto0,
    };
    const dr = rollDefense(dInput);
    setDefRes(dr);
    setGiroDif((n) => n + 1);
    if (!difAuto0) suonaDadi(dr.faces.length);
    if (!difAuto0) { spendAzione(target.id, 1); spendResource(target, (usaExtra ? extraDif : 0) + peDif); }
    const c = resolveContest(attInput, attRes.loghi, dr.loghi);
    setContest(c);
    setStep('danno');
  }

  function tiraDanno() {
    if (!attInput || !target || !contest) return;
    setDmg(rollDamage(attInput, target, contest));
  }

  function applica() {
    if (!target || !contest || !attRes || !defRes) { onClose(); return; }
    const liv = LIVELLO_LABEL[classifica(contest.gds)];
    let s = '';
    if (contest.hit && dmg) {
      if (dmg.virtuale) {
        toggleCondizione(target.id, 'stordito');
        const ko = dmg.netto >= target.vitalita;
        s = `${attacker.nome} → ${target.nome}: colpo a segno (${attRes.loghi} vs ${defRes.loghi}, ${liv})${contest.critico ? ' CRITICO' : ''}. Stordire: danno virtuale ${dmg.netto}${ko ? ' ≥ Vitalità → privo di sensi' : ' → Stordito'}.`;
      } else {
        applyDamage(target.id, dmg.netto);
        const nuova = Math.max(0, target.vitalita - dmg.netto);
        s = `${attacker.nome} → ${target.nome}: ${attRes.loghi} vs ${defRes.loghi} loghi (${liv})${contest.critico ? ', CRITICO ⚡' : ''}. Danno ${dmg.dadi}d6=${dmg.sommaDadi}${dmg.bd ? `+${dmg.bd} B.D.` : ''}${dmg.bonusManovre ? `+${dmg.bonusManovre} manovre` : ''}${dmg.armatura ? `−${dmg.armatura} arm.` : contest.critico ? ' (arm. elusa)' : ''} = ${dmg.netto} → Vitalità ${nuova}/${target.vitalitaMax}${nuova <= 0 ? ' ☠️ MORTO' : ''}.`;
      }
    } else {
      s = `${attacker.nome} → ${target.nome}: ${attRes.loghi} vs ${defRes.loghi} loghi, ${difAuto0 && !target.sorpreso ? 'difesa impossibilitata,' : ''} ${difesaTipo === 'parata' ? 'parato' : 'schivato'}, nessun colpo.`;
    }
    pushLog(s);
    setSummary(s);
    setStep('concluso');
  }

  function altraAzione() {
    setStep('setup'); setAttRes(null); setDefRes(null); setContest(null); setDmg(null);
    setManovre([]); setPuntoVitale(false); setCampoAtt(0); setPeAtt(0); setCampoDif(0); setPeDif(0); setDifendiExtra(false);
  }
  function passaTurno() { passo(); onClose(); }

  const toggleManovra = (m: Manovra) => setManovre((prev) => prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]);

  if (!target) return (
    <div className="resolver panel"><p className="muted">Nessun bersaglio disponibile.</p><button className="btn btn--ghost btn--sm" onClick={onClose}>Chiudi</button></div>
  );

  return (
    <div className="resolver panel">
      <div className="resolver__head">
        {attacker.immagine && <img className="rv-avatar" src={attacker.immagine} alt={attacker.nome} />}
        <h4>Prova di combattimento · <span className="accent">{attacker.nome}</span></h4>
        <span className="rv-vs">contro</span>
        {target.immagine && <img className="rv-avatar" src={target.immagine} alt={target.nome} />}
        <span className="rv-target">{target.nome}</span>
        <button className="icon-btn" onClick={onClose}>✕</button>
      </div>

      {step === 'setup' && (
        <div className="rstep">
          {extraAtt > 0 && <div className="extra-warn">Azione extra n°{extraAtt}: costa {extraAtt} {attacker.fazione === 'png' ? 'Punti Sfida' : 'Punti Energia'} e applica −{extraAtt} al tiro.</div>}
          <div className="rrow">
            <label className="sfld">Bersaglio
              <select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                {bersagli.map((u) => <option key={u.id} value={u.id}>{u.nome} ({u.vitalita}/{u.vitalitaMax})</option>)}
              </select>
            </label>
            <label className="sfld">Arma
              <select value={armaIdx} onChange={(e) => setArmaIdx(Number(e.target.value))}>
                {attacker.armi.map((a, i) => <option key={i} value={i}>{a.nome || `Arma ${i + 1}`} (Lv {a.lv}, B.D. +{a.bd}, Crit {a.crit})</option>)}
              </select>
            </label>
            <label className="sfld sfld--mini">Tipo
              <select value={ranged ? 'd' : 'm'} onChange={(e) => setRanged(e.target.value === 'd')}><option value="m">Mischia</option><option value="d">Distanza</option></select>
            </label>
          </div>

          <div className="rrow">
            <label className="sfld sfld--grow">Pacchetto di Studio da usare nella prova
              <select value={abilitaIdx} onChange={(e) => setAbilitaIdx(Number(e.target.value))}>
                <option value={-1}>Lv dell'arma ({arma?.lv ?? 0})</option>
                {(attacker.pacchetti ?? []).map((p, i) => (
                  <option key={i} value={i}>{p.nome} ({p.livello})</option>
                ))}
              </select>
            </label>
          </div>

          <div className="manovre-pick">
            <span className="rlbl">Manovre</span>
            {MANOVRE.map((m) => <button key={m} className={`mchip ${manovre.includes(m) ? 'mchip--on' : ''}`} onClick={() => toggleManovra(m)}>{MANOVRA_LABEL[m]}</button>)}
            {manovre.includes('colpo-mirato') && <button className={`mchip ${puntoVitale ? 'mchip--on' : ''}`} onClick={() => setPuntoVitale((v) => !v)}>punto vitale</button>}
          </div>
          {manovre.length > 0 && (
            <div className="manovre-formule">
              {manovre.map((m) => <div key={m} className="formula-line"><b>{MANOVRA_LABEL[m]}:</b> {MANOVRA_FORMULA[m]}</div>)}
            </div>
          )}

          <div className="rrow">
            <label className="sfld sfld--mini">Campo di battaglia<input type="number" min={-3} max={3} value={campoAtt} onChange={(e) => setCampoAtt(Math.max(-3, Math.min(3, Number(e.target.value))))} /></label>
            <label className="sfld sfld--mini">{attacker.fazione === 'png' ? 'Sfida' : 'PE'} extra (max {peResiduo})<input type="number" min={0} max={peResiduo} value={peAtt} onChange={(e) => setPeAtt(Math.max(0, Math.min(peResiduo, Number(e.target.value))))} /></label>
          </div>

          <div className="valore-attacco">
            <span className="valore-attacco__lbl">Valore di attacco</span>
            <span className="valore-attacco__num">{valoreAttacco}<em>d</em></span>
          </div>
          <button className="btn btn--primary attacco-btn" onClick={tiraAttacco} disabled={!targetId}>Tira attacco</button>
        </div>
      )}

      {attRes && step !== 'setup' && (
        <div className="rstep rstep--res">
          <div className="rline"><b>Attacco di {attacker.nome}</b> <DadiTirati faces={attRes.faces} spinId={giroAtt} /> <span className="rloghi">{attRes.loghi} loghi</span> <span className="muted small">({attRes.breakdown})</span></div>

          {step === 'difesa' && (
            <div className="rdifesa">
              <div className="rline rline--dif">Difesa di <b className="accent">{target.nome}</b></div>
              {target.sorpreso ? (
                <div className="rline muted">Colto di sorpresa → non può difendersi (0 loghi).</div>
              ) : difForzato0 ? (
                <div className="rline muted">Ha esaurito tutte le azioni (Velocità {target.caratteristiche.velocita}) → difesa 0 loghi: svantaggio pieno.</div>
              ) : (
                <>
                  {difPuoExtra && (
                    <label className="extra-toggle"><input type="checkbox" checked={difendiExtra} onChange={(e) => setDifendiExtra(e.target.checked)} /> Difenditi con azione extra n°{extraDif} (costa {extraDif} {target.fazione === 'png' ? 'Sfida' : 'PE'}, −{extraDif} al tiro). Senza, difesa automatica a 0 loghi.</label>
                  )}
                  {(difHaFree || (difPuoExtra && difendiExtra)) && (
                    <div className="rrow">
                      <label className="sfld sfld--mini">Difesa
                        <select value={difesaTipo} onChange={(e) => setDifesaTipo(e.target.value as 'parata' | 'schivata')}>
                          <option value="schivata">Schivata (Reatt. + Corsa e Agilità)</option>
                          <option value="parata">Parata (Reatt. + Lv arma)</option>
                        </select>
                      </label>
                      {difesaTipo === 'parata' && <label className="sfld sfld--mini">Lv arma<input type="number" min={0} value={difArmaLv} onChange={(e) => setDifArmaLv(Number(e.target.value))} /></label>}
                      <label className="sfld sfld--mini">Campo<input type="number" min={-3} max={3} value={campoDif} onChange={(e) => setCampoDif(Math.max(-3, Math.min(3, Number(e.target.value))))} /></label>
                      <label className="sfld sfld--mini">{target.fazione === 'png' ? 'Sfida' : 'PE'}<input type="number" min={0} value={peDif} onChange={(e) => setPeDif(Math.max(0, Number(e.target.value)))} /></label>
                    </div>
                  )}
                </>
              )}
              <button className="btn btn--primary" onClick={tiraDifesa}>Tira difesa di {target.nome}</button>
            </div>
          )}
        </div>
      )}

      {defRes && contest && step !== 'setup' && step !== 'difesa' && (
        <div className="rstep rstep--res">
          <div className="rline"><b>Difesa di {target.nome}</b> <DadiTirati faces={defRes.faces} spinId={giroDif} /> <span className="rloghi">{defRes.loghi} loghi</span> {defRes.breakdown && <span className="muted small">({defRes.breakdown})</span>}</div>
          <div className={`verdict ${contest.hit ? 'verdict--hit' : 'verdict--miss'}`}>
            {contest.hit ? `COLPO A SEGNO · GdS ${contest.gds} (${LIVELLO_LABEL[classifica(contest.gds)]})${contest.critico ? ' · CRITICO ⚡' : ''}` : 'Colpo evitato'}
          </div>

          {step === 'danno' && (
            <>
              {contest.hit && !dmg && (
                <div className="armatura-box">
                  <span className="rlbl">Armatura di {target.nome}, verrà sottratta al danno{contest.critico ? ' (il CRITICO però la elude)' : ''}</span>
                  <div className="rrow">
                    <label className="sfld sfld--grow">Dal manuale
                      <select defaultValue="" onChange={(e) => { const v = Number(e.target.value); if (!Number.isNaN(v)) updateUnit(target.id, { armatura: v }); }}>
                        <option value="" disabled>« scegli una protezione »</option>
                        <option value={0}>Nessuna armatura (0)</option>
                        {ARMOR_PIECES.map((a) => <option key={a.nome} value={a.protezione}>{a.nome} · {a.protezione} ({a.parti})</option>)}
                      </select>
                    </label>
                    <label className="sfld sfld--mini">Valore
                      <input type="number" min={0} value={target.armatura} onChange={(e) => updateUnit(target.id, { armatura: Math.max(0, Number(e.target.value)) })} />
                    </label>
                  </div>
                </div>
              )}
              {contest.hit && !dmg && <button className="btn btn--primary" onClick={tiraDanno}>Tira danno ({contest.critico ? contest.gds : Math.min(contest.gds, 3)}d6)</button>}
              {dmg && (
                <div className="dmg">
                  <div className="dmg__dice">{dmg.valori.map((v, i) => <span key={i} className="d6chip">{v}</span>)}</div>
                  <div className="dmg__calc">{dmg.sommaDadi}{dmg.bd ? ` +${dmg.bd} B.D.` : ''}{dmg.bonusManovre ? ` +${dmg.bonusManovre} manovre` : ''}{dmg.armatura ? ` −${dmg.armatura} armatura` : contest.critico ? ' (armatura elusa)' : ''} = <b>{dmg.netto}</b> danni{dmg.virtuale ? ' virtuali' : ''}</div>
                  {dmg.bonusDettaglio.length > 0 && <div className="muted small">{dmg.bonusDettaglio.join(' · ')}</div>}
                </div>
              )}
              <div className="resolver__actions">
                <button className="btn btn--ghost btn--sm" onClick={onClose}>Annulla</button>
                <button className="btn btn--primary" onClick={applica} disabled={contest.hit && !dmg}>Applica e concludi la prova</button>
              </div>
            </>
          )}
        </div>
      )}

      {step === 'concluso' && (
        <div className="rstep rstep--res concluso">
          <div className="concluso__msg">{summary}</div>
          <div className="concluso__econ">Azioni di {attacker.nome}: <b>{attacker.azioniUsate}/{maxAzioni(attacker)}</b> usate.</div>
          <div className="resolver__actions">
            {attacker.azioniUsate < maxAzioni(attacker) && !attacker.morto && <button className="btn btn--ghost" onClick={altraAzione}>+ Altra azione (resta azione)</button>}
            <button className="btn btn--primary" onClick={passaTurno}>Passa il turno →</button>
          </div>
        </div>
      )}
    </div>
  );
}
