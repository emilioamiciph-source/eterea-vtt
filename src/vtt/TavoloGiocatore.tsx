/* ============================================================
   Il tavolo visto dal giocatore.
   A sinistra i dadi, al centro la mappa del narratore, a destra la
   propria scheda. In alto a destra l'accesso al compendio.
   ============================================================ */
import { useEffect, useState } from 'react';
import { Lanciatore, type EsitoTiro } from '@/components/dice/Lanciatore';
import { Compendium } from '@/components/compendium/Compendium';
import { SchedaCompilabile } from '@/components/scheda/SchedaCompilabile';
import { useScheda } from '@/store/scheda';
import { SenzaScheda } from './SenzaScheda';
import { leggiScheda } from '@/data/scheda-lettura';
import { Mappa, type Tratto } from './Mappa';
import type { Token } from '@/lib/supabase';
import type { FontiImmagine, StatiVitali } from './segnalini';
import { RegistroTiri } from './RegistroTiri';
import { BarraPannelli, strettoSchermo } from './BarraPannelli';
import { OrdineTurno } from './OrdineTurno';
import { Musica } from './Musica';
import { useMusicaTavolo } from './musica-tavolo';
import type { Tiro, MotivoLocale } from './tiri';

export interface TavoloGiocatoreProps {
  partita: string;
  mapUrl: string | null;
  tokens: Token[];
  page: number;
  zoom: number;
  onSposta: (id: string, x: number, y: number) => void;
  fonti?: FontiImmagine;
  tiri: Tiro[];
  tiriCondivisi: boolean;
  motivoTiri?: MotivoLocale;
  onTiro: (esito: EsitoTiro) => void;
  /** lato della casella, deciso dal narratore */
  griglia?: number;
  grigliaVisibile?: boolean;
  /** i segni tracciati dal narratore */
  tratti?: Tratto[];
  /** vitalità ed energia lette dalle schede */
  stati?: StatiVitali;
  /** la lastra degli appunti mostrati */
  appuntiInVista?: React.ReactNode;
  /** la casella dei messaggi privati */
  messaggiPrivati?: React.ReactNode;
}

export function TavoloGiocatore({
  partita, mapUrl, tokens, page, zoom, onSposta, fonti, tiri, tiriCondivisi, motivoTiri, onTiro,
  griglia, grigliaVisibile, tratti, stati, appuntiInVista, messaggiPrivati,
}: TavoloGiocatoreProps) {
  const apri = useScheda((s) => s.apri);
  const attivaId = useScheda((s) => s.attive[partita]);
  const scheda = useScheda((s) => (attivaId ? s.schede[attivaId] : undefined));
  const valori = scheda?.valori;
  const [compendio, setCompendio] = useState(false);
  /* La scheda a tutto schermo: nella colonna di destra una facciata A4
     starebbe in 400px, illeggibile. */
  const [schedaGrande, setSchedaGrande] = useState(false);
  const [apertoSx, setApertoSx] = useState(!strettoSchermo());
  const [apertoDx, setApertoDx] = useState(true);
  const [mostraOrdine, setMostraOrdine] = useState(false);
  const [musica, setMusica] = useState(false);
  /* Il tavolo tiene viva la musica per tutta la partita: il pannello si
     apre e si chiude, la traccia non se ne accorge. Si spegne uscendo. */
  useMusicaTavolo(partita, false, { padrone: true });

  /* Si aprono e si chiudono liberamente, anche tutti insieme: su schermo
     stretto non si sovrappongono più, si mettono in colonna uno sotto
     l'altro. Prima se ne teneva aperto uno solo perché due fogli sospesi
     sulla mappa si coprivano a vicenda. */
  function apriPannello(lato: 'sx' | 'dx') {
    if (lato === 'sx') setApertoSx((v) => !v);
    else setApertoDx((v) => !v);
  }

  // al tavolo si compila la scheda che hai messo in uso in questa partita
  useEffect(() => { if (attivaId) apri(attivaId); }, [attivaId, apri]);

  const letta = valori ? leggiScheda(valori) : null;

  return (
    <>
      <div className="tv tv--giocatore">
        <aside className={`tv-sx${apertoSx ? '' : ' is-chiuso'}`}>
          <div className="tv-sx__head">
            <h3 className="tv-tit">Lancio dadi</h3>
            <button className="icon-btn tv-chiudi" title="Nascondi e scoprire la mappa" onClick={() => setApertoSx(false)}>‹</button>
          </div>
          <div className="tv-sx__corpo">
            <Lanciatore onTiro={onTiro} />
            <RegistroTiri tiri={tiri} condiviso={tiriCondivisi} motivo={motivoTiri} />
          </div>
        </aside>

        <main className="tv-centro" data-tut="campo">
          <Mappa
            mapUrl={mapUrl} tokens={tokens} page={page} zoom={zoom} isGm={false}
            fonti={fonti} onSposta={onSposta}
            griglia={griglia} grigliaVisibile={grigliaVisibile} tratti={tratti} stati={stati}
            vuotoLabel="Il narratore non ha ancora aperto una mappa per questa scena."
          />
          {letta && (
            <div className="tv-riepilogo">
              <span className="tv-riepilogo__nome">{letta.nome || 'Il tuo personaggio'}</span>
              <span className="tv-pill">Vitalità <b>{letta.vitalita}/{letta.vitalitaMax}</b></span>
              <span className="tv-pill">Energia <b>{letta.energia}/{letta.energiaMax}</b></span>
              <span className="tv-pill">Iniziativa <b>+{letta.iniziativa}</b></span>
              <span className="tv-pill">Armatura <b>{letta.armatura}</b></span>
            </div>
          )}
        </main>

        <aside className={`tv-dx${apertoDx ? '' : ' is-chiuso'}`}>
          <div className="tv-dx__head">
            <h3 className="tv-tit">La tua scheda</h3>
            {attivaId && (
              <button className="icon-btn" title="Apri la scheda a tutto schermo" onClick={() => setSchedaGrande(true)}>⤢</button>
            )}
            <button className="btn btn--ghost btn--sm" onClick={() => setCompendio(true)}>Compendio</button>
            <button className="icon-btn tv-chiudi" title="Nascondi e scoprire la mappa" onClick={() => setApertoDx(false)}>›</button>
          </div>
          <div className="tv-dx__corpo">
            {attivaId
              ? <SchedaCompilabile compatta onIngrandisci={() => setSchedaGrande(true)} />
              : <SenzaScheda partita={partita} />}
          </div>
        </aside>

        {appuntiInVista}
        {messaggiPrivati}

        {musica && (
          <div className="gv-musica">
            <Musica partita={partita} comanda={false} onChiudi={() => setMusica(false)} />
          </div>
        )}

        {mostraOrdine && (
          <div className="gv-ordine">
            <OrdineTurno
              partita={partita}
              tokens={tokens.filter((t) => (t.page ?? 1) === page)}
              fonti={fonti}
              onChiudi={() => setMostraOrdine(false)}
            />
          </div>
        )}

        <BarraPannelli voci={[
          { id: 'sx', etichetta: 'Dadi', aperto: apertoSx, onClick: () => apriPannello('sx') },
          { id: 'dx', etichetta: 'Scheda', aperto: apertoDx, onClick: () => apriPannello('dx') },
          { id: 'ordine', etichetta: 'Turno e iniziativa', aperto: mostraOrdine, onClick: () => setMostraOrdine((v) => !v) },
          { id: 'musica', etichetta: 'Musica', aperto: musica, onClick: () => setMusica((v) => !v) },
        ]} />
      </div>

      {schedaGrande && (
        <div className="tv-modale" role="dialog" aria-label="La tua scheda">
          <div className="tv-modale__barra">
            <h3>La tua scheda</h3>
            <button className="btn btn--ghost btn--sm" onClick={() => setSchedaGrande(false)}>Chiudi ✕</button>
          </div>
          <div className="tv-modale__corpo"><SchedaCompilabile /></div>
        </div>
      )}

      {compendio && (
        <div className="tv-modale" role="dialog" aria-label="Compendio">
          <div className="tv-modale__barra">
            <h3>Compendio</h3>
            <button className="btn btn--ghost btn--sm" onClick={() => setCompendio(false)}>Chiudi ✕</button>
          </div>
          {/* al giocatore il compendio arriva senza i profili dei PnG */}
          <div className="tv-modale__corpo"><Compendium ruolo="player" /></div>
        </div>
      )}
    </>
  );
}
