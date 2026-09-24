import { useEffect, useRef, useState } from 'react';
import './dice.css';   // il dado porta con sé il proprio aspetto, ovunque compaia

/* Orientamenti che portano la faccia col valore verso la camera. */
const FACE_ORIENT: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },     // front
  6: { x: 0, y: 180 },   // back
  3: { x: 0, y: -90 },   // right
  4: { x: 0, y: 90 },    // left
  5: { x: -90, y: 0 },   // top
  2: { x: 90, y: 0 },    // bottom
};

/** Celle 1–9 (griglia 3×3) accese per ogni valore. */
const PIPS: Record<number, number[]> = {
  1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9],
};

function alignUp(base: number, targetMod: number): number {
  const t = ((targetMod % 360) + 360) % 360;
  let v = base - (((base % 360) + 360) % 360) + t;
  while (v < base + 1) v += 360;
  return v;
}

function Face({ value, cls }: { value: number; cls: string }) {
  return (
    <span className={`ndie-face ${cls}`}>
      <span className="pips">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={`pip ${PIPS[value].includes(i + 1) ? 'pip--on' : ''}`} />
        ))}
      </span>
    </span>
  );
}

interface Props { value: number | null; spinId: number; delay?: number; size?: number }

export function NumberDie3D({ value, spinId, delay = 0, size = 64 }: Props) {
  const rot = useRef({ x: -20, y: 22 });
  const [transform, setTransform] = useState('rotateX(-20deg) rotateY(22deg)');
  const [rotola, setRotola] = useState(false);

  useEffect(() => {
    if (spinId === 0 || !value) return;
    const orient = FACE_ORIENT[value] ?? FACE_ORIENT[1];
    const spins = 3 + Math.floor(Math.random() * 3);
    const nx = alignUp(rot.current.x + spins * 360, orient.x);
    const ny = alignUp(rot.current.y + spins * 360, orient.y);
    rot.current = { x: nx, y: ny };
    setRotola(true);
    setTransform(`rotateX(${nx}deg) rotateY(${ny}deg)`);
    // come per i dadi-logo, il dado «si posa» alla fine del giro
    const t = setTimeout(() => setRotola(false), 1250 + delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinId]);

  const posato = value != null && spinId > 0 && !rotola;
  const half = size / 2;
  return (
    <div className="ndie-scene" style={{ width: size, height: size }}>
      <div
        className={`ndie${posato ? ' ndie--posato' : ''}`}
        style={{ width: size, height: size, transform, transitionDelay: `${delay}ms` }}
      >
        <Face value={1} cls="f1" />
        <Face value={6} cls="f6" />
        <Face value={3} cls="f3" />
        <Face value={4} cls="f4" />
        <Face value={5} cls="f5" />
        <Face value={2} cls="f2" />
        <style>{`
          .ndie .f1{transform:translateZ(${half}px)}
          .ndie .f6{transform:rotateY(180deg) translateZ(${half}px)}
          .ndie .f3{transform:rotateY(90deg) translateZ(${half}px)}
          .ndie .f4{transform:rotateY(-90deg) translateZ(${half}px)}
          .ndie .f5{transform:rotateX(90deg) translateZ(${half}px)}
          .ndie .f2{transform:rotateX(-90deg) translateZ(${half}px)}
        `}</style>
      </div>
    </div>
  );
}
