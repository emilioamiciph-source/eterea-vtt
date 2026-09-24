/* ============================================================
   ETEREA · Motore dadi (Logo Dice System)
   Regole dal Quickstarter (vedi docs/eterea-vtt-modello-dati.md §1).
   ============================================================ */

/** Faccia di un dado-logo: su un d6, 4-5-6 valgono come logo, 1-2-3 come vuota. */
export interface LogoFace {
  /** valore fisico del d6 (1-6) */
  value: number;
  /** true se la faccia mostra il logo di Eterea (valore >= 4) */
  isLogo: boolean;
}

export type Livello =
  | 'straordinario-successo'
  | 'pieno-successo'
  | 'lieve-successo'
  | 'lieve-fallimento'
  | 'pieno-fallimento'
  | 'straordinario-fallimento';

export interface ProvaResult {
  faces: LogoFace[];
  loghi: number;
  gdd: number;
  success: boolean;
  /** Grado di Successo (>0) o Grado di Fallimento (<0). Positivo = loghi oltre il necessario. */
  grado: number;
  livello: Livello;
}

/** Soglia: su un d6 il logo compare con 4, 5 o 6. */
export const LOGO_THRESHOLD = 4;

function rollD6(): number {
  return Math.floor(Math.random() * 6) + 1;
}

/** Lancia un singolo dado-logo. */
export function rollLogoFace(): LogoFace {
  const value = rollD6();
  return { value, isLogo: value >= LOGO_THRESHOLD };
}

/** Lancia un pool di `n` dadi-logo (n = Livello Totale eventualmente modificato). */
export function rollLogoPool(n: number): LogoFace[] {
  const count = Math.max(0, Math.floor(n));
  return Array.from({ length: count }, rollLogoFace);
}

export function countLoghi(faces: LogoFace[]): number {
  return faces.reduce((acc, f) => acc + (f.isLogo ? 1 : 0), 0);
}

/**
 * Classifica un grado (loghi - loghi necessari) nei livelli del manuale.
 * grado >= 3 → Straordinario; 2 → Pieno; 1 → Lieve; 0/-1 → Fall. Lieve; -2 → Pieno; <=-3 → Straordinario.
 */
export function classifica(grado: number): Livello {
  if (grado >= 3) return 'straordinario-successo';
  if (grado === 2) return 'pieno-successo';
  if (grado === 1) return 'lieve-successo';
  if (grado === 0 || grado === -1) return 'lieve-fallimento';
  if (grado === -2) return 'pieno-fallimento';
  return 'straordinario-fallimento';
}

export const LIVELLO_LABEL: Record<Livello, string> = {
  'straordinario-successo': 'Successo Straordinario',
  'pieno-successo': 'Successo Pieno',
  'lieve-successo': 'Successo Lieve',
  'lieve-fallimento': 'Fallimento Lieve',
  'pieno-fallimento': 'Fallimento Pieno',
  'straordinario-fallimento': 'Fallimento Straordinario',
};

/**
 * Prova contro un Grado di Difficoltà.
 * Successo se loghi > GdD. Grado = loghi - GdD (come da manuale, es. pag. 18:
 * "4 loghi - 3 di GdD → Successo Lieve"). Grado >= 1 = successo; <= 0 = fallimento.
 */
export function provaGdD(dice: number, gdd: number): ProvaResult {
  const faces = rollLogoPool(dice);
  const loghi = countLoghi(faces);
  const success = loghi > gdd;
  const grado = loghi - gdd;
  return { faces, loghi, gdd, success, grado, livello: classifica(grado) };
}

/** Tira `n` d6 numerati e restituisce i valori (per i danni: 1d6 x GdS + B.D.). */
export function rollD6Pool(n: number): number[] {
  const count = Math.max(0, Math.floor(n));
  return Array.from({ length: count }, rollD6);
}

/** Etichetta descrittiva del GdD secondo la scala del manuale. */
export function gddLabel(gdd: number): string {
  if (gdd <= 1) return 'Facile';
  if (gdd === 2) return 'Medio';
  if (gdd === 3) return 'Difficile';
  if (gdd === 4) return 'Molto difficile';
  if (gdd === 5) return 'Proibitivo';
  return 'Impossibile';
}
