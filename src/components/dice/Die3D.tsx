import { useEffect, useRef, useState } from 'react';
import type { LogoFace } from '@/lib/dice';
import './dice.css';   // il dado porta con sé il proprio aspetto, ovunque compaia

/* Orientamenti che portano una faccia verso la camera.
   Facce-logo del cubo: front, right, top. Facce-vuote: back, left, bottom. */
const LOGO_ORIENT = [
  { x: 0, y: 0 },    // front
  { x: 0, y: -90 },  // right
  { x: -90, y: 0 },  // top
];
const BLANK_ORIENT = [
  { x: 0, y: 180 },  // back
  { x: 0, y: 90 },   // left
  { x: 90, y: 0 },   // bottom
];

/** Trova il minimo valore >= base la cui rotazione (mod 360) coincide col target: garantisce rotazione in avanti. */
function alignUp(base: number, targetMod: number): number {
  const t = ((targetMod % 360) + 360) % 360;
  let v = base - (((base % 360) + 360) % 360) + t;
  while (v < base + 1) v += 360;
  return v;
}

interface Die3DProps {
  face: LogoFace | null;
  /** cambia a ogni lancio per innescare la nuova rotazione */
  spinId: number;
  /** ritardo a cascata in ms */
  delay?: number;
}

export function Die3D({ face, spinId, delay = 0 }: Die3DProps) {
  const rot = useRef({ x: -18, y: 22 });
  const [transform, setTransform] = useState('rotateX(-18deg) rotateY(22deg)');
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    if (spinId === 0 || !face) return;
    const orient = (face.isLogo ? LOGO_ORIENT : BLANK_ORIENT)[Math.floor(Math.random() * 3)];
    const spins = 3 + Math.floor(Math.random() * 3);
    const nx = alignUp(rot.current.x + spins * 360, orient.x);
    const ny = alignUp(rot.current.y + spins * 360, orient.y);
    rot.current = { x: nx, y: ny };
    setRolling(true);
    setTransform(`rotateX(${nx}deg) rotateY(${ny}deg)`);
    const t = setTimeout(() => setRolling(false), 1250 + delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  const settled = face && !rolling;
  const cls = [
    'die',
    rolling ? 'die--rolling' : '',
    settled ? (face!.isLogo ? 'die--is-logo' : 'die--is-blank') : '',
  ].join(' ');

  return (
    <div className="die-scene">
      <div className={cls} style={{ transform, transitionDelay: `${delay}ms` }}>
        <span className="die-face die-face--front  face-logo"><i className="sigillo" /></span>
        <span className="die-face die-face--right  face-logo"><i className="sigillo" /></span>
        <span className="die-face die-face--top    face-logo"><i className="sigillo" /></span>
        <span className="die-face die-face--back   face-blank" />
        <span className="die-face die-face--left   face-blank" />
        <span className="die-face die-face--bottom face-blank" />
      </div>
    </div>
  );
}
