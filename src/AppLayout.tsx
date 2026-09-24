import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '@/auth/AuthProvider';
import { supabase } from '@/lib/supabase';
import { Assistente } from '@/components/assistente/Assistente';
import logoUrl from '@/assets/brand/eterea-logo.webp';
import './app.css';

const LINKS = [
  { to: '/dashboard', label: 'Partite', breve: 'Partite' },
  { to: '/scheda', label: 'Gestisci le tue schede', breve: 'Schede' },
  { to: '/compendio', label: 'Compendio', breve: 'Compendio' },
  { to: '/apprendimento', label: 'Apprendimento', breve: 'Impara' },
  { to: '/agar', label: 'Mappa di Agar', breve: 'Agar' },
];

/** Scarica l'ultima versione pubblicata, buttando via ciò che è in cache. */
export async function aggiornaApp() {
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.getRegistrations();
    await Promise.all(reg.map((r) => r.unregister()));
  }
  if (window.caches) {
    const chiavi = await caches.keys();
    await Promise.all(chiavi.map((k) => caches.delete(k)));
  }
  location.reload();
}

export function AppLayout() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');

  useEffect(() => {
    if (!user) return;
    supabase.from('profiles').select('display_name').eq('id', user.id).single()
      .then(({ data }) => setName(data?.display_name ?? user.email?.split('@')[0] ?? ''));
  }, [user]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <img className="topbar__logo" src={logoUrl} alt="Eterea" onClick={() => nav('/dashboard')} style={{ cursor: 'pointer' }} />
        <nav className="topbar__nav">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `topbar__link ${isActive ? 'is-active' : ''}`}>{l.label}</NavLink>
          ))}
        </nav>
        <div className="topbar__acct">
          <button
            className="topbar__versione"
            title="Versione in uso, premi per scaricare l'ultima e ripulire la cache"
            onClick={aggiornaApp}
          >v{__COMPILATA__}</button>
          <span className="topbar__hello">{name}</span>
          <button className="btn btn--ghost btn--sm" onClick={() => signOut()}>Esci</button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>

      {/* La guida nell'angolo: sta nelle sezioni dell'app, non dentro
          una partita, che ha già i suoi comandi in quell'angolo. */}
      <Assistente />

      {/* Barra di navigazione in basso: compare solo sui telefoni */}
      <nav className="tabbar">
        {LINKS.map((l) => (
          <NavLink key={l.to} to={l.to} className={({ isActive }) => `tabbar__link ${isActive ? 'is-active' : ''}`}>
            <span className="tabbar__lbl">{l.breve}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
