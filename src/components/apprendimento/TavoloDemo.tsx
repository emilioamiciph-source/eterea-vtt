/* ============================================================
   TAVOLO DA GIOCO · la prova, dentro Apprendimento

   Il tavolo vero, con tutti i suoi comandi, ma senza partita: quello
   che succede qui resta su questo dispositivo. Si apre a tutto
   schermo, perché il tavolo è fatto per occupare lo schermo intero,
   e da lì si torna indietro con un pulsante.
   ============================================================ */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { GameView } from '@/vtt/GameView';
import { TutorialTavolo, type RuoloTavolo } from './TutorialTavolo';
import './tavolo-demo.css';

/** Ricorda se la visita guidata è già stata fatta almeno una volta. */
const CHIAVE_VISTO = 'eterea-tutorial-tavolo-visto';

const COSE: [string, string][] = [
  ['Mappa e scene', 'Carica la mappa di ogni scena e decidi quali restano celate ai giocatori.'],
  ['Segnalini', 'Porta in campo personaggi, creature e PnG: occupano una casella e mostrano vitalità ed energia.'],
  ['Dadi', 'Dadi del logo e d6, con bonus, nome della prova e tiri che puoi nascondere.'],
  ['Turno e iniziativa', 'Iniziativa, turni giocati e numeri per riconoscere le creature sulla mappa.'],
  ['Matita e righello', 'Scrivi sulla mappa e misura le distanze coi metri che decidi tu.'],
  ['Appunti e messaggi', 'Tieni i tuoi appunti, mostrane uno al tavolo, scrivi in privato a un giocatore.'],
];

export function TavoloDemo() {
  const [aperto, setAperto] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [ruolo, setRuolo] = useState<RuoloTavolo>(
    () => (localStorage.getItem('eterea-demo-ruolo') as RuoloTavolo) || 'gm',
  );

  function apri(conTutorial: boolean) {
    setRuolo((localStorage.getItem('eterea-demo-ruolo') as RuoloTavolo) || 'gm');
    setAperto(true);
    setTutorial(conTutorial);
    if (conTutorial) localStorage.setItem(CHIAVE_VISTO, '1');
  }

  /* Il tavolo copre tutto: la pagina sotto non deve scorrere. */
  useEffect(() => {
    if (!aperto) return;
    const prima = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prima; };
  }, [aperto]);

  if (aperto) {
    /* Appeso al <body>, non qui dentro.
       Apprendimento usa «container-type» per misurare i suoi titoli sulla
       colonna invece che sulla finestra, e questo (è il contenimento del
       layout) rende quel riquadro il riferimento di tutto ciò che è
       «fixed» al suo interno: il tavolo si ritrovava grande quanto la
       sezione, e il faro del tutorial puntava spostato, su spazi vuoti.
       Uscendo dall'albero il tavolo torna a misurarsi sulla finestra. */
    return createPortal(
      <div className="tdemo-pieno">
        <GameView uscita={{ etichetta: 'Apprendimento', onEsci: () => { setAperto(false); setTutorial(false); } }} />

        {/* il tutorial si riapre quando serve, senza uscire dal tavolo */}
        {!tutorial && (
          <button
            className="tdemo-riapri"
            onClick={() => { setRuolo((localStorage.getItem('eterea-demo-ruolo') as RuoloTavolo) || 'gm'); setTutorial(true); }}
          >Tutorial</button>
        )}

        {tutorial && (
          <TutorialTavolo
            ruolo={ruolo}
            onChiudi={() => { setTutorial(false); localStorage.setItem(CHIAVE_VISTO, '1'); }}
          />
        )}
      </div>,
      document.body,
    );
  }

  const giaVisto = localStorage.getItem(CHIAVE_VISTO) === '1';

  return (
    <div className="tdemo">
      <div className="panel tdemo__invito">
        <h3>Il tavolo, senza conseguenze</h3>
        <p className="tdemo__testo">
          È il tavolo da gioco vero, con tutti i suoi comandi, ma senza partita: nessun
          giocatore lo vede e niente finisce nelle tue partite. Puoi provare ogni cosa,
          da entrambe le parti, narratore e giocatore, e ricominciare quando vuoi.
        </p>

        <div className="tdemo__azioni">
          <button className="btn btn--primary" onClick={() => apri(true)}>
            {giaVisto ? 'Rifai il tutorial' : 'Comincia il tutorial'}
          </button>
          <button className="btn btn--ghost" onClick={() => apri(false)}>
            Apri il tavolo e basta
          </button>
        </div>

        <p className="tdemo__nota">
          Il tutorial accende una parte per volta e la spiega, ma non blocca niente:
          mentre leggi puoi già provare quello che racconta.
        </p>
      </div>

      <ul className="tdemo__cose">
        {COSE.map(([titolo, testo]) => (
          <li className="tdemo__cosa" key={titolo}>
            <div>
              <b>{titolo}</b>
              <span>{testo}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
