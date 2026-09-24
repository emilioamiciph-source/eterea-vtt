/* ============================================================
   Il pannello di regia, alla destra del narratore.

   Pagine di consultazione: creature e PnG del database, schede dei
   giocatori, armi, equipaggiamento, manovre e capacità.
   Da qui le schede passano in coda e dalla coda entrano in campo.
   ============================================================ */
import { useEffect, useMemo, useState } from 'react';
import { useAllCreatures } from '@/store/creatures';
import { WEAPONS, ARMOR_PIECES, ARMOR_MATERIALS, MANOVRE, CAPACITA } from '@/data/game';
import { imgCreatura } from '@/data/art';
import type { Creatura } from '@/data/types';
import { CARATTERISTICA_LABEL } from '@/data/types';
import { ProfiloPnG } from '@/components/creature/ProfiloPnG';
import { leggiScheda, type SchedaLetta } from '@/data/scheda-lettura';
import { schedeDellaPartita } from '@/schede/api';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useCoda, type VoceCoda } from './coda';
import { PannelloAppunti } from './PannelloAppunti';
import { NESSUNO } from '@/lib/vuoti';
import { Icona } from '@/components/comune/Icona';

type Pagina = 'creature' | 'coda' | 'giocatori' | 'appunti' | 'armi' | 'equip' | 'manovre' | 'capacita';

const PAGINE: { id: Pagina; label: string }[] = [
  { id: 'coda', label: 'Coda' },
  { id: 'creature', label: 'Creature e PnG' },
  { id: 'giocatori', label: 'Giocatori' },
  { id: 'appunti', label: 'Appunti' },
  { id: 'armi', label: 'Armi' },
  { id: 'equip', label: 'Equipaggiamento' },
  { id: 'manovre', label: 'Manovre' },
  { id: 'capacita', label: 'Capacità' },
];

export interface PannelloProps {
  partita: string;
  /** mette in campo la voce scelta (crea il segnalino sulla mappa) */
  onInCampo: (v: VoceCoda) => void;
  /** toglie dal campo il segnalino di quella voce */
  onFuoriCampo: (v: VoceCoda) => void;
  /* --- vitalità di chi è già sul tavolo ---
     La voce in coda ha la vitalità con cui è entrata; il segnalino ha
     quella di adesso. Finché è in campo comanda il segnalino, così il
     narratore non scrive sopra un numero vecchio e quello che scrive
     arriva davvero ai giocatori. */
  vitaInCampo?: Record<string, { vitalita: number; vitalitaMax: number }>;
  onVitaInCampo?: (tokenId: string, vitalita: number) => void;
  /** schede dei giocatori già caricate dal tavolo */
  giocatori: { id: string; userId: string; nome: string; img?: string | null; valori: Record<string, string> }[];
  /* --- appunti: la Regia è l'unico posto da cui si scrivono --- */
  onCaricaImmagine: (file: File) => Promise<string>;
  onCambiaVista: () => void;
  erroreAppunti?: string | null;
}

/* ---------------------------------------------------------------- creature */

/** In regia il profilo si legge nello stesso ordine del manuale. */
function DettaglioCreatura({ c }: { c: Creatura }) {
  return (
    <div className="pn-dett">
      <ProfiloPnG c={c} compatto />
    </div>
  );
}

function PaginaCreature({ partita }: { partita: string }) {
  const creature = useAllCreatures();
  const metti = useCoda((s) => s.metti);
  const [cerca, setCerca] = useState('');
  const [aperta, setAperta] = useState<string | null>(null);

  const elenco = useMemo(() => {
    const q = cerca.trim().toLowerCase();
    return q ? creature.filter((c) => c.nome.toLowerCase().includes(q) || c.paroleChiave.some((p) => p.toLowerCase().includes(q))) : creature;
  }, [creature, cerca]);

  return (
    <div className="pn-pagina">
      <input className="pn-cerca" placeholder="Cerca fra creature e PnG…" value={cerca} onChange={(e) => setCerca(e.target.value)} />
      <ul className="pn-elenco">
        {elenco.map((c) => (
          <li key={c.id} className={`pn-voce${aperta === c.id ? ' is-aperta' : ''}`}>
            <div className="pn-voce__riga">
              <img className="pn-voce__art" src={imgCreatura(c.id) ?? ''} alt="" onError={(e) => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }} />
              <button className="pn-voce__nome" onClick={() => setAperta(aperta === c.id ? null : c.id)}>
                {c.nome}<small>{c.tipo === 'creatura' ? 'creatura' : 'PnG'} · Vit. {c.vitalitaMax}</small>
              </button>
              <button className="btn btn--action btn--sm" title="Prepara in coda" onClick={() => metti(partita, {
                origine: 'creatura', ref: c.id, nome: c.nome, img: imgCreatura(c.id) ?? null,
                vitalita: c.vitalitaMax, vitalitaMax: c.vitalitaMax,
              })}>→ Coda</button>
            </div>
            {aperta === c.id && <DettaglioCreatura c={c} />}
          </li>
        ))}
        {elenco.length === 0 && <li className="pn-vuoto">Nessuna creatura trovata.</li>}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- giocatori */

export function SintesiScheda({ s }: { s: SchedaLetta }) {
  return (
    <div className="pn-dett">
      <div className="pn-dett__cars">
        {(['reattivita', 'percezione', 'velocita', 'vigore'] as const).map((k) => (
          <span key={k} className="pn-stat"><b>{s.caratteristiche[k]}</b>{CARATTERISTICA_LABEL[k]}</span>
        ))}
        <span className="pn-stat"><b>{s.vitalita}/{s.vitalitaMax}</b>Vitalità</span>
        <span className="pn-stat"><b>{s.energia}/{s.energiaMax}</b>Energia</span>
        <span className="pn-stat"><b>{s.armatura}</b>Armatura</span>
        <span className="pn-stat"><b>+{s.iniziativa}</b>Iniziativa</span>
      </div>
      {s.armi.length > 0 && (
        <ul className="pn-lista">
          {s.armi.map((a, i) => <li key={i}><b>{a.nome}</b> · Lv {a.lv}, B.D. +{a.bd}, critico {a.crit}</li>)}
        </ul>
      )}
      {s.pacchetti.length > 0 && (
        <p className="pn-note">{s.pacchetti.map((p) => `${p.nome} ${p.livello}`).join(' · ')}</p>
      )}
    </div>
  );
}

function PaginaGiocatori({ partita, giocatori }: { partita: string; giocatori: PannelloProps['giocatori'] }) {
  const metti = useCoda((s) => s.metti);
  const [aperta, setAperta] = useState<string | null>(null);

  if (giocatori.length === 0) {
    return <p className="pn-vuoto">Nessun giocatore ha ancora compilato la propria scheda in questa partita.</p>;
  }

  return (
    <ul className="pn-elenco">
      {giocatori.map((g) => {
        const letta = leggiScheda(g.valori);
        return (
          <li key={g.id} className={`pn-voce${aperta === g.id ? ' is-aperta' : ''}`}>
            <div className="pn-voce__riga">
              {g.img ? <img className="pn-voce__art" src={g.img} alt="" /> : <span className="pn-voce__art pn-voce__art--vuota" />}
              <button className="pn-voce__nome" onClick={() => setAperta(aperta === g.id ? null : g.id)}>
                {letta.nome || g.nome}<small>{letta.stirpe || '-'} · Vit. {letta.vitalita}/{letta.vitalitaMax}</small>
              </button>
              <button className="btn btn--action btn--sm" onClick={() => metti(partita, {
                origine: 'giocatore', ref: `utente:${g.userId}`, nome: letta.nome || g.nome, img: g.img ?? null,
                vitalita: letta.vitalita || letta.vitalitaMax, vitalitaMax: letta.vitalitaMax,
              })}>→ Coda</button>
            </div>
            {aperta === g.id && <SintesiScheda s={letta} />}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- coda */

function PaginaCoda({ partita, onInCampo, onFuoriCampo, giocatori, vitaInCampo, onVitaInCampo }: PannelloProps) {
  const voci = useCoda((s) => s.code[partita] ?? NESSUNO);
  const selezionata = useCoda((s) => s.selezionata);
  const { seleziona, togli, aggiorna } = useCoda();
  const creature = useAllCreatures();

  if (voci.length === 0) {
    return (
      <p className="pn-vuoto">
        La coda è vuota. Apri <b>Creature e PnG</b> o <b>Giocatori</b> e porta qui le schede
        che vuoi tenere pronte: le farai entrare in campo quando vorrai.
      </p>
    );
  }

  const attiva = voci.find((v) => v.id === selezionata) ?? null;

  /** Quanto ha adesso: dal segnalino se è in campo, dalla coda se aspetta. */
  const quanta = (v: VoceCoda) => (v.tokenId && vitaInCampo?.[v.tokenId]) || v;
  const cambiaVita = (v: VoceCoda, n: number) => {
    if (v.tokenId && onVitaInCampo) onVitaInCampo(v.tokenId, n);
    else aggiorna(partita, v.id, { vitalita: n });
  };
  const creaturaAttiva = attiva?.origine === 'creatura' ? creature.find((c) => c.id === attiva.ref) : undefined;
  const giocatoreAttivo = attiva?.origine === 'giocatore'
    ? giocatori.find((g) => `utente:${g.userId}` === attiva.ref)
    : undefined;

  return (
    <div className="pn-pagina">
      <ul className="pn-coda">
        {voci.map((v) => (
          <li key={v.id} className={`pn-cvoce${v.id === selezionata ? ' is-sel' : ''}${v.tokenId ? ' is-campo' : ''}`}>
            <button className="pn-cvoce__sel" onClick={() => seleziona(v.id)}>
              {v.img ? <img src={v.img} alt="" /> : <span className="pn-voce__art--vuota" />}
              <span className="pn-cvoce__nome">{v.nome}</span>
              <span className="pn-cvoce__vita">{quanta(v).vitalita}/{quanta(v).vitalitaMax}</span>
            </button>
            {v.tokenId
              ? <button className="btn btn--ghost btn--sm pn-cvoce__ritira" title="Togli il segnalino dalla griglia" onClick={() => onFuoriCampo(v)}>← Ritira</button>
              : <button className="btn btn--primary btn--sm" onClick={() => onInCampo(v)}>In campo →</button>}
            <button className="icon-btn icon-btn--danger" title="Togli dalla coda" onClick={() => togli(partita, v.id)}><Icona nome="cestino" /></button>
          </li>
        ))}
      </ul>

      {attiva && (
        <div className="pn-scheda">
          <header className="pn-scheda__head">
            {attiva.img && <img src={attiva.img} alt="" />}
            <div>
              <h4>{attiva.nome}</h4>
              <span className="pn-scheda__tipo">{attiva.origine === 'creatura' ? 'Creatura / PnG' : 'Personaggio giocante'}</span>
            </div>
            <label className="pn-vita">
              Vitalità
              <input
                type="number" value={quanta(attiva).vitalita}
                onChange={(e) => cambiaVita(attiva, Number(e.target.value))}
              />
              <span>/ {quanta(attiva).vitalitaMax}</span>
            </label>
          </header>
          {creaturaAttiva && <DettaglioCreatura c={creaturaAttiva} />}
          {giocatoreAttivo && <SintesiScheda s={leggiScheda(giocatoreAttivo.valori)} />}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- tabelle */

function PaginaArmi() {
  return (
    <div className="pn-tab">
      <table>
        <thead><tr><th>Arma</th><th>Mani</th><th>B.D.</th><th>Crit.</th><th>F.G.</th><th>Taglia</th></tr></thead>
        <tbody>
          {WEAPONS.map((w) => (
            <tr key={w.nome}>
              <td>{w.nome}<small>{w.categoria}</small></td>
              <td>{w.mani ?? '-'}</td><td>{w.bd != null ? `+${w.bd}` : '-'}</td>
              <td>{w.critico}</td><td>{w.fg ?? '-'}</td><td>{w.taglia ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaginaEquip() {
  return (
    <div className="pn-tab">
      <h4 className="pn-tit">Parti d'armatura</h4>
      <table>
        <thead><tr><th>Protezione</th><th>Valore</th><th>Copre</th></tr></thead>
        <tbody>
          {ARMOR_PIECES.map((a) => <tr key={a.nome}><td>{a.nome}</td><td>{a.protezione}</td><td>{a.parti}</td></tr>)}
        </tbody>
      </table>
      <h4 className="pn-tit">Materiali</h4>
      <table>
        <thead><tr><th>Materiale</th><th>Protezione</th></tr></thead>
        <tbody>
          {ARMOR_MATERIALS.map((m) => (
            <tr key={m.materiale}><td>{m.materiale}{m.note && <small>{m.note}</small>}</td><td>{m.valore}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PaginaManovre() {
  return (
    <ul className="pn-schede">
      {MANOVRE.map((m) => (
        <li key={m.nome}>
          <b>{m.nome}</b>
          {m.formula && <span className="pn-formula">{m.formula}</span>}
          <p>{m.descr}</p>
        </li>
      ))}
    </ul>
  );
}

function PaginaCapacita() {
  const [tipo, setTipo] = useState<'tutte' | 'stirpe' | 'speciale'>('tutte');
  const elenco = CAPACITA.filter((c) => tipo === 'tutte' || c.tipo === tipo);
  return (
    <div className="pn-pagina">
      <div className="pn-filtri">
        {(['tutte', 'stirpe', 'speciale'] as const).map((t) => (
          <button key={t} className={`pn-filtro${tipo === t ? ' is-on' : ''}`} onClick={() => setTipo(t)}>
            {t === 'tutte' ? 'Tutte' : t === 'stirpe' ? 'Di stirpe' : 'Speciali'}
          </button>
        ))}
      </div>
      <ul className="pn-schede">
        {elenco.map((c) => (
          <li key={c.nome}>
            <b>{c.nome}</b>
            <span className="pn-formula">{c.fonte}{c.pe ? ` · ${c.pe} PE` : ''}</span>
            <p>{c.descr}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------------------------------------------------------------- pannello */

export function PannelloNarratore(props: PannelloProps) {
  const [pagina, setPagina] = useState<Pagina>('coda');
  const inCoda = useCoda((s) => (s.code[props.partita] ?? NESSUNO).length);

  return (
    <div className="pn">
      <nav className="pn-tabs" aria-label="Pagine di consultazione">
        {PAGINE.map((p) => (
          <button key={p.id} className={`pn-tab-btn${pagina === p.id ? ' is-on' : ''}`} onClick={() => setPagina(p.id)} title={p.label}>
                        <span className="pn-tab-btn__lbl">{p.label}</span>
            {p.id === 'coda' && inCoda > 0 && <span className="pn-badge">{inCoda}</span>}
          </button>
        ))}
      </nav>

      <div className="pn-corpo">
        {pagina === 'coda' && <PaginaCoda {...props} />}
        {pagina === 'creature' && <PaginaCreature partita={props.partita} />}
        {pagina === 'giocatori' && <PaginaGiocatori partita={props.partita} giocatori={props.giocatori} />}
        {pagina === 'appunti' && (
          <PannelloAppunti
            partita={props.partita}
            onCaricaImmagine={props.onCaricaImmagine}
            onCambiaVista={props.onCambiaVista}
            errore={props.erroreAppunti}
          />
        )}
        {pagina === 'armi' && <PaginaArmi />}
        {pagina === 'equip' && <PaginaEquip />}
        {pagina === 'manovre' && <PaginaManovre />}
        {pagina === 'capacita' && <PaginaCapacita />}
      </div>
    </div>
  );
}

/** Le schede in uso dai giocatori della partita, aggiornate in tempo reale:
 *  quando un giocatore scrive sulla propria scheda, il narratore lo vede subito. */
export function useSchedeGiocatori(partita: string | undefined, membri: { user_id: string; display_name: string | null; avatar_url?: string | null }[]) {
  const [schede, setSchede] = useState<PannelloProps['giocatori']>([]);

  useEffect(() => {
    if (!partita || !isSupabaseConfigured) return;
    let vivo = true;

    const leggi = () => schedeDellaPartita(partita)
      .then((righe) => {
        if (!vivo) return;
        setSchede(righe.map((r) => {
          const m = membri.find((x) => x.user_id === r.user_id);
          return {
            id: r.id, userId: r.user_id,
            nome: r.nome || r.valori?.['id.nome'] || m?.display_name || 'Giocatore',
            img: (r as any).immagine || m?.avatar_url || null,
            valori: r.valori ?? {},
          };
        }));
      })
      .catch(() => {});

    leggi();

    // ogni modifica alle schede di questa partita fa rileggere l'elenco
    const canale = supabase.channel(`schede:${partita}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'schede', filter: `game_id=eq.${partita}` },
        () => leggi())
      .subscribe();

    return () => { vivo = false; supabase.removeChannel(canale); };
  }, [partita, membri.length]);

  return schede;
}
