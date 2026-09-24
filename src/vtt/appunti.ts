/* ============================================================
   Gli appunti del narratore.

   Sono materiale suo: vivono su questo dispositivo e nessun altro li
   vede. Solo quando decide di mostrarne uno, quell'appunto, e solo
   quello, viene scritto nella partita, dove i giocatori lo leggono.
   ============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface Appunto {
  id: string;
  titolo: string;
  testo: string;
  /** indirizzi delle immagini allegate */
  immagini: string[];
  /** mostrato ai giocatori */
  visibile: boolean;
  creato: string;
}

/** La forma con cui un appunto raggiunge i giocatori. */
export type AppuntoPubblico = Pick<Appunto, 'id' | 'titolo' | 'testo' | 'immagini'>;

interface StatoAppunti {
  /** per partita */
  note: Record<string, Appunto[]>;
  crea: (partita: string) => Appunto;
  scrivi: (partita: string, id: string, patch: Partial<Appunto>) => void;
  togli: (partita: string, id: string) => void;
  aggiungiImmagine: (partita: string, id: string, url: string) => void;
  togliImmagine: (partita: string, id: string, url: string) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const useAppunti = create<StatoAppunti>()(
  persist(
    (set, get) => ({
      note: {},

      crea: (partita) => {
        const nuovo: Appunto = {
          id: uid(), titolo: '', testo: '', immagini: [], visibile: false,
          creato: new Date().toISOString(),
        };
        set((s) => ({ note: { ...s.note, [partita]: [nuovo, ...(s.note[partita] ?? [])] } }));
        return nuovo;
      },

      scrivi: (partita, id, patch) =>
        set((s) => ({
          note: {
            ...s.note,
            [partita]: (s.note[partita] ?? []).map((a) => (a.id === id ? { ...a, ...patch } : a)),
          },
        })),

      togli: (partita, id) =>
        set((s) => ({ note: { ...s.note, [partita]: (s.note[partita] ?? []).filter((a) => a.id !== id) } })),

      aggiungiImmagine: (partita, id, url) => {
        const a = (get().note[partita] ?? []).find((x) => x.id === id);
        if (!a) return;
        get().scrivi(partita, id, { immagini: [...a.immagini, url] });
      },

      togliImmagine: (partita, id, url) => {
        const a = (get().note[partita] ?? []).find((x) => x.id === id);
        if (!a) return;
        get().scrivi(partita, id, { immagini: a.immagini.filter((u) => u !== url) });
      },
    }),
    {
      name: 'eterea-appunti',
      /* Si salvano solo i dati: un campo che si chiamasse come un'azione
         la sostituirebbe al ricaricamento. */
      partialize: (s) => ({ note: s.note }) as any,
    },
  ),
);

/** Gli appunti di una partita che il narratore ha deciso di mostrare. */
export const inVista = (note: Appunto[]): AppuntoPubblico[] =>
  note.filter((a) => a.visibile).map(({ id, titolo, testo, immagini }) => ({ id, titolo, testo, immagini }));
