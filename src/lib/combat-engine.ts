/* ============================================================
   ETEREA · Motore di risoluzione del combattimento
   Regole dal Quickstarter, Cap. 3 (vedi docs/eterea-vtt-modello-dati.md §5).
   ============================================================ */
import { rollLogoPool, countLoghi, rollD6Pool, type LogoFace } from './dice';
import type { CombatUnit } from '@/store/combat';
import type { ArmaSlot } from '@/data/types';

export type Manovra = 'colpo-potente' | 'colpo-mirato' | 'carica' | 'stordire';

export const MANOVRA_LABEL: Record<Manovra, string> = {
  'colpo-potente': 'Colpo Potente',
  'colpo-mirato': 'Colpo Mirato',
  'carica': 'Carica',
  'stordire': 'Stordire',
};

/** Formula esatta della manovra, come da manuale (mostrata all'utente durante l'azione). */
export const MANOVRA_FORMULA: Record<Manovra, string> = {
  'colpo-potente': 'Danno = dadi + B.D. + Vigore',
  'colpo-mirato': 'Danno = dadi + B.D. + Percezione · punto vitale: −2 al tiro, soglia critico −1',
  'carica': 'Danno = dadi + B.D. + Velocità · in linea retta, max Movimento ×2',
  'stordire': 'Colpo mirato alla testa: danno virtuale vs Vitalità+Vigore. Se ≥ Vitalità → privo di sensi, altrimenti Stordito.',
};

export interface AttackInput {
  attacker: CombatUnit;
  arma: ArmaSlot;
  ranged: boolean;
  manovre: Manovra[];
  puntoVitale: boolean; // Colpo Mirato a punto vitale: −2 al tiro, soglia critico −1
  campo: number;        // Campo di battaglia −3..+3
  pe: number;           // Punti Energia/Sfida spesi → dadi extra
  malusAzione?: number; // malus per azione extra (−1 per PE speso per l'azione)
  /** livello di Pacchetto di Studio scelto per la prova (se assente usa il Lv dell'arma) */
  livelloAbilita?: number;
  /** nome del pacchetto scelto (solo per il resoconto) */
  nomeAbilita?: string;
}

export interface RollResult { faces: LogoFace[]; loghi: number; pool: number; breakdown: string }

/** Pool d'attacco = Reattività (mischia) / Percezione (distanza) + Lv arma + campo + PE − 2 (punto vitale) − malus azione extra. */
export function attackPool(inp: AttackInput): number {
  const car = inp.ranged ? inp.attacker.caratteristiche.percezione : inp.attacker.caratteristiche.reattivita;
  const abilita = inp.livelloAbilita ?? inp.arma.lv ?? 0;
  const malusMirato = inp.puntoVitale ? 2 : 0;
  return Math.max(0, (car || 0) + abilita + inp.campo + inp.pe - malusMirato - (inp.malusAzione ?? 0));
}

export function rollAttack(inp: AttackInput): RollResult {
  const pool = attackPool(inp);
  const faces = rollLogoPool(pool);
  const car = inp.ranged ? 'Percezione' : 'Reattività';
  const carVal = inp.ranged ? inp.attacker.caratteristiche.percezione : inp.attacker.caratteristiche.reattivita;
  const abilita = inp.livelloAbilita ?? inp.arma.lv ?? 0;
  const parts = [`${car} ${carVal}`, `${inp.nomeAbilita ?? 'Lv arma'} ${abilita}`];
  if (inp.campo) parts.push(`campo ${inp.campo > 0 ? '+' : ''}${inp.campo}`);
  if (inp.pe) parts.push(`PE +${inp.pe}`);
  if (inp.puntoVitale) parts.push('punto vitale −2');
  if (inp.malusAzione) parts.push(`azione extra −${inp.malusAzione}`);
  return { faces, loghi: countLoghi(faces), pool, breakdown: parts.join(' · ') };
}

export interface DefenseInput {
  defender: CombatUnit;
  tipo: 'parata' | 'schivata';
  armaLv: number;    // Lv dell'arma usata per la parata
  campo: number;
  pe: number;
  malusAzione?: number; // malus per difesa con azione extra
  auto0: boolean;    // sorpreso o senza azioni → 0 loghi
}

/** Pool di difesa = Reattività + (Lv arma per Parata / Corsa e Agilità per Schivata) + campo + PE − malus azione extra. */
export function defensePool(inp: DefenseInput): number {
  if (inp.auto0) return 0;
  const skill = inp.tipo === 'parata' ? inp.armaLv : inp.defender.corsaAgilita;
  return Math.max(0, (inp.defender.caratteristiche.reattivita || 0) + (skill || 0) + inp.campo + inp.pe - (inp.malusAzione ?? 0));
}

export function rollDefense(inp: DefenseInput): RollResult {
  if (inp.auto0) return { faces: [], loghi: 0, pool: 0, breakdown: 'sorpreso / senza azioni → 0 loghi' };
  const pool = defensePool(inp);
  const faces = rollLogoPool(pool);
  const skillName = inp.tipo === 'parata' ? 'Lv arma' : 'Corsa e Agilità';
  const skillVal = inp.tipo === 'parata' ? inp.armaLv : inp.defender.corsaAgilita;
  const parts = [`Reattività ${inp.defender.caratteristiche.reattivita}`, `${skillName} ${skillVal}`];
  if (inp.campo) parts.push(`campo ${inp.campo > 0 ? '+' : ''}${inp.campo}`);
  if (inp.pe) parts.push(`PE +${inp.pe}`);
  if (inp.malusAzione) parts.push(`azione extra −${inp.malusAzione}`);
  return { faces, loghi: countLoghi(faces), pool, breakdown: parts.join(' · ') };
}

export interface Contest { hit: boolean; gds: number; critico: boolean }

/** Contrapposta: colpo se loghi att > loghi dif. Critico se GdS ≥ 3 e loghi att ≥ soglia critico arma. */
export function resolveContest(inp: AttackInput, loghiAtt: number, loghiDif: number): Contest {
  const hit = loghiAtt > loghiDif;
  const gds = loghiAtt - loghiDif;
  const sogliaCrit = Math.max(1, (inp.arma.crit || 99) - (inp.puntoVitale ? 1 : 0));
  const critico = hit && gds >= 3 && loghiAtt >= sogliaCrit;
  return { hit, gds, critico };
}

export interface DamageResult {
  dadi: number; valori: number[]; sommaDadi: number;
  bd: number; bonusManovre: number; bonusDettaglio: string[];
  armatura: number; lordo: number; netto: number;
  virtuale: boolean;
}

/** Danno = (1d6 × GdS, max 3d6; oltre se critico) + B.D. + bonus manovre − Armatura (elusa se critico). */
export function rollDamage(inp: AttackInput, defender: CombatUnit, contest: Contest): DamageResult {
  const dadi = contest.critico ? Math.max(1, contest.gds) : Math.min(contest.gds, 3);
  const valori = rollD6Pool(dadi);
  const sommaDadi = valori.reduce((a, b) => a + b, 0);
  const bd = inp.arma.bd || 0;
  const car = inp.attacker.caratteristiche;
  let bonusManovre = 0;
  const dettaglio: string[] = [];
  if (inp.manovre.includes('colpo-potente')) { bonusManovre += car.vigore || 0; dettaglio.push(`Colpo Potente +${car.vigore || 0} (Vigore)`); }
  if (inp.manovre.includes('carica')) { bonusManovre += car.velocita || 0; dettaglio.push(`Carica +${car.velocita || 0} (Velocità)`); }
  if (inp.manovre.includes('colpo-mirato')) { bonusManovre += car.percezione || 0; dettaglio.push(`Colpo Mirato +${car.percezione || 0} (Percezione)`); }
  const virtuale = inp.manovre.includes('stordire');
  const armatura = contest.critico ? 0 : defender.armatura;
  const lordo = sommaDadi + bd + bonusManovre;
  const netto = Math.max(0, lordo - armatura);
  return { dadi, valori, sommaDadi, bd, bonusManovre, bonusDettaglio: dettaglio, armatura, lordo, netto, virtuale };
}
