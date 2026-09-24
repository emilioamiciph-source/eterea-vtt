import { Routes, Route, Navigate } from 'react-router-dom';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/auth/AuthProvider';
import { AuthScreen } from '@/auth/AuthScreen';
import { ResetPassword } from '@/auth/ResetPassword';
import { AppLayout } from '@/AppLayout';
import { Dashboard } from '@/games/Dashboard';
import { GameView } from '@/vtt/GameView';
import { GestioneSchede } from '@/components/scheda/GestioneSchede';
import { Compendium } from '@/components/compendium/Compendium';
import { Apprendimento } from '@/components/apprendimento/Apprendimento';
import { MappaAgar } from '@/agar/MappaAgar';
import logoUrl from '@/assets/brand/eterea-logo.webp';
import './app.css';

/** Schermata mostrata quando le chiavi Supabase non sono configurate. */
function SetupScreen() {
  return (
    <div className="setup">
      <img className="setup__logo" src={logoUrl} alt="Eterea" />
      <h1>Eterea VTT · Online</h1>
      <p>Per attivare login, partite e multiplayer serve un progetto <b>Supabase</b> (gratuito).</p>
      <ol className="setup__steps">
        <li>Crea un progetto su <code>supabase.com</code>.</li>
        <li>In <b>SQL Editor</b>, incolla ed esegui il file <code>supabase/schema.sql</code>.</li>
        <li>Copia <code>.env.example</code> in <code>.env</code> e incolla <b>URL</b> e <b>anon key</b> (Project Settings → API).</li>
        <li>Riavvia l'app.</li>
      </ol>
    </div>
  );
}

/** "Mappa" nella barra: apre l'ultima partita aperta, altrimenti la lista partite. */
function MappaRedirect() {
  const last = localStorage.getItem('eterea-ultima-partita');
  return <Navigate to={last ? `/game/${last}` : '/dashboard'} replace />;
}

function AuthedApp() {
  const { session, loading, recupero } = useAuth();
  if (loading) return <div className="app-loading">Caricamento…</div>;

  /* Chi arriva dal link «reimposta la password» ha già una sessione valida:
     senza questa deviazione finirebbe alla scrivania senza cambiarla. */
  if (recupero) return <ResetPassword />;

  if (!session) {
    return (
      <Routes>
        <Route path="/reset" element={<ResetPassword />} />
        <Route path="*" element={<AuthScreen />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/scheda" element={<GestioneSchede />} />
        <Route path="/compendio" element={<Compendium />} />
        <Route path="/agar" element={<MappaAgar />} />

        {/* Apprendimento raccoglie combattimento e dadi; ogni sezione
            ha il suo indirizzo, così un collegamento salvato torna al posto giusto. */}
        <Route path="/apprendimento" element={<Apprendimento />} />
        <Route path="/apprendimento/:sezione" element={<Apprendimento />} />

        {/* i vecchi indirizzi restano validi per chi li aveva salvati */}
        <Route path="/dadi" element={<Navigate to="/apprendimento/dadi" replace />} />
        <Route path="/combattimento" element={<Navigate to="/apprendimento/combattimento" replace />} />
        {/* «Mappa» apriva l'ultima partita: ora quel posto è del tavolo di prova,
            e la partita vera si apre da Partite. Chi aveva salvato l'indirizzo
            viene comunque portato dov'era. */}
        <Route path="/mappa" element={<MappaRedirect />} />
        <Route path="/tavolo" element={<Navigate to="/apprendimento/tavolo" replace />} />
      </Route>
      <Route path="/game/:id" element={<GameView />} />
      <Route path="/reset" element={<ResetPassword />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export function App() {
  if (!isSupabaseConfigured) return <SetupScreen />;
  return <AuthedApp />;
}
