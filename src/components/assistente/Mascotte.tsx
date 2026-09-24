/* ============================================================
   La mascotte dell'assistente.

   Disegnata in vettoriale invece che caricata come immagine: pesa
   nulla, resta nitida a ogni misura e soprattutto si accende e si
   muove — le palpebre sbattono, l'antenna pulsa, la mano saluta
   quando l'assistente ha qualcosa da dire.

   Se un giorno vorrai il ritratto originale al posto del disegno,
   basta mettere il file in «src/assets/brand/assistente.png» e
   sostituire qui il corpo del componente con un <img>: tutto il
   resto dell'assistente non cambia di una riga.
   ============================================================ */

export interface MascotteProps {
  /** lato in pixel */
  lato?: number;
  /** saluta con la mano: si usa quando l'assistente chiama l'attenzione */
  saluta?: boolean;
  className?: string;
}

export function Mascotte({ lato = 44, saluta = false, className }: MascotteProps) {
  return (
    <svg
      className={`mascotte${saluta ? ' is-saluta' : ''}${className ? ` ${className}` : ''}`}
      width={lato} height={lato} viewBox="0 0 64 64"
      role="img" aria-label="L'assistente di Eterea"
    >
      <defs>
        <linearGradient id="ms-scocca" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#CDBCF5" />
          <stop offset="0.55" stopColor="#B49BE8" />
          <stop offset="1" stopColor="#8E74C8" />
        </linearGradient>
        <linearGradient id="ms-visiera" x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#2A1F47" />
          <stop offset="1" stopColor="#15102A" />
        </linearGradient>
        <radialGradient id="ms-luce" cx="0.32" cy="0.22" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* antenna: l'asta e la sfera che pulsa */}
      <path d="M17 18 L12.5 9.5" stroke="#A88FDD" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle className="mascotte__bulbo" cx="11.6" cy="8" r="3.4" fill="#C3AEF0" />

      {/* dischi laterali, le "orecchie" */}
      <ellipse cx="9.5" cy="33" rx="6" ry="7.4" fill="#9A80D2" />
      <ellipse cx="9.5" cy="33" rx="2.6" ry="3.6" fill="#7B62B0" />
      <ellipse cx="54.5" cy="33" rx="6" ry="7.4" fill="#9A80D2" />
      <ellipse cx="54.5" cy="33" rx="2.6" ry="3.6" fill="#7B62B0" />

      {/* la mano alzata, fuori dalla sagoma del casco perché si legga */}
      <g className="mascotte__mano">
        {/* le dita */}
        <path d="M53.5 45.5 L53.5 39.5M57 45 L57.5 38.5M60.3 46 L61.3 40.5"
          stroke="#C3AEF0" strokeWidth="3" strokeLinecap="round" />
        {/* il palmo */}
        <path d="M51.5 45 q5-2 10.5 0.5 l-0.8 5.2 q-0.8 5-5.8 4.6 q-4.4-0.4-5-4.8z"
          fill="#B49BE8" stroke="#8E74C8" strokeWidth="0.9" strokeLinejoin="round" />
        {/* il pollice */}
        <path d="M51.6 47.5 q-3-0.8-3.4 1.6 q-0.3 2.3 2.6 2.8"
          fill="#B49BE8" stroke="#8E74C8" strokeWidth="0.9" strokeLinejoin="round" />
      </g>

      {/* casco */}
      <path d="M32 6 C18 6 8.5 15.5 8.5 29.5 L8.5 41 C8.5 50 17 55.5 32 55.5 C47 55.5 55.5 50 55.5 41 L55.5 29.5 C55.5 15.5 46 6 32 6 Z"
        fill="url(#ms-scocca)" />
      <path d="M32 6 C18 6 8.5 15.5 8.5 29.5 L8.5 41 C8.5 50 17 55.5 32 55.5 C47 55.5 55.5 50 55.5 41 L55.5 29.5 C55.5 15.5 46 6 32 6 Z"
        fill="url(#ms-luce)" />

      {/* visiera */}
      <rect x="14" y="17" width="36" height="27" rx="10.5" fill="url(#ms-visiera)" />
      <rect x="15.4" y="18.4" width="33.2" height="24.2" rx="9.4" fill="none" stroke="#6E58A0" strokeWidth="0.8" opacity="0.5" />

      {/* la spia verticale in alto, come nel ritratto */}
      <rect className="mascotte__spia" x="30.4" y="19.5" width="3.2" height="8.5" rx="1.6" fill="#7CE7E0" />

      {/* gli occhi: due archi che si chiudono quando sbatte le palpebre */}
      <g className="mascotte__occhi" stroke="#7CE7E0" strokeWidth="3.4" strokeLinecap="round" fill="none">
        <path d="M20.5 35 q3.6-5 7.2 0" />
        <path d="M36.3 35 q3.6-5 7.2 0" />
      </g>
    </svg>
  );
}
