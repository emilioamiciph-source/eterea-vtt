/* Indirizzi delle immagini delle pagine della scheda.

   Quale dei due modi valga lo decide la compilazione, non un ternario:
   vite.config.ts fa puntare «@pagine-scheda» all'uno o all'altro.
   · «file unico»  → incorporate nell'HTML, per l'uso senza rete
   · «online»      → file a parte, scaricati solo aprendo la Scheda     */
export { PAGINA_URL } from '@pagine-scheda';
