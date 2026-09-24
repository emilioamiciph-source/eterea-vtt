/* ============================================================
   ETEREA · Le regole del profilo di un PnG (Appendice III).

   Qui vivono i conti che il manuale detta a parole: come nasce la
   Vitalità, come nasce l'Iniziativa, quale livello di competenza
   entra in una prova e quale Grado di Difficoltà ne deriva.
   ============================================================ */
import {
  MOD_TAGLIA, type Creatura, type Competenza, type LivelloCompetenza,
  type CaratteristicaKey, type PuntoCaratteristica,
} from './types';

/** «Vitalità: Eterea + Vigore + il modificatore di taglia.» */
export function vitalitaDaProfilo(c: Pick<Creatura, 'caratteristiche' | 'taglia'>): number {
  const eterea = punto(c.caratteristiche.eterea) ?? 0;
  const vigore = punto(c.caratteristiche.vigore) ?? 0;
  return eterea + vigore + (c.taglia ? MOD_TAGLIA[c.taglia] : 0);
}

/** «Iniziativa: Reattività + Velocità.» */
export function iniziativaDaProfilo(c: Pick<Creatura, 'caratteristiche'>): number {
  return (punto(c.caratteristiche.reattivita) ?? 0) + (punto(c.caratteristiche.velocita) ?? 0);
}

/** Il valore usabile di una Caratteristica: «-» e vuoto non contano. */
export const punto = (v: PuntoCaratteristica | undefined): number | null =>
  typeof v === 'number' ? v : null;

/** Vero quando il manuale segna «-»: su quella Caratteristica non si tira. */
export const precluso = (c: Creatura, k: CaratteristicaKey) => c.caratteristiche[k] === null;

/**
 * Il peso di una Parola Chiave nella prova in corso.
 * Il narratore decide: di norma Medio, Alto se la parola è un vantaggio,
 * Basso se è uno svantaggio.
 */
export type PesoParola = 'vantaggio' | 'neutro' | 'svantaggio';

export const livelloPerParola = (peso: PesoParola): LivelloCompetenza =>
  peso === 'vantaggio' ? 'alto' : peso === 'svantaggio' ? 'basso' : 'medio';

/** Il livello di competenza da sommare alla Caratteristica. */
export const valoreCompetenza = (comp: Competenza, livello: LivelloCompetenza) => comp[livello];

/**
 * Il livello totale di una prova: competenza + Caratteristica.
 * È il numero che il manuale chiede «comprensivo della Parola Chiave».
 */
export function livelloTotale(
  c: Creatura, k: CaratteristicaKey, livello: LivelloCompetenza = 'medio',
): number | null {
  const car = punto(c.caratteristiche[k]);
  if (car === null) return null;   // il PnG non può compiere quella prova
  return car + valoreCompetenza(c.competenza, livello);
}

/** La tabella del manuale: dal livello totale al Grado di Difficoltà. */
export function gddDaLivelloTotale(totale: number): number {
  if (totale <= 0) return 0;
  if (totale <= 3) return 1;
  if (totale <= 6) return 2;
  if (totale <= 8) return 3;
  if (totale <= 10) return 4;
  if (totale <= 12) return 5;
  return 6;
}

/** Le soglie, per mostrarle al narratore così come sono stampate. */
export const TABELLA_GDD: { livello: string; gdd: number }[] = [
  { livello: '0', gdd: 0 },
  { livello: 'da 1 a 3', gdd: 1 },
  { livello: 'da 4 a 6', gdd: 2 },
  { livello: 'da 7 a 8', gdd: 3 },
  { livello: 'da 9 a 10', gdd: 4 },
  { livello: 'da 11 a 12', gdd: 5 },
  { livello: 'da 13 in su', gdd: 6 },
];

/**
 * Un profilo vuoto, già nell'ordine del manuale: è il punto di partenza
 * quando il narratore crea un PnG da zero.
 */
export function profiloVuoto(id: string, tipo: Creatura['tipo'] = 'creatura'): Creatura {
  return {
    id, nome: '', tipo,
    descrizione: '',
    taglia: 'media',
    caratteristiche: {},
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 10, vitalitaMax: 10,
    movimentoBase: 9,
    valoreArmatura: 0,
    habitat: '', tesori: '', esemplari: '',
    attacchi: [],
    capacitaStirpe: [], capacitaSpeciali: [], manovre: [],
    paroleChiave: [],
  };
}

/**
 * Riporta un profilo di vecchia forma nell'ordine dell'Appendice III.
 * Vale sia per i profili salvati sul dispositivo sia per quelli che
 * arrivano da un'esportazione precedente.
 */
export function normalizzaProfilo(vecchio: any): Creatura {
  const medio = vecchio?.competenza?.medio ?? vecchio?.livelloMedio ?? 0;
  const c: Creatura = {
    ...vecchio,
    caratteristiche: { ...(vecchio?.caratteristiche ?? {}) },
    competenza: vecchio?.competenza ?? {
      // senza altri dati, Alto e Basso si dispongono attorno al Medio
      alto: medio + 2, medio, basso: Math.max(0, medio - 2),
    },
    attacchi: vecchio?.attacchi ?? [],
    paroleChiave: vecchio?.paroleChiave ?? [],
    valoreArmatura: vecchio?.valoreArmatura ?? vecchio?.armatura?.corpo ?? 0,
  };
  delete (c as any).livelloMedio;
  return c;
}
