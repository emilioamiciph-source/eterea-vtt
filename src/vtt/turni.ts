/* ============================================================
   L'ordine del turno.

   I numeri li scrive il narratore dopo i tiri di iniziativa: qui non
   si calcola nulla, si tiene solo il valore assegnato a ciascun
   segnalino in campo. L'elenco si dispone dal più alto al più basso.
   ============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface StatoTurni {
  /** per ogni partita, il valore di iniziativa di ciascun segnalino */
  ordini: Record<string, Record<string, number>>;
  /** quanti turni ha già giocato ciascun segnalino */
  conteggi: Record<string, Record<string, number>>;

  imposta: (partita: string, tokenId: string, valore: number) => void;
  togli: (partita: string, tokenId: string) => void;
  azzera: (partita: string) => void;
  valori: (partita: string) => Record<string, number>;
  /** segna un turno in più (o in meno) per quel segnalino */
  conta: (partita: string, tokenId: string, passo: number) => void;
  azzeraConteggi: (partita: string) => void;
}

export const useTurni = create<StatoTurni>()(
  persist(
    (set, get) => ({
      ordini: {},
      conteggi: {},

      imposta: (partita, tokenId, valore) =>
        set((s) => ({
          ordini: { ...s.ordini, [partita]: { ...(s.ordini[partita] ?? {}), [tokenId]: valore } },
        })),

      togli: (partita, tokenId) =>
        set((s) => {
          const della = { ...(s.ordini[partita] ?? {}) };
          const conta = { ...(s.conteggi[partita] ?? {}) };
          delete della[tokenId];
          delete conta[tokenId];
          return {
            ordini: { ...s.ordini, [partita]: della },
            conteggi: { ...s.conteggi, [partita]: conta },
          };
        }),

      azzera: (partita) => set((s) => ({ ordini: { ...s.ordini, [partita]: {} } })),

      valori: (partita) => get().ordini[partita] ?? {},

      conta: (partita, tokenId, passo) =>
        set((s) => {
          const della = { ...(s.conteggi[partita] ?? {}) };
          della[tokenId] = Math.max(0, (della[tokenId] ?? 0) + passo);
          return { conteggi: { ...s.conteggi, [partita]: della } };
        }),

      azzeraConteggi: (partita) => set((s) => ({ conteggi: { ...s.conteggi, [partita]: {} } })),
    }),
    {
      name: 'eterea-ordine-turno',
      version: 2,
      partialize: (s) => ({ ordini: s.ordini, conteggi: s.conteggi }) as any,
    },
  ),
);
