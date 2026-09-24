/* ============================================================
   Valori vuoti condivisi.

   Un selettore dello store che scrive «?? []» fabbrica un elenco nuovo
   a ogni lettura: per lo store è un valore diverso ogni volta, quindi
   la pagina si ridisegna di continuo, e se quel valore finisce fra le
   dipendenze di un effetto che scrive, il ciclo non si ferma più.

   Questi due restano sempre gli stessi, e il confronto per identità
   torna a dire la verità.
   ============================================================ */

/** Elenco vuoto, sempre lo stesso. */
export const NESSUNO: never[] = [];

/** Mappa vuota, sempre la stessa. */
export const NULLA: Record<string, never> = {};
