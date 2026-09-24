import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath, URL } from 'node:url';

/* ============================================================
   Due compilazioni, due mestieri diversi.

   · «file unico» (npm run build) — tutto dentro un solo index.html,
     immagini comprese, da aprire con doppio clic e mandare a chiunque
     per posta. Qui il peso non conta: conta che sia UN file.

   · «online» (npm run build:online) — un sito vero, servito da un
     server. Qui il peso conta eccome, e conta soprattutto che il
     browser possa TENERSI quello che ha già scaricato.

   Erano la stessa compilazione, e la seconda ne pagava il prezzo:
   un index.html da due mega e mezzo che, dovendo restare sempre
   fresco, il browser si riscaricava per intero a ogni apertura. Con i
   file separati il nome porta l'impronta del contenuto, quindi non
   cambia finché non cambia il codice, e si può tenere in cache per un
   anno. La seconda apertura diventa quasi immediata, anche in 4G.
   ============================================================ */

/** Marchio della compilazione: serve a capire a colpo d'occhio quale
 *  versione sta girando su un dispositivo. */
const COMPILATA = new Date().toLocaleString('it-IT', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});

export default defineConfig(({ mode }) => {
  const online = mode === 'online';

  return {
    define: { __COMPILATA__: JSON.stringify(COMPILATA) },
    plugins: [react(), ...(online ? [] : [viteSingleFile()])],
    base: './',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        /* Le pagine della scheda: incorporate nel file unico, file a
           parte online. Si sceglie qui e non nel codice perché il glob
           di Vite emette i file che nomina anche da un ramo morto. */
        '@pagine-scheda': fileURLToPath(new URL(
          online
            ? './src/components/scheda/pagine-esterne.ts'
            : './src/components/scheda/pagine-incorporate.ts',
          import.meta.url,
        )),
      },
    },
    build: {
      /* Nel file unico si ingloba tutto, immagini comprese. Online no:
         un'immagine dentro l'HTML pesa un terzo in più che come file,
         e si riscarica insieme a tutto il resto ogni volta. */
      assetsInlineLimit: online ? 4096 : 100_000_000,
      cssCodeSplit: false,
    },
    server: { port: 4330 },
  };
});
