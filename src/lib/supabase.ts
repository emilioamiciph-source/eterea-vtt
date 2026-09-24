import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** True quando le chiavi Supabase sono configurate (file .env). */
export const isSupabaseConfigured = Boolean(url && anonKey);

// Client Supabase (auth + database + realtime). Se non configurato, l'app mostra
// una schermata di setup invece di crashare.
export const supabase = createClient(url ?? 'http://localhost', anonKey ?? 'anon', {
  auth: { persistSession: true, autoRefreshToken: true },
});

/* ---- Tipi di dominio (specchio dello schema SQL) ---- */
export type Role = 'gm' | 'player';
export type TokenKind = 'pg' | 'png';

export interface Game {
  id: string;
  name: string;
  gm_id: string;
  map_url: string | null;
  /** mappe per pagina/scena: { "1": url, "2": url, "3": url } */
  maps: Record<string, string> | null;
  /** scene scoperte ai giocatori: { "1": true, "2": false } — la 1 è sempre visibile */
  scene_pubbliche: Record<string, boolean> | null;
  grid_size: number;
  /** lato della casella della griglia, in unità del mondo */
  griglia: number | null;
  /** quanto vale una casella e in che unità: { per: 1.5, unita: 'm' } */
  scala: { per: number; unita: 'm' | 'km' } | null;
  /** i segni tracciati a matita sulla mappa, per scena */
  disegni: unknown[] | null;
  /** solo gli appunti che il narratore ha deciso di mostrare */
  appunti: unknown[] | null;
  created_at: string;
  updated_at: string;
}

export interface GameMember {
  game_id: string;
  user_id: string;
  role: Role;
  joined_at: string;
}

export interface Token {
  id: string;
  game_id: string;
  kind: TokenKind;
  label: string | null;
  x: number;
  y: number;
  /** pagina/scena della mappa (1–3) */
  page: number;
  owner_id: string | null;
  created_at: string;
  /** nome mostrato sul segnalino */
  nome: string | null;
  /** chi rappresenta: id della creatura, oppure "utente:<id>" */
  ref: string | null;
  /** miniatura del segnalino */
  img: string | null;
  vitalita: number | null;
  vitalita_max: number | null;
  /** valore di iniziativa scritto dal narratore: ordina il turno */
  iniziativa: number | null;
}

export interface Profile {
  id: string;
  email: string | null;
  display_name: string | null;
  /** immagine scelta dal giocatore per il proprio profilo */
  avatar_url: string | null;
}
