/* Le pagine della scheda INCORPORATE nell'HTML (compilazione «file unico»).

   Il glob di Vite è statico per costruzione: qualunque cosa gli stia
   intorno, i file che nomina finiscono nella compilazione. Perciò vive
   qui dentro, in un modulo che la versione online non importa mai —
   con un ternario nello stesso file le due immagini di ogni pagina
   venivano emesse comunque, due mega di roba che nessuno chiedeva. */

const incorporate = import.meta.glob('../../assets/schede/pagine/*.webp', {
  eager: true, query: '?url', import: 'default',
}) as Record<string, string>;

const perNome: Record<string, string> = {};
for (const [percorso, url] of Object.entries(incorporate)) {
  perNome[percorso.slice(percorso.lastIndexOf('/') + 1)] = url;
}

export const PAGINA_URL: Record<string, string> = perNome;
