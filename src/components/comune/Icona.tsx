/* ============================================================
   Le icone dei comandi.

   Al posto delle emoji, che ogni sistema disegna a modo suo e che
   portano un colore non nostro, una manciata di segni tracciati a
   mano: un tratto solo, del colore del testo che li circonda.

   Restano piccoli e neutri apposta: un comando non deve gridare,
   deve farsi riconoscere. Le uniche emoji rimaste in tutta la
   piattaforma sono quelle degli strumenti della griglia, sul tavolo,
   dove servono a distinguere matita, gomma e righello a colpo d'occhio.
   ============================================================ */

export type NomeIcona =
  | 'cestino' | 'matita' | 'copia' | 'occhio' | 'occhio-chiuso'
  | 'cartella' | 'scopa' | 'chiudi' | 'espandi' | 'stampa' | 'immagine'
  | 'suona' | 'pausa' | 'ciclo' | 'nota' | 'volume' | 'muto';

/* Ogni segno è disegnato su una griglia di 24, con il tratto al centro:
   così restano allineati fra loro anche a misure diverse. */
const SEGNI: Record<NomeIcona, React.ReactNode> = {
  cestino: <><path d="M4 7h16" /><path d="M10 4h4" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></>,
  matita: <><path d="M4 20h4l10-10-4-4L4 16v4z" /><path d="M14 6l4 4" /></>,
  copia: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M15 5H6a2 2 0 0 0-2 2v9" /></>,
  occhio: <><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z" /><circle cx="12" cy="12" r="3" /></>,
  'occhio-chiuso': <><path d="M4 5l16 14" /><path d="M9.5 7A9.7 9.7 0 0 1 12 6.7c6 0 10 5.3 10 5.3a18 18 0 0 1-3.3 3.5" /><path d="M6.3 8.4A17.4 17.4 0 0 0 2 12s4 5.3 10 5.3c1 0 1.9-.1 2.8-.4" /></>,
  cartella: <><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" /><path d="M12 11v5M9.5 13.5h5" /></>,
  scopa: <><path d="M14 3l7 7" /><path d="M9.5 12.5l2-2 3 3-2 2z" /><path d="M11 16l-5 5H3v-3l5-5" /></>,
  chiudi: <><path d="M6 6l12 12M18 6L6 18" /></>,
  espandi: <><path d="M4 10V4h6" /><path d="M20 14v6h-6" /><path d="M4 4l7 7M20 20l-7-7" /></>,
  stampa: <><path d="M7 9V3h10v6" /><path d="M5 9h14a2 2 0 0 1 2 2v6h-4" /><path d="M3 17V11a2 2 0 0 1 2-2" /><rect x="7" y="14" width="10" height="7" /></>,
  immagine: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M4 18l5-5 4 4 3-3 4 4" /></>,
  suona: <><path d="M8 5.5v13l11-6.5z" strokeLinejoin="round" /></>,
  pausa: <><path d="M9 5v14M15 5v14" /></>,
  /* il ciclo: la freccia che rientra su se stessa */
  ciclo: <><path d="M4 9.5A5.5 5.5 0 0 1 9.5 4H17" /><path d="M14 1.5 17.5 4 14 6.5" /><path d="M20 14.5A5.5 5.5 0 0 1 14.5 20H7" /><path d="M10 17.5 6.5 20 10 22.5" /></>,
  nota: <><path d="M9 18V6l10-2v12" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></>,
  volume: <><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" strokeLinejoin="round" /><path d="M15.5 9.5a4 4 0 0 1 0 5" /><path d="M18 7a7.5 7.5 0 0 1 0 10" /></>,
  muto: <><path d="M4 9.5h3.5L12 5.5v13L7.5 14.5H4z" strokeLinejoin="round" /><path d="M16 10l5 4M21 10l-5 4" /></>,
};

export interface IconaProps {
  nome: NomeIcona;
  /** lato in pixel: di norma lo eredita dal testo */
  lato?: number;
  className?: string;
}

export function Icona({ nome, lato = 17, className }: IconaProps) {
  return (
    <svg
      className={`icona${className ? ` ${className}` : ''}`}
      width={lato} height={lato} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false"
    >{SEGNI[nome]}</svg>
  );
}
