/* ============================================================
   Il tavolo visto dal narratore: la regia della partita.
   A sinistra i dadi, al centro la mappa, a destra le pagine di
   consultazione con la coda delle schede da mettere in campo.
   ============================================================ */
import { useState } from 'react';
import { Lanciatore, type EsitoTiro } from '@/components/dice/Lanciatore';
import type { Token } from '@/lib/supabase';
import {
  Mappa, NOME_UNITA, PASSO_SCALA, SCALA_MIN, convertiScala,
  type StrumentoMappa, type Tratto, type ScalaMappa, type UnitaMappa,
} from './Mappa';
import { PannelloNarratore, type PannelloProps } from './PannelloNarratore';
import { useCoda, type VoceCoda } from './coda';
import { datiSegnalino, type FontiImmagine, type StatiVitali } from './segnalini';
import { RegistroTiri } from './RegistroTiri';
import { BarraPannelli, strettoSchermo } from './BarraPannelli';
import { OrdineTurno } from './OrdineTurno';
import { Musica } from './Musica';
import { useMusicaTavolo } from './musica-tavolo';
import type { Tiro, MotivoLocale } from './tiri';
import { NESSUNO } from '@/lib/vuoti';
import { Icona } from '@/components/comune/Icona';

export interface TavoloNarratoreProps {
  partita: string;
  mapUrl: string | null;
  tokens: Token[];
  page: number;
  zoom: number;
  giocatori: PannelloProps['giocatori'];
  fonti: FontiImmagine;
  tiri: Tiro[];
  tiriCondivisi: boolean;
  motivoTiri?: MotivoLocale;
  onTiro: (esito: EsitoTiro) => void;
  onSvuotaTiri: () => void;
  /** specchietto dell'ordine di turno */
  mostraOrdine: boolean;
  onOrdine: (v: boolean) => void;
  onIniziativa: (tokenId: string, valore: number) => void;
  onInCampo: (v: VoceCoda) => void;
  onFuoriCampo: (v: VoceCoda) => void;
  /** vitalità dei segnalini già sul tavolo, per id del segnalino */
  vitaInCampo: Record<string, { vitalita: number; vitalitaMax: number }>;
  onVitaInCampo: (tokenId: string, vitalita: number) => void;
  onSposta: (id: string, x: number, y: number) => void;
  onRimuovi: (id: string) => void;
  /* --- griglia, righello e disegno sulla mappa --- */
  griglia: number;
  grigliaVisibile?: boolean;
  scala: ScalaMappa;
  onScala: (s: ScalaMappa) => void;
  stati: StatiVitali;
  onNumera: (tokenId: string, nome: string) => void;
  tratti: Tratto[];
  strumento: StrumentoMappa;
  onStrumento: (s: StrumentoMappa) => void;
  onDisegna: (t: Tratto) => void;
  onCancella: (ids: string[]) => void;
  /* --- appunti --- */
  onCaricaImmagine: (file: File) => Promise<string>;
  onCambiaVista: () => void;
  erroreAppunti?: string | null;
  /** la lastra degli appunti mostrati, già montata dal tavolo */
  appuntiInVista: React.ReactNode;
}

export function TavoloNarratore({
  partita, mapUrl, tokens, page, zoom, giocatori, fonti,
  tiri, tiriCondivisi, motivoTiri, onTiro, onSvuotaTiri,
  mostraOrdine, onOrdine, onIniziativa,
  onInCampo, onFuoriCampo, vitaInCampo, onVitaInCampo, onSposta, onRimuovi,
  griglia, grigliaVisibile, scala, onScala, stati, onNumera,
  tratti, strumento, onStrumento, onDisegna, onCancella,
  onCaricaImmagine, onCambiaVista, erroreAppunti, appuntiInVista,
}: TavoloNarratoreProps) {
  const [apertoSx, setApertoSx] = useState(!strettoSchermo());
  const [apertoDx, setApertoDx] = useState(true);
  const [musica, setMusica] = useState(false);
  /* Il tavolo tiene viva la musica per tutta la partita: il pannello si
     apre e si chiude, la traccia non se ne accorge. Si spegne uscendo. */
  useMusicaTavolo(partita, true, { padrone: true });

  /* Si aprono e si chiudono liberamente, anche tutti insieme: su schermo
     stretto non si sovrappongono più, si mettono in colonna uno sotto
     l'altro. Prima se ne teneva aperto uno solo perché due fogli sospesi
     sulla mappa si coprivano a vicenda. */
  function apriPannello(lato: 'sx' | 'dx') {
    if (lato === 'sx') setApertoSx((v) => !v);
    else setApertoDx((v) => !v);
  }
  const seleziona = useCoda((s) => s.seleziona);
  const voci = useCoda((s) => s.code[partita] ?? NESSUNO);
  const selezionata = useCoda((s) => s.selezionata);

  // il segnalino evidenziato è quello della voce scelta in coda
  const tokenSelezionato = voci.find((v) => v.id === selezionata)?.tokenId ?? null;

  /** Cliccando un segnalino si apre la sua scheda nella coda a destra. */
  function apriDaSegnalino(t: Token) {
    const { ref } = datiSegnalino(t);
    const voce = voci.find((v) => v.tokenId === t.id) ?? voci.find((v) => v.ref === ref);
    if (voce) seleziona(voce.id);
  }

  return (
    <div className="tv tv--narratore">
      <aside className={`tv-sx${apertoSx ? '' : ' is-chiuso'}`} data-tut="dadi">
        <div className="tv-sx__head">
          <h3 className="tv-tit">Lancio dadi</h3>
          <button className="icon-btn tv-chiudi" title="Nascondi e scoprire la mappa" onClick={() => setApertoSx(false)}>‹</button>
        </div>
        <div className="tv-sx__corpo">
          <Lanciatore onTiro={onTiro} puoNascondere />
          <RegistroTiri tiri={tiri} condiviso={tiriCondivisi} motivo={motivoTiri} onSvuota={onSvuotaTiri} />
        </div>
      </aside>

      <main className="tv-centro" data-tut="campo">
        <Mappa
          mapUrl={mapUrl} tokens={tokens} page={page} zoom={zoom} isGm fonti={fonti}
          selezionato={tokenSelezionato}
          onSeleziona={apriDaSegnalino}
          onSposta={onSposta}
          onRimuovi={onRimuovi}
          griglia={griglia}
          grigliaVisibile={grigliaVisibile}
          scala={scala}
          stati={stati}
          tratti={tratti}
          strumento={strumento}
          onDisegna={onDisegna}
          onCancella={onCancella}
          vuotoLabel={`Carica la mappa della scena ${page}: sarà il tavolo che vedono i giocatori.`}
        />
        {/* matita e gomma: solo il narratore scrive sulla mappa */}
        <div className="tv-matita" role="group" aria-label="Strumenti di disegno" data-tut="strumenti">
          {([
            ['nessuno', '🖐', 'Sposta i segnalini'],
            ['matita', '✏️', 'Scrivi sulla mappa'],
            ['gomma', '🧽', 'Cancella i tratti'],
            ['distanza', '📏', 'Misura le distanze'],
          ] as [StrumentoMappa, string, string][]).map(([id, ico, titolo]) => (
            <button
              key={id}
              className={`tv-matita__btn${strumento === id ? ' is-on' : ''}`}
              title={titolo} aria-pressed={strumento === id}
              onClick={() => onStrumento(id)}
            ><span className="ico">{ico}</span></button>
          ))}
          {tratti.length > 0 && (
            <button className="tv-matita__btn" title="Cancella tutti i tratti della scena"
              onClick={() => onCancella(tratti.map((t) => t.id))}><Icona nome="scopa" /></button>
          )}
          {/* quanto misura una casella, e in che unità: lo decide il narratore */}
          {strumento === 'distanza' && (
            <span className="tv-matita__metri">
              <input
                type="number" min={SCALA_MIN[scala.unita]} step={PASSO_SCALA[scala.unita]}
                value={scala.per}
                aria-label={`Quanti ${NOME_UNITA[scala.unita]} misura una casella`}
                onChange={(e) => onScala({
                  ...scala,
                  per: Math.max(SCALA_MIN[scala.unita], Number(e.target.value) || SCALA_MIN[scala.unita]),
                })}
              />
              <span className="tv-matita__unita">
                {(['m', 'km'] as UnitaMappa[]).map((u) => (
                  <button
                    key={u} type="button"
                    className={scala.unita === u ? 'is-on' : ''}
                    aria-pressed={scala.unita === u}
                    title={`Una casella vale ${NOME_UNITA[u]}`}
                    onClick={() => onScala(convertiScala(scala, u))}
                  >{u}</button>
                ))}
              </span>
              <small>per casella</small>
            </span>
          )}
        </div>
      </main>

      <aside className={`tv-dx${apertoDx ? '' : ' is-chiuso'}`} data-tut="regia">
        <div className="tv-dx__barra">
          <span className="tv-tit">Regia</span>
          <button className="icon-btn tv-chiudi" title="Nascondi e scoprire la mappa" onClick={() => setApertoDx(false)}>›</button>
        </div>
        <PannelloNarratore
          partita={partita} giocatori={giocatori}
          onInCampo={onInCampo} onFuoriCampo={onFuoriCampo}
          vitaInCampo={vitaInCampo} onVitaInCampo={onVitaInCampo}
          onCaricaImmagine={onCaricaImmagine} onCambiaVista={onCambiaVista} erroreAppunti={erroreAppunti}
        />
      </aside>

      {appuntiInVista}

      {musica && (
        <div className="gv-musica">
          <Musica partita={partita} comanda={true} onChiudi={() => setMusica(false)} />
        </div>
      )}

      {mostraOrdine && (
        <div className="gv-ordine" data-tut="ordine">
          <OrdineTurno
            partita={partita}
            tokens={tokens.filter((t) => (t.page ?? 1) === page)}
            fonti={fonti}
            scrivibile
            onCambia={onIniziativa}
            onNumera={onNumera}
            onChiudi={() => onOrdine(false)}
          />
        </div>
      )}

      <BarraPannelli voci={[
        { id: 'sx', etichetta: 'Dadi', aperto: apertoSx, onClick: () => apriPannello('sx') },
        { id: 'dx', etichetta: 'Regia', aperto: apertoDx, onClick: () => apriPannello('dx') },
        { id: 'ordine', etichetta: 'Turno e iniziativa', aperto: mostraOrdine, onClick: () => onOrdine(!mostraOrdine) },
        { id: 'musica', etichetta: 'Musica', aperto: musica, onClick: () => setMusica((v) => !v) },
      ]} />
    </div>
  );
}
