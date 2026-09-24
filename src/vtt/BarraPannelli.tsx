/* ============================================================
   La barretta che apre e chiude i due pannelli del tavolo.
   Sta sempre in vista: da telefono è l'unico modo per passare
   da una sezione all'altra senza coprire la mappa.
   ============================================================ */
export interface VocePannello {
  id: string;
  etichetta: string;
  aperto: boolean;
  onClick: () => void;
}

export function BarraPannelli({ voci }: { voci: VocePannello[] }) {
  return (
    <nav className="tv-pannelli" aria-label="Sezioni del tavolo" data-tut="barra">
      {voci.map((v) => (
        <button
          key={v.id}
          className={`tv-pannelli__voce${v.aperto ? ' is-on' : ''}`}
          onClick={v.onClick}
          aria-pressed={v.aperto}
        >{v.etichetta}</button>
      ))}
    </nav>
  );
}

/** Su schermo stretto si tiene aperto un pannello solo. */
export const strettoSchermo = () => window.innerWidth <= 900;
