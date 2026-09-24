/* ============================================================
   ETEREA · Tipi di dominio (data layer)
   Fonte: docs/eterea-vtt-modello-dati.md
   ============================================================ */

export const CARATTERISTICHE = [
  'carisma', 'percezione', 'coraggio', 'reattivita', 'eterea',
  'velocita', 'ingegno', 'vigore', 'manualita', 'volonta',
] as const;
export type CaratteristicaKey = (typeof CARATTERISTICHE)[number];
export type Caratteristiche = Record<CaratteristicaKey, number>;

export const CARATTERISTICA_LABEL: Record<CaratteristicaKey, string> = {
  carisma: 'Carisma',
  percezione: 'Percezione',
  coraggio: 'Coraggio',
  reattivita: 'Reattività',
  eterea: 'Eterea',
  velocita: 'Velocità',
  ingegno: 'Ingegno',
  vigore: 'Vigore',
  manualita: 'Manualità',
  volonta: 'Volontà',
};

/**
 * L'ordine con cui le Caratteristiche sono stampate nel profilo di un PnG:
 * alfabetico, diverso da quello della scheda dei personaggi.
 */
export const CARATTERISTICHE_PNG = [
  'carisma', 'coraggio', 'eterea', 'ingegno', 'manualita',
  'percezione', 'reattivita', 'velocita', 'vigore', 'volonta',
] as const;

export type Taglia = 'P' | 'M' | 'G';

export interface Weapon {
  nome: string;
  categoria: string;
  mani: 1 | 2 | null;
  /** Fattore Gittata in metri (null = solo mischia) */
  fg: number | null;
  /** Bonus al Danno */
  bd: number | null;
  taglia: Taglia | null;
  critico: number;
  costoMa: number | null;
}

export interface ArmorMaterial {
  materiale: string;
  valore: number;
  note?: string;
}

export interface ArmorPiece {
  nome: string;
  protezione: number;
  costoMa: number;
  parti: string;
}

export interface Pacchetto {
  nome: string;
  /** true = prove impossibili senza il pacchetto */
  asterisco: boolean;
  descr: string;
}

export interface Manovra {
  nome: string;
  formula?: string;
  descr: string;
}

export interface Capacita {
  nome: string;
  tipo: 'stirpe' | 'speciale';
  fonte: string; // Stirpe o Classe
  pe?: string;
  descr: string;
}

export interface Attacco {
  nome: string;
  bd?: number;
  critico?: number;
  fg?: number | null;
  note?: string;
}

export type CreaturaTipo = 'creatura' | 'png';

/* ---- Profilo di un PnG (Appendice III del manuale) ---- */

/** Taglia del PnG: decide il modificatore di Vitalità. */
export const TAGLIE_PNG = ['piccola', 'media', 'grande'] as const;
export type TagliaPnG = (typeof TAGLIE_PNG)[number];
/** «I rispettivi modificatori di taglia sono 5, 10 e 15». */
export const MOD_TAGLIA: Record<TagliaPnG, number> = { piccola: 5, media: 10, grande: 15 };

/**
 * I tre livelli di competenza che nei PnG sostituiscono i Pacchetti di Studio.
 * Nelle prove si usa il Medio; l'Alto se una Parola Chiave è un vantaggio,
 * il Basso se è uno svantaggio.
 */
export interface Competenza { alto: number; medio: number; basso: number }
export const LIVELLI_COMPETENZA = ['alto', 'medio', 'basso'] as const;
export type LivelloCompetenza = (typeof LIVELLI_COMPETENZA)[number];
export const LIVELLO_LABEL: Record<LivelloCompetenza, string> = {
  alto: 'Alto', medio: 'Medio', basso: 'Basso',
};

/**
 * Un punteggio di Caratteristica di un PnG.
 * `null` è il «-» del manuale: il PnG non può compiere prove su quella
 * Caratteristica per via della sua natura. `undefined` è invece un valore
 * ancora da inserire.
 */
export type PuntoCaratteristica = number | null;

/**
 * I due modi in cui il manuale stampa un profilo: quello dei PnG e delle
 * creature, e quello dei simulacri astridei — i golem — che al posto di
 * Caratteristiche e competenze hanno sigillo, struttura e nucleo.
 */
export type FormatoProfilo = 'png' | 'simulacro';

export interface Creatura {
  id: string;
  nome: string;
  tipo: CreaturaTipo;
  formato?: FormatoProfilo;
  /** testo di apertura del profilo, come sul manuale */
  descrizione?: string;
  taglia?: TagliaPnG;
  caratteristiche: Partial<Record<CaratteristicaKey, PuntoCaratteristica>>;
  /** Alto / Medio / Basso: sostituiscono i Pacchetti di Studio */
  competenza: Competenza;
  vitalita: number;
  vitalitaMax: number;
  /** Reattività + Velocità */
  iniziativaBonus?: number;
  /** movimento tattico in metri; `null` è il «-» di chi non si sposta */
  movimentoBase?: number | null;
  /** vista al buio, in metri */
  infravisione?: number;
  /** la protezione del corpo, riportata in cima al profilo */
  valoreArmatura?: number;
  /** valore armatura per parte del corpo (il manichino del manuale) */
  armatura?: Record<string, number>;
  /** ambiente preferito, per creature non civilizzate e animali */
  habitat?: string;
  /** la ricompensa che si ottiene sconfiggendolo */
  tesori?: string;
  /** quanti esemplari si possono incontrare nello stesso luogo */
  esemplari?: string;
  attacchi: Attacco[];
  capacitaStirpe?: string[];
  capacitaSpeciali?: string[];
  manovre?: string[];
  paroleChiave: string[];
  /** solo per chi ha Presenza Terrificante: è il GdD della prova di Coraggio */
  bestialita?: number;

  /* ---- solo per i simulacri astridei (formato: 'simulacro') ---- */
  /** il sigillo che ne definisce la funzione: militare, arma, … */
  sigillo?: string;
  /** livello totale del costrutto, usato al posto delle competenze */
  livelloTotale?: number;
  livelloPercezione?: number;
  /** la «vitalità» di un costrutto */
  puntiStruttura?: number;
  /** carica del nucleo, con la sua taglia */
  nucleo?: string;
  /** quante azioni compie per round */
  azioni?: number;
  note?: string;
  immagine?: string;
  /** seed di manuale (non cancellabile dall'utente) vs creato dall'utente */
  seed?: boolean;
  /** profilo ancora incompleto: mancano dati dal manuale */
  daCompletare?: boolean;
}

/* ---- Scheda personaggio ufficiale (replica di "Nuova scheda bianca") ---- */

export interface ArmaSlot { nome: string; lv: number; bd: number; crit: number; por: string; fg: string; }
export interface CapacitaInnata { nome: string; lv: number; bl: string; }
export interface ItemInv { qta: string; oggetto: string; ing: number }

export const CONTENITORI = ['abiti', 'zaino', 'cintura', 'armi', 'armatura', 'tasche', 'nascosti', 'generico'] as const;
export type ContenitoreKey = (typeof CONTENITORI)[number];
export const CONTENITORE_LABEL: Record<ContenitoreKey, string> = {
  abiti: 'Abiti',
  zaino: 'Zaino o borsa',
  cintura: 'Cintura',
  armi: 'Armi',
  armatura: "Parti d'armatura",
  tasche: 'Tasche e contenitori',
  nascosti: 'Oggetti nascosti',
  generico: 'Generico',
};

/** Scheda personaggio giocabile — replica fedele della scheda cartacea ufficiale. */
export interface Personaggio {
  id: string;
  // Anagrafica
  nomeGiocatore: string;
  nome: string; // nome del personaggio
  stirpe: string;
  classe: string;
  genere: string;
  eta: number | '';
  // Caratteristiche e speciali
  caratteristiche: Caratteristiche;
  fortuna: number;
  fama: number;
  trauma: number;
  monO: number; // Monete d'oro
  monA: number; // Monete d'argento
  cibo: number;
  acqua: number;
  malus: number;
  // Stati
  condizioni: { stanco: boolean; stordito: boolean; sanguinante: boolean };
  // Risorse / combattimento
  energia: number;
  energiaMax: number;
  vitalita: number;
  vitalitaMax: number;
  iniziativa: number;
  movimento: number;
  schivata: number;
  munizioni: number;
  manovreCombattimento: string;
  // Progressione
  puntiEsperienza: number;
  libri: number;
  puntiStudio: number;
  maestro: string;
  // Capacità
  pacchetti: { nome: string; livello: number }[];
  capacitaInnate: CapacitaInnata[];
  capacitaStirpe: string[];
  capacitaSpeciali: string[];
  // Armi (3 slot)
  armi: ArmaSlot[];
  // Descrittivi
  aspettoFisico: string;
  occhi: string;
  capelli: string;
  peso: string;
  altezza: string;
  data: string;
  origini: string;
  luogo: string;
  biografia: string;
  alleati: string;
  psicosi: string;
  // Inventario e note
  inventario: Record<ContenitoreKey, ItemInv[]>;
  malusIngombro: number;
  note: string;
}

export interface Pregen {
  nome: string;
  stirpe: string;
  classe: string;
  eta: number;
  altezza: string;
  peso: string;
  occhi: string;
  capelli: string;
  descrizione: string;
  caratteristiche: Caratteristiche;
  vitalita: number;
  puntiEnergia: number;
  iniziativa: number;
  movimentoBase: number;
  pacchetti: { nome: string; livello: number }[];
  capacitaStirpe: string[];
  manovre: string[];
  capacitaSpeciali: string[];
  equipaggiamento: string[];
  immagine?: string;
}
