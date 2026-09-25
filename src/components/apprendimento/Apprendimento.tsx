/* ============================================================
   APPRENDIMENTO · la palestra, fuori dalla partita

   Raccoglie gli strumenti con cui si impara il gioco senza che
   nulla finisca sul tavolo: il combattimento passo per passo e il
   tiratore di dadi. Le sezioni stanno dietro un indirizzo proprio
   (/apprendimento/dadi), così un collegamento salvato torna dove
   deve. Altre parti si aggiungono qui sotto, all'elenco SEZIONI.
   ============================================================ */
import { useNavigate, useParams, Navigate } from 'react-router-dom';
import { CombatTracker } from '@/components/combat/CombatTracker';
import { DiceRoller } from '@/components/dice/DiceRoller';
import { TavoloDemo } from './TavoloDemo';
import './apprendimento.css';
import sfondoNebulosa from '@/assets/art/sfondo-nebulosa.webp';

type IdSezione = 'combattimento' | 'dadi' | 'tavolo';

const SEZIONI: { id: IdSezione; label: string; sub: string }[] = [
  {
    id: 'combattimento',
    label: 'Combattimento',
    sub: 'Setup, Sorpresa, Iniziativa, Round e Prove: il combattimento passo per passo, senza conseguenze al tavolo.',
  },
  {
    id: 'dadi',
    label: 'Dadi',
    sub: 'Il tiratore: componi la prova, lancia i dadi del logo e leggi il grado di successo.',
  },
  {
    id: 'tavolo',
    label: 'Tavolo da gioco',
    sub: 'Il tavolo di prova: tutti i comandi della partita, senza partita. Con una visita guidata che li spiega uno per uno.',
  },
];

const esiste = (s?: string): s is IdSezione => SEZIONI.some((x) => x.id === s);

export function Apprendimento() {
  const { sezione } = useParams<{ sezione: string }>();
  const nav = useNavigate();

  /* Indirizzo sconosciuto o assente: si entra dalla prima sezione. */
  if (!esiste(sezione)) return <Navigate to="/apprendimento/combattimento" replace />;

  const corrente = SEZIONI.find((s) => s.id === sezione)!;

  return (
    <section className="appr sezione-atmosfera sezione-atmosfera--tenue" data-mode="mondo" style={{ ['--atmosfera' as string]: `url(${sfondoNebulosa})` }}>
      <header className="appr__head">
        <h2>Apprendimento</h2>
        <p className="appr__sub">{corrente.sub}</p>
      </header>

      <nav className="appr__tabs" aria-label="Sezioni dell'apprendimento">
        {SEZIONI.map((s) => (
          <button
            key={s.id}
            className={`appr__tab${s.id === sezione ? ' is-active' : ''}`}
            aria-current={s.id === sezione ? 'page' : undefined}
            onClick={() => nav(`/apprendimento/${s.id}`)}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {/* Ogni sezione porta già il suo contenuto: qui si toglie solo la
          sua intestazione, che ripeterebbe quella qui sopra. */}
      <div className="appr__corpo">
        {sezione === 'combattimento' && <CombatTracker senzaTesta />}
        {sezione === 'dadi' && <DiceRoller senzaTesta />}
        {sezione === 'tavolo' && <TavoloDemo />}
      </div>
    </section>
  );
}
