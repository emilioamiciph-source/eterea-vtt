/* ============================================================
   La musica del tavolo: il pannello.

   Qui dentro non c'è nessun lettore: c'è solo il modo di guardarlo e
   di comandarlo. Il suono vive nel motore, fuori dai componenti, così
   aprire e chiudere questa finestrella non interrompe niente — la
   traccia si ferma solo col pulsante Ferma, o uscendo dalla partita.

   Chi comanda è il narratore: sceglie la traccia, la ferma, la mette in
   ciclo, e quella scelta arriva a tutti. I giocatori non scelgono cosa
   suona, ma restano padroni del proprio ascolto: volume, silenzio, e la
   possibilità di non seguire affatto.
   ============================================================ */
import { Icona } from '@/components/comune/Icona';
import { useMusicaTavolo } from './musica-tavolo';

/* I titoli sono quelli dei file, come sono stati consegnati.

   I file invece no: gli mp3 a 160 kbps pesavano undici mega, e undici
   mega di sottofondo li scarica ogni giocatore che apre il tavolo dal
   telefono, prima di sentire una nota. Le stesse tracce in AAC pesano
   quattro mega in tutto, e per una musica d'ambiente che gira in
   sottofondo la differenza non si sente. Gli originali restano da
   parte, se un giorno servissero. */
export const TRACCE: { titolo: string; file: string }[] = [
  { titolo: 'Eterea Theme', file: 'eterea-theme.m4a' },
  { titolo: 'La Quiete', file: 'la-quiete.m4a' },
  { titolo: 'La lunga Marcia', file: 'la-lunga-marcia.m4a' },
  { titolo: 'Invasione', file: 'invasione.m4a' },
  { titolo: 'War prova', file: 'war-prova.m4a' },
];

const titoloDi = (file: string | null) => TRACCE.find((t) => t.file === file)?.titolo ?? null;

const durata = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '--:--';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
};

export interface MusicaProps {
  partita: string;
  /** il narratore sceglie per tutti; il giocatore ascolta */
  comanda: boolean;
  onChiudi: () => void;
}

export function Musica({ partita, comanda, onChiudi }: MusicaProps) {
  const { stato, ascolto, condiviso, annuncia, impostaVolume, impostaSegui, riprova } =
    useMusicaTavolo(partita, comanda);

  const inAscolto = titoloDi(stato.file);

  function metti(file: string) {
    if (!comanda) return;
    if (stato.file === file) {
      annuncia({ ...stato, suona: !stato.suona, posizione: ascolto.posizione, quando: Date.now() });
      return;
    }
    annuncia({ file, suona: true, ciclo: stato.ciclo, posizione: 0, quando: Date.now() });
  }

  const ferma = () => annuncia({ ...stato, file: null, suona: false, posizione: 0, quando: Date.now() });
  const cambiaCiclo = () => annuncia({ ...stato, ciclo: !stato.ciclo, posizione: ascolto.posizione, quando: Date.now() });
  const cerca = (v: number) => annuncia({ ...stato, posizione: v, quando: Date.now() });

  /* ------------------------------------------------------------ giocatore */

  if (!comanda) {
    return (
      <section className="mus" aria-label="Musica del tavolo">
        <header className="mus__testa">
          <h4>Musica</h4>
          <button className="icon-btn" onClick={onChiudi} title="Chiudi">✕</button>
        </header>

        <div className="mus__ora-suona">
          <Icona nome="nota" lato={17} />
          {inAscolto && stato.suona
            ? <span><b>{inAscolto}</b><small>scelta dal narratore</small></span>
            : <span><b>Silenzio</b><small>il narratore non sta suonando nulla</small></span>}
        </div>

        {ascolto.serveGesto && ascolto.segui && inAscolto && stato.suona && (
          <button className="btn btn--primary btn--sm" onClick={riprova}>Attiva l'ascolto</button>
        )}

        <label className="mus__segui">
          <input type="checkbox" checked={ascolto.segui} onChange={(e) => impostaSegui(e.target.checked)} />
          <span>Ascolta la musica del tavolo</span>
        </label>

        <div className="mus__volume">
          <Icona nome={!ascolto.segui || ascolto.volume === 0 ? 'muto' : 'volume'} lato={16} />
          <input
            type="range" min={0} max={1} step={0.02} value={ascolto.volume} disabled={!ascolto.segui}
            onChange={(e) => impostaVolume(Number(e.target.value))}
            aria-label="Volume della musica"
          />
          <span className="mus__percento">{ascolto.segui ? `${Math.round(ascolto.volume * 100)}%` : 'muto'}</span>
        </div>

        <p className="mus__nota">
          La traccia la sceglie il narratore. Il volume è tuo: puoi abbassarlo o
          non ascoltare affatto, senza che cambi nulla per gli altri. Chiudendo
          questa finestrella la musica continua.
        </p>
      </section>
    );
  }

  /* ------------------------------------------------------------ narratore */

  return (
    <section className="mus" aria-label="Musica del tavolo">
      <header className="mus__testa">
        <h4>Musica</h4>
        <button
          className={`mus__ciclo${stato.ciclo ? ' is-on' : ''}`}
          aria-pressed={stato.ciclo}
          onClick={cambiaCiclo}
          title={stato.ciclo ? 'La traccia si ripete: premi per farla finire' : 'La traccia finisce: premi per ripeterla'}
        ><Icona nome="ciclo" lato={15} /> Ciclo</button>
        <button className="icon-btn" onClick={onChiudi} title="Chiudi">✕</button>
      </header>

      <ul className="mus__elenco">
        {TRACCE.map((t) => {
          const attiva = stato.file === t.file;
          return (
            <li key={t.file} className={`mus__traccia${attiva ? ' is-attiva' : ''}`}>
              <button
                className="mus__suona"
                onClick={() => metti(t.file)}
                aria-label={attiva && stato.suona ? `Ferma ${t.titolo}` : `Suona ${t.titolo}`}
              ><Icona nome={attiva && stato.suona ? 'pausa' : 'suona'} lato={16} /></button>
              <span className="mus__titolo">{t.titolo}</span>
              {attiva && <span className="mus__ora">{durata(ascolto.posizione)} / {durata(ascolto.lunghezza)}</span>}
            </li>
          );
        })}
      </ul>

      {stato.file && (
        <div className="mus__barra">
          <input
            className="mus__cursore"
            type="range" min={0}
            max={Number.isFinite(ascolto.lunghezza) && ascolto.lunghezza > 0 ? ascolto.lunghezza : 100}
            value={ascolto.posizione} step={0.5}
            onChange={(e) => cerca(Number(e.target.value))}
            aria-label={`Punto di ascolto di ${inAscolto ?? 'la traccia'}`}
          />
          <button className="btn btn--ghost btn--sm" onClick={ferma}>Ferma</button>
        </div>
      )}

      <div className="mus__volume">
        <Icona nome={ascolto.volume === 0 ? 'muto' : 'volume'} lato={16} />
        <input
          type="range" min={0} max={1} step={0.02} value={ascolto.volume}
          onChange={(e) => impostaVolume(Number(e.target.value))}
          aria-label="Volume della musica"
        />
        <span className="mus__percento">{Math.round(ascolto.volume * 100)}%</span>
      </div>

      {ascolto.serveGesto && (
        <p className="mus__guasto">Il browser non ha lasciato partire il suono: premi di nuovo la traccia.</p>
      )}

      <p className="mus__nota">
        {condiviso
          ? 'Quello che scegli arriva a tutto il tavolo; il volume resta di ciascuno. Chiudendo questa finestrella la musica continua: si ferma con Ferma, o uscendo dalla partita.'
          : 'Fuori da una partita la musica resta su questo dispositivo. Chiudendo questa finestrella continua a suonare.'}
      </p>
    </section>
  );
}
