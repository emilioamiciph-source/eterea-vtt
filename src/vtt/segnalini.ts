/* ============================================================
   Da che cosa è fatto un segnalino.

   Sul server si salva il minimo: chi rappresenta (`ref`) e il nome.
   L'immagine NON si salva: è la stessa che si vede nella coda, cioè
   quella già legata alla scheda nativa della creatura o al profilo
   del giocatore. Così il segnalino resta leggero e non dipende da
   indirizzi che cambiano a ogni versione dell'app.
   ============================================================ */
import { imgCreatura } from '@/data/art';
import type { Token } from '@/lib/supabase';

/** Separatore invisibile per far stare nome e riferimento in `label`,
 *  quando il database non ha ancora le colonne dedicate. */
const SEP = '\u0001';

export const componiEtichetta = (nome: string, ref: string) => `${nome}${SEP}${ref}`;

/** Nome e riferimento del segnalino, comunque siano stati salvati. */
export function datiSegnalino(t: Token): { nome: string; ref: string | null } {
  const etichetta = t.label ?? '';
  const [nomeEtichetta, refEtichetta] = etichetta.split(SEP);
  return {
    nome: t.nome || nomeEtichetta || (t.kind === 'pg' ? 'PG' : 'PnG'),
    ref: t.ref || refEtichetta || null,
  };
}

export interface FontiImmagine {
  /** immagini di profilo dei partecipanti, per user_id */
  avatar?: Record<string, string | null>;
}

/** Vitalità ed energia lette dalla scheda, per user_id. */
export interface StatoVitale {
  vitalita: number;
  vitalitaMax: number;
  energia: number;
  energiaMax: number;
}
export type StatiVitali = Record<string, StatoVitale>;

/**
 * Lo stato del segnalino.
 *
 * La vitalità la porta il segnalino stesso: è il numero che sta sul
 * tavolo, quello che vedono tutti. Lo scrive il giocatore dalla propria
 * scheda e lo scrive il narratore dalla coda — se il narratore toglie
 * cinque punti a un personaggio, quei cinque punti li deve vedere anche
 * il giocatore, senza che nessuno ritiri e rimetta la miniatura.
 *
 * La scheda resta la riserva: vale per un segnalino appena messo in
 * campo, e per l'anteprima senza partita. L'energia invece la scheda ce
 * l'ha e il segnalino no, quindi quella si legge sempre di là.
 */
export function statoSegnalino(t: Token, stati: StatiVitali = {}): StatoVitale | null {
  const { ref } = datiSegnalino(t);
  const daScheda = ref?.startsWith('utente:') ? stati[ref.slice(7)] : undefined;

  if (t.vitalita != null && t.vitalita_max) {
    return {
      vitalita: t.vitalita,
      vitalitaMax: t.vitalita_max,
      energia: daScheda?.energia ?? 0,
      energiaMax: daScheda?.energiaMax ?? 0,
    };
  }
  return daScheda ?? null;
}

/** Il numero che distingue due copie della stessa creatura: «Lupo 2». */
export function separaNumero(nome: string): { base: string; numero: number | null } {
  const m = nome.match(/^(.*?)\s+(\d{1,2})$/);
  return m ? { base: m[1], numero: Number(m[2]) } : { base: nome, numero: null };
}

export const componiNumerato = (base: string, numero: number | null) =>
  numero ? `${base} ${numero}` : base;

/** L'immagine del segnalino, ricavata da chi rappresenta. */
export function immagineSegnalino(t: Token, fonti: FontiImmagine = {}): string | null {
  const { ref } = datiSegnalino(t);
  if (!ref) return null;
  if (ref.startsWith('utente:')) return fonti.avatar?.[ref.slice(7)] ?? null;
  return imgCreatura(ref) ?? null;
}
