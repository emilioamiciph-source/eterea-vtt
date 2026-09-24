/* Le pagine della scheda come FILE A PARTE (compilazione «online»).

   Stanno in public/schede/pagine e si scaricano solo aprendo la Scheda:
   chi gioca senza mai aprirla non se le porta dietro. Nessun glob qui,
   quindi nessuna immagine finisce nel pacchetto. */

export const PAGINA_URL = new Proxy({} as Record<string, string>, {
  get: (_t, nome: string) => `${import.meta.env.BASE_URL}schede/pagine/${nome}`,
});
