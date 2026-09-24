/* ============================================================
   Dal personaggio alle caselle della scheda.

   È il percorso inverso di scheda-lettura.ts: prende un profilo del
   manuale (Rauk, Lysah, Tharion, Arkhavel…) e scrive parole e valori
   nelle caselle giuste, riconoscendole dal nome che scripts/
   schede-semantica.py ha assegnato a ciascuna.
   ============================================================ */
import type { Pregen, Personaggio } from '@/data/types';
import { CARATTERISTICHE } from '@/data/types';
import { pregenToPersonaggio } from '@/store/characters';
import { ritrattoPg } from '@/data/art';
import type { ValoriScheda } from '@/store/scheda';

const testo = (v: unknown) => (v == null || v === '' ? '' : String(v));
const numero = (v: unknown) => (v === 0 || v ? String(v) : '');

/** Quante righe ha ciascuna sezione dell'inventario sulla scheda. */
const RIGHE_INVENTARIO: Record<string, number> = {
  abiti: 3, cintura: 3, tasche: 5, armi: 3, nascosti: 3, generico: 3,
  armatura: 10, zaino: 10,
};

/** Scrive un personaggio completo nelle caselle della scheda. */
export function schedaDaPersonaggio(p: Personaggio): ValoriScheda {
  const v: ValoriScheda = {};
  const scrivi = (k: string, val: string) => { if (val !== '') v[k] = val; };

  // identità
  scrivi('id.nome', testo(p.nome));
  scrivi('id.giocatore', testo(p.nomeGiocatore));
  scrivi('id.stirpe', testo(p.stirpe));
  scrivi('id.classe', testo(p.classe));
  scrivi('id.genere', testo(p.genere));
  scrivi('id.eta', testo(p.eta));

  // aspetto e origini
  scrivi('asp.occhi', testo(p.occhi));
  scrivi('asp.capelli', testo(p.capelli));
  scrivi('asp.peso', testo(p.peso));
  scrivi('asp.altezza', testo(p.altezza));
  scrivi('orig.luogo', testo(p.luogo || p.origini));
  scrivi('orig.data', testo(p.data));

  // caratteristiche
  for (const k of CARATTERISTICHE) scrivi(`car.${k}`, numero(p.caratteristiche[k]));

  // risorse
  scrivi('ris.fortuna', numero(p.fortuna));
  scrivi('ris.fama', numero(p.fama));
  scrivi('ris.trauma', numero(p.trauma));
  scrivi('ris.mo', numero(p.monO));
  scrivi('ris.ma', numero(p.monA));
  scrivi('ris.cibo', numero(p.cibo));
  scrivi('ris.acqua', numero(p.acqua));

  // vitalità ed energia: T = totale (massimo), M = momentaneo (corrente)
  scrivi('pv.t', numero(p.vitalitaMax));
  scrivi('pv.m', numero(p.vitalita));
  scrivi('pe.t', numero(p.energiaMax));
  scrivi('pe.m', numero(p.energia));

  // valori di combattimento
  scrivi('comb.iniziativa', numero(p.iniziativa));
  scrivi('comb.movimento', numero(p.movimento));
  scrivi('comb.schivata', numero(p.schivata));
  scrivi('comb.munizioni', numero(p.munizioni));
  scrivi('comb.malus', numero(p.malus));

  // condizioni
  if (p.condizioni?.stanco) v['cond.stanco'] = '1';
  if (p.condizioni?.stordito) v['cond.stordito'] = '1';
  if (p.condizioni?.sanguinante) v['cond.sanguinante'] = '1';

  // pacchetti di studio (la scheda desktop ne ha 13, la mobile 11)
  p.pacchetti.slice(0, 13).forEach((pac, i) => {
    scrivi(`pac.${i + 1}.nome`, testo(pac.nome));
    scrivi(`pac.${i + 1}.lv`, numero(pac.livello));
  });

  // capacità e manovre
  p.capacitaInnate.slice(0, 3).forEach((c: any, i) => scrivi(`cap.innate.${i + 1}`, testo(c?.nome ?? c)));
  p.capacitaStirpe.slice(0, 3).forEach((c, i) => scrivi(`cap.stirpe.${i + 1}`, testo(c)));
  p.capacitaSpeciali.slice(0, 11).forEach((c, i) => scrivi(`cap.speciali.${i + 1}`, testo(c)));
  const manovre = (p.manovreCombattimento || '').split(',').map((m) => m.trim()).filter(Boolean);
  manovre.slice(0, 7).forEach((m, i) => scrivi(`manovre.${i + 1}`, m));

  // armi
  p.armi.slice(0, 3).forEach((a, i) => {
    if (!a?.nome) return;
    const n = i + 1;
    scrivi(`arma.${n}.nome`, testo(a.nome));
    scrivi(`arma.${n}.lv`, numero(a.lv));
    scrivi(`arma.${n}.bd`, numero(a.bd));
    scrivi(`arma.${n}.crit`, numero(a.crit));
    scrivi(`arma.${n}.por`, testo(a.por));
    scrivi(`arma.${n}.fg`, testo(a.fg));
  });

  // studio (solo scheda desktop)
  scrivi('studio.esperienza', numero(p.puntiEsperienza));
  scrivi('studio.libri', numero(p.libri));
  scrivi('studio.maestro', testo(p.maestro));
  scrivi('studio.punti.1', numero(p.puntiStudio));

  // racconto
  scrivi('bio.biografia', testo(p.biografia));
  scrivi('bio.aspetto', testo(p.aspettoFisico));
  scrivi('bio.alleati', testo(p.alleati));
  scrivi('bio.psicosi', testo(p.psicosi));
  scrivi('bio.note', testo(p.note));

  // inventario
  for (const [sezione, quante] of Object.entries(RIGHE_INVENTARIO)) {
    const voci = (p.inventario as any)?.[sezione] ?? [];
    voci.slice(0, quante).forEach((o: any, i: number) => {
      if (!o?.oggetto) return;
      scrivi(`inv.${sezione}.${i + 1}.num`, testo(o.qta));
      scrivi(`inv.${sezione}.${i + 1}.oggetto`, testo(o.oggetto));
      if (Number(o.ing) > 0) v[`inv.${sezione}.${i + 1}.ing`] = '1';
    });
  }
  scrivi('inv.soglia', numero(p.malusIngombro || ''));

  return v;
}

/** Scheda pronta a partire da un personaggio del manuale. */
export function schedaDaPregenerato(p: Pregen): { valori: ValoriScheda; immagine: string | null } {
  return {
    valori: schedaDaPersonaggio(pregenToPersonaggio(p)),
    immagine: ritrattoPg(p.nome) ?? null,
  };
}
