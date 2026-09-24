import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

/**
 * L'indirizzo a cui tornano i link delle mail.
 *
 * Deve essere SENZA `#`: Supabase attacca il gettone come frammento
 * (`#access_token=…`), e con un indirizzo che ha già un frammento —
 * `sito/#/reset` — ne risulterebbero due, uno dentro l'altro, e il
 * gettone non verrebbe più riconosciuto.
 */
const RITORNO = () => window.location.origin + window.location.pathname;

/**
 * Racconta l'errore in modo che sia riconoscibile a valle.
 *
 * Quando il server risponde 5xx, la libreria di Supabase prova a
 * serializzare la risposta e ne esce la stringa «{}» — un segno senza
 * significato. Qui si recupera almeno il numero, che sulla richiesta di
 * recupero password vuol dire quasi sempre «la mail non è partita».
 */
function descrivi(error: unknown): string {
  const e = error as { message?: string; status?: number; name?: string };
  const testo = (e?.message ?? '').trim();
  const vuoto = !testo || testo === '{}' || testo === 'null';
  if (vuoto && typeof e?.status === 'number') return `server-${e.status}`;
  if (vuoto) return 'server-errore';
  return testo;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  loading: boolean;
  /** vero quando si arriva dal link «reimposta la password» */
  recupero: boolean;
  fineRecupero: () => void;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  updatePassword: (password: string) => Promise<{ error: string | null }>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recupero, setRecupero] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: sub } = supabase.auth.onAuthStateChange((evento, s) => {
      setSession(s);
      /* Chi arriva dal link della mail è già dentro: bisogna però
         portarlo a scegliere la password nuova, non alla scrivania. */
      if (evento === 'PASSWORD_RECOVERY') setRecupero(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    loading,
    recupero,
    fineRecupero: () => setRecupero(false),
    async signUp(email, password, displayName) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName }, emailRedirectTo: RITORNO() },
      });
      return { error: error ? descrivi(error) : null };
    },
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error ? descrivi(error) : null };
    },
    async signOut() { await supabase.auth.signOut(); },
    async resetPassword(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: RITORNO() });
      return { error: error ? descrivi(error) : null };
    },
    async updatePassword(password) {
      const { error } = await supabase.auth.updateUser({ password });
      return { error: error ? descrivi(error) : null };
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth deve stare dentro <AuthProvider>');
  return c;
}
