/* ============================================================
   Il bestiario e la scena del narratore.

   La scheda di un PnG, sia quella dei profili di manuale sia quella
   che il narratore compila da zero, segue l'ordine dell'Appendice III.
   Vitalità e Iniziativa sanno calcolarsi da sole con le formule del
   manuale, ma restano modificabili: l'ultima parola è del narratore.
   ============================================================ */
import { useMemo, useState } from 'react';
import { useCreatures, useAllCreatures } from '@/store/creatures';
import {
  CARATTERISTICHE_PNG, CARATTERISTICA_LABEL, TAGLIE_PNG, LIVELLI_COMPETENZA, LIVELLO_LABEL,
  type Creatura, type Attacco, type CaratteristicaKey, type TagliaPnG,
} from '@/data/types';
import { profiloVuoto, vitalitaDaProfilo, iniziativaDaProfilo } from '@/data/png';
import { ProfiloPnG } from '@/components/creature/ProfiloPnG';
import { imgCreatura } from '@/data/art';
import { Icona } from '@/components/comune/Icona';

const uid = () => Math.random().toString(36).slice(2, 10);

/** Elenchi scritti a mano: «Colpo Potente, Stordire» ⇄ array. */
const daLista = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function CreatureForm({ initial, onSave, onCancel }: {
  initial: Creatura; onSave: (c: Creatura) => void; onCancel: () => void;
}) {
  const [c, setC] = useState<Creatura>(initial);
  const set = (patch: Partial<Creatura>) => setC((prev) => ({ ...prev, ...patch }));

  /** Il punteggio di una Caratteristica: numero, «-» (preclusa) o vuoto. */
  const setCar = (k: CaratteristicaKey, v: string) => {
    const car = { ...c.caratteristiche };
    if (v === '') delete car[k]; else car[k] = Number(v);
    set({ caratteristiche: car });
  };
  const togliPreclusa = (k: CaratteristicaKey) => {
    const car = { ...c.caratteristiche };
    if (car[k] === null) delete car[k]; else car[k] = null;
    set({ caratteristiche: car });
  };

  const setAtk = (i: number, patch: Partial<Attacco>) =>
    set({ attacchi: c.attacchi.map((a, k) => (k === i ? { ...a, ...patch } : a)) });

  /* Le due formule del manuale, sempre in vista accanto al campo. */
  const vitalitaCalcolata = vitalitaDaProfilo(c);
  const iniziativaCalcolata = iniziativaDaProfilo(c);
  const simulacro = c.formato === 'simulacro';

  return (
    <div className="cform">
      {/* ---- chi è ---- */}
      <div className="cform__row">
        <label className="fld fld--grow">Nome
          <input value={c.nome} onChange={(e) => set({ nome: e.target.value })} placeholder="Es. Metalupo" />
        </label>
        <label className="fld">Tipo
          <select value={c.tipo} onChange={(e) => set({ tipo: e.target.value as Creatura['tipo'] })}>
            <option value="creatura">Creatura</option>
            <option value="png">PnG</option>
          </select>
        </label>
        {/* i simulacri astridei hanno un profilo tutto loro */}
        <label className="fld">Profilo
          <select value={c.formato ?? 'png'} onChange={(e) => set({ formato: e.target.value as Creatura['formato'] })}>
            <option value="png">PnG / creatura</option>
            <option value="simulacro">Simulacro astrideo</option>
          </select>
        </label>
        <label className="fld">Taglia
          <select value={c.taglia ?? 'media'} onChange={(e) => set({ taglia: e.target.value as TagliaPnG })}>
            {TAGLIE_PNG.map((t) => (
              <option key={t} value={t}>{t} (+{t === 'piccola' ? 5 : t === 'media' ? 10 : 15})</option>
            ))}
          </select>
        </label>
      </div>

      <label className="fld fld--grow">Descrizione
        <textarea rows={2} value={c.descrizione ?? ''} onChange={(e) => set({ descrizione: e.target.value })}
          placeholder="Il testo che apre il profilo sul manuale." />
      </label>

      {/* ---- il profilo di un simulacro: sigillo, struttura, nucleo ---- */}
      {simulacro && (
        <>
          <div className="cform__row">
            <label className="fld fld--grow">Sigillo
              <input value={c.sigillo ?? ''} onChange={(e) => set({ sigillo: e.target.value })} placeholder="Es. militare" />
            </label>
            <label className="fld">Livello totale
              <input type="number" value={c.livelloTotale ?? ''}
                onChange={(e) => set({ livelloTotale: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </label>
            <label className="fld">Livello percezione
              <input type="number" value={c.livelloPercezione ?? ''}
                onChange={(e) => set({ livelloPercezione: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </label>
          </div>
          <div className="cform__row">
            <label className="fld">Punti struttura
              <input type="number" value={c.puntiStruttura ?? ''}
                onChange={(e) => {
                  const v = e.target.value === '' ? undefined : Number(e.target.value);
                  // per il tavolo la struttura è la vitalità del costrutto
                  set({ puntiStruttura: v, vitalitaMax: v ?? 0, vitalita: v ?? 0 });
                }} />
            </label>
            <label className="fld fld--grow">Nucleo
              <input value={c.nucleo ?? ''} onChange={(e) => set({ nucleo: e.target.value })} placeholder="Es. 180 (grande)" />
            </label>
            <label className="fld">Azioni
              <input type="number" value={c.azioni ?? ''}
                onChange={(e) => set({ azioni: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </label>
            <label className="fld">Movimento base (m)
              <input type="number" value={c.movimentoBase ?? ''}
                onChange={(e) => set({ movimentoBase: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </label>
            <label className="fld">Valore Armatura
              <input type="number" value={c.valoreArmatura ?? ''}
                onChange={(e) => set({ valoreArmatura: e.target.value === '' ? undefined : Number(e.target.value) })} />
            </label>
          </div>
        </>
      )}

      {/* ---- le dieci Caratteristiche ---- */}
      {!simulacro && (<>
      <fieldset className="cform__car">
        <legend>Caratteristiche: «-» se il PnG non può compiere prove su quella Caratteristica</legend>
        <div className="car-grid">
          {/* niente <label> attorno: racchiudere due controlli in una sola
              etichetta fa rimbalzare il clic dall'uno all'altro */}
          {CARATTERISTICHE_PNG.map((k) => {
            const v = c.caratteristiche[k];
            const nome = CARATTERISTICA_LABEL[k];
            return (
              <div className={`car-fld${v === null ? ' is-preclusa' : ''}`} key={k}>
                <span>{nome.slice(0, 4)}</span>
                <span className="car-fld__campo">
                  <input
                    type="number" value={v === null ? '' : v ?? ''}
                    disabled={v === null}
                    aria-label={nome}
                    onChange={(e) => setCar(k, e.target.value)}
                  />
                  <button
                    type="button" className="car-fld__meno"
                    aria-pressed={v === null}
                    title={v === null ? `${nome}: riattiva le prove` : `${nome}: il PnG non può compiere prove`}
                    onClick={() => togliPreclusa(k)}
                  >-</button>
                </span>
              </div>
            );
          })}
        </div>
      </fieldset>

      {/* ---- i valori di apertura ---- */}
      <div className="cform__row">
        <div className="fld">Vitalità
          <span className="fld__calc">
            <input type="number" min={0} value={c.vitalitaMax} aria-label="Vitalità"
              onChange={(e) => set({ vitalitaMax: Number(e.target.value), vitalita: Number(e.target.value) })} />
            <button type="button" title={`Eterea + Vigore + taglia = ${vitalitaCalcolata}`}
              onClick={() => set({ vitalitaMax: vitalitaCalcolata, vitalita: vitalitaCalcolata })}>
              ↻ {vitalitaCalcolata}
            </button>
          </span>
        </div>
        <div className="fld">Iniziativa
          <span className="fld__calc">
            <input type="number" value={c.iniziativaBonus ?? ''} aria-label="Iniziativa"
              onChange={(e) => set({ iniziativaBonus: e.target.value === '' ? undefined : Number(e.target.value) })} />
            <button type="button" title={`Reattività + Velocità = ${iniziativaCalcolata}`}
              onClick={() => set({ iniziativaBonus: iniziativaCalcolata })}>
              ↻ {iniziativaCalcolata}
            </button>
          </span>
        </div>
        <div className="fld">Movimento Base (m)
          <span className="car-fld__campo">
            <input type="number" value={c.movimentoBase ?? ''} aria-label="Movimento base"
              disabled={c.movimentoBase === null}
              onChange={(e) => set({ movimentoBase: e.target.value === '' ? undefined : Number(e.target.value) })} />
            {/* il «-» dei profili radicati al terreno, come la Vidrah */}
            <button
              type="button" className="car-fld__meno"
              aria-pressed={c.movimentoBase === null}
              title={c.movimentoBase === null ? 'Ridà movimento al profilo' : 'Il profilo non si sposta'}
              onClick={() => set({ movimentoBase: c.movimentoBase === null ? undefined : null })}
            >-</button>
          </span>
        </div>
        <label className="fld">Infravisione (m)
          <input type="number" value={c.infravisione ?? ''}
            onChange={(e) => set({ infravisione: e.target.value === '' ? undefined : Number(e.target.value) })} />
        </label>
        <label className="fld">Valore Armatura
          <input type="number" value={c.valoreArmatura ?? ''}
            onChange={(e) => {
              const v = e.target.value === '' ? undefined : Number(e.target.value);
              set({ valoreArmatura: v, armatura: v ? { corpo: v } : {} });
            }} />
        </label>
      </div>

      <div className="cform__row">
        <label className="fld fld--grow">Habitat
          <input value={c.habitat ?? ''} onChange={(e) => set({ habitat: e.target.value })} placeholder="Es. Sottosuolo, luoghi bui" />
        </label>
        <label className="fld fld--grow">Tesori
          <input value={c.tesori ?? ''} onChange={(e) => set({ tesori: e.target.value })} placeholder="Es. nessuno" />
        </label>
        <label className="fld">Esemplari
          <input value={c.esemplari ?? ''} onChange={(e) => set({ esemplari: e.target.value })} placeholder="Es. 2-3" />
        </label>
      </div>

      {/* ---- i tre livelli di competenza ---- */}
      <fieldset className="cform__car">
        <legend>Livello di Competenza: sostituisce i Pacchetti di Studio</legend>
        <div className="car-grid car-grid--comp">
          {LIVELLI_COMPETENZA.map((l) => (
            <label className="car-fld" key={l}>
              <span>{LIVELLO_LABEL[l]}</span>
              <input type="number" value={c.competenza?.[l] ?? 0}
                onChange={(e) => set({ competenza: { ...c.competenza, [l]: Number(e.target.value) } })} />
            </label>
          ))}
        </div>
      </fieldset>
      </>)}

      {/* ---- attacchi ---- */}
      <div className="cform__atk">
        <div className="cform__atk-head">
          <span>{simulacro || c.tipo === 'png' ? 'Armi' : 'Attacchi'}</span>
          <button className="btn btn--ghost btn--sm" onClick={() => set({ attacchi: [...c.attacchi, { nome: '' }] })}>+ Attacco</button>
        </div>
        {c.attacchi.map((a, i) => (
          <div className="atk-row" key={i}>
            <input placeholder="Nome" value={a.nome} onChange={(e) => setAtk(i, { nome: e.target.value })} />
            <input placeholder="B.D." type="number" value={a.bd ?? ''} onChange={(e) => setAtk(i, { bd: e.target.value === '' ? undefined : Number(e.target.value) })} />
            <input placeholder="Critico" type="number" value={a.critico ?? ''} onChange={(e) => setAtk(i, { critico: e.target.value === '' ? undefined : Number(e.target.value) })} />
            <input placeholder="F.G." type="number" value={a.fg ?? ''} onChange={(e) => setAtk(i, { fg: e.target.value === '' ? undefined : Number(e.target.value) })} />
            <input placeholder="Note" value={a.note ?? ''} onChange={(e) => setAtk(i, { note: e.target.value })} />
            <button className="atk-del" onClick={() => set({ attacchi: c.attacchi.filter((_, k) => k !== i) })} aria-label="Rimuovi attacco">✕</button>
          </div>
        ))}
      </div>

      {/* ---- capacità, manovre, parole chiave ---- */}
      {!simulacro && (
      <div className="cform__row">
        <label className="fld fld--grow">Capacità di Stirpe
          <input value={(c.capacitaStirpe ?? []).join(', ')} onChange={(e) => set({ capacitaStirpe: daLista(e.target.value) })}
            placeholder="Solo se appartiene a una Stirpe" />
        </label>
        <label className="fld fld--grow">Capacità Speciali
          <input value={(c.capacitaSpeciali ?? []).join(', ')} onChange={(e) => set({ capacitaSpeciali: daLista(e.target.value) })}
            placeholder="Solo se appartiene a una Classe" />
        </label>
      </div>
      )}
      <div className="cform__row">
        <label className="fld fld--grow">Manovre di Combattimento
          <input value={(c.manovre ?? []).join(', ')} onChange={(e) => set({ manovre: daLista(e.target.value) })}
            placeholder="Es. Colpo Potente, Stordire" />
        </label>
        {!simulacro && (
          <label className="fld">Bestialità
            <input type="number" value={c.bestialita ?? ''}
              onChange={(e) => set({ bestialita: e.target.value === '' ? undefined : Number(e.target.value) })}
              title="Solo per chi ha Presenza Terrificante: è il GdD della prova di Coraggio" />
          </label>
        )}
      </div>

      {!simulacro && (
        <label className="fld fld--grow">Parole Chiave (separate da virgola)
          <input value={c.paroleChiave.join(', ')} onChange={(e) => set({ paroleChiave: daLista(e.target.value) })}
            placeholder="Es. Agile, Astuto, Furtivo" />
        </label>
      )}
      <label className="fld fld--grow">Note
        <textarea value={c.note ?? ''} onChange={(e) => set({ note: e.target.value })} rows={2} />
      </label>

      <div className="cform__actions">
        <button className="btn btn--ghost" onClick={onCancel}>Annulla</button>
        <button className="btn btn--primary" disabled={!c.nome.trim()} onClick={() => onSave({ ...c, daCompletare: false })}>Salva profilo</button>
      </div>
    </div>
  );
}

export function CreaturePool() {
  const all = useAllCreatures();
  const { addCreature, updateCreature, removeCreature, scene, addToScene, removeFromScene, setVitalita, clearScene } = useCreatures();
  const [editing, setEditing] = useState<Creatura | null>(null);
  const [aperta, setAperta] = useState<string | null>(null);
  const byId = useMemo(() => Object.fromEntries(all.map((c) => [c.id, c])), [all]);

  return (
    <div className="pool">
      {/* --- Bestiario --- */}
      <div className="pool__col">
        <div className="pool__col-head">
          <h4>Bestiario</h4>
          <button className="btn btn--primary btn--sm" onClick={() => setEditing(profiloVuoto(uid()))}>+ Nuovo profilo</button>
        </div>

        {editing && (
          <div className="panel cform-panel">
            <h5>{all.some((c) => c.id === editing.id) ? 'Modifica profilo' : 'Nuovo profilo PnG'}</h5>
            <CreatureForm
              initial={editing}
              onCancel={() => setEditing(null)}
              onSave={(c) => {
                if (all.some((x) => x.id === c.id && !x.seed)) updateCreature(c.id, c);
                else addCreature(c);
                setEditing(null);
              }}
            />
          </div>
        )}

        <div className="beast-list">
          {all.map((c) => (
            <div className="beast panel" key={c.id}>
              <div className="beast__head">
                <div>
                  <span className="beast__name">{c.nome || '(senza nome)'}</span>
                  <span className={`badge badge--${c.tipo}`}>{c.tipo === 'png' ? 'PnG' : 'Creatura'}</span>
                  {c.seed && <span className="badge badge--seed">manuale</span>}
                  {c.daCompletare && <span className="badge badge--todo">da completare</span>}
                </div>
                <div className="beast__act">
                  <button className="btn btn--ghost btn--sm" onClick={() => addToScene(c.id)}>In scena →</button>
                  <button className="icon-btn" title={aperta === c.id ? 'Chiudi il profilo' : 'Apri il profilo'}
                    onClick={() => setAperta(aperta === c.id ? null : c.id)}>{aperta === c.id ? '▾' : '▸'}</button>
                  {/* i profili di manuale si copiano invece di modificarli */}
                  {c.seed
                    ? <button className="icon-btn" title="Crea una copia modificabile"
                        onClick={() => setEditing({ ...c, id: uid(), nome: `${c.nome} (copia)`, seed: false })}>⧉</button>
                    : <button className="icon-btn" title="Modifica" onClick={() => setEditing(c)}><Icona nome="copia" /></button>}
                  {!c.seed && <button className="icon-btn icon-btn--danger" title="Elimina" onClick={() => removeCreature(c.id)}><Icona nome="copia" /></button>}
                </div>
              </div>
              {aperta === c.id && (
                <div className="beast__body">
                  <ProfiloPnG c={c} immagine={imgCreatura(c.id)} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* --- Scena --- */}
      <div className="pool__col">
        <div className="pool__col-head">
          <h4>In scena <span className="count">{scene.length}</span></h4>
          {scene.length > 0 && <button className="btn btn--ghost btn--sm" onClick={clearScene}>Svuota</button>}
        </div>

        {scene.length === 0 ? (
          <p className="pool__empty">Nessuna creatura schierata. Aggiungi dal bestiario per creare il pool della scena.</p>
        ) : (
          <div className="scene-list">
            {scene.map((e) => {
              const src = byId[e.creatureId];
              if (!src) return null;
              const dead = e.vitalita <= 0;
              return (
                <div className={`scene-card panel ${dead ? 'is-dead' : ''}`} key={e.instanceId}>
                  <div className="scene-card__head">
                    <span className="scene-card__name">{src.nome}</span>
                    <button className="icon-btn" title="Rimuovi" onClick={() => removeFromScene(e.instanceId)}>✕</button>
                  </div>
                  <div className="hp">
                    <button className="hp__btn" onClick={() => setVitalita(e.instanceId, e.vitalita - 1)}>−</button>
                    <div className="hp__bar">
                      <div className="hp__fill" style={{ width: `${Math.max(0, Math.min(100, (e.vitalita / (src.vitalitaMax || 1)) * 100))}%` }} />
                      <span className="hp__label">{e.vitalita} / {src.vitalitaMax} {dead ? '· morto' : ''}</span>
                    </div>
                    <button className="hp__btn" onClick={() => setVitalita(e.instanceId, Math.min(src.vitalitaMax, e.vitalita + 1))}>+</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
