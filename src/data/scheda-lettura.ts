/* ============================================================
   Lettura della scheda: dai valori scritti sulle caselle al
   personaggio che il motore di combattimento sa usare.
   Le chiavi (car.reattivita, arma.1.bd, pv.t …) sono quelle
   assegnate da scripts/schede-semantica.py.
   ============================================================ */
import type { Caratteristiche, ArmaSlot } from '@/data/types';
import { CARATTERISTICHE } from '@/data/types';
import type { ValoriScheda } from '@/store/scheda';

/** Numero scritto in una casella: accetta «3», «+2», «4 (5)», vuoto → 0. */
export function numero(v: string | undefined): number {
  if (!v) return 0;
  const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? Math.round(Number(m[0])) : 0;
}

const testo = (v: string | undefined) => (v ?? '').trim();

export interface ArmaScheda extends ArmaSlot { por: string; fg: string }

export interface SchedaLetta {
  nome: string;
  giocatore: string;
  stirpe: string;
  classe: string;
  caratteristiche: Caratteristiche;
  pacchetti: { nome: string; livello: number }[];
  corsaAgilita: number;
  armi: ArmaScheda[];
  vitalita: number; vitalitaMax: number;
  energia: number; energiaMax: number;
  iniziativa: number;
  movimento: number;
  schivata: number;
  munizioni: number;
  malus: number;
  condizioni: { stanco: boolean; sanguinante: boolean; stordito: boolean; rallentato: boolean };
  /** protezione di ciascun punto della sagoma (18 punti, 0 = scoperto) */
  protezioni: number[];
  /** protezione media delle parti effettivamente coperte */
  armatura: number;
  /** quante caselle risultano compilate: serve a capire se la scheda è viva */
  compilate: number;
}

/** Vero quando nella casella c'è qualcosa: uno zero scritto è un valore. */
const scritto = (v: string | undefined) => (v ?? '').trim() !== '';

/**
 * Coppia di caselle «T» e «M»: si usa la maggiore come massimo, senza
 * dover sapere quale delle due lettere indichi il totale.
 *
 * Si guardano le caselle e non i numeri perché vuoto e zero non sono la
 * stessa cosa: una casella vuota non dice niente e si eredita l'altra,
 * uno zero scritto vuol dire zero — un personaggio a terra. Prima erano
 * indistinguibili, e chi arrivava a zero vitalità la vedeva tornare al
 * massimo sul segnalino.
 */
function coppia(a: string | undefined, b: string | undefined): [number, number] {
  const na = scritto(a) ? numero(a) : null;
  const nb = scritto(b) ? numero(b) : null;
  if (na === null && nb === null) return [0, 0];
  if (na === null) return [nb as number, nb as number];
  if (nb === null) return [na, na];
  return [Math.min(na, nb), Math.max(na, nb)];
}

export function leggiScheda(v: ValoriScheda): SchedaLetta {
  const caratteristiche = Object.fromEntries(
    CARATTERISTICHE.map((k) => [k, numero(v[`car.${k}`])]),
  ) as Caratteristiche;

  const pacchetti: { nome: string; livello: number }[] = [];
  for (let i = 1; i <= 13; i++) {
    const nome = testo(v[`pac.${i}.nome`]);
    if (nome) pacchetti.push({ nome, livello: numero(v[`pac.${i}.lv`]) });
  }

  const armi: ArmaScheda[] = [];
  for (let i = 1; i <= 3; i++) {
    const nome = testo(v[`arma.${i}.nome`]);
    if (!nome) continue;
    armi.push({
      nome,
      lv: numero(v[`arma.${i}.lv`]),
      bd: numero(v[`arma.${i}.bd`]),
      crit: numero(v[`arma.${i}.crit`]),
      por: testo(v[`arma.${i}.por`]),
      fg: testo(v[`arma.${i}.fg`]),
    });
  }

  const protezioni = Array.from({ length: 18 }, (_, i) => numero(v[`corpo.${i + 1}`]));
  const coperte = protezioni.filter((p) => p > 0);
  const armatura = coperte.length ? Math.floor(coperte.reduce((a, b) => a + b, 0) / coperte.length) : 0;

  const [vitalita, vitalitaMax] = coppia(v['pv.t'], v['pv.m']);
  const [energia, energiaMax] = coppia(v['pe.t'], v['pe.m']);

  return {
    nome: testo(v['id.nome']),
    giocatore: testo(v['id.giocatore']),
    stirpe: testo(v['id.stirpe']),
    classe: testo(v['id.classe']),
    caratteristiche,
    pacchetti,
    corsaAgilita: pacchetti.find((p) => /corsa\s*e\s*agilit/i.test(p.nome))?.livello
      ?? numero(v['comb.schivata']),
    armi,
    vitalita, vitalitaMax,
    energia, energiaMax,
    iniziativa: numero(v['comb.iniziativa']),
    movimento: numero(v['comb.movimento']),
    schivata: numero(v['comb.schivata']),
    munizioni: numero(v['comb.munizioni']),
    malus: numero(v['comb.malus']),
    condizioni: {
      stanco: v['cond.stanco'] === '1',
      sanguinante: v['cond.sanguinante'] === '1',
      stordito: v['cond.stordito'] === '1',
      rallentato: v['cond.rallentato'] === '1',
    },
    protezioni,
    armatura,
    compilate: Object.values(v).filter((x) => x !== '').length,
  };
}

/** Vero quando la scheda ha abbastanza dati per combattere. */
export function schedaGiocabile(s: SchedaLetta) {
  return Boolean(s.nome) || s.vitalitaMax > 0 || s.armi.length > 0;
}
