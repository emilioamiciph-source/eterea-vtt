import { useRef, useState } from 'react';
import { DiceRoller } from '@/components/dice/DiceRoller';
import { CombatTracker } from '@/components/combat/CombatTracker';
import './mappa.css';
import { Icona } from '@/components/comune/Icona';

type Kind = 'pg' | 'png';
interface Token { id: string; kind: Kind; x: number; y: number; n: number }
const uid = () => Math.random().toString(36).slice(2, 8);
const GRID = 48;

/* ---------------- Tavolo della mappa ---------------- */
function MapBoard() {
  const [mapUrl, setMapUrl] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 1600, h: 1000 });
  const [zoom, setZoom] = useState(1);
  const [tokens, setTokens] = useState<Token[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);
  const counters = useRef<{ pg: number; png: number }>({ pg: 0, png: 0 });

  function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { setSize({ w: img.naturalWidth, h: img.naturalHeight }); setMapUrl(url); };
    img.src = url;
    e.target.value = '';
  }

  function addToken(kind: Kind) {
    const st = stageRef.current;
    let cx = 200, cy = 150;
    if (st) { cx = (st.scrollLeft + st.clientWidth / 2) / zoom; cy = (st.scrollTop + st.clientHeight / 2) / zoom; }
    counters.current[kind]++;
    setTokens((t) => [...t, { id: uid(), kind, x: cx - 22, y: cy - 22, n: counters.current[kind] }]);
  }

  function startDrag(e: React.PointerEvent, id: string) {
    e.preventDefault(); e.stopPropagation();
    const t0 = tokens.find((t) => t.id === id);
    if (!t0) return;
    const sx = e.clientX, sy = e.clientY, ox = t0.x, oy = t0.y;
    const move = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / zoom, dy = (ev.clientY - sy) / zoom;
      setTokens((ts) => ts.map((t) => (t.id === id ? { ...t, x: ox + dx, y: oy + dy } : t)));
    };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  }

  const gridPx = GRID * zoom;
  return (
    <div className="board">
      <div className="board__toolbar">
        <label className="btn btn--primary btn--sm upload">Carica mappa JPEG
          <input type="file" accept="image/jpeg,image/jpg,image/png" onChange={onUpload} hidden />
        </label>
        <div className="tok-add">
          <button className="tok-btn tok-btn--pg" onClick={() => addToken('pg')}>+ PG</button>
          <button className="tok-btn tok-btn--png" onClick={() => addToken('png')}>+ PnG</button>
        </div>
        <div className="zoomctl">
          <button onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.1).toFixed(2)))}>−</button>
          <span>{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.1).toFixed(2)))}>+</button>
        </div>
        {tokens.length > 0 && <button className="btn btn--ghost btn--sm" onClick={() => setTokens([])}>Svuota token</button>}
        <span className="board__hint">Trascina i token · doppio click per rimuoverne uno</span>
      </div>

      <div className="board__stage" ref={stageRef}>
        <div className="board__world" style={{ width: size.w * zoom, height: size.h * zoom }}>
          {mapUrl && <img className="board__map" src={mapUrl} style={{ width: size.w * zoom, height: size.h * zoom }} alt="mappa" draggable={false} />}
          <div className="board__grid" style={{ backgroundSize: `${gridPx}px ${gridPx}px` }} />
          {!mapUrl && <div className="board__empty">Carica una mappa <b>JPEG</b>, apparirà sotto la griglia, pronta per i token.</div>}
          {tokens.map((t) => (
            <button
              key={t.id}
              className={`token token--${t.kind}`}
              style={{ left: t.x * zoom, top: t.y * zoom }}
              onPointerDown={(e) => startDrag(e, t.id)}
              onDoubleClick={() => setTokens((ts) => ts.filter((x) => x.id !== t.id))}
              title={`${t.kind === 'pg' ? 'PG' : 'PnG'} ${t.n}, trascina · doppio click per rimuovere`}
            >{t.n}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Icona occhio ---------------- */
function EyeIcon({ off = false }: { off?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <line x1="3" y1="3" x2="21" y2="21" />}
    </svg>
  );
}

/* ---------------- Vista Mappa ---------------- */
export function Mappa() {
  const [open, setOpen] = useState(true);
  const [tool, setTool] = useState<'dadi' | 'combattimento'>('dadi');

  return (
    <div className="mappa">
      <div className="map-main"><MapBoard /></div>

      {open ? (
        <aside className="map-panel">
          <div className="map-panel__head">
            <select value={tool} onChange={(e) => setTool(e.target.value as 'dadi' | 'combattimento')}>
              <option value="dadi">Lancio dadi</option>
              <option value="combattimento">Combattimento</option>
            </select>
            <button className="eye-btn" title="Nascondi pannello" onClick={() => setOpen(false)}><EyeIcon off /><Icona nome="occhio-chiuso" /></button>
          </div>
          <div className="map-panel__body">
            {tool === 'dadi' ? <DiceRoller /> : <CombatTracker />}
          </div>
        </aside>
      ) : (
        <button className="eye-fab" title="Mostra pannello strumenti" onClick={() => setOpen(true)}><EyeIcon /></button>
      )}
    </div>
  );
}
