/* ============================================================
   GESTISCI LE TUE SCHEDE

   Le schede sono raccolte per partita. In ogni partita se ne possono
   tenere quante se ne vuole, ma una sola per volta è in uso al tavolo:
   quella attiva è la scheda che il narratore vede e che il
   combattimento legge.
   ============================================================ */
import { useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, type Game } from '@/lib/supabase';
import { listMyGames } from '@/games/api';
import { PREGEN } from '@/data/pregen';
import { ritrattoPg } from '@/data/art';
import { leggiScheda } from '@/data/scheda-lettura';
import { schedaDaPregenerato } from '@/data/scheda-scrittura';
import { useScheda, PERSONALE, type Scheda } from '@/store/scheda';
import { useSincronizzaSchede, useEliminaScheda, ETICHETTA_SYNC } from '@/schede/sync';
import { SchedaCompilabile } from './SchedaCompilabile';
import './gestione-schede.css';
import { Conferma } from '@/components/comune/Conferma';
import { Icona } from '@/components/comune/Icona';
import piazzaAgar from '@/assets/mappe/tavolo-predefinito.webp';

export function GestioneSchede() {
  const schede = useScheda((s) => s.schede);
  const attive = useScheda((s) => s.attive);
  const apertaId = useScheda((s) => s.aperta);
  const { crea, apri, attiva, duplica, rinomina, sposta } = useScheda();
  const elimina = useEliminaScheda();
  const { stato: statoSync, locali, remote } = useSincronizzaSchede();

  const [partite, setPartite] = useState<Game[]>([]);
  const [partita, setPartita] = useState<string>(PERSONALE);
  const [scelto, setScelto] = useState(false);   // la raccolta l'ha scelta l'utente?
  const [scegliPregen, setScegliPregen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    listMyGames().then(setPartite).catch(() => setPartite([]));
  }, []);

  /* Le schede sono raccolte per partita: se «Personali» è vuota ma altrove
     ci sono schede, si apre su quella piena, altrimenti sembrerebbe che le
     schede siano sparite. */
  const raccolte = useMemo(() => {
    const conteggio: Record<string, number> = { [PERSONALE]: 0 };
    for (const p of partite) conteggio[p.id] = 0;
    for (const s of Object.values(schede)) conteggio[s.partita] = (conteggio[s.partita] ?? 0) + 1;
    return conteggio;
  }, [schede, partite]);

  useEffect(() => {
    if (scelto) return;
    if ((raccolte[partita] ?? 0) > 0) return;
    const piena = Object.entries(raccolte).find(([, n]) => n > 0);
    if (piena) setPartita(piena[0]);
  }, [raccolte, partita, scelto]);

  const elenco = useMemo(
    () => Object.values(schede).filter((s) => s.partita === partita)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'it')),
    [schede, partita],
  );

  const nomePartita = (id: string) =>
    id === PERSONALE ? 'Personali' : partite.find((p) => p.id === id)?.name ?? 'Partita';

  /* --- editor a tutta pagina --- */
  if (apertaId && schede[apertaId]) {
    const s = schede[apertaId];
    const inUso = attive[s.partita] === s.id;
    return (
      <SchedaCompilabile
        azioniInTesta={
          <div className="gs-testa">
            <button className="btn btn--ghost btn--sm" onClick={() => apri(null)}>← Le tue schede</button>
            <input
              className="gs-testa__nome" value={s.nome}
              onChange={(e) => rinomina(s.id, e.target.value)}
              aria-label="Nome della scheda"
            />
            <button
              className={`gs-uso${inUso ? ' is-on' : ''}`}
              onClick={() => attiva(s.partita, inUso ? null : s.id)}
              title={inUso ? 'È la scheda in uso in questa partita' : 'Porta questa scheda al tavolo'}
            >{inUso ? '● In uso' : '○ Non in uso'}</button>
          </div>
        }
      />
    );
  }

  /* --- elenco --- */
  return (
    <div className="gs sezione-atmosfera sezione-atmosfera--chiara" style={{ ['--atmosfera' as string]: `url(${piazzaAgar})` }}>
      <header className="gs__head">
        <h2>Gestisci le tue schede</h2>
        <p className="gs__sub">
          Ogni partita raccoglie le schede che hai creato per giocarla.
          Una sola per volta è <b>in uso</b>: è quella che arriva al tavolo.
        </p>
        <p className={`gs__stato gs__stato--${statoSync}`}>
          <span className="gs__pallino" aria-hidden="true" />{ETICHETTA_SYNC[statoSync]}
          <span className="gs__conta" title="Schede su questo dispositivo e sul server">
            {locali} qui{remote != null ? ` · ${remote} sul server` : ''}
          </span>
          <span className="gs__versione" title="Versione dell'app in uso">v{__COMPILATA__}</span>
        </p>
      </header>

      <nav className="gs-partite" aria-label="Partite">
        {Object.keys(raccolte).map((id) => {
          const quante = raccolte[id] ?? 0;
          return (
            <button
              key={id}
              className={`gs-partita${partita === id ? ' is-on' : ''}`}
              onClick={() => { setPartita(id); setScelto(true); }}
            >
              {id === PERSONALE
                ? <>Personali</>
                : <>{nomePartita(id)}</>}
              {quante > 0 && <span className="gs-partita__n">{quante}</span>}
            </button>
          );
        })}
      </nav>

      <div className="gs-crea">
        <button className="btn btn--primary btn--sm" onClick={() => crea(partita, { nome: 'Nuova scheda' })}>
          + Scheda vuota in «{nomePartita(partita)}»
        </button>
        <button className="btn btn--action btn--sm" onClick={() => setScegliPregen((v) => !v)}>
          Da personaggio del manuale
        </button>
      </div>

      {scegliPregen && (
        <div className="gs-pregen">
          <p className="gs-pregen__nota">
            La scheda si riempie con i valori del personaggio, ciascuno nella sua casella.
            Resta modificabile in tutto.
          </p>
          <div className="gs-pregen__lista">
            {PREGEN.map((p) => (
              <button
                key={p.nome}
                className="gs-pregen__voce"
                onClick={() => {
                  const { valori, immagine } = schedaDaPregenerato(p);
                  crea(partita, { nome: p.nome, valori, immagine, origine: p.nome });
                  setScegliPregen(false);
                }}
              >
                {ritrattoPg(p.nome)
                  ? <img src={ritrattoPg(p.nome)} alt="" />
                  : <span className="gs-pregen__vuoto" />}
                <span className="gs-pregen__nome">{p.nome}<small>{p.stirpe} · {p.classe}</small></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {elenco.length === 0 ? (
        <div className="gs-vuoto">
          <p>Nessuna scheda in «{nomePartita(partita)}». Creane una vuota, oppure parti da un personaggio del manuale.</p>
          {Object.entries(raccolte).filter(([id, n]) => n > 0 && id !== partita).length > 0 && (
            <p className="gs-vuoto__altrove">
              Le tue schede sono in{' '}
              {Object.entries(raccolte).filter(([id, n]) => n > 0 && id !== partita).map(([id, n]) => (
                <button key={id} className="gs-vuoto__vai" onClick={() => { setPartita(id); setScelto(true); }}>
                  {nomePartita(id)} ({n})
                </button>
              ))}
            </p>
          )}
        </div>
      ) : (
        <ul className="gs-lista">
          {elenco.map((s) => <CartaScheda key={s.id} s={s} inUso={attive[s.partita] === s.id}
            raccolte={Object.keys(raccolte)} nomeRaccolta={nomePartita}
            onApri={() => apri(s.id)}
            onAttiva={() => attiva(s.partita, attive[s.partita] === s.id ? null : s.id)}
            onDuplica={() => duplica(s.id)}
            onSposta={(dove) => sposta(s.id, dove)}
            onElimina={() => elimina(s)}
          />)}
        </ul>
      )}
    </div>
  );
}

function CartaScheda({
  s, inUso, raccolte, nomeRaccolta, onApri, onAttiva, onDuplica, onSposta, onElimina,
}: {
  s: Scheda; inUso: boolean; raccolte: string[]; nomeRaccolta: (id: string) => string;
  onApri: () => void; onAttiva: () => void; onDuplica: () => void;
  onSposta: (dove: string) => void; onElimina: () => void;
}) {
  const letta = leggiScheda(s.valori);
  return (
    <li className={`gs-carta${inUso ? ' is-uso' : ''}`}>
      <button className="gs-carta__apri" onClick={onApri}>
        {s.immagine
          ? <img className="gs-carta__art" src={s.immagine} alt="" />
          : <span className="gs-carta__art gs-carta__art--vuota">{(s.nome[0] || '?').toUpperCase()}</span>}
        <span className="gs-carta__testo">
          <span className="gs-carta__nome">{s.nome}</span>
          <span className="gs-carta__righe">
            {[letta.stirpe, letta.classe].filter(Boolean).join(' · ') || 'da compilare'}
          </span>
          <span className="gs-carta__valori">
            <b>{letta.vitalita || 0}/{letta.vitalitaMax || 0}</b> vitalità
            <span>·</span>
            <b>{letta.compilate}</b> caselle
          </span>
        </span>
      </button>

      <div className="gs-carta__azioni">
        <button className={`gs-uso${inUso ? ' is-on' : ''}`} onClick={onAttiva}>
          {inUso ? '● In uso' : '○ Attiva'}
        </button>
        <button className="icon-btn" title="Duplica" onClick={onDuplica}>⧉</button>
        <Conferma className="icon-btn icon-btn--danger" title={`Elimina «${s.nome}»`} chiedi="Elimino?" onConferma={onElimina}><Icona nome="cestino" /><Icona nome="copia" /></Conferma>
      </div>

      {raccolte.length > 1 && (
        <label className="gs-carta__sposta">
          Sposta in
          <select value={s.partita} onChange={(e) => onSposta(e.target.value)}>
            {raccolte.map((id) => <option key={id} value={id}>{nomeRaccolta(id)}</option>)}
          </select>
        </label>
      )}
    </li>
  );
}
