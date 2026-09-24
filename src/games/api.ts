import { supabase, type Game, type GameMember, type Token, type TokenKind } from '@/lib/supabase';

/** Partite a cui l'utente partecipa (come GM o giocatore). */
export async function listMyGames(): Promise<Game[]> {
  const { data: uid } = await supabase.auth.getUser();
  if (!uid.user) return [];
  const { data: memberships } = await supabase.from('game_members').select('game_id').eq('user_id', uid.user.id);
  const ids = (memberships ?? []).map((m) => m.game_id);
  if (ids.length === 0) return [];
  const { data } = await supabase.from('games').select('*').in('id', ids).order('updated_at', { ascending: false });
  return data ?? [];
}

export async function createGame(name: string): Promise<Game | null> {
  const { data: uid } = await supabase.auth.getUser();
  if (!uid.user) return null;
  const { data, error } = await supabase.from('games').insert({ name, gm_id: uid.user.id }).select().single();
  if (error) throw error;
  return data;
}

/** Entra in una partita tramite il suo ID (link/codice condiviso dal GM). */
export async function joinGame(gameId: string): Promise<{ error: string | null }> {
  const { data: uid } = await supabase.auth.getUser();
  if (!uid.user) return { error: 'Non autenticato' };
  const { error } = await supabase.from('game_members').insert({ game_id: gameId, user_id: uid.user.id, role: 'player' });
  if (error && !/duplicate key/i.test(error.message)) return { error: error.message };
  return { error: null };
}

export async function getGame(id: string): Promise<Game | null> {
  const { data } = await supabase.from('games').select('*').eq('id', id).single();
  return data;
}

export async function getMembers(gameId: string): Promise<(GameMember & { display_name: string | null; avatar_url: string | null })[]> {
  const { data: membri, error } = await supabase.from('game_members').select('*').eq('game_id', gameId);
  if (error) throw error;
  const righe = membri ?? [];
  if (righe.length === 0) return [];

  // I profili si leggono a parte: fra game_members e profiles non c'è un
  // vincolo di chiave esterna, quindi l'innesto diretto non è possibile.
  const { data: profili } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url')
    .in('id', righe.map((m) => m.user_id));
  const perId = new Map((profili ?? []).map((p: any) => [p.id, p]));

  return righe.map((m) => ({
    ...m,
    display_name: perId.get(m.user_id)?.display_name ?? null,
    avatar_url: perId.get(m.user_id)?.avatar_url ?? null,
  }));
}

/** Immagine del profilo scelta dal giocatore. */
export async function setAvatar(file: File): Promise<string | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const ext = file.name.split('.').pop() || 'jpg';
  const path = `${u.user.id}/profilo-${Date.now()}.${ext}`;
  const up = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
  if (up.error) throw up.error;
  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', u.user.id);
  return data.publicUrl;
}

export async function myRole(gameId: string): Promise<'gm' | 'player' | null> {
  const { data: uid } = await supabase.auth.getUser();
  if (!uid.user) return null;
  const { data } = await supabase.from('game_members').select('role').eq('game_id', gameId).eq('user_id', uid.user.id).single();
  return (data?.role as 'gm' | 'player') ?? null;
}

export async function setGameMap(gameId: string, mapUrl: string | null, gridSize?: number) {
  const patch: Record<string, unknown> = { map_url: mapUrl, updated_at: new Date().toISOString() };
  if (gridSize != null) patch.grid_size = gridSize;
  await supabase.from('games').update(patch).eq('id', gameId);
}

export async function deleteGame(id: string) {
  await supabase.from('games').delete().eq('id', id);
}

/* ---------- TOKEN ---------- */
export async function listTokens(gameId: string): Promise<Token[]> {
  const { data } = await supabase.from('tokens').select('*').eq('game_id', gameId);
  return data ?? [];
}

export interface NuovoToken {
  kind: TokenKind;
  x: number; y: number; page?: number;
  nome?: string | null;
  /** chi rappresenta: id creatura, oppure "utente:<id>" */
  ref?: string | null;
  /** nome e riferimento insieme, per i database non ancora aggiornati */
  etichetta?: string | null;
  vitalita?: number | null;
  vitalitaMax?: number | null;
  ownerId?: string | null;
}

/** Errore di Supabase quando una colonna non esiste ancora (migrazione non eseguita). */
const colonnaMancante = (e: { code?: string; message?: string } | null) =>
  e?.code === 'PGRST204' || /column .* does not exist|Could not find the '.*' column/i.test(e?.message ?? '');

export async function addToken(gameId: string, t: NuovoToken): Promise<Token | null> {
  // in `label` viaggiano sempre nome e riferimento: così il segnalino resta
  // completo anche su un database non ancora aggiornato
  const base = {
    game_id: gameId, kind: t.kind, x: t.x, y: t.y, page: t.page ?? 1,
    label: t.etichetta ?? t.nome ?? null,
    owner_id: t.ownerId ?? null,
  };
  const completo = {
    ...base,
    nome: t.nome ?? null, ref: t.ref ?? null,
    vitalita: t.vitalita ?? null, vitalita_max: t.vitalitaMax ?? null,
  };

  let { data, error } = await supabase.from('tokens').insert(completo).select().single();
  if (error && colonnaMancante(error)) {
    ({ data, error } = await supabase.from('tokens').insert(base).select().single());
  }
  if (error) throw error;
  return data;
}

/** Valore di iniziativa del segnalino: è ciò che ordina il turno per tutti.
 *  Se la colonna non c'è ancora, l'ordine resta sul solo dispositivo del narratore. */
export async function setTokenIniziativa(id: string, iniziativa: number): Promise<boolean> {
  const { error } = await supabase.from('tokens').update({ iniziativa }).eq('id', id);
  return !error;
}

/**
 * Vitalità mostrata sul segnalino.
 *
 * Sta sulla riga del segnalino e non altrove perché è quello che sta sul
 * tavolo: la scrivono sia il narratore, dalla coda, sia il giocatore, dalla
 * propria scheda, e la riga arriva a tutti in tempo reale. Vale l'ultima
 * mano che l'ha toccata, che è come funziona anche a un tavolo vero.
 */
export async function setTokenVitalita(id: string, vitalita: number, vitalitaMax?: number) {
  const patch: Record<string, number> = { vitalita };
  if (vitalitaMax != null && vitalitaMax > 0) patch.vitalita_max = vitalitaMax;
  const { error } = await supabase.from('tokens').update(patch).eq('id', id);
  if (error) throw error;
}

/** Scopre o cela una scena ai giocatori. La scena 1 resta sempre visibile. */
export async function setScenaPubblica(gameId: string, page: number, visibile: boolean) {
  const { data: g } = await supabase.from('games').select('scene_pubbliche').eq('id', gameId).single();
  const scene = { ...((g as any)?.scene_pubbliche ?? { '1': true }), [String(page)]: visibile, '1': true };
  const { error } = await supabase.from('games').update({ scene_pubbliche: scene }).eq('id', gameId);
  if (error) throw error;
  return scene as Record<string, boolean>;
}

/** Imposta la mappa di una specifica pagina/scena (1–3). */
export async function setGameMapPage(gameId: string, page: number, url: string) {
  const { data: g } = await supabase.from('games').select('maps').eq('id', gameId).single();
  const maps = { ...(g?.maps ?? {}), [String(page)]: url };
  await supabase.from('games').update({ maps, updated_at: new Date().toISOString() }).eq('id', gameId);
  return maps as Record<string, string>;
}

/**
 * Scrive sulla riga della partita i campi aggiunti dopo il primo schema
 * (griglia, disegni, appunti). Se il database non li ha ancora, lo dice
 * con parole sue invece di fallire in silenzio.
 */
export async function aggiornaPartita(gameId: string, patch: Record<string, unknown>) {
  const { error } = await supabase.from('games').update(patch).eq('id', gameId);
  if (error) {
    if (/column|schema cache|PGRST204/i.test(error.message)) {
      throw new Error('AGGIORNAMENTO_DATABASE');
    }
    throw error;
  }
}

/** Carica un'immagine per gli appunti e ne restituisce l'indirizzo pubblico. */
export async function caricaImmagineAppunto(gameId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'jpg';
  const path = `${gameId}/appunti/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const up = await supabase.storage.from('maps').upload(path, file, { upsert: true });
  if (up.error) throw up.error;
  return supabase.storage.from('maps').getPublicUrl(path).data.publicUrl;
}

export async function moveToken(id: string, x: number, y: number) {
  await supabase.from('tokens').update({ x, y }).eq('id', id);
}

export async function removeToken(id: string) {
  await supabase.from('tokens').delete().eq('id', id);
}

/** Cambia il nome mostrato sul segnalino (serve alla numerazione). */
export async function setTokenNome(id: string, nome: string) {
  const { error } = await supabase.from('tokens').update({ nome }).eq('id', id);
  if (error) throw error;
}
