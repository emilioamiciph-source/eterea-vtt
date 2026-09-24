/* ============================================================
   Le schede sul server: seguono il giocatore da un dispositivo
   all'altro. Il narratore vede quella ATTIVA di ogni giocatore
   nella propria partita.
   ============================================================ */
import { supabase } from '@/lib/supabase';
import { PERSONALE, type Scheda, type ValoriScheda } from '@/store/scheda';

export interface SchedaRemota {
  id: string;
  game_id: string | null;
  user_id: string;
  nome: string | null;
  valori: ValoriScheda;
  immagine: string | null;
  attiva: boolean;
  aggiornata: string;
}

const idPartita = (partita: string) => (partita === PERSONALE ? null : partita);
const nomePartita = (game: string | null) => game ?? PERSONALE;

async function utente() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** Tutte le schede dell'utente, di ogni partita. */
export async function leggiMie(): Promise<SchedaRemota[]> {
  const uid = await utente();
  if (!uid) return [];
  const { data, error } = await supabase.from('schede').select('*').eq('user_id', uid);
  if (error) throw error;
  return (data as SchedaRemota[]) ?? [];
}

/** Colonna assente: il database non è ancora stato aggiornato. */
const colonnaMancante = (e: { code?: string; message?: string } | null) =>
  e?.code === 'PGRST204' || /column .* does not exist|Could not find the '.*' column/i.test(e?.message ?? '');

/** Salva una scheda; torna l'id che ha sul server.
 *  Se mancano le colonne nuove (attiva, immagine) salva comunque il resto. */
export async function salva(s: Scheda, attiva: boolean): Promise<string> {
  const uid = await utente();
  if (!uid) throw new Error('Non autenticato');
  const base = {
    user_id: uid,
    game_id: idPartita(s.partita),
    nome: s.nome,
    valori: s.valori,
    aggiornata: s.aggiornata,
  };
  const completa = { ...base, immagine: s.immagine ?? null, attiva };

  if (s.remota) {
    let { error } = await supabase.from('schede').update(completa).eq('id', s.remota);
    if (error && colonnaMancante(error)) {
      ({ error } = await supabase.from('schede').update(base).eq('id', s.remota));
    }
    if (error) throw error;
    return s.remota;
  }

  let { data, error } = await supabase.from('schede').insert(completa).select('id').single();
  if (error && colonnaMancante(error)) {
    ({ data, error } = await supabase.from('schede').insert(base).select('id').single());
  }
  if (error) throw error;
  return (data as { id: string }).id;
}

export async function eliminaRemota(id: string) {
  const { error } = await supabase.from('schede').delete().eq('id', id);
  if (error) throw error;
}

/** Segna come attiva una sola scheda per partita. */
export async function attivaRemota(partita: string, remota: string | null) {
  const uid = await utente();
  if (!uid) return;
  const game = idPartita(partita);
  let spegni = supabase.from('schede').update({ attiva: false }).eq('user_id', uid);
  spegni = game ? spegni.eq('game_id', game) : spegni.is('game_id', null);
  const { error } = await spegni;
  if (error) return;   // colonna assente: il database non distingue ancora le schede in uso
  if (remota) await supabase.from('schede').update({ attiva: true }).eq('id', remota);
}

/** Le schede in uso dai giocatori di una partita: le legge il narratore. */
export async function schedeDellaPartita(gameId: string): Promise<SchedaRemota[]> {
  let { data, error } = await supabase.from('schede').select('*').eq('game_id', gameId).eq('attiva', true);
  if (error) {
    // senza la colonna «attiva» si mostrano comunque le schede della partita
    ({ data, error } = await supabase.from('schede').select('*').eq('game_id', gameId));
  }
  if (error) throw error;
  return (data as SchedaRemota[]) ?? [];
}

/** Da riga del server a scheda locale. */
export const daRemota = (r: SchedaRemota): Scheda => ({
  id: r.id,
  remota: r.id,
  partita: nomePartita(r.game_id),
  nome: r.nome || 'Scheda',
  valori: r.valori ?? {},
  immagine: r.immagine,
  origine: null,
  aggiornata: r.aggiornata,
  sincronizzata: new Date().toISOString(),
});
