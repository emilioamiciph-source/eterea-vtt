/* ============================================================
   ETEREA CONNECTION · la porta d'ingresso al portale.

   A sinistra il marchio, il payoff e il modulo di iscrizione;
   dietro, il mondo. Prima c'era un mockup dei dispositivi: mostrava
   l'applicazione a chi non l'ha ancora vista, cioè la cosa meno
   interessante che si potesse mettere lì. Ora c'è Agar, e non come
   immagine dentro una colonna ma come fondo della pagina — perché
   l'illustrazione è composta col vuoto a sinistra e i personaggi a
   destra, che è esattamente la forma di questa schermata.
   ============================================================ */
import { useRef, useState } from 'react';
import { useAuth } from './AuthProvider';
import simbolo from '@/assets/brand/simbolo-piccolo.webp';
import logoBarra from '@/assets/brand/logo-barra.webp';
import logoGrande from '@/assets/brand/logo-grande.webp';
import { HERO_DASHBOARD } from '@/data/art';
import './auth.css';

type Modo = 'registrazione' | 'accesso' | 'recupero';

const TITOLO: Record<Modo, string> = {
  registrazione: 'Crea il tuo accesso',
  accesso: 'Bentornato ad Agar',
  recupero: 'Recupera la password',
};

const AZIONE: Record<Modo, string> = {
  registrazione: 'Crea account',
  accesso: 'Entra',
  recupero: 'Invia la mail di recupero',
};

export function AuthScreen() {
  const { signIn, signUp, resetPassword } = useAuth();
  const [modo, setModo] = useState<Modo>('registrazione');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [inCorso, setInCorso] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [esito, setEsito] = useState<string | null>(null);
  const modulo = useRef<HTMLFormElement>(null);

  function cambia(m: Modo) {
    setModo(m);
    setErrore(null);
    setEsito(null);
    modulo.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  async function invia(e: React.FormEvent) {
    e.preventDefault();
    setErrore(null); setEsito(null); setInCorso(true);
    try {
      if (modo === 'accesso') {
        const { error } = await signIn(email, password);
        if (error) setErrore(traduci(error));
      } else if (modo === 'registrazione') {
        const { error } = await signUp(email, password, nome.trim() || email.split('@')[0]);
        if (error) setErrore(traduci(error));
        else setEsito('Iscrizione registrata. Conferma dalla mail che ti abbiamo inviato, poi entra.');
      } else {
        const { error } = await resetPassword(email);
        if (error) setErrore(traduci(error));
        else setEsito('Ti abbiamo inviato una mail per reimpostare la password.');
      }
    } finally { setInCorso(false); }
  }

  return (
    <div className="ing" style={{ ['--scena' as string]: `url(${HERO_DASHBOARD})` }}>
      <header className="ing-barra">
        <div className="ing-marchio">
          <img className="ing-marchio__simbolo" src={simbolo} alt="" />
          <img className="ing-marchio__logo" src={logoBarra} alt="Eterea" />
          <span className="ing-marchio__portale">Connection</span>
        </div>
        <button type="button" className="btn btn--primary ing-entra" onClick={() => cambia('accesso')}>
          Entra
        </button>
      </header>

      <main className="ing-corpo">
        <section className="ing-sx">
          <img className="ing-logo" src={logoGrande} alt="Eterea" />
          <p className="ing-payoff">Il portale per una nuova avventura ad Agar.</p>

          <form className="ing-modulo" ref={modulo} onSubmit={invia}>
            <h2 className="ing-modulo__tit">{TITOLO[modo]}</h2>

            {modo === 'registrazione' && (
              <label className="ing-campo">Nome
                <input
                  value={nome} onChange={(e) => setNome(e.target.value)}
                  placeholder="Come ti chiamano al tavolo" autoComplete="nickname"
                />
              </label>
            )}

            <label className="ing-campo">Email
              <input
                type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@email.it" autoComplete="email"
              />
            </label>

            {modo !== 'recupero' && (
              <label className="ing-campo">Password
                <input
                  type="password" required minLength={6} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="almeno 6 caratteri"
                  autoComplete={modo === 'accesso' ? 'current-password' : 'new-password'}
                />
              </label>
            )}

            {errore && <p className="ing-msg ing-msg--err">{errore}</p>}
            {esito && <p className="ing-msg ing-msg--ok">{esito}</p>}

            <button className="btn btn--primary ing-invia" disabled={inCorso}>
              {inCorso ? '…' : AZIONE[modo]}
            </button>

            <div className="ing-alt">
              {modo === 'registrazione' && (
                <>Hai già un accesso? <button type="button" onClick={() => cambia('accesso')}>Entra</button></>
              )}
              {modo === 'accesso' && (
                <>
                  Non sei ancora dei nostri? <button type="button" onClick={() => cambia('registrazione')}>Registrati</button>
                  <span className="ing-alt__sep">·</span>
                  <button type="button" onClick={() => cambia('recupero')}>Password dimenticata</button>
                </>
              )}
              {modo === 'recupero' && (
                <button type="button" onClick={() => cambia('accesso')}>← Torna all'accesso</button>
              )}
            </div>
          </form>
        </section>

        <aside className="ing-dx">
          <p className="ing-dx__nota">
            Agar aspetta.
            <span className="ing-dx__versione">v{__COMPILATA__}</span>
          </p>
        </aside>
      </main>
    </div>
  );
}

/**
 * Traduce gli errori di Supabase.
 *
 * Attenzione a non inventare la causa: «email rate limit exceeded» non
 * vuol dire che l'utente ha insistito troppo, ma che il servizio di posta
 * del progetto ha esaurito le mail concesse per quell'ora. Dirgli
 * «troppi tentativi» lo manda a cercare una colpa che non ha.
 */
function traduci(msg: string): string {
  /* A volte il server risponde male e non spiega niente: un corpo vuoto,
     un «{}», uno spazio. Mostrarlo così com'è lascia l'utente davanti a un
     segno senza senso; meglio dire che cosa è successo e che cosa fare. */
  const pulito = (msg ?? '').trim();
  /* «server-500» e simili arrivano da AuthProvider quando la risposta è un
     errore del server senza spiegazione. Sulla posta significa una cosa
     sola: la mail non è uscita. */
  if (/^server-/.test(pulito) || !pulito || pulito === '{}' || pulito === 'null') {
    return 'Il server non è riuscito a inviare la mail. Non dipende da quello che hai scritto: '
      + 'è il servizio di posta del progetto che ha rifiutato o esaurito gli invii. '
      + 'Va collegato un mittente vero nelle impostazioni (Authentication → Emails → SMTP).';
  }
  if (/failed to fetch|networkerror|load failed/i.test(pulito)) {
    return 'Non riesco a raggiungere il server: controlla la connessione e riprova.';
  }

  if (/invalid login/i.test(msg)) return 'Email o password non corretti.';
  if (/already registered|already been registered/i.test(msg)) return 'Questa email è già registrata: usa «Entra».';

  // «For security purposes, you can only request this after 47 seconds.»
  const attesa = msg.match(/after (\d+) seconds?/i);
  if (attesa) return `Hai appena fatto la stessa richiesta: riprova fra ${attesa[1]} secondi.`;

  if (/email rate limit|rate limit exceeded/i.test(msg)) {
    return 'Il servizio di posta del progetto ha esaurito le mail concesse per quest\'ora, '
      + 'non dipende da te. Riprova fra un\'ora, oppure collega un servizio di posta vero '
      + 'nelle impostazioni (Authentication → Emails → SMTP).';
  }
  if (/rate limit/i.test(msg)) return 'Troppe richieste in poco tempo: riprova fra qualche minuto.';

  if (/error sending|smtp|mail/i.test(msg) && /fail|error/i.test(msg)) {
    return 'La mail non è partita: il servizio di posta del progetto ha rifiutato l\'invio.';
  }
  if (/password/i.test(msg) && /short|least/i.test(msg)) return 'La password deve avere almeno 6 caratteri.';
  if (/email not confirmed/i.test(msg)) return 'Devi prima confermare l\'iscrizione dalla mail che ti abbiamo inviato.';
  return msg;
}
