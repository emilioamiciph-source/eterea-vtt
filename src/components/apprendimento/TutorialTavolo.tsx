/* ============================================================
   TUTORIAL DEL TAVOLO · la visita guidata

   Accompagna passo per passo dentro il tavolo di prova: a ogni
   tappa accende la parte di cui si parla e la spiega. Non blocca
   niente, il tavolo sotto resta vivo, e mentre si legge si può
   provare quello che la tappa racconta.

   Le tappe si agganciano al tavolo con «data-tut»: se una parte non
   è in vista (un pannello chiuso, un ruolo diverso) la tappa lo dice
   invece di indicare il vuoto.
   ============================================================ */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './tutorial.css';

export type RuoloTavolo = 'gm' | 'player';

export interface TappaTutorial {
  id: string;
  titolo: string;
  testo: string;
  /** il valore di data-tut della parte da accendere */
  bersaglio?: string;
  /** la tappa vale solo per questo ruolo */
  soloRuolo?: RuoloTavolo;
  /** che cosa fare per vederla, quando il bersaglio non è in vista */
  seNascosto?: string;
}

export const TAPPE: TappaTutorial[] = [
  {
    id: 'benvenuto',
    titolo: 'Questo è un tavolo di prova',
    testo: 'Tutto quello che fai qui resta su questo dispositivo: nessun giocatore lo vede, niente finisce nelle tue partite. Muovi, tira, disegna, sbaglia pure, non c\'è nulla da rompere.',
  },
  {
    id: 'ruolo',
    titolo: 'Narratore o giocatore',
    testo: 'Da qui passi da una parte all\'altra del tavolo. È il modo più rapido per vedere che cosa arriva davvero ai giocatori e che cosa resta soltanto a te: comandi, scene celate e tiri nascosti cambiano con il ruolo.',
    bersaglio: 'ruolo',
  },
  {
    id: 'partecipanti',
    titolo: 'Chi è al tavolo',
    testo: 'Le icone in alto sono i partecipanti. Il pallino acceso dice che quella persona ha una scheda in uso. Da narratore ci clicchi sopra e si apre il suo profilo con la sua scheda vera, in sola lettura, aggiornata mentre lui scrive.',
    bersaglio: 'partecipanti',
  },
  {
    id: 'scene',
    titolo: 'Le scene',
    testo: 'Il tavolo ha tre scene. La prima è sempre in chiaro; sulle altre l\'occhio le cela o le mostra ai giocatori. Una scena celata resta tua: chi la sta guardando viene riportato alla prima appena la chiudi.',
    bersaglio: 'scene',
  },
  {
    id: 'mappa',
    titolo: 'La mappa della scena',
    testo: 'Carica l\'immagine della scena: diventa il tavolo che vedono tutti. Ogni scena ha la sua. Qui nella prova la mappa resta nel tuo browser e non viene caricata da nessuna parte.',
    bersaglio: 'mappa',
    soloRuolo: 'gm',
  },
  {
    id: 'griglia',
    titolo: 'La grandezza delle caselle',
    testo: 'La griglia si adatta al disegno della mappa. I segnalini seguono: ognuno occupa esattamente una casella, qualunque misura tu scelga, e si allinea da solo quando lo lasci.',
    bersaglio: 'griglia',
    soloRuolo: 'gm',
  },
  {
    id: 'regia',
    titolo: 'La Regia',
    testo: 'Il pannello di destra è tuo soltanto. Coda delle schede da mettere in campo, creature e PnG con i profili del manuale, i giocatori, gli appunti e le armi. Da qui il tavolo prende vita.',
    bersaglio: 'regia',
    soloRuolo: 'gm',
    seNascosto: 'Apri «Regia» nella barretta in basso.',
  },
  {
    id: 'campo',
    titolo: 'I segnalini sulla mappa',
    testo: 'Trascina un segnalino: si aggancia alla casella quando lo lasci. Sul bordo del disco vedi vitalità ed energia aggiornate dalla scheda, e il tasto per toglierlo dal campo. Cliccandolo si apre la sua scheda nella Regia.',
    bersaglio: 'campo',
  },
  {
    id: 'strumenti',
    titolo: 'Matita, gomma e righello',
    testo: 'Disegna sulla mappa per segnare una porta, una trappola, una via di fuga. La gomma toglie i tratti. Il righello misura le distanze, e quanti metri vale una casella lo decidi tu. Sono strumenti del narratore: i giocatori vedono i tratti ma non possono scrivere.',
    bersaglio: 'strumenti',
    soloRuolo: 'gm',
  },
  {
    id: 'dadi',
    titolo: 'Il lancio dei dadi',
    testo: 'Dadi del logo e normali d6, con il bonus da sommare e il nome della prova da scrivere prima di tirare. Ogni tiro rotola davanti a tutto il tavolo, con il suono. Da narratore puoi nascondere il risultato: quello che celi non esce dal tuo schermo.',
    bersaglio: 'dadi',
    seNascosto: 'Apri «Dadi» nella barretta in basso.',
  },
  {
    id: 'ordine',
    titolo: 'Turno e iniziativa',
    testo: 'Scrivi l\'iniziativa di ciascuno e l\'elenco si dispone dal più alto al più basso. Accanto a ogni nome il contatore dei turni già giocati, e il numero che distingue sulla mappa una creatura fra tante uguali.',
    bersaglio: 'ordine',
    seNascosto: 'Apri «Turno e iniziativa» nella barretta in basso.',
  },
  {
    id: 'appunti',
    titolo: 'Gli appunti e i messaggi privati',
    testo: 'Nella Regia gli Appunti restano tuoi: testo e immagini che nessuno vede, finché non premi l\'occhio, allora quel foglio, e solo quello, compare sul tavolo di tutti. Dal profilo di un giocatore gli scrivi invece un messaggio che legge lui soltanto.',
    bersaglio: 'regia',
    soloRuolo: 'gm',
    seNascosto: 'Apri «Regia» nella barretta in basso.',
  },
  {
    id: 'barra',
    titolo: 'La barretta dei pannelli',
    testo: 'Apre e chiude dadi, regia e ordine di turno. Su telefono tiene aperto un pannello per volta, così la mappa resta sempre leggibile.',
    bersaglio: 'barra',
  },
  {
    id: 'fine',
    titolo: 'Il tavolo è tuo',
    testo: 'Hai visto tutto. Resta pure a provare quanto vuoi: il tutorial si riapre dal pulsante in alto quando ti serve. Quando vuoi giocare sul serio, apri una partita da «Partite».',
  },
];

export interface TutorialTavoloProps {
  ruolo: RuoloTavolo;
  onChiudi: () => void;
}

/**
 * Il rettangolo della parte da accendere, o null se non è in vista.
 *
 * «In vista» va preso alla lettera: i pannelli chiusi restano nel documento,
 * solo trasparenti e spinti fuori dallo schermo. Accenderli sarebbe un anello
 * puntato sul nulla, perciò si contano come assenti.
 */
function riquadroDi(bersaglio?: string): DOMRect | null {
  if (!bersaglio) return null;
  const el = document.querySelector<HTMLElement>(`[data-tut="${bersaglio}"]`);
  if (!el) return null;

  const st = getComputedStyle(el);
  if (st.visibility === 'hidden' || st.display === 'none') return null;
  if (Number(st.opacity) < 0.15) return null;          // pannello che sta scomparendo

  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return null;
  if (r.right < 4 || r.left > window.innerWidth - 4) return null;
  if (r.bottom < 4 || r.top > window.innerHeight - 4) return null;

  /* Accendere quasi tutto lo schermo non accende niente: se il bersaglio
     occupa la maggior parte della finestra, la mappa su un telefono, la
     Regia a pannello aperto, l'anello si tace e parla solo la scheda. */
  const area = (r.width * r.height) / (window.innerWidth * window.innerHeight);
  if (area > 0.5) return null;
  return r;
}

const BORDO = 16;   // quanto la scheda sta lontana dai bordi della finestra
const STACCO = 14;  // quanto sta lontana dalla parte accesa

/**
 * Dove mettere la scheda della tappa: nel primo lato della parte accesa
 * dove ci sta davvero — misurata, non stimata — così non la copre e non
 * esce dalla finestra. Se attorno non ci sta da nessuna parte (bersagli
 * grandi, schermi piccoli) va nell'angolo opposto al suo centro.
 */
function collocazione(riq: DOMRect | null, larga: number, alta: number): React.CSSProperties {
  const vw = window.innerWidth, vh = window.innerHeight;
  /* Qualunque lato si scelga, la scheda resta dentro la finestra. */
  const x = (v: number) => Math.round(Math.max(BORDO, Math.min(vw - larga - BORDO, v)));
  const y = (v: number) => Math.round(Math.max(BORDO, Math.min(vh - alta - BORDO, v)));

  if (!riq) return { left: x((vw - larga) / 2), top: y(vh - alta - BORDO) };

  const centro = riq.left + riq.width / 2;
  const serveY = alta + STACCO + BORDO;
  const serveX = larga + STACCO + BORDO;

  if (vh - riq.bottom >= serveY) return { left: x(centro - larga / 2), top: y(riq.bottom + STACCO) };
  if (riq.top >= serveY) return { left: x(centro - larga / 2), top: y(riq.top - alta - STACCO) };
  if (vw - riq.right >= serveX) return { left: x(riq.right + STACCO), top: y(riq.top) };
  if (riq.left >= serveX) return { left: x(riq.left - larga - STACCO), top: y(riq.top) };

  const inBasso = riq.top + riq.height / 2 < vh / 2;
  const aDestra = centro < vw / 2;
  return {
    left: x(aDestra ? vw - larga - BORDO : BORDO),
    top: y(inBasso ? vh - alta - BORDO : BORDO),
  };
}

export function TutorialTavolo({ ruolo, onChiudi }: TutorialTavoloProps) {
  /* Le tappe di un ruolo che non stai vestendo non hanno senso: si saltano. */
  const tappe = TAPPE.filter((t) => !t.soloRuolo || t.soloRuolo === ruolo);
  const [i, setI] = useState(0);
  const [riq, setRiq] = useState<DOMRect | null>(null);
  /* La scheda è alta quanto il testo della tappa: per collocarla senza
     coprire niente va misurata, non indovinata. */
  const scheda = useRef<HTMLDivElement>(null);
  const [grandezza, setGrandezza] = useState({ larga: 460, alta: 240 });

  const tappa = tappe[Math.min(i, tappe.length - 1)];

  /* Il tavolo sotto continua a muoversi: pannelli che si aprono, finestre
     ridimensionate. Il riquadro acceso va perciò rimisurato di continuo. */
  const misura = useCallback(() => setRiq(riquadroDi(tappa?.bersaglio)), [tappa?.bersaglio]);
  useEffect(() => {
    misura();
    const t = window.setInterval(misura, 300);
    window.addEventListener('resize', misura);
    return () => { window.clearInterval(t); window.removeEventListener('resize', misura); };
  }, [misura]);

  /* Cambiando ruolo l'elenco si accorcia: meglio tornare a una tappa che esiste. */
  useEffect(() => { setI((n) => Math.min(n, tappe.length - 1)); }, [tappe.length]);

  /* Misura vera della scheda, prima che il browser dipinga: si aggiorna solo
     quando cambia sul serio, altrimenti misura e posizione si rincorrerebbero. */
  useLayoutEffect(() => {
    const el = scheda.current;
    if (!el) return;
    const larga = el.offsetWidth, alta = el.offsetHeight;
    setGrandezza((g) => (Math.abs(g.larga - larga) > 2 || Math.abs(g.alta - alta) > 2 ? { larga, alta } : g));
  });

  useEffect(() => {
    const tasti = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChiudi();
      if (e.key === 'ArrowRight') setI((n) => Math.min(n + 1, tappe.length - 1));
      if (e.key === 'ArrowLeft') setI((n) => Math.max(n - 1, 0));
    };
    window.addEventListener('keydown', tasti);
    return () => window.removeEventListener('keydown', tasti);
  }, [onChiudi, tappe.length]);

  if (!tappa) return null;

  const ultima = i === tappe.length - 1;

  /* Anche il tutorial vive appeso al <body>: il faro si posiziona con le
     coordinate della finestra, e basta un antenato che «contenga» il layout
     perché quelle coordinate finiscano altrove. */
  return createPortal(
    <div className="tut" role="dialog" aria-label="Tutorial del tavolo">
      {riq && (
        <div
          className="tut__faro"
          style={{
            left: Math.max(4, riq.left - 6), top: Math.max(4, riq.top - 6),
            width: riq.width + 12, height: riq.height + 12,
          }}
        />
      )}

      <div className="tut__scheda" ref={scheda} style={collocazione(riq, grandezza.larga, grandezza.alta)}>
        <div className="tut__conta">
          <span>{i + 1} di {tappe.length}</span>
          <span className="tut__barra"><i style={{ width: `${((i + 1) / tappe.length) * 100}%` }} /></span>
          <button className="tut__via" onClick={onChiudi} title="Chiudi il tutorial">✕</button>
        </div>

        <h3>{tappa.titolo}</h3>
        <p>{tappa.testo}</p>

        {tappa.bersaglio && !riq && tappa.seNascosto && (
          <p className="tut__manca">{tappa.seNascosto}</p>
        )}

        <div className="tut__piede">
          <button className="btn btn--ghost btn--sm" disabled={i === 0} onClick={() => setI(i - 1)}>Indietro</button>
          {ultima ? (
            <button className="btn btn--primary btn--sm" onClick={onChiudi}>Ho finito</button>
          ) : (
            <button className="btn btn--primary btn--sm" onClick={() => setI(i + 1)}>Avanti</button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
