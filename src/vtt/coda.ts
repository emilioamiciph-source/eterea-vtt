/* ============================================================
   La coda del narratore.

   Prima di mettere qualcuno sul tavolo, il narratore lo prepara qui:
   creature e PnG presi dal database, e le schede dei giocatori.
   Dalla coda si sceglie chi entra in campo, e in che momento.
   ============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type OrigineVoce = 'creatura' | 'giocatore';

export interface VoceCoda {
  /** identificativo della voce in coda (non del segnalino) */
  id: string;
  origine: OrigineVoce;
  /** id della creatura, oppure "utente:<id>" */
  ref: string;
  nome: string;
  img?: string | null;
  vitalita: number;
  vitalitaMax: number;
  /** id del segnalino, quando la voce è già sul tavolo */
  tokenId?: string | null;
  note?: string;
}

interface StatoCoda {
  /** una coda per partita */
  code: Record<string, VoceCoda[]>;
  selezionata: string | null;

  metti: (partita: string, voce: Omit<VoceCoda, 'id'>) => VoceCoda;
  togli: (partita: string, id: string) => void;
  seleziona: (id: string | null) => void;
  /** collega/scollega la voce al segnalino che la rappresenta sul tavolo */
  segnaInCampo: (partita: string, id: string, tokenId: string | null) => void;
  aggiorna: (partita: string, id: string, patch: Partial<VoceCoda>) => void;
  svuota: (partita: string) => void;
  vociDi: (partita: string) => VoceCoda[];
  /** la voce che corrisponde a un segnalino sul tavolo */
  perToken: (partita: string, tokenId: string) => VoceCoda | undefined;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const useCoda = create<StatoCoda>()(
  persist(
    (set, get) => ({
      code: {},
      selezionata: null,

      metti: (partita, voce) => {
        const nuova: VoceCoda = { ...voce, id: uid() };
        set((s) => ({
          code: { ...s.code, [partita]: [...(s.code[partita] ?? []), nuova] },
          selezionata: nuova.id,
        }));
        return nuova;
      },

      togli: (partita, id) =>
        set((s) => ({
          code: { ...s.code, [partita]: (s.code[partita] ?? []).filter((v) => v.id !== id) },
          selezionata: s.selezionata === id ? null : s.selezionata,
        })),

      seleziona: (id) => set({ selezionata: id }),

      segnaInCampo: (partita, id, tokenId) =>
        set((s) => ({
          code: {
            ...s.code,
            [partita]: (s.code[partita] ?? []).map((v) => (v.id === id ? { ...v, tokenId } : v)),
          },
        })),

      aggiorna: (partita, id, patch) =>
        set((s) => ({
          code: {
            ...s.code,
            [partita]: (s.code[partita] ?? []).map((v) => (v.id === id ? { ...v, ...patch } : v)),
          },
        })),

      svuota: (partita) => set((s) => ({ code: { ...s.code, [partita]: [] }, selezionata: null })),

      vociDi: (partita) => get().code[partita] ?? [],
      perToken: (partita, tokenId) => (get().code[partita] ?? []).find((v) => v.tokenId === tokenId),
    }),
    { name: 'eterea-coda-tavolo' },
  ),
);
