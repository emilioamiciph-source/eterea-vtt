/* ============================================================
   Gli appunti, dentro la Regia.

   Il narratore scrive e incolla immagini; tutto resta suo finché non
   preme l'occhio «mostra ai giocatori». Da quel momento quell'appunto
   compare sul tavolo di tutti, e solo quello viaggia sulla rete.
   ============================================================ */
import { useRef, useState } from 'react';
import { useAppunti, type Appunto } from './appunti';
import { NESSUNO } from '@/lib/vuoti';
import { Icona } from '@/components/comune/Icona';

export interface PannelloAppuntiProps {
  partita: string;
  /** carica un'immagine e restituisce il suo indirizzo */
  onCaricaImmagine: (file: File) => Promise<string>;
  /** avvisa il tavolo che l'elenco degli appunti mostrati è cambiato */
  onCambiaVista: () => void;
  /** messaggio d'errore dell'ultimo tentativo di condivisione */
  errore?: string | null;
}

function Voce({
  partita, a, onCaricaImmagine, onCambiaVista,
}: { partita: string; a: Appunto } & Pick<PannelloAppuntiProps, 'onCaricaImmagine' | 'onCambiaVista'>) {
  const { scrivi, togli, aggiungiImmagine, togliImmagine } = useAppunti();
  const file = useRef<HTMLInputElement>(null);
  const [caricando, setCaricando] = useState(false);
  const [guasto, setGuasto] = useState<string | null>(null);

  async function prendiFile(f: File | undefined | null) {
    if (!f) return;
    setCaricando(true); setGuasto(null);
    try {
      const url = await onCaricaImmagine(f);
      aggiungiImmagine(partita, a.id, url);
      if (a.visibile) onCambiaVista();
    } catch (e: any) {
      setGuasto(e?.message === 'AGGIORNAMENTO_DATABASE' ? 'Serve l\'aggiornamento del database.' : 'Immagine non caricata.');
    } finally { setCaricando(false); }
  }

  return (
    <li className={`ap-voce${a.visibile ? ' is-vista' : ''}`}>
      <div className="ap-voce__testa">
        <input
          className="ap-voce__titolo"
          value={a.titolo}
          placeholder="Titolo dell'appunto"
          onChange={(e) => { scrivi(partita, a.id, { titolo: e.target.value }); if (a.visibile) onCambiaVista(); }}
        />
        <button
          className={`ap-occhio${a.visibile ? ' is-on' : ''}`}
          title={a.visibile ? 'Mostrato ai giocatori, premi per nasconderlo' : 'Mostra ai giocatori'}
          aria-pressed={a.visibile}
          onClick={() => { scrivi(partita, a.id, { visibile: !a.visibile }); onCambiaVista(); }}
        ><Icona nome="occhio" /></button>
        <button className="icon-btn icon-btn--danger" title="Elimina l'appunto"
          onClick={() => { const era = a.visibile; togli(partita, a.id); if (era) onCambiaVista(); }}><Icona nome="occhio" /></button>
      </div>

      <textarea
        className="ap-voce__testo"
        rows={4}
        value={a.testo}
        placeholder="Scrivi qui: descrizioni da leggere, indizi, nomi, quello che ti serve sottomano."
        onChange={(e) => { scrivi(partita, a.id, { testo: e.target.value }); if (a.visibile) onCambiaVista(); }}
      />

      {a.immagini.length > 0 && (
        <div className="ap-voce__immagini">
          {a.immagini.map((url) => (
            <span className="ap-img" key={url}>
              <img src={url} alt="" loading="lazy" />
              <button className="ap-img__via" title="Togli l'immagine"
                onClick={() => { togliImmagine(partita, a.id, url); if (a.visibile) onCambiaVista(); }}>✕</button>
            </span>
          ))}
        </div>
      )}

      <div className="ap-voce__azioni">
        <button className="btn btn--ghost btn--sm" disabled={caricando} onClick={() => file.current?.click()}>
          {caricando ? 'Carico…' : <>Aggiungi immagine</>}
        </button>
        <input ref={file} type="file" accept="image/*" hidden
          onChange={(e) => { prendiFile(e.target.files?.[0]); e.target.value = ''; }} />
        {guasto && <span className="ap-guasto">{guasto}</span>}
      </div>
    </li>
  );
}

export function PannelloAppunti({ partita, onCaricaImmagine, onCambiaVista, errore }: PannelloAppuntiProps) {
  const note = useAppunti((s) => s.note[partita] ?? NESSUNO);
  const crea = useAppunti((s) => s.crea);
  const mostrati = note.filter((a) => a.visibile).length;

  return (
    <div className="pn-pagina ap">
      <div className="ap-testa">
        <button className="btn btn--primary btn--sm" onClick={() => crea(partita)}>+ Nuovo appunto</button>
        <span className="ap-conto">
          {note.length === 0 ? 'nessun appunto' : `${note.length} appunti · ${mostrati} mostrati`}
        </span>
      </div>

      <p className="ap-nota">
        Gli appunti restano su questo dispositivo e non li vede nessuno. Premendo l'occhio,
        quell'appunto (soltanto quello) compare sul tavolo dei giocatori.
      </p>

      {errore && <p className="ap-guasto ap-guasto--riga">︎ {errore}</p>}

      {note.length === 0 ? (
        <p className="pn-vuoto">Nessun appunto. Creane uno per tenerti sottomano quello che ti serve.</p>
      ) : (
        <ul className="ap-elenco">
          {note.map((a) => (
            <Voce key={a.id} partita={partita} a={a}
              onCaricaImmagine={onCaricaImmagine} onCambiaVista={onCambiaVista} />
          ))}
        </ul>
      )}
    </div>
  );
}
