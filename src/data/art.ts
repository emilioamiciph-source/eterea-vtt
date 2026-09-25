/* ============================================================
   ETEREA · Illustrazioni ufficiali (da eterea-web/assets e dal manuale)
   ============================================================ */
import heroDashboard from '@/assets/art/hero-dashboard.webp';

import pgRauk from '@/assets/art/pg-rauk.jpg';
import pgLysah from '@/assets/art/pg-lysah.jpg';
import pgArkhavel from '@/assets/art/pg-arkhavel.jpg';
import pgTharion from '@/assets/art/pg-tharion.jpg';

import crEstren from '@/assets/art/cr-estren.webp';
import crIbrido from '@/assets/art/cr-ibrido.webp';
import crTrub from '@/assets/art/cr-trub.webp';
import crAdamas from '@/assets/art/cr-adamas.webp';
import crHandart from '@/assets/art/cr-handart.webp';
import crMangiaombra from '@/assets/art/cr-mangiaombra.jpg';
import crVidrah from '@/assets/art/cr-vidrah.jpg';
import crGolemGuardiano from '@/assets/art/cr-golem-guardiano.jpg';

/** Sfondo hero per la schermata di accesso alle partite. */
export const HERO_DASHBOARD = heroDashboard;

/** Ritratti dei personaggi pregenerati (chiave = nome). */
export const RITRATTI_PG: Record<string, string> = {
  Rauk: pgRauk,
  Lysah: pgLysah,
  Arkhavel: pgArkhavel,
  Tharion: pgTharion,
};

/** Illustrazioni dei profili dell'Appendice III (chiave = id del profilo). */
export const IMG_CREATURE: Record<string, string> = {
  'seed-estren': crEstren,
  'seed-ibrido': crIbrido,
  'seed-trub': crTrub,
  'seed-adamas': crAdamas,
  'seed-handart': crHandart,
  'seed-mangiaombra': crMangiaombra,
  'seed-vidrah': crVidrah,
  'seed-golem-guardiano': crGolemGuardiano,
};

export const ritrattoPg = (nome: string): string | undefined => RITRATTI_PG[nome];
export const imgCreatura = (id: string): string | undefined => IMG_CREATURE[id];
