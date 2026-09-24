/* ============================================================
   Il visore della mappa di Agar.

   Si trascina per spostarsi e si ingrandisce con la rotella o con i
   pulsanti, fino alla risoluzione vera del disegno (7088 px).

   La risoluzione vera non è un'immagine sola: 7088×7088 fanno 50
   megapixel, e i browser dei telefoni si rifiutano di disegnare
   immagini così grandi, restava un riquadro vuoto. È perciò tagliata
   in tessere: ognuna sta comodamente sotto il limite, e si scarica
   soltanto quella che si sta guardando. Sotto resta sempre la copia
   leggera, così non si vede mai un buco mentre una tessera arriva.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/** Lato della mappa alla sua risoluzione vera. */
export const LATO_PIENO = 7088;
/** Lato della copia leggera, quella che si carica sempre. */
export const LATO_LEGGERO = 2048;
/** La risoluzione vera è tagliata in una griglia GRIGLIA × GRIGLIA. */
const GRIGLIA = 4;

const BASE = `${import.meta.env.BASE_URL}mappe/agar-base.webp`;
const tessera = (r: number, c: number) => `${import.meta.env.BASE_URL}mappe/agar-${r}${c}.webp`;

export interface Segno {
  id: string;
  nome: string;
  x: number;
  y: number;
}

export interface VisoreMappaProps {
  segni: Segno[];
  /** segnalino evidenziato */
  scelto?: string | null;
  onScegli?: (id: string) => void;
  /** vero quando il puntatore pianta segnalini invece di trascinare la mappa */
  punta?: boolean;
  /** un clic sulla mappa in modalità punta: coordinate da 0 a 1 */
  onPunta?: (x: number, y: number) => void;
  onSposta?: (id: string, x: number, y: number) => void;
  onElimina?: (id: string) => void;
  /** comandi della pagina da tenere accanto alle lenti (qui: il puntatore) */
  azioni?: React.ReactNode;
}

export function VisoreMappa({
  segni, scelto, onScegli, punta = false, onPunta, onSposta, onElimina, azioni,
}: VisoreMappaProps) {
  const cornice = useRef<HTMLDivElement>(null);
  const [misura, setMisura] = useState({ w: 0, h: 0 });
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const trascinato = useRef(false);
  /* Acceso per un attimo dopo un pulsante: fa scivolare l'ingrandimento
     invece di farlo scattare. Con la rotella resta spento, altrimenti la
     mappa insegue il gesto con un ritardo fastidioso. */
  const [morbido, setMorbido] = useState(false);
  const scadenza = useRef<number>();

  useEffect(() => {
    const el = cornice.current;
    if (!el) return;
    const leggi = () => setMisura({ w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(leggi);
    ro.observe(el);
    leggi();
    return () => ro.disconnect();
  }, []);

  /* Lato della mappa quando sta tutta dentro la cornice: è lo zoom 1. */
  const lato = Math.max(1, Math.min(misura.w, misura.h));
  /* Oltre questo non si va: sarebbe ingrandire dei pixel che non esistono. */
  const zoomMax = Math.max(1, LATO_PIENO / lato);
  /* Quando la copia leggera verrebbe stirata, entrano le tessere. */
  const serveLaPiena = lato * zoom > LATO_LEGGERO;

  /**
   * Quali tessere toccano quello che si sta guardando.
   *
   * Il foglio è ancorato in alto a sinistra e ingrandito da lì, quindi
   * la tessera (r, c) cade a (pos + passo·c, pos + passo·r). Si tiene un
   * margine di mezza tessera, così trascinando è già arrivata prima di
   * entrare in campo.
   */
  const visibili = useMemo(() => {
    if (!serveLaPiena) return [] as [number, number][];
    const passo = (lato * zoom) / GRIGLIA;
    const margine = passo * 0.5;
    const dentro: [number, number][] = [];
    for (let r = 0; r < GRIGLIA; r++) {
      for (let c = 0; c < GRIGLIA; c++) {
        const x = pos.x + passo * c, y = pos.y + passo * r;
        if (x < misura.w + margine && x + passo > -margine
          && y < misura.h + margine && y + passo > -margine) dentro.push([r, c]);
      }
    }
    return dentro;
  }, [serveLaPiena, lato, zoom, pos.x, pos.y, misura.w, misura.h]);

  /**
   * Tiene la mappa dentro la cornice. Se ci sta comoda la centra — una
   * mappa quadrata in una cornice larga starebbe altrimenti in un angolo.
   */
  const limita = useCallback((p: { x: number; y: number }, z: number) => {
    const dim = lato * z;
    const lungo = (spazio: number, v: number) =>
      dim <= spazio ? (spazio - dim) / 2 : Math.max(spazio - dim, Math.min(0, v));
    return { x: lungo(misura.w, p.x), y: lungo(misura.h, p.y) };
  }, [lato, misura.w, misura.h]);

  /**
   * Quanto ingrandire per un colpo di rotella.
   *
   * Si segue l'ampiezza del gesto invece di scattare di un passo fisso: il
   * trackpad manda tanti piccoli movimenti, il mouse pochi e grossi, e con un
   * passo fisso il primo strisciava e il secondo faceva salti. Il tetto per
   * evento tiene la corsa dolce anche quando arriva una rotellata brusca.
   */
  const passoRotella = (deltaY: number, modo: number) => {
    /* deltaMode 1 = righe, 2 = pagine: si riportano a pixel. */
    const px = deltaY * (modo === 1 ? 16 : modo === 2 ? 100 : 1);
    return Math.min(1.06, Math.max(1 / 1.06, Math.exp(-px * 0.0011)));
  };

  /** Ingrandisce tenendo fermo il punto sotto il cursore. */
  const ingrandisci = useCallback((fattore: number, verso?: { x: number; y: number }) => {
    setZoom((z) => {
      const nuovo = Math.max(1, Math.min(zoomMax, z * fattore));
      const c = cornice.current;
      if (c) {
        const r = c.getBoundingClientRect();
        const px = verso ? verso.x - r.left : misura.w / 2;
        const py = verso ? verso.y - r.top : misura.h / 2;
        setPos((p) => limita({
          x: px - ((px - p.x) / z) * nuovo,
          y: py - ((py - p.y) / z) * nuovo,
        }, nuovo));
      }
      return nuovo;
    });
  }, [zoomMax, misura.w, misura.h, limita]);

  useEffect(() => { setPos((p) => limita(p, zoom)); }, [zoom, limita]);

  /** Ingrandimento da pulsante: stesso salto, ma accompagnato. */
  const ingrandisciMorbido = useCallback((fattore: number) => {
    setMorbido(true);
    window.clearTimeout(scadenza.current);
    scadenza.current = window.setTimeout(() => setMorbido(false), 300);
    ingrandisci(fattore);
  }, [ingrandisci]);

  useEffect(() => () => window.clearTimeout(scadenza.current), []);

  /** Dal punto sullo schermo al punto sulla mappa, da 0 a 1. */
  const nellaMappa = useCallback((cx: number, cy: number) => {
    const r = cornice.current!.getBoundingClientRect();
    const dim = lato * zoom;
    return {
      x: Math.max(0, Math.min(1, (cx - r.left - pos.x) / dim)),
      y: Math.max(0, Math.min(1, (cy - r.top - pos.y) / dim)),
    };
  }, [lato, zoom, pos]);

  function iniziaTrascinamento(e: React.PointerEvent) {
    if (e.button !== 0) return;

    /* Questo segno dice «la pressione in corso ha trascinato», e va azzerato
       a ogni nuova pressione, anche col puntatore acceso, dove non si
       trascina. Restava invece acceso dall'ultimo spostamento della mappa:
       piantaSegnalino lo leggeva, rifiutava il clic, e da quel momento il
       pulsante «Punta un luogo» sembrava morto per sempre. */
    trascinato.current = false;
    if (punta) return;

    const sx = e.clientX, sy = e.clientY;
    const partenza = { ...pos };
    const muovi = (ev: PointerEvent) => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 3) trascinato.current = true;
      setPos(limita({ x: partenza.x + dx, y: partenza.y + dy }, zoom));
    };
    const alza = () => {
      window.removeEventListener('pointermove', muovi);
      window.removeEventListener('pointerup', alza);
    };
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', alza);
  }

  /** Trascina un segnalino invece della mappa. */
  function trascinaSegno(e: React.PointerEvent, id: string) {
    if (e.button !== 0 || !onSposta) return;
    e.stopPropagation();
    let mosso = false;
    const muovi = (ev: PointerEvent) => {
      mosso = true;
      const p = nellaMappa(ev.clientX, ev.clientY);
      onSposta(id, p.x, p.y);
    };
    const alza = () => {
      window.removeEventListener('pointermove', muovi);
      window.removeEventListener('pointerup', alza);
      if (!mosso) onScegli?.(id);
    };
    window.addEventListener('pointermove', muovi);
    window.addEventListener('pointerup', alza);
  }

  /** In modalità punta, un clic qualsiasi pianta uno spillo lì. */
  function piantaSegnalino(e: React.MouseEvent) {
    if (!punta || trascinato.current) return;
    const p = nellaMappa(e.clientX, e.clientY);
    onPunta?.(p.x, p.y);
  }

  const percento = Math.round(zoom * 100);
  const risoluzione = Math.round(lato * zoom);

  return (
    <div className="vm">
      <div className="vm__comandi">
        {/* Quello che la pagina vuole tenere accanto alle lenti: il puntatore. */}
        {azioni}
        <span className="vm__lenti">
          <button onClick={() => ingrandisciMorbido(1 / 1.25)} disabled={zoom <= 1} aria-label="Rimpicciolisci">−</button>
          <span title={`${risoluzione} px sullo schermo · originale ${LATO_PIENO} px`}>{percento}%</span>
          <button onClick={() => ingrandisciMorbido(1.25)} disabled={zoom >= zoomMax - 0.01} aria-label="Ingrandisci">+</button>
        </span>
        <button className="vm__reset" onClick={() => { setMorbido(true); setZoom(1); setPos(limita({ x: 0, y: 0 }, 1)); }}>Tutta la mappa</button>
        {serveLaPiena && (
          <span className="vm__carico" title={`${visibili.length} tessere in vista su ${GRIGLIA * GRIGLIA}`}>
            alta risoluzione
          </span>
        )}
      </div>
      <div
        className="vm__cornice"
        ref={cornice}
        onPointerDown={iniziaTrascinamento}
        onClick={piantaSegnalino}
        onWheel={(e) => { ingrandisci(passoRotella(e.deltaY, e.deltaMode), { x: e.clientX, y: e.clientY }); }}
      >
        <div
          className={`vm__foglio${punta ? ' is-punta' : ''}${morbido ? ' is-morbido' : ''}`}
          style={{ width: lato, height: lato, transform: `translate(${pos.x}px, ${pos.y}px) scale(${zoom})` }}
        >
          {/* La copia leggera sta sempre sotto: se una tessera tarda, al
              suo posto si vede il disegno un po' meno nitido, mai un buco. */}
          <img className="vm__disegno" src={BASE} alt="Mappa di Agar" draggable={false} />

          {visibili.map(([r, c]) => (
            <img
              key={`${r}${c}`}
              className="vm__tessera"
              src={tessera(r, c)}
              alt="" aria-hidden="true" draggable={false} decoding="async"
              style={{
                left: `${(c * 100) / GRIGLIA}%`, top: `${(r * 100) / GRIGLIA}%`,
                width: `${100 / GRIGLIA}%`, height: `${100 / GRIGLIA}%`,
              }}
            />
          ))}

          {/* Lo spillo: testa tonda rossa e ago che scende fino al punto. */}
          {segni.map((s) => (
            <span
              key={s.id}
              className={`vm__segno${scelto === s.id ? ' is-scelto' : ''}`}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, transform: `translate(-50%, -100%) scale(${1 / zoom})` }}
            >
              <button
                className="vm__spillo"
                title={`${s.nome}, premi per aprire la cartella`}
                aria-label={`Apri ${s.nome}`}
                onPointerDown={(e) => trascinaSegno(e, s.id)}
                onClick={(e) => { e.stopPropagation(); }}
              >
                <svg viewBox="0 0 24 34" aria-hidden="true">
                  <line x1="12" y1="12" x2="12" y2="33" className="vm__ago" />
                  <circle cx="12" cy="9" r="8" className="vm__testa" />
                  <circle cx="9.2" cy="6.2" r="2.4" className="vm__luce" />
                </svg>
              </button>
              <span className="vm__etichetta">{s.nome}</span>
              {onElimina && (
                <button
                  className="vm__via"
                  title="Togli il segnalino"
                  aria-label={`Togli ${s.nome}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => { e.stopPropagation(); onElimina(s.id); }}
                >✕</button>
              )}
            </span>
          ))}
        </div>
      </div>

    </div>
  );
}
