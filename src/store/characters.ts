import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Personaggio, Caratteristiche, ArmaSlot, ItemInv, ContenitoreKey, Pregen } from '@/data/types';
import { CONTENITORI, CARATTERISTICHE, type CaratteristicaKey } from '@/data/types';
import { WEAPONS, PACCHETTI } from '@/data/game';

const uid = () => Math.random().toString(36).slice(2, 10);

const norm = (s: string) => s.toLowerCase();
const words = (s: string) => norm(s).split(/[^a-zà-ù]+/).filter((w) => w.length >= 3);
/** True se due parole condividono il prefisso (4 char, o 3 per parole corte): martello↔martelli, arco↔archi. */
const affine = (a: string, b: string) =>
  a.slice(0, 4) === b.slice(0, 4) || (a.length >= 3 && b.length >= 3 && a.slice(0, 3) === b.slice(0, 3));

/**
 * Livello di combattimento del personaggio con una specifica arma:
 * cerca il Pacchetto "Combattimento-<famiglia>" pertinente all'arma e ne restituisce il livello.
 */
export function combatLevelForWeapon(weaponName: string, pacchetti: { nome: string; livello: number }[]): number {
  const wWords = words(weaponName);
  // aggiunge la categoria dell'arma dalla tabella (es. "Martello a due mani" → "Martelli")
  const w = WEAPONS.find((x) => affine(norm(x.nome).split(' ')[0], wWords[0] ?? ''));
  if (w) wWords.push(...words(w.categoria));

  let best = 0;
  for (const p of pacchetti) {
    const m = norm(p.nome).match(/^combattimento[-\s]*(.+)$/);
    if (!m) continue;
    const famWords = m[1].split(/[^a-z]+/).filter((x) => x.length >= 3);
    if (famWords.some((fw) => wWords.some((ww) => affine(fw, ww)))) best = Math.max(best, p.livello);
  }
  return best;
}

const ZERO_CAR: Caratteristiche = {
  carisma: 1, percezione: 1, coraggio: 1, reattivita: 1, eterea: 1,
  velocita: 1, ingegno: 1, vigore: 1, manualita: 1, volonta: 1,
};

const emptyInventario = (): Record<ContenitoreKey, ItemInv[]> => {
  const vuoto = {} as Record<ContenitoreKey, ItemInv[]>;
  for (const k of CONTENITORI) vuoto[k] = [];
  return vuoto;
};

const emptyArma = (): ArmaSlot => ({ nome: '', lv: 0, bd: 0, crit: 0, por: '', fg: '' });

/** Estrae "(critico X/B.D. +Y)" dal nome equip e collega il Lv al Pacchetto di combattimento. */
function parseArma(nome: string, pacchetti: { nome: string; livello: number }[]): ArmaSlot {
  const crit = nome.match(/critico\s*(\d+)/i);
  const bd = nome.match(/B\.?D\.?\s*\+?(-?\d+)/i);
  const pulito = nome.replace(/\s*\(.*?\)\s*/g, '').trim();
  return { nome: pulito, lv: combatLevelForWeapon(pulito, pacchetti), bd: bd ? Number(bd[1]) : 0, crit: crit ? Number(crit[1]) : 0, por: '', fg: '' };
}

export function pregenToPersonaggio(p: Pregen): Personaggio {
  // separa armi ed equipaggiamento generico
  const armi: ArmaSlot[] = [];
  const generico: ItemInv[] = [];
  let monA = 0;
  for (const item of p.equipaggiamento) {
    const money = item.match(/Monete d'argento\s*(\d+)/i);
    if (money) { monA = Number(money[1]); continue; }
    if (/\(critico/i.test(item) && armi.length < 3) { armi.push(parseArma(item, p.pacchetti)); continue; }
    generico.push({ qta: '1', oggetto: item, ing: 0 });
  }
  while (armi.length < 3) armi.push(emptyArma());

  const inv = emptyInventario();
  inv.generico = generico;

  return {
    id: uid(),
    nomeGiocatore: '',
    nome: p.nome, stirpe: p.stirpe, classe: p.classe, genere: '', eta: p.eta,
    caratteristiche: { ...p.caratteristiche },
    fortuna: 0, fama: 0, trauma: 0, monO: 0, monA, cibo: 0, acqua: 0, malus: 0,
    condizioni: { stanco: false, stordito: false, sanguinante: false },
    energia: p.puntiEnergia, energiaMax: p.puntiEnergia,
    vitalita: p.vitalita, vitalitaMax: p.vitalita,
    iniziativa: p.iniziativa, movimento: p.movimentoBase, schivata: 0, munizioni: 0,
    manovreCombattimento: p.manovre.join(', '),
    puntiEsperienza: 0, libri: 0, puntiStudio: 0, maestro: '',
    pacchetti: p.pacchetti.map((x) => ({ ...x })),
    capacitaInnate: [],
    capacitaStirpe: [...p.capacitaStirpe],
    capacitaSpeciali: [...p.capacitaSpeciali],
    armi,
    aspettoFisico: '', occhi: p.occhi, capelli: p.capelli, peso: p.peso, altezza: p.altezza, data: '',
    origini: '', luogo: '',
    biografia: p.descrizione, alleati: '', psicosi: '',
    inventario: inv, malusIngombro: 0, note: '',
  };
}

export function blankPersonaggio(): Personaggio {
  return {
    id: uid(),
    nomeGiocatore: '', nome: 'Nuovo personaggio', stirpe: '', classe: '', genere: '', eta: '',
    caratteristiche: { ...ZERO_CAR },
    fortuna: 0, fama: 0, trauma: 0, monO: 0, monA: 0, cibo: 0, acqua: 0, malus: 0,
    condizioni: { stanco: false, stordito: false, sanguinante: false },
    energia: 6, energiaMax: 6, vitalita: 10, vitalitaMax: 10,
    iniziativa: 0, movimento: 6, schivata: 0, munizioni: 0, manovreCombattimento: '',
    puntiEsperienza: 0, libri: 0, puntiStudio: 0, maestro: '',
    pacchetti: [], capacitaInnate: [], capacitaStirpe: [], capacitaSpeciali: [],
    armi: [emptyArma(), emptyArma(), emptyArma()],
    aspettoFisico: '', occhi: '', capelli: '', peso: '', altezza: '', data: '', origini: '', luogo: '',
    biografia: '', alleati: '', psicosi: '',
    inventario: emptyInventario(), malusIngombro: 0, note: '',
  };
}

interface CharacterState {
  characters: Personaggio[];
  activeId: string | null;
  add: (p: Personaggio) => void;
  update: (id: string, patch: Partial<Personaggio>) => void;
  remove: (id: string) => void;
  setActive: (id: string) => void;
}

export const useCharacters = create<CharacterState>()(
  persist(
    (set) => ({
      characters: [],
      activeId: null,
      add: (p) => set((s) => ({ characters: [...s.characters, p], activeId: p.id })),
      update: (id, patch) => set((s) => ({ characters: s.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      remove: (id) =>
        set((s) => {
          const characters = s.characters.filter((c) => c.id !== id);
          return { characters, activeId: s.activeId === id ? (characters[0]?.id ?? null) : s.activeId };
        }),
      setActive: (id) => set({ activeId: id }),
    }),
    { name: 'eterea-vtt-characters-v2' },
  ),
);

/* ============================================================
   Generatore di scheda CASUALE con budget di Punti Esperienza.
   NB: le regole di progressione complete (costi XP esatti) sono nel
   Manuale completo; qui si usa un modello approssimato e trasparente.
   ============================================================ */
const STIRPI = ['Ashtar', 'Gemmidi', 'Indariani', 'Morph', 'Nebuli', 'Uomini'];
const CLASSI = ['Assassino', 'Esploratore', 'Guerriero', 'Ladro', 'Cavaliere Etereo', 'Cercatore', 'Maestro dei Flussi'];
const NOMI = ['Rauk', 'Lysah', 'Tharion', 'Arkhavel', 'Estren', 'Kael', 'Vyra', 'Doran', 'Selia', 'Bram', 'Nyx', 'Oru', 'Mira', 'Talix', 'Erin'];

const ri = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(a: T[]): T => a[ri(a.length)];
function shuffle<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = ri(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export function randomPersonaggio(xp: number): Personaggio {
  const p = blankPersonaggio();
  p.nome = `${pick(NOMI)} il Generato`;
  p.stirpe = pick(STIRPI);
  p.classe = pick(CLASSI);
  p.genere = pick(['M', 'F', '-']);
  p.eta = 18 + ri(60);
  p.puntiEsperienza = Math.max(0, Math.round(xp));

  const CAR_COST = 12;   // XP per +1 a una Caratteristica
  const PACC_COST = 8;   // XP per +1 livello di un Pacchetto
  let budget = p.puntiEsperienza;

  // ~60% del budget sulle Caratteristiche (max 5 per PG)
  let carBudget = Math.floor(budget * 0.6);
  budget -= carBudget;
  const keys = shuffle([...CARATTERISTICHE]) as CaratteristicaKey[];
  let guard = 200;
  while (carBudget >= CAR_COST && guard-- > 0) {
    if (CARATTERISTICHE.every((k) => (p.caratteristiche[k] ?? 0) >= 5)) break;
    const k = keys[ri(keys.length)];
    if ((p.caratteristiche[k] ?? 0) < 5) { p.caratteristiche[k] = (p.caratteristiche[k] ?? 0) + 1; carBudget -= CAR_COST; }
  }

  // Resto del budget sui Pacchetti di Studio (nomi puliti dai segnaposto)
  const clean = (n: string) => n.replace('<Famiglia>', pick(['Spade', 'Martelli', 'Archi', 'Asce'])).replace('<Lingua>', 'Agariano');
  const pacchScelti = shuffle(PACCHETTI).slice(0, 3 + ri(4));
  for (const pac of pacchScelti) {
    let lvl = 0;
    while (budget >= PACC_COST && lvl < 5) { budget -= PACC_COST; lvl++; }
    if (lvl > 0) p.pacchetti.push({ nome: clean(pac.nome), livello: lvl });
    if (budget < PACC_COST) break;
  }

  // Valori derivati
  const vig = p.caratteristiche.vigore ?? 1;
  const et = p.caratteristiche.eterea ?? 1;
  p.vitalitaMax = p.vitalita = Math.min(15, 9 + vig + ri(3));
  p.energiaMax = p.energia = 8 + et + (p.stirpe === 'Indariani' ? 3 : 0);
  p.iniziativa = (p.caratteristiche.reattivita ?? 0) + (p.caratteristiche.velocita ?? 0);
  p.movimento = 6 + (p.caratteristiche.velocita ?? 0);
  p.biografia = `Personaggio generato casualmente con ${p.puntiEsperienza} Punti Esperienza (build approssimata).`;
  return p;
}
