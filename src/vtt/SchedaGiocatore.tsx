/* ============================================================
   Il profilo di un giocatore, visto dal narratore.

   Mostra chi è, se ha una scheda in uso per questa partita e i suoi
   valori aggiornati in tempo reale. Da qui la scheda passa in coda e
   dalla coda entra sulla griglia.
   ============================================================ */
import { useState } from 'react';
import { leggiScheda } from '@/data/scheda-lettura';
import { SchedaInLettura } from '@/components/scheda/SchedaCompilabile';
import type { Messaggio } from './messaggi';
import { Icona } from '@/components/comune/Icona';

export interface GiocatoreAlTavolo {
  userId: string;
  /** nome dell'account */
  giocatore: string;
  /** nome del personaggio sulla scheda attiva */
  nome: string;
  img?: string | null;
  valori: Record<string, string> | null;
}

export interface SchedaGiocatoreProps {
  g: GiocatoreAlTavolo;
  /** la voce è già in coda? */
  inCoda: boolean;
  /** già sul tavolo? */
  inCampo: boolean;
  onCoda: () => void;
  onTogli: () => void;
  onChiudi: () => void;
  /* --- messaggio privato a questo giocatore --- */
  onInvia?: (testo: string) => Promise<boolean>;
  /** quelli già scritti a lui, dal più recente */
  inviati?: Messaggio[];
  onRitira?: (id: string) => void;
  erroreMessaggi?: string | null;
  /** apre la sua scheda a tutto schermo, quando il pannello sta stretto */
  onIngrandisci?: () => void;
}

const ORA = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' });
const quando = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : ORA.format(d);
};

export function SchedaGiocatore({
  g, inCoda, inCampo, onCoda, onTogli, onChiudi,
  onInvia, inviati = [], onRitira, erroreMessaggi, onIngrandisci,
}: SchedaGiocatoreProps) {
  const [testo, setTesto] = useState('');
  const [inviando, setInviando] = useState(false);
  const attiva = Boolean(g.valori && Object.keys(g.valori).length);
  const letta = attiva ? leggiScheda(g.valori!) : null;

  async function manda() {
    if (!onInvia || !testo.trim() || inviando) return;
    setInviando(true);
    const fatto = await onInvia(testo);
    setInviando(false);
    if (fatto) setTesto('');
  }

  return (
    <section className="sg" aria-label={`Profilo di ${g.giocatore}`}>
      <header className="sg__testa">
        {g.img
          ? <img className="sg__ritratto" src={g.img} alt="" />
          : <span className="sg__ritratto sg__ritratto--vuoto">{(g.giocatore[0] || '?').toUpperCase()}</span>}

        <div className="sg__chi">
          <span className="sg__giocatore">{g.giocatore}</span>
          <span className="sg__personaggio">
            {letta?.nome || (attiva ? 'personaggio senza nome' : 'nessun personaggio')}
          </span>
          <span className={`sg__stato${attiva ? ' is-attiva' : ''}`}>
            {attiva ? '● scheda in uso' : '○ nessuna scheda in uso'}
          </span>
        </div>

        <button className="icon-btn sg__chiudi" onClick={onChiudi} title="Chiudi">✕</button>
      </header>

      {/* Il messaggio privato non dipende dalla scheda: si scrive comunque. */}
      {onInvia && (
        <div className="sg__messaggi">
          <h4>Messaggio privato</h4>
          <p className="sg__mnota">Lo legge soltanto {g.giocatore}: non compare a nessun altro del tavolo.</p>
          <div className="sg__mscrivi">
            <textarea
              rows={2}
              value={testo}
              maxLength={600}
              placeholder={`Scrivi a ${g.giocatore}…`}
              onChange={(e) => setTesto(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) manda(); }}
            />
            <button className="btn btn--primary btn--sm" disabled={!testo.trim() || inviando} onClick={manda}>
              {inviando ? 'Invio…' : 'Invia'}
            </button>
          </div>
          {erroreMessaggi && <p className="sg__mguasto">︎ {erroreMessaggi}</p>}
          {inviati.length > 0 && (
            <ul className="sg__melenco">
              {inviati.slice(0, 5).map((m) => (
                <li key={m.id} className={m.letto ? 'is-letto' : ''}>
                  <span className="sg__mtesto">{m.testo}</span>
                  <span className="sg__mora">{quando(m.creato)} · {m.letto ? 'letto' : 'non ancora letto'}</span>
                  {onRitira && (
                    <button className="icon-btn icon-btn--danger" title="Ritira il messaggio"
                      onClick={() => onRitira(m.id)}><Icona nome="cestino" /></button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!attiva ? (
        <p className="sg__vuoto">
          Questo giocatore non ha ancora messo in uso una scheda per questa partita.
          Appena lo farà, comparirà qui con i suoi valori.
        </p>
      ) : (
        <>
          {/* I comandi restano in cima: la scheda è lunga sette pagine e
              «porta in coda» non deve stare in fondo a tutte. */}
          <div className="sg__azioni">
            {onIngrandisci && (
              <button className="btn btn--ghost btn--sm" onClick={onIngrandisci}>Scheda a tutto schermo</button>
            )}
            {inCampo || inCoda ? (
              <button className="btn btn--ghost btn--sm" onClick={onTogli}>
                {inCampo ? '← Togli dal tavolo' : '← Togli dalla coda'}
              </button>
            ) : (
              <button className="btn btn--action btn--sm" onClick={onCoda}>→ Porta in coda</button>
            )}
          </div>

          <p className="sg__nota">
            {inCampo
              ? 'È sul tavolo: il suo segnalino si trascina sulla griglia.'
              : inCoda
                ? 'È in coda: dalla Regia lo fai entrare in campo quando vuoi.'
                : 'Portalo in coda per poterlo mettere sulla griglia.'}
            {' '}La scheda qui sotto è la sua, in sola lettura, e segue in tempo reale quello che scrive.
          </p>

          {/* La sua scheda, com'è la sua: stessa grafica, stessi valori. */}
          <div className="sg__scheda">
            <SchedaInLettura valori={g.valori!} formato="mobile" />
          </div>
        </>
      )}
    </section>
  );
}
