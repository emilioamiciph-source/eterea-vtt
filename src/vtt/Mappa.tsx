/* ============================================================
   Il tavolo: mappa, griglia, tratti a matita, righello e segnalini.

   Il segnalino sta dentro una casella e basta: quando il narratore
   cambia la grandezza della griglia, i segnalini la seguono. Chi è
   sul campo mostra vitalità ed energia aggiornate in tempo reale.
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Token } from '@/lib/supabase';
import {
  datiSegnalino, immagineSegnalino, statoSegnalino,
  type FontiImmagine, type StatiVitali,
} from './segnalini';
import fondoPredefinito from '@/assets/mappe/tavolo-predefinito.webp';

export const WORLD = { w: 1200, h: 800 };
/** Lato della casella, in unità del mondo: il narratore lo può cambiare. */
export const GRIGLIA_PREDEFINITA = 50;
export const GRIGLIA_MIN = 20;
export const GRIGLIA_MAX = 160;
/* ------------------------------------------------------------ la scala

   Una casella non vale sempre la stessa cosa. Sulla mappa di uno
   scontro vale un metro e mezzo, il passo di un uomo; sulla mappa di
   una regione vale chilometri, e scriverli in metri vorrebbe dire
   contare zeri. Quindi si sceglie l'unità, e il righello parla in
   quella — cambiando da solo ordine di grandezza quando il numero
   diventa scomodo: mille metri si leggono meglio come un chilometro. */

export type UnitaMappa = 'm' | 'km';

export interface ScalaMappa {
  /** quanto vale una casella, nell'unità scelta */
  per: number;
  unita: UnitaMappa;
}

export const SCALA_PREDEFINITA: ScalaMappa = { per: 1.5, unita: 'm' };

/** Di quanto sale e scende il numero a ogni scatto, per ciascuna unità. */
export const PASSO_SCALA: Record<UnitaMappa, number> = { m: 0.5, km: 0.5 };
/** Il minimo sensato: sotto si entra nei centimetri, che non servono a nessuno. */
export const SCALA_MIN: Record<UnitaMappa, number> = { m: 0.1, km: 0.01 };

export const NOME_UNITA: Record<UnitaMappa, string> = { m: 'metri', km: 'chilometri' };

/**
 * Passare da un'unità all'altra.
 *
 * Si converte, non si riparte da capo: chi ha messo cinquecento metri
 * per casella e passa ai chilometri intende mezzo chilometro. Ma un
 * metro e mezzo in chilometri farebbe 0,0015, un numero che non serve
 * a nessuno: sotto il minimo si riparte dal valore d'uso di quell'unità.
 */
export function convertiScala(scala: ScalaMappa, u: UnitaMappa): ScalaMappa {
  if (u === scala.unita) return scala;
  const convertito = u === 'km' ? scala.per / 1000 : scala.per * 1000;
  if (convertito >= SCALA_MIN[u]) return { per: Number(convertito.toFixed(3)), unita: u };
  return { per: u === 'km' ? 1 : SCALA_PREDEFINITA.per, unita: u };
}

const arrotonda = (v: number, cifre: number) =>
  v.toFixed(cifre).replace(/\.0+$/, '').replace('.', ',');

/**
 * La distanza da scrivere sul righello.
 *
 * Non si stampa il numero grezzo: trecento metri con un decimale sono
 * una precisione che nessuno usa, e millecinquecento metri si capiscono
 * meglio come un chilometro e mezzo. Sotto ai cento metri, dove si
 * gioca davvero, il mezzo metro conta ancora e resta.
 */
export function distanzaScritta(caselle: number, scala: ScalaMappa): string {
  const quanto = caselle * scala.per;

  if (scala.unita === 'km') {
    if (quanto < 1) return `${Math.round(quanto * 1000)} m`;
    return `${arrotonda(quanto, quanto < 10 ? 2 : 1)} km`;
  }

  if (quanto >= 1000) return `${arrotonda(quanto / 1000, 2)} km`;
  if (quanto >= 100) return `${Math.round(quanto)} m`;
  return `${arrotonda(quanto, 1)} m`;
}

/** Che cosa fa il puntatore sulla mappa. */
export type StrumentoMappa = 'nessuno' | 'matita' | 'gomma' | 'distanza';

/** Un segno tracciato a mano sulla mappa, in coordinate del mondo. */
export interface Tratto {
  id: string;
  page: number;
  colore: string;
  spessore: number;
  /** punti appiattiti: x1, y1, x2, y2, … */
  punti: number[];
}

export interface MappaProps {
  mapUrl: string | null;
  tokens: Token[];
  page: number;
  zoom: number;
  isGm: boolean;
  /** segnalino selezionato (evidenziato) */
  selezionato?: string | null;
  onSeleziona?: (t: Token) => void;
  onSposta?: (id: string, x: number, y: number) => void;
  onRimuovi?: (id: string) => void;
  /** quando il narratore non ha ancora caricato nulla */
  vuotoLabel?: string;
  /** da dove prendere le immagini dei segnalini (profili dei giocatori) */
  fonti?: FontiImmagine;
  /** vitalità ed energia lette dalle schede, per user_id */
  stati?: StatiVitali;
  /** lato della casella in unità del mondo */
  griglia?: number;
  /** la griglia si vede? I segnalini restano incasellati comunque */
  grigliaVisibile?: boolean;
  /** quanto misura una casella, e in che unità */
  scala?: ScalaMappa;
  /** i segni tracciati sulla mappa (tutte le scene: qui si filtra) */
  tratti?: Tratto[];
  /** strumento in mano al narratore */
  strumento?: StrumentoMappa;
  onDisegna?: (t: Tratto) => void;
  onCancella?: (ids: string[]) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

/** Tre stati di salute, per dare un colore al numero della vitalità. */
const livelloVita = (q: number) => (q <= 0 ? 'fine' : q <= 0.34 ? 'male' : q <= 0.66 ? 'medio' : 'bene');

/* ------------------------------------------------------------ segnalino */

/**
 * Segnalino: sta esattamente in una casella. Porta la miniatura della
 * scheda, il nome e — se la scheda li dichiara — le barre di vitalità
 * ed energia, che seguono i valori mentre cambiano.
 */
function Segnalino({
  t, lato, sinistra, alto, selezionato, isGm, fonti, stati, onPointerDown, onSeleziona, onRimuovi,
}: {
  t: Token; lato: number; sinistra: number; alto: number;
  selezionato: boolean; isGm: boolean; fonti: FontiImmagine; stati: StatiVitali;
  onPointerDown: (e: React.PointerEvent) => void;
  onSeleziona?: () => void;
  onRimuovi?: () => void;
}) {
  const { nome } = datiSegnalino(t);
  const img = immagineSegnalino(t, fonti);
  const iniziale = nome.trim().charAt(0).toUpperCase() || (t.kind === 'pg' ? 'P' : 'N');
  const s = statoSegnalino(t, stati);
  const quota = (v: number, max: number) => (max > 0 ? Math.max(0, Math.min(1, v / max)) : 0);

  return (
    <div
      className={`token token--${t.kind}${selezionato ? ' is-sel' : ''}${img ? ' token--foto' : ''}`}
      style={{ left: sinistra, top: alto, width: lato, height: lato }}
      onPointerDown={onPointerDown}
      onClick={() => onSeleziona?.()}
      title={`${nome}${s ? `, Vitalità ${s.vitalita}/${s.vitalitaMax}` : ''}`}
      role="button"
      tabIndex={0}
    >
      <div className="token__disco">
        {img
          ? <span className="token__ritratto"><img
              className="token__img" src={img} alt={nome} draggable={false}
              /* I ritratti dei personaggi sono figure intere in verticale:
                 dentro un disco piccolo si vedrebbe soprattutto il busto.
                 Il taglio parte dall'alto, dove sta la testa, e più la
                 figura è alta e stretta più ci si avvicina — una 440×1053
                 va ingrandita il doppio, una appena verticale quasi niente. */
              onLoad={(e) => {
                const i = e.currentTarget;
                if (!i.naturalWidth || !i.naturalHeight) return;
                const rapporto = i.naturalHeight / i.naturalWidth;
                if (rapporto <= 1.15) return;          // quadrata o orizzontale: va bene così
                const avvicina = 1 + Math.min(1.1, (rapporto - 1) * 0.75);
                i.style.transform = `scale(${avvicina.toFixed(2)})`;
              }}
            /></span>
          : <span className="token__ini">{iniziale}</span>}

        {/* Il valore della vitalità, quello che si legge a colpo d'occhio:
            è lo stesso della scheda e cambia insieme a lei. */}
        {s && (
          <span
            className={`token__vita is-${livelloVita(quota(s.vitalita, s.vitalitaMax))}`}
            title={`Vitalità ${s.vitalita} su ${s.vitalitaMax}`}
          >
            <b>{s.vitalita}</b><i>/{s.vitalitaMax}</i>
          </span>
        )}

        {/* Vitalità ed energia, lette dalla scheda: due anelli sul bordo. */}
        {s && (
          <span className="token__vitali" aria-hidden="true">
            <span className="token__barra token__barra--vita">
              <span style={{ width: `${quota(s.vitalita, s.vitalitaMax) * 100}%` }} />
            </span>
            {s.energiaMax > 0 && (
              <span className="token__barra token__barra--energia">
                <span style={{ width: `${quota(s.energia, s.energiaMax) * 100}%` }} />
              </span>
            )}
          </span>
        )}

        {isGm && onRimuovi && (
          <button
            type="button"
            className="token__via"
            aria-label={`Togli ${nome} dal campo`}
            title="Togli dal campo"
            onPointerDown={(e) => { e.stopPropagation(); }}
            onClick={(e) => { e.stopPropagation(); onRimuovi(); }}
          >✕</button>
        )}
      </div>

      <span className="token__nome">
        {nome}
        {s && s.energiaMax > 0 ? <small>{s.energia}/{s.energiaMax} PE</small> : null}
      </span>
    </div>
  );
}

/* ---------------------------------------------------------------- utili */

/** Da punti appiattiti alla riga di una polilinea SVG. */
const perSvg = (p: number[]) => {
  const coppie: string[] = [];
  for (let i = 0; i < p.length; i += 2) coppie.push(`${p[i]},${p[i + 1]}`);
  return coppie.join(' ');
};

/** Quanto dista un punto dal tratto: serve alla gomma. */
function vicino(t: Tratto, x: number, y: number, raggio: number): boolean {
  for (let i = 0; i < t.punti.length; i += 2) {
    const dx = t.punti[i] - x, dy = t.punti[i + 1] - y;
    if (dx * dx + dy * dy <= raggio * raggio) return true;
  }
  return false;
}

export function Mappa({
  mapUrl, tokens, page, zoom, isGm, selezionato, onSeleziona, onSposta, onRimuovi, vuotoLabel,
  fonti = {}, stati = {},
  griglia = GRIGLIA_PREDEFINITA, grigliaVisibile = true, scala = SCALA_PREDEFINITA,
  tratti = [], strumento = 'nessuno', onDisegna, onCancella,
}: MappaProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [locali, setLocali] = useState<Record<string, { x: number; y: number }>>({});
  const [inCorso, setInCorso] = useState<number[] | null>(null);
  /** la misurazione del righello, in coordinate del mondo */
  const [misura, setMisura] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const leggi = () => {
      const cs = getComputedStyle(el);
      const px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      const py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
      setStage({ w: Math.max(0, el.clientWidth - px), h: Math.max(0, el.clientHeight - py) });
    };
    const ro = new ResizeObserver(leggi);
    ro.observe(el);
    leggi();
    return () => ro.disconnect();
  }, []);

  /* Far entrare tutto il mondo nello spazio disponibile va bene su uno
     schermo largo. Su un telefono verticale no: 1200 unità in 390 pixel
     darebbero caselle da sedici pixel, su cui non si può né leggere né
     trascinare. Lì si tiene la casella a una misura usabile e ci si
     sposta scorrendo, che è quello che si fa con una mappa vera. */
  const CASELLA_USABILE = 34;
  const entra = stage.w && stage.h ? Math.min(stage.w / WORLD.w, stage.h / WORLD.h) : 0.5;
  const stretto = stage.w > 0 && stage.w < 620;
  const base = stretto ? Math.max(entra, CASELLA_USABILE / griglia) : entra;
  const scale = base * zoom;
  /** Lato della casella sullo schermo: è anche il lato del segnalino. */
  const casella = griglia * scale;

  /** Dal punto sullo schermo al punto nel mondo della mappa. */
  const nelMondo = useCallback((e: { clientX: number; clientY: number }) => {
    const r = worldRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(WORLD.w, (e.clientX - r.left) / scale)),
      y: Math.max(0, Math.min(WORLD.h, (e.clientY - r.top) / scale)),
    };
  }, [scale]);

  /** Il segnalino si posa al centro di una casella, mai a cavallo. */
  const inCasella = useCallback((x: number, y: number) => ({
    x: Math.max(0, Math.min(WORLD.w - griglia, Math.round(x / griglia) * griglia)),
    y: Math.max(0, Math.min(WORLD.h - griglia, Math.round(y / griglia) * griglia)),
  }), [griglia]);

  const iniziaTrascinamento = useCallback((e: React.PointerEvent, t: Token) => {
    if (!onSposta) return;
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sy = e.clientY, ox = t.x, oy = t.y;
    let ultimo = { x: ox, y: oy };
    const muovi = (ev: PointerEvent) => {
      ultimo = inCasella(ox + (ev.clientX - sx) / scale, oy + (ev.clientY - sy) / scale);
      setLocali((l) => ({ ...l, [t.id]: ultimo }));
    };
    const alza = () => {
      window.removeEventListener('pointermove', muovi);
      window.removeEventListener('pointerup', alza);
      onSposta(t.id, Math.round(ultimo.x), Math.round(ultimo.y));
    };
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', alza);
  }, [onSposta, scale, inCasella]);

  /** Matita, gomma e righello: si lavora sul mondo, non sui pixel. */
  const iniziaGesto = useCallback((e: React.PointerEvent) => {
    if (strumento === 'nessuno') return;
    e.preventDefault();
    const partenza = nelMondo(e);

    if (strumento === 'distanza') {
      setMisura({ x1: partenza.x, y1: partenza.y, x2: partenza.x, y2: partenza.y });
      const muovi = (ev: PointerEvent) => {
        const p = nelMondo(ev);
        setMisura((m) => (m ? { ...m, x2: p.x, y2: p.y } : m));
      };
      const alza = () => {
        window.removeEventListener('pointermove', muovi);
        window.removeEventListener('pointerup', alza);
      };
      window.addEventListener('pointermove', muovi);
      window.addEventListener('pointerup', alza);
      return;
    }

    if (strumento === 'gomma') {
      const colpiti = new Set<string>();
      const passa = (p: { x: number; y: number }) => {
        tratti.filter((t) => t.page === page).forEach((t) => {
          if (vicino(t, p.x, p.y, 14)) colpiti.add(t.id);
        });
      };
      passa(partenza);
      const muovi = (ev: PointerEvent) => passa(nelMondo(ev));
      const alza = () => {
        window.removeEventListener('pointermove', muovi);
        window.removeEventListener('pointerup', alza);
        if (colpiti.size) onCancella?.([...colpiti]);
      };
      window.addEventListener('pointermove', muovi);
      window.addEventListener('pointerup', alza);
      return;
    }

    let punti = [Math.round(partenza.x), Math.round(partenza.y)];
    setInCorso(punti);
    const muovi = (ev: PointerEvent) => {
      const p = nelMondo(ev);
      const ux = Math.round(p.x), uy = Math.round(p.y);
      const lx = punti[punti.length - 2], ly = punti[punti.length - 1];
      if (Math.abs(ux - lx) + Math.abs(uy - ly) < 3) return;
      punti = [...punti, ux, uy];
      setInCorso(punti);
    };
    const alza = () => {
      window.removeEventListener('pointermove', muovi);
      window.removeEventListener('pointerup', alza);
      setInCorso(null);
      if (punti.length >= 4) onDisegna?.({ id: uid(), page, colore: '#ff3b5c', spessore: 4, punti });
    };
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', alza);
  }, [strumento, nelMondo, tratti, page, onDisegna, onCancella]);

  const suPagina = tokens.filter((t) => (t.page ?? 1) === page);
  const trattiPagina = tratti.filter((t) => t.page === page);
  const attivo = strumento !== 'nessuno';

  /* Quanto misura il tratto del righello: in caselle, e nell'unità scelta. */
  const lettura = misura && (() => {
    const dx = misura.x2 - misura.x1, dy = misura.y2 - misura.y1;
    const caselle = Math.hypot(dx, dy) / griglia;
    return { caselle, scritta: distanzaScritta(caselle, scala) };
  })();

  return (
    <div className="gv-stage" ref={stageRef}>
      {/* lo sfondo del tavolo copre tutto lo schermo: la griglia ci sta sopra */}
      <img className="gv-fondo" src={fondoPredefinito} alt="" draggable={false} />
      <div
        className={`gv-world${attivo ? ` is-${strumento}` : ''}`}
        ref={worldRef}
        style={{ width: WORLD.w * scale, height: WORLD.h * scale }}
        onPointerDown={attivo ? iniziaGesto : undefined}
      >
        {mapUrl && <img className="gv-map" src={mapUrl} alt={`mappa scena ${page}`} draggable={false} />}
        {/* Nascosta resta comunque la misura su cui i segnalini si allineano. */}
        {grigliaVisibile && <div className="gv-grid" style={{ backgroundSize: `${casella}px ${casella}px` }} />}
        {!mapUrl && <div className="gv-empty">{vuotoLabel}</div>}

        {(trattiPagina.length > 0 || inCorso || misura) && (
          <svg className="gv-tratti" viewBox={`0 0 ${WORLD.w} ${WORLD.h}`} preserveAspectRatio="none" aria-hidden="true">
            {trattiPagina.map((t) => (
              <polyline key={t.id} points={perSvg(t.punti)} stroke={t.colore} strokeWidth={t.spessore}
                fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            ))}
            {inCorso && (
              <polyline points={perSvg(inCorso)} stroke="#ff3b5c" strokeWidth={4}
                fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            )}
            {misura && (
              <>
                <line x1={misura.x1} y1={misura.y1} x2={misura.x2} y2={misura.y2}
                  stroke="#ffd34d" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
                <circle cx={misura.x1} cy={misura.y1} r={4} fill="#ffd34d" vectorEffect="non-scaling-stroke" />
                <circle cx={misura.x2} cy={misura.y2} r={4} fill="#ffd34d" vectorEffect="non-scaling-stroke" />
              </>
            )}
          </svg>
        )}

        {/* l'etichetta del righello sta fuori dall'SVG: così non si deforma */}
        {misura && lettura && (
          <span
            className="gv-righello"
            style={{ left: ((misura.x1 + misura.x2) / 2) * scale, top: ((misura.y1 + misura.y2) / 2) * scale }}
          >
            {lettura.caselle.toFixed(1)} caselle · {lettura.scritta}
          </span>
        )}

        {suPagina.map((t) => {
          const pos = locali[t.id] ?? t;
          return (
            <Segnalino
              key={t.id}
              t={t}
              lato={casella}
              sinistra={pos.x * scale}
              alto={pos.y * scale}
              selezionato={selezionato === t.id}
              isGm={isGm}
              fonti={fonti}
              stati={stati}
              onPointerDown={(e) => iniziaTrascinamento(e, { ...t, x: pos.x, y: pos.y })}
              onSeleziona={() => onSeleziona?.(t)}
              onRimuovi={() => onRimuovi?.(t.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
