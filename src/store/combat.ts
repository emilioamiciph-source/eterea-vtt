import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Caratteristiche, ArmaSlot, Personaggio, Creatura } from '@/data/types';
import { LIVELLI_COMPETENZA, LIVELLO_LABEL } from '@/data/types';
import { ritrattoPg, imgCreatura } from '@/data/art';
import type { SchedaLetta } from '@/data/scheda-lettura';

const uid = () => Math.random().toString(36).slice(2, 10);
const d6 = () => Math.floor(Math.random() * 6) + 1;

export const ZERO_CAR: Caratteristiche = {
  carisma: 0, percezione: 0, coraggio: 0, reattivita: 0, eterea: 0,
  velocita: 0, ingegno: 0, vigore: 0, manualita: 0, volonta: 0,
};

export type Fazione = 'pg' | 'png';
export type CombatPhase = 'setup' | 'sorpresa' | 'iniziativa' | 'combat';

export interface Condizioni { stanco: boolean; stordito: boolean; sanguinante: boolean }

/** Unità di combattimento normalizzata (da PG, creatura o generica). */
export interface CombatUnit {
  id: string;
  nome: string;
  fazione: Fazione;            // pg o png (per la sorpresa)
  tipo: 'pg' | 'png' | 'creatura';
  caratteristiche: Caratteristiche;
  /** livello medio delle creature (sostituisce i Pacchetti) */
  livelloMedio: number;
  /** livello in Corsa e Agilità (per la Schivata) */
  corsaAgilita: number;
  /** Pacchetti di Studio del personaggio (selezionabili nelle prove) */
  pacchetti: { nome: string; livello: number }[];
  /** illustrazione del profilo */
  immagine?: string;
  armi: ArmaSlot[];
  armatura: number;            // valore armatura del corpo
  vitalita: number; vitalitaMax: number;
  energia: number; energiaMax: number;
  iniziativaBonus: number;     // Reattività + Velocità
  // stato di combattimento
  iniziativa: number | null;   // tiro 1d6 + bonus
  iniziativaD6: number | null; // valore grezzo del d6 (per l'animazione)
  azioniUsate: number;
  condizioni: Condizioni;
  sorpreso: boolean;           // 0 loghi in difesa
  morto: boolean;
}

/* I profili dei PnG possono segnare «-» (null) su una Caratteristica:
   in combattimento quel punteggio vale zero, ma non deve entrare come
   valore nullo nei conti. */
const fullCar = (c: Partial<Record<keyof Caratteristiche, number | null>>): Caratteristiche => {
  const pieno = { ...ZERO_CAR };
  for (const [k, v] of Object.entries(c)) if (typeof v === 'number') pieno[k as keyof Caratteristiche] = v;
  return pieno;
};
const emptyArma = (): ArmaSlot => ({ nome: '', lv: 0, bd: 0, crit: 0, por: '', fg: '' });
const noCond = (): Condizioni => ({ stanco: false, stordito: false, sanguinante: false });

/** N° max di azioni: 2 gratuite, extra fino alla Velocità (Velocità ≤1 → 2). */
export const maxAzioni = (u: CombatUnit) => Math.max(2, u.caratteristiche.velocita || 0);

export function unitFromPersonaggio(p: Personaggio): CombatUnit {
  const corsa = p.pacchetti.find((x) => /corsa e agilit/i.test(x.nome))?.livello ?? 0;
  return {
    id: uid(), nome: p.nome || 'PG', fazione: 'pg', tipo: 'pg',
    caratteristiche: { ...p.caratteristiche },
    livelloMedio: 0, corsaAgilita: corsa,
    pacchetti: p.pacchetti.map((x) => ({ ...x })),
    immagine: ritrattoPg(p.nome),
    armi: p.armi.map((a) => ({ ...a })),
    armatura: 0,
    vitalita: p.vitalita, vitalitaMax: p.vitalitaMax,
    energia: p.energia, energiaMax: p.energiaMax,
    iniziativaBonus: (p.caratteristiche.reattivita || 0) + (p.caratteristiche.velocita || 0),
    iniziativa: null, iniziativaD6: null, azioniUsate: 0, condizioni: noCond(), sorpreso: false, morto: false,
  };
}

/** Un combattente costruito con i valori scritti sulla scheda del giocatore. */
export function unitFromScheda(s: SchedaLetta, nomeAlternativo?: string): CombatUnit {
  const nome = s.nome || nomeAlternativo || 'PG';
  const car = { ...s.caratteristiche };
  // l'iniziativa scritta sulla scheda ha la precedenza sul calcolo
  const bonus = s.iniziativa || (car.reattivita || 0) + (car.velocita || 0);
  return {
    id: uid(), nome, fazione: 'pg', tipo: 'pg',
    caratteristiche: car,
    livelloMedio: 0,
    corsaAgilita: s.corsaAgilita,
    pacchetti: s.pacchetti.map((p) => ({ ...p })),
    immagine: ritrattoPg(nome),
    armi: (s.armi.length ? s.armi : [emptyArma()]).map((a) => ({ ...a })),
    armatura: s.armatura,
    vitalita: s.vitalita || s.vitalitaMax, vitalitaMax: s.vitalitaMax,
    energia: s.energia || s.energiaMax, energiaMax: s.energiaMax,
    iniziativaBonus: bonus,
    iniziativa: null, iniziativaD6: null, azioniUsate: 0,
    condizioni: {
      stanco: s.condizioni.stanco,
      stordito: s.condizioni.stordito,
      sanguinante: s.condizioni.sanguinante,
    },
    sorpreso: false, morto: false,
  };
}

export function unitFromCreatura(c: Creatura, vitalitaCorrente?: number): CombatUnit {
  const car = fullCar(c.caratteristiche);
  /* Un simulacro astrideo non ha competenze: vale il suo livello totale,
     e le azioni per round sostituiscono la Velocità nel conteggio. */
  const simulacro = c.formato === 'simulacro';
  const comp = simulacro
    ? { alto: c.livelloTotale ?? 0, medio: c.livelloTotale ?? 0, basso: c.livelloTotale ?? 0 }
    : c.competenza ?? { alto: 0, medio: 0, basso: 0 };
  if (simulacro && c.azioni) car.velocita = c.azioni;
  if (simulacro && c.livelloPercezione) car.percezione = c.livelloPercezione;
  const armi: ArmaSlot[] = c.attacchi.length
    ? c.attacchi.map((a) => ({ nome: a.nome, lv: comp.medio, bd: a.bd ?? 0, crit: a.critico ?? 0, por: '', fg: a.fg != null ? String(a.fg) : '' }))
    : [emptyArma()];
  const vel = car.velocita || 2;
  return {
    id: uid(), nome: c.nome || 'PnG', fazione: 'png', tipo: c.tipo,
    caratteristiche: { ...car, velocita: vel },
    livelloMedio: comp.medio, corsaAgilita: comp.medio,
    /* I tre livelli entrano fra le voci selezionabili nella prova: di norma
       si usa il Medio, l'Alto se una Parola Chiave è un vantaggio, il Basso
       se è uno svantaggio. */
    pacchetti: LIVELLI_COMPETENZA.map((l) => ({ nome: `Competenza ${LIVELLO_LABEL[l]}`, livello: comp[l] })),
    immagine: imgCreatura(c.id),
    armi, armatura: c.valoreArmatura ?? c.armatura?.corpo ?? 0,
    vitalita: vitalitaCorrente ?? c.vitalitaMax, vitalitaMax: c.vitalitaMax,
    energia: 0, energiaMax: 0,
    iniziativaBonus: c.iniziativaBonus ?? (car.reattivita || 0) + vel,
    iniziativa: null, iniziativaD6: null, azioniUsate: 0, condizioni: noCond(), sorpreso: false, morto: false,
  };
}

export function blankUnit(fazione: Fazione): CombatUnit {
  return {
    id: uid(), nome: fazione === 'pg' ? 'Nuovo PG' : 'Nuovo PnG', fazione, tipo: fazione === 'pg' ? 'pg' : 'png',
    caratteristiche: { ...ZERO_CAR, reattivita: 2, velocita: 2 },
    livelloMedio: 0, corsaAgilita: 0, pacchetti: [],
    armi: [emptyArma()], armatura: 0,
    vitalita: 10, vitalitaMax: 10, energia: fazione === 'pg' ? 6 : 0, energiaMax: fazione === 'pg' ? 6 : 0,
    iniziativaBonus: 4, iniziativa: null, iniziativaD6: null, azioniUsate: 0, condizioni: noCond(), sorpreso: false, morto: false,
  };
}

function ordina(list: CombatUnit[]): CombatUnit[] {
  return [...list].sort((a, b) => {
    const ra = a.iniziativa ?? -Infinity, rb = b.iniziativa ?? -Infinity;
    if (rb !== ra) return rb - ra;
    if ((b.caratteristiche.velocita || 0) !== (a.caratteristiche.velocita || 0)) return (b.caratteristiche.velocita || 0) - (a.caratteristiche.velocita || 0);
    return (b.caratteristiche.reattivita || 0) - (a.caratteristiche.reattivita || 0);
  });
}

interface CombatState {
  phase: CombatPhase;
  units: CombatUnit[];
  round: number;
  turnIndex: number;
  puntiSfida: number;
  log: string[];

  setPhase: (p: CombatPhase) => void;
  addUnit: (u: CombatUnit) => void;
  updateUnit: (id: string, patch: Partial<CombatUnit>) => void;
  updateCar: (id: string, k: keyof Caratteristiche, v: number) => void;
  updateArma: (id: string, i: number, patch: Partial<ArmaSlot>) => void;
  removeUnit: (id: string) => void;
  clearAll: () => void;

  setSorpreso: (id: string, v: boolean) => void;

  rollIniziativaOne: (id: string) => number;
  setIniziativa: (id: string, v: number) => void;
  confirmIniziativa: () => void;

  passo: () => void;
  spendAzione: (id: string, n?: number) => void;
  setVitalita: (id: string, v: number) => void;
  setEnergia: (id: string, v: number) => void;
  applyDamage: (id: string, dmg: number) => void;
  toggleCondizione: (id: string, k: keyof Condizioni) => void;

  setPuntiSfida: (v: number) => void;
  addEsperienzaAiPg: () => void; // +1 PE Esperienza narrativo → solo log (PG reali nella loro scheda)

  pushLog: (msg: string) => void;
  clearLog: () => void;
}

export const useCombat = create<CombatState>()(
  persist(
    (set, get) => ({
      phase: 'setup',
      units: [],
      round: 1,
      turnIndex: 0,
      puntiSfida: 0,
      log: [],

      setPhase: (p) => set({ phase: p }),
      addUnit: (u) => set((s) => ({ units: [...s.units, u] })),
      updateUnit: (id, patch) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, ...patch } : u)) })),
      updateCar: (id, k, v) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, caratteristiche: { ...u.caratteristiche, [k]: v }, iniziativaBonus: k === 'reattivita' || k === 'velocita' ? (k === 'reattivita' ? v : u.caratteristiche.reattivita) + (k === 'velocita' ? v : u.caratteristiche.velocita) : u.iniziativaBonus } : u)) })),
      updateArma: (id, i, patch) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, armi: u.armi.map((a, j) => (j === i ? { ...a, ...patch } : a)) } : u)) })),
      removeUnit: (id) => set((s) => ({ units: s.units.filter((u) => u.id !== id) })),
      clearAll: () => set({ phase: 'setup', units: [], round: 1, turnIndex: 0, puntiSfida: 0, log: [] }),

      setSorpreso: (id, v) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, sorpreso: v } : u)) })),

      rollIniziativaOne: (id) => {
        const u = get().units.find((x) => x.id === id);
        if (!u) return 0;
        const roll = d6();
        const tot = roll + u.iniziativaBonus;
        set((s) => ({
          units: s.units.map((x) => (x.id === id ? { ...x, iniziativa: tot, iniziativaD6: roll } : x)),
          log: [`Iniziativa ${u.nome}: 1d6=${roll} +${u.iniziativaBonus} = ${tot}`, ...s.log].slice(0, 60),
        }));
        return tot;
      },
      setIniziativa: (id, v) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, iniziativa: v } : u)) })),
      confirmIniziativa: () => {
        const ordered = ordina(get().units);
        const nPg = ordered.filter((u) => u.fazione === 'pg').length;
        set({
          phase: 'combat', units: ordered, round: 1, turnIndex: 0, puntiSfida: nPg * 2,
          log: [`Round 1 · ordine iniziativa definito. Punti Sfida: ${nPg * 2}.`, ...get().log].slice(0, 60),
        });
      },

      passo: () => set((s) => {
        if (s.units.length === 0) return s;
        const next = s.turnIndex + 1;
        if (next < s.units.length) {
          const u = s.units[next];
          return { turnIndex: next, log: [`Turno di ${u.nome}`, ...s.log].slice(0, 60) };
        }
        // fine round
        const round = s.round + 1;
        const bleed: string[] = [];
        const units = s.units.map((u) => {
          let vit = u.vitalita;
          if (u.condizioni.sanguinante && vit > 0) { vit -= 1; bleed.push(`${u.nome}: sanguinamento −1 → ${vit}/${u.vitalitaMax}`); }
          return { ...u, azioniUsate: 0, sorpreso: false, vitalita: vit, morto: vit <= 0 };
        });
        return { units, round, turnIndex: 0, log: [`Round ${round}`, ...bleed, `Turno di ${units[0]?.nome ?? ''}`, ...s.log].slice(0, 60) };
      }),

      spendAzione: (id, n = 1) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, azioniUsate: Math.max(0, Math.min(maxAzioni(u), u.azioniUsate + n)) } : u)) })),
      setVitalita: (id, v) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, vitalita: v, morto: v <= 0 } : u)) })),
      setEnergia: (id, v) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, energia: Math.max(0, v) } : u)) })),
      applyDamage: (id, dmg) => set((s) => ({
        units: s.units.map((u) => {
          if (u.id !== id) return u;
          const v = Math.max(0, u.vitalita - Math.max(0, dmg));
          return { ...u, vitalita: v, morto: v <= 0 };
        }),
      })),
      toggleCondizione: (id, k) => set((s) => ({ units: s.units.map((u) => (u.id === id ? { ...u, condizioni: { ...u.condizioni, [k]: !u.condizioni[k] } } : u)) })),

      setPuntiSfida: (v) => set({ puntiSfida: Math.max(0, v) }),
      addEsperienzaAiPg: () => set((s) => ({ log: [`✨ Punto Sfida speso: +1 Punto Esperienza ai PG coinvolti.`, ...s.log].slice(0, 60) })),

      pushLog: (msg) => set((s) => ({ log: [msg, ...s.log].slice(0, 60) })),
      clearLog: () => set({ log: [] }),
    }),
    { name: 'eterea-vtt-combat-v2' },
  ),
);
