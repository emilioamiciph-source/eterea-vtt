/* ============================================================
   Le schede del personaggio.

   · Ogni scheda appartiene a una partita (o allo scaffale personale).
   · In una partita si possono tenere quante schede si vuole, ma una
     sola per volta è ATTIVA: è quella che il tavolo usa davvero.
   · I valori sono salvati con un NOME (car.reattivita, arma.1.bd …),
     così le due impaginazioni, mobile e desktop, mostrano gli
     stessi dati.
   · Si scrive sempre prima sul dispositivo: la scheda funziona anche
     senza rete e si riallinea al server appena torna la linea.
   ============================================================ */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type FormatoScheda = 'mobile' | 'desktop';

/** Uno schermo stretto (telefono) o largo (tablet e computer). */
export type ClasseSchermo = 'stretto' | 'largo';
export const LARGHEZZA_STRETTO = 820;
export const classeSchermo = (): ClasseSchermo =>
  (typeof window !== 'undefined' && window.innerWidth <= LARGHEZZA_STRETTO ? 'stretto' : 'largo');
export type ValoriScheda = Record<string, string>;

/** Scaffale delle schede non legate a nessuna partita. */
export const PERSONALE = 'personale';

export interface Scheda {
  id: string;
  /** id della partita, oppure PERSONALE */
  partita: string;
  nome: string;
  valori: ValoriScheda;
  /** ritratto associato alla scheda */
  immagine?: string | null;
  /** nome del personaggio del manuale da cui è nata, se è il caso */
  origine?: string | null;
  aggiornata: string;
  sincronizzata?: string;
  /** id sul server, quando è già stata inviata */
  remota?: string;
}

interface StatoScheda {
  schede: Record<string, Scheda>;
  /** per ogni partita, la scheda in uso */
  attive: Record<string, string | null>;
  /** la scheda aperta nell'editor */
  aperta: string | null;
  /* L'impaginazione si ricorda separatamente per schermi stretti e larghi:
     la scheda A4 su un telefono ha caselle alte 8 px, illeggibili, e chi
     l'aveva scelta dal computer se la ritrovava anche lì. */
  formati: Record<ClasseSchermo, FormatoScheda | null>;
  /** cresce quando i valori cambiano in blocco: le caselle vanno ridisegnate */
  revisione: number;

  crea: (partita: string, dati?: Partial<Omit<Scheda, 'id' | 'partita'>>) => Scheda;
  apri: (id: string | null) => void;
  rinomina: (id: string, nome: string) => void;
  elimina: (id: string) => void;
  duplica: (id: string) => Scheda | null;
  /** porta una scheda in un'altra raccolta (partita o scaffale personale) */
  sposta: (id: string, partita: string) => void;
  scegliFormato: (f: FormatoScheda, dove?: ClasseSchermo) => void;

  scrivi: (campo: string, valore: string) => void;
  svuota: (id?: string) => void;
  cambiaImmagine: (id: string, immagine: string | null) => void;
  sostituisci: (id: string, valori: ValoriScheda, immagine?: string | null) => void;

  attiva: (partita: string, id: string | null) => void;
  schedaAttiva: (partita: string) => Scheda | undefined;
  diPartita: (partita: string) => Scheda[];

  /** aggiornamenti provenienti dal server */
  adottaRemota: (s: Scheda) => void;
  segnaSincronizzata: (id: string, quando: string) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const adesso = () => new Date().toISOString();

export const useScheda = create<StatoScheda>()(
  persist(
    (set, get) => ({
      schede: {},
      attive: {},
      aperta: null,
      formati: { stretto: null, largo: null },
      revisione: 0,

      crea: (partita, dati = {}) => {
        const s: Scheda = {
          id: uid(),
          partita,
          nome: dati.nome || 'Nuova scheda',
          valori: dati.valori ? { ...dati.valori } : {},
          immagine: dati.immagine ?? null,
          origine: dati.origine ?? null,
          aggiornata: adesso(),
        };
        set((st) => {
          const attive = { ...st.attive };
          // se in questa partita non c'è ancora nulla di attivo, lo diventa
          if (!attive[partita]) attive[partita] = s.id;
          return { schede: { ...st.schede, [s.id]: s }, attive, aperta: s.id, revisione: st.revisione + 1 };
        });
        return s;
      },

      apri: (id) => set({ aperta: id, revisione: get().revisione + 1 }),

      rinomina: (id, nome) =>
        set((st) => (st.schede[id]
          ? { schede: { ...st.schede, [id]: { ...st.schede[id], nome, aggiornata: adesso() } } }
          : st)),

      elimina: (id) =>
        set((st) => {
          const schede = { ...st.schede };
          const via = schede[id];
          delete schede[id];
          const attive = { ...st.attive };
          if (via && attive[via.partita] === id) attive[via.partita] = null;
          return {
            schede, attive,
            aperta: st.aperta === id ? null : st.aperta,
            revisione: st.revisione + 1,
          };
        }),

      duplica: (id) => {
        const orig = get().schede[id];
        if (!orig) return null;
        return get().crea(orig.partita, {
          nome: `${orig.nome} (copia)`,
          valori: orig.valori,
          immagine: orig.immagine,
          origine: orig.origine,
        });
      },

      sposta: (id, partita) =>
        set((st) => {
          const s = st.schede[id];
          if (!s || s.partita === partita) return st;
          const attive = { ...st.attive };
          if (attive[s.partita] === id) attive[s.partita] = null;   // non è più in uso dov'era
          if (!attive[partita]) attive[partita] = id;               // se là non c'è nulla, lo diventa
          return {
            schede: { ...st.schede, [id]: { ...s, partita, aggiornata: adesso() } },
            attive, revisione: st.revisione + 1,
          };
        }),

      scegliFormato: (formato, dove) =>
        set((st) => ({ formati: { ...st.formati, [dove ?? classeSchermo()]: formato } })),

      scrivi: (campo, valore) =>
        set((st) => {
          const id = st.aperta;
          if (!id || !st.schede[id]) return st;
          const corrente = st.schede[id];
          const valori = { ...corrente.valori };
          if (valore) valori[campo] = valore;
          else delete valori[campo];
          // il nome della scheda segue quello scritto sul foglio
          const nome = campo === 'id.nome' && valore ? valore : corrente.nome;
          return { schede: { ...st.schede, [id]: { ...corrente, valori, nome, aggiornata: adesso() } } };
        }),

      svuota: (id) =>
        set((st) => {
          const chiave = id ?? st.aperta;
          if (!chiave || !st.schede[chiave]) return st;
          return {
            schede: { ...st.schede, [chiave]: { ...st.schede[chiave], valori: {}, aggiornata: adesso() } },
            revisione: st.revisione + 1,
          };
        }),

      cambiaImmagine: (id, immagine) =>
        set((st) => (st.schede[id]
          ? { schede: { ...st.schede, [id]: { ...st.schede[id], immagine, aggiornata: adesso() } } }
          : st)),

      sostituisci: (id, valori, immagine) =>
        set((st) => {
          if (!st.schede[id]) return st;
          const s = { ...st.schede[id], valori: { ...valori }, aggiornata: adesso() };
          if (immagine !== undefined) s.immagine = immagine;
          if (valori['id.nome']) s.nome = valori['id.nome'];
          return { schede: { ...st.schede, [id]: s }, revisione: st.revisione + 1 };
        }),

      attiva: (partita, id) => set((st) => ({ attive: { ...st.attive, [partita]: id } })),

      schedaAttiva: (partita) => {
        const id = get().attive[partita];
        return id ? get().schede[id] : undefined;
      },

      diPartita: (partita) =>
        Object.values(get().schede)
          .filter((s) => s.partita === partita)
          .sort((a, b) => a.nome.localeCompare(b.nome, 'it')),

      adottaRemota: (s) =>
        set((st) => ({ schede: { ...st.schede, [s.id]: s }, revisione: st.revisione + 1 })),

      segnaSincronizzata: (id, quando) =>
        set((st) => (st.schede[id]
          ? { schede: { ...st.schede, [id]: { ...st.schede[id], sincronizzata: quando } } }
          : st)),
    }),
    {
      name: 'eterea-scheda',
      version: 5,

      /* Si salvano SOLO i dati, mai le azioni: un campo salvato che si
         chiamasse come un'azione la sostituirebbe al ricaricamento, e da
         quel momento non funzionerebbe più nulla. È già successo con
         «attiva», che nella versione 2 era il nome della partita aperta. */
      partialize: (s) => ({
        schede: s.schede,
        attive: s.attive,
        formati: s.formati,
        // «aperta» resta fuori di proposito: riaprendo la sezione si deve
        // vedere l'elenco delle schede, non l'ultima aperta.
      }) as any,

      /** Le versioni precedenti tenevano una sola scheda per partita. */
      migrate: (vecchio: any, versione) => {
        if (!vecchio) return vecchio;
        // dalla 3 in poi cambia solo la pulizia dei campi di troppo
        if (versione >= 3) {
          return {
            schede: vecchio.schede ?? {},
            attive: vecchio.attive ?? {},
            // la vecchia scelta unica vale per gli schermi larghi; il telefono sceglie da sé
            formati: vecchio.formati ?? { stretto: null, largo: vecchio.formato ?? null },
          };
        }
        const schede: Record<string, Scheda> = {};
        const attive: Record<string, string | null> = {};
        for (const [partita, s] of Object.entries<any>(vecchio.schede ?? {})) {
          const id = Math.random().toString(36).slice(2, 10);
          schede[id] = {
            id, partita,
            nome: s?.valori?.['id.nome'] || (partita === PERSONALE ? 'La mia scheda' : 'Scheda della partita'),
            valori: s?.valori ?? {},
            immagine: null, origine: null,
            aggiornata: s?.aggiornata ?? adesso(),
            sincronizzata: s?.sincronizzata,
          };
          attive[partita] = id;
        }
        return { schede, attive, formati: { stretto: null, largo: vecchio.formato ?? null } };
      },
    },
  ),
);

/** Quante caselle risultano compilate. */
export const contaCompilati = (v: ValoriScheda) => Object.values(v).filter((x) => x !== '').length;
