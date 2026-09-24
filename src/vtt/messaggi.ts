/* ============================================================
   I messaggi privati del narratore.

   Vanno a una persona sola: li scrive il narratore, li legge il
   destinatario. Nessun altro al tavolo li vede, non per cortesia,
   ma perché il database consegna a ciascuno soltanto i propri.
   ============================================================ */
import { useCallback, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface Messaggio {
  id: string;
  game_id: string;
  /** a chi è destinato */
  destinatario: string;
  /** chi l'ha scritto (il narratore) */
  mittente: string;
  testo: string;
  letto: boolean;
  creato: string;
}

/** Perché i messaggi non sono attivi. */
export type MotivoMessaggi =
  | null                 // tutto a posto
  | 'senza-partita'      // anteprima fuori dal tavolo
  | 'senza-tabella'      // manca la tabella: va eseguito l'aggiornamento
  | 'rifiutato';         // il database ha respinto la scrittura

const QUANTI = 60;
const uid = () => Math.random().toString(36).slice(2, 10);

const mancaTabella = (m: string) => /schema cache|does not exist|PGRST205|relation/i.test(m);

export function useMessaggi(gameId: string | undefined, mioId: string | null) {
  const [messaggi, setMessaggi] = useState<Messaggio[]>([]);
  const [motivo, setMotivo] = useState<MotivoMessaggi>(gameId ? null : 'senza-partita');

  useEffect(() => {
    if (!gameId || !isSupabaseConfigured) { setMotivo('senza-partita'); return; }
    let vivo = true;
    setMessaggi([]);
    setMotivo(null);

    (async () => {
      const { data, error } = await supabase.from('messaggi').select('*')
        .eq('game_id', gameId).order('creato', { ascending: false }).limit(QUANTI);
      if (!vivo) return;
      if (error) { setMotivo(mancaTabella(error.message) ? 'senza-tabella' : 'rifiutato'); return; }
      setMessaggi((data as Messaggio[]) ?? []);
    })();

    /* Il filtro è sulla partita; a decidere chi riceve che cosa sono le
       regole di accesso del database, non il cliente. */
    const canale = supabase.channel(`messaggi:${gameId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messaggi', filter: `game_id=eq.${gameId}` },
        (p) => setMessaggi((cur) => {
          const nuovo = p.new as Messaggio;
          if (cur.some((m) => m.id === nuovo.id)) return cur;
          const senzaCopia = cur.filter((m) => !(m.id.startsWith('locale-') && m.creato === nuovo.creato));
          return [nuovo, ...senzaCopia].slice(0, QUANTI);
        }))
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'messaggi', filter: `game_id=eq.${gameId}` },
        (p) => setMessaggi((cur) => cur.map((m) => (m.id === (p.new as Messaggio).id ? (p.new as Messaggio) : m))))
      .subscribe();

    return () => { vivo = false; supabase.removeChannel(canale); };
  }, [gameId]);

  /** Il narratore scrive a una persona sola. */
  const invia = useCallback(async (destinatario: string, testo: string): Promise<boolean> => {
    const pulito = testo.trim();
    if (!pulito || !mioId) return false;
    const creato = new Date().toISOString();

    if (!gameId || !isSupabaseConfigured) {
      setMessaggi((cur) => [{
        id: `locale-${uid()}`, game_id: 'demo', destinatario, mittente: mioId,
        testo: pulito, letto: false, creato,
      }, ...cur]);
      return true;
    }

    const { data, error } = await supabase.from('messaggi')
      .insert({ game_id: gameId, destinatario, mittente: mioId, testo: pulito, creato })
      .select().single();

    if (error) {
      setMotivo(mancaTabella(error.message) ? 'senza-tabella' : 'rifiutato');
      return false;
    }
    setMotivo(null);
    if (data) setMessaggi((cur) => (cur.some((m) => m.id === (data as Messaggio).id) ? cur : [data as Messaggio, ...cur]));
    return true;
  }, [gameId, mioId]);

  /** Il destinatario segna che li ha letti. */
  const segnaLetti = useCallback(async (ids: string[]) => {
    if (ids.length === 0) return;
    setMessaggi((cur) => cur.map((m) => (ids.includes(m.id) ? { ...m, letto: true } : m)));
    if (!gameId || !isSupabaseConfigured) return;
    await supabase.from('messaggi').update({ letto: true }).in('id', ids.filter((i) => !i.startsWith('locale-')));
  }, [gameId]);

  /** Il narratore ritira un messaggio che ha scritto. */
  const ritira = useCallback(async (id: string) => {
    setMessaggi((cur) => cur.filter((m) => m.id !== id));
    if (!gameId || !isSupabaseConfigured || id.startsWith('locale-')) return;
    await supabase.from('messaggi').delete().eq('id', id);
  }, [gameId]);

  /** Quelli arrivati a me. */
  const miei = mioId ? messaggi.filter((m) => m.destinatario === mioId) : [];
  const daLeggere = miei.filter((m) => !m.letto).length;

  return { messaggi, miei, daLeggere, invia, segnaLetti, ritira, motivo };
}

export const SPIEGAZIONE_MESSAGGI: Record<NonNullable<MotivoMessaggi>, string> = {
  'senza-partita': 'Fuori da una partita non c\'è nessuno a cui scrivere.',
  'senza-tabella': 'I messaggi privati non sono ancora attivi sul database: esegui l\'aggiornamento (file Eterea-AGGIORNA-DATABASE.sql) e ricarica.',
  'rifiutato': 'Il database ha rifiutato il messaggio: controlla di essere il narratore di questa partita.',
};
