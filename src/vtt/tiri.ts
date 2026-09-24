/* ============================================================
   Il registro dei tiri: ogni lancio, di chiunque, arriva a tutti.

   Se la tabella non c'è o il salvataggio non riesce, il registro
   continua a funzionare in locale e lo dice apertamente, invece di
   far credere che il tavolo stia vedendo qualcosa che non vede.
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import type { LogoFace } from '@/lib/dice';

export interface Tiro {
  id: string;
  game_id: string;
  user_id: string;
  nome: string | null;
  ruolo: string | null;
  dadi: number;
  /**
   * I dadi usciti. La colonna è jsonb e regge tre forme:
   * `[true,false,…]` per i dadi-logo, `[3,5,1]` per i dadi da 6, e
   * `{ d: [3,5,1], m: 2 }` quando c'è anche un bonus da sommare.
   * È il contenuto stesso a dire di che tiro si tratta, quindi il
   * risultato viaggia intero senza aggiungere colonne al database.
   */
  facce: (boolean | number)[] | { d: (boolean | number)[]; m?: number };
  /** vero quando il tiro resta sul dispositivo di chi l'ha fatto */
  celato?: boolean;
  loghi: number;
  /** il nome che il lanciatore ha dato alla prova */
  nota: string | null;
  /** ridondante rispetto a `facce`, presente solo se il database ce l'ha */
  tipo?: 'logo' | 'numeri' | null;
  valori?: number[] | null;
  creato: string;
}

/** I dadi, qualunque forma abbia `facce`. */
const dadiDi = (t: Tiro): (boolean | number)[] => {
  if (Array.isArray(t.facce)) return t.facce;
  return t.facce?.d ?? [];
};

/** Vero quando il tiro è di dadi da 6: dentro ci sono numeri. */
export const tiroNumerico = (t: Tiro): boolean =>
  t.tipo === 'numeri' || typeof dadiDi(t)[0] === 'number';

/** I valori 1-6 di un tiro numerico. */
export const valoriDi = (t: Tiro): number[] => {
  const d = dadiDi(t);
  if (typeof d[0] === 'number') return d as number[];
  return t.valori ?? [];
};

/** Il bonus che il lanciatore ha aggiunto al totale. */
export const modificatoreDi = (t: Tiro): number =>
  (!Array.isArray(t.facce) && t.facce?.m) || 0;

/** Il totale di un tiro numerico: dadi più bonus. */
export const totaleDi = (t: Tiro): number =>
  valoriDi(t).reduce((s, v) => s + v, 0) + modificatoreDi(t);

/** Quali facce erano logo: vale per tutte le forme. */
export const logoDi = (t: Tiro): boolean[] =>
  dadiDi(t).map((f) => (typeof f === 'number' ? f >= 4 : Boolean(f)));

/** Perché il registro non è condiviso. */
export type MotivoLocale =
  | null                 // è condiviso, tutto bene
  | 'senza-partita'      // anteprima o strumento fuori dal tavolo
  | 'senza-tabella'      // manca la tabella `tiri`: va eseguito l'aggiornamento
  | 'senza-accesso'      // nessuna sessione
  | 'rifiutato';         // il database ha respinto il salvataggio

const QUANTI = 40;
const uid = () => Math.random().toString(36).slice(2, 10);

/** L'id dell'utente, letto una volta e poi tenuto pronto. */
async function mioId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export function useTiri(gameId: string | undefined) {
  const [tiri, setTiri] = useState<Tiro[]>([]);
  const [motivo, setMotivo] = useState<MotivoLocale>(gameId ? null : 'senza-partita');
  /* Il tiro appena arrivato da qualcun altro: va mostrato in scena, con i
     dadi che rotolano davanti a tutto il tavolo. Il proprio lancio no,
     quello lo si sta già guardando nel lanciatore. */
  const [inScena, setInScena] = useState<Tiro | null>(null);
  const io = useRef<string | null>(null);

  useEffect(() => {
    if (!gameId || !isSupabaseConfigured) { setMotivo('senza-partita'); return; }
    let vivo = true;
    setTiri([]);
    setMotivo(null);

    (async () => {
      io.current = await mioId();
      if (!vivo) return;
      if (!io.current) { setMotivo('senza-accesso'); return; }

      const { data, error } = await supabase.from('tiri').select('*')
        .eq('game_id', gameId).order('creato', { ascending: false }).limit(QUANTI);
      if (!vivo) return;
      if (error) {
        setMotivo(/schema cache|does not exist|PGRST205/i.test(error.message) ? 'senza-tabella' : 'rifiutato');
        return;
      }
      setTiri((data as Tiro[]) ?? []);
    })();

    const canale = supabase.channel(`tiri:${gameId}`)
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'tiri', filter: `game_id=eq.${gameId}` },
        (p) => {
          const nuovo = p.new as Tiro;
          if (nuovo.user_id !== io.current) setInScena(nuovo);
          setTiri((cur) => {
            // toglie l'eventuale copia locale dello stesso tiro
            const senzaDoppioni = cur.filter((t) => t.id !== nuovo.id && !(t.id.startsWith('locale-') && t.creato === nuovo.creato));
            return [nuovo, ...senzaDoppioni].slice(0, QUANTI);
          });
        })
      .on('postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'tiri', filter: `game_id=eq.${gameId}` },
        (p) => setTiri((cur) => cur.filter((t) => t.id !== (p.old as Tiro).id)))
      .subscribe();

    return () => { vivo = false; supabase.removeChannel(canale); };
  }, [gameId]);

  /** Registra un lancio: subito a schermo, poi sul tavolo di tutti. */
  const pubblica = useCallback(async (
    facce: LogoFace[], nome: string, ruolo: string,
    nota?: string, tipo: 'logo' | 'numeri' = 'logo',
    modificatore = 0, celato = false,
  ) => {
    const righe = facce.map((f) => f.isLogo);
    const valori = facce.map((f) => f.value);
    const loghi = righe.filter(Boolean).length;
    const creato = new Date().toISOString();
    /* I dadi da 6 viaggiano dentro `facce` come numeri; col bonus diventano
       un oggetto. Così il risultato arriva intero senza colonne nuove. */
    const soloDadi: (boolean | number)[] = tipo === 'numeri' ? valori : righe;
    const dentro = modificatore ? { d: soloDadi, m: modificatore } : soloDadi;
    const locale: Tiro = {
      id: `locale-${uid()}`, game_id: gameId ?? 'locale', user_id: io.current ?? 'io',
      nome, ruolo, dadi: righe.length, facce: dentro, loghi,
      nota: nota || null, tipo, valori, celato, creato,
    };
    setTiri((cur) => [locale, ...cur].slice(0, QUANTI));

    /* Un tiro celato non viene scritto da nessuna parte: non è nascosto
       all'interfaccia dei giocatori, è proprio assente dal tavolo. */
    if (celato) return;

    if (!gameId || !isSupabaseConfigured) return;

    // l'id serve per la regola di scrittura: se non è ancora pronto lo si aspetta
    if (!io.current) io.current = await mioId();
    if (!io.current) { setMotivo('senza-accesso'); return; }

    const base = {
      game_id: gameId, user_id: io.current, nome, ruolo,
      dadi: righe.length, facce: dentro, loghi, nota: nota || null, creato,
    };

    /* `tipo` e `valori` sono arrivati dopo: se il database non li ha ancora
       si riprova senza, così il tiro raggiunge il tavolo lo stesso. */
    let { data, error } = await supabase.from('tiri')
      .insert({ ...base, tipo, valori }).select().single();
    if (error && /column|schema cache|PGRST204/i.test(error.message)) {
      ({ data, error } = await supabase.from('tiri').insert(base).select().single());
    }

    if (error) {
      setMotivo(/schema cache|does not exist|PGRST205/i.test(error.message) ? 'senza-tabella' : 'rifiutato');
      return;
    }
    setMotivo(null);
    if (data) {
      // se le colonne nuove non ci sono, si tiene il tipo conosciuto in locale
      const salvato: Tiro = { ...(data as Tiro), tipo: (data as Tiro).tipo ?? tipo, valori: (data as Tiro).valori ?? valori };
      setTiri((cur) => [salvato, ...cur.filter((t) => t.id !== locale.id)].slice(0, QUANTI));
    }
  }, [gameId]);

  const svuota = useCallback(async () => {
    setTiri([]);
    if (gameId && isSupabaseConfigured && motivo === null) {
      await supabase.from('tiri').delete().eq('game_id', gameId);
    }
  }, [gameId, motivo]);

  const chiudiScena = useCallback(() => setInScena(null), []);

  return {
    tiri, pubblica, svuota, inScena, chiudiScena,
    condiviso: motivo === null && Boolean(gameId), motivo,
  };
}

export const SPIEGAZIONE: Record<NonNullable<MotivoLocale>, string> = {
  'senza-partita': 'Fuori da una partita i tiri restano su questo schermo.',
  'senza-tabella': 'Il registro condiviso non è ancora attivo sul database: esegui l’aggiornamento (file Eterea-AGGIORNA-DATABASE.sql) e ricarica.',
  'senza-accesso': 'Sessione non riconosciuta: esci e rientra per condividere i tiri.',
  'rifiutato': 'Il database ha rifiutato il salvataggio del tiro: controlla di essere fra i partecipanti della partita.',
};
