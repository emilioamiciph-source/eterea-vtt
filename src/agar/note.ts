/* ============================================================
   Gli appunti sulla mappa di Agar.

   Ogni appunto è appeso a un punto della mappa e può contenere
   cartelle, anch'esse con un nome e un testo, annidate quanto serve.
   Vivono su questo dispositivo, divisi per partita, e ogni modifica
   viene salvata nell'istante in cui la si scrive, e annotata nel
   diario, così si vede sempre che cosa è cambiato e quando.
   ============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** Una cartella dentro un appunto: nome, testo e altre cartelle. */
export interface Cartella {
  id: string;
  nome: string;
  testo: string;
  figlie: Cartella[];
}

/** Un appunto: una cartella appesa a un punto della mappa. */
export interface NotaMappa extends Cartella {
  /** posizione sulla mappa, da 0 a 1 */
  x: number;
  y: number;
  creata: string;
}

/** Una riga del diario delle modifiche. */
export interface VoceDiario {
  id: string;
  quando: string;
  /** che cosa è successo, già scritto in italiano */
  testo: string;
  /** a che cosa si riferisce: serve a raggruppare le scritture di seguito */
  chiave: string;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const nuovaCartella = (nome = 'Nuova cartella'): Cartella => ({ id: uid(), nome, testo: '', figlie: [] });

/** Quanto a lungo due modifiche uguali si fondono in una riga sola. */
const FINESTRA = 90_000;
const MAX_DIARIO = 300;

/** Applica una modifica alla cartella indicata dal percorso di identificativi. */
function trasforma(nodi: Cartella[], percorso: string[], f: (c: Cartella) => Cartella | null): Cartella[] {
  const [primo, ...resto] = percorso;
  const fuori: Cartella[] = [];
  for (const n of nodi) {
    if (n.id !== primo) { fuori.push(n); continue; }
    if (resto.length === 0) {
      const nuovo = f(n);
      if (nuovo) fuori.push(nuovo);          // null = la cartella sparisce
    } else {
      fuori.push({ ...n, figlie: trasforma(n.figlie, resto, f) });
    }
  }
  return fuori;
}

/** Cerca una cartella dal percorso. */
export function cerca(nodi: Cartella[], percorso: string[]): Cartella | null {
  const [primo, ...resto] = percorso;
  const n = nodi.find((x) => x.id === primo);
  if (!n) return null;
  return resto.length === 0 ? n : cerca(n.figlie, resto);
}

interface StatoNote {
  /** appunti per partita */
  note: Record<string, NotaMappa[]>;
  /** diario delle modifiche, dal più recente */
  diario: Record<string, VoceDiario[]>;
  /** quando si è salvato l'ultima volta, per partita */
  salvato: Record<string, string>;

  crea: (partita: string, x: number, y: number) => NotaMappa;
  scrivi: (partita: string, percorso: string[], patch: Partial<Cartella>) => void;
  aggiungi: (partita: string, percorso: string[]) => void;
  togli: (partita: string, percorso: string[]) => void;
  sposta: (partita: string, id: string, x: number, y: number) => void;
  svuotaDiario: (partita: string) => void;
}

export const useNoteAgar = create<StatoNote>()(
  persist(
    (set) => {
      /**
       * Annota nel diario. Scritture ripetute sulla stessa cosa entro un
       * minuto e mezzo non fanno righe nuove: aggiornano quella che c'è,
       * altrimenti digitare una frase riempirebbe il diario di rumore.
       */
      const annota = (s: StatoNote, partita: string, testo: string, chiave: string): Partial<StatoNote> => {
        const righe = s.diario[partita] ?? [];
        const ora = new Date();
        const prima = righe[0];
        const fondi = prima
          && prima.chiave === chiave
          && ora.getTime() - new Date(prima.quando).getTime() < FINESTRA;
        const nuove = fondi
          ? [{ ...prima, testo, quando: ora.toISOString() }, ...righe.slice(1)]
          : [{ id: uid(), quando: ora.toISOString(), testo, chiave }, ...righe];
        return {
          diario: { ...s.diario, [partita]: nuove.slice(0, MAX_DIARIO) },
          salvato: { ...s.salvato, [partita]: ora.toISOString() },
        };
      };

      return {
        note: {},
        diario: {},
        salvato: {},

        crea: (partita, x, y) => {
          const nuova: NotaMappa = {
            ...nuovaCartella('Nuovo appunto'), x, y, creata: new Date().toISOString(),
          };
          set((s) => ({
            note: { ...s.note, [partita]: [...(s.note[partita] ?? []), nuova] },
            ...annota(s, partita, 'Nuovo segnalino sulla mappa', `crea:${nuova.id}`),
          }));
          return nuova;
        },

        scrivi: (partita, percorso, patch) =>
          set((s) => {
            const prima = cerca(s.note[partita] ?? [], percorso);
            const nome = patch.nome ?? prima?.nome ?? 'appunto';
            const cosa = patch.nome !== undefined
              ? `Rinominato in «${patch.nome || 'senza nome'}»`
              : `Scritto in «${nome || 'senza nome'}»`;
            return {
              note: {
                ...s.note,
                [partita]: trasforma(s.note[partita] ?? [], percorso, (c) => ({ ...c, ...patch })) as NotaMappa[],
              },
              ...annota(s, partita, cosa, `${patch.nome !== undefined ? 'nome' : 'testo'}:${percorso.join('/')}`),
            };
          }),

        aggiungi: (partita, percorso) =>
          set((s) => {
            const dentro = cerca(s.note[partita] ?? [], percorso);
            return {
              note: {
                ...s.note,
                [partita]: trasforma(s.note[partita] ?? [], percorso,
                  (c) => ({ ...c, figlie: [...c.figlie, nuovaCartella()] })) as NotaMappa[],
              },
              ...annota(s, partita, `Nuova cartella in «${dentro?.nome || 'appunto'}»`, `aggiungi:${uid()}`),
            };
          }),

        togli: (partita, percorso) =>
          set((s) => {
            const via = cerca(s.note[partita] ?? [], percorso);
            return {
              note: {
                ...s.note,
                [partita]: trasforma(s.note[partita] ?? [], percorso, () => null) as NotaMappa[],
              },
              ...annota(s, partita, `Eliminato «${via?.nome || 'senza nome'}»`, `togli:${uid()}`),
            };
          }),

        sposta: (partita, id, x, y) =>
          set((s) => {
            const n = (s.note[partita] ?? []).find((v) => v.id === id);
            return {
              note: {
                ...s.note,
                [partita]: (s.note[partita] ?? []).map((v) => (v.id === id ? { ...v, x, y } : v)),
              },
              ...annota(s, partita, `Spostato «${n?.nome || 'segnalino'}»`, `sposta:${id}`),
            };
          }),

        svuotaDiario: (partita) => set((s) => ({ diario: { ...s.diario, [partita]: [] } })),
      };
    },
    {
      name: 'eterea-note-agar',
      version: 2,
      /* Si salvano solo i dati: un campo che si chiamasse come un'azione
         la sostituirebbe al ricaricamento. */
      partialize: (s) => ({ note: s.note, diario: s.diario, salvato: s.salvato }) as any,
    },
  ),
);

/** Quante cartelle contiene un appunto, contando anche quelle annidate. */
export function quanteCartelle(c: Cartella): number {
  return c.figlie.length + c.figlie.reduce((t, f) => t + quanteCartelle(f), 0);
}
