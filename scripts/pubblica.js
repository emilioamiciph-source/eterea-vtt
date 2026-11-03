/* ============================================================
   Pubblica la versione online sull'hosting Register, via FTP.

   Prende il posto di «npx netlify-cli deploy»:

       npm run pubblica          compila e carica
       npm run pubblica:prova    si collega e guarda, senza caricare niente
       node scripts/pubblica.js --rimando
                                 carica vecchio-indirizzo/ su tavolo, che
                                 da lì rimanda a connection.etereagdr.com

   La stessa cosa si fa da GitHub, senza questo computer: scheda
   Actions → «Pubblica» → Run workflow.

   Le credenziali non stanno nel progetto. Si leggono dall'ambiente,
   oppure da .env.pubblica, che git ignora; che cosa serve è scritto in
   .env.pubblica.example.

   L'ordine conta. Netlify cambiava versione tutto in un colpo; un
   server FTP riceve un file alla volta, e chi apre il sito a metà
   caricamento riceve quello che c'è. Quindi prima tutto il resto, poi
   sw.js, e index.html per ultimo: finché non arriva lui il sito
   continua a chiedere i file della versione precedente, che sono
   ancora lì.
   ============================================================ */
import { Client } from 'basic-ftp';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

const opzioni = new Set(process.argv.slice(2));
const PROVA = opzioni.has('--prova');
const TUTTO = opzioni.has('--tutto');      // ricarica anche i file già a posto
const PULISCI = opzioni.has('--pulisci');  // toglie da assets/ i file di versioni vecchie
const RIMANDO = opzioni.has('--rimando');  // il rimando da tavolo.etereagdr.com

const CARTELLA = RIMANDO ? 'vecchio-indirizzo' : 'dist-online';
const VARIABILE_CARTELLA = RIMANDO ? 'FTP_DIR_TAVOLO' : 'FTP_DIR';

/** Caricati per ultimi, in quest'ordine: sono loro a dire quale
 *  versione è quella buona. */
const PER_ULTIMI = ['sw.js', 'index.html'];

/** _headers serve solo a Netlify: qui fa il suo mestiere .htaccess. */
const DA_NON_CARICARE = new Set(['_headers', '.DS_Store']);

/** Se nella cartella di destinazione c'è uno di questi, non è quella
 *  del tavolo: è WordPress, oppure la radice dell'hosting. */
const SEGNI_DI_WORDPRESS = ['wp-config.php', 'wp-content', 'wp-admin', 'wp-includes'];
const SEGNI_DI_RADICE = ['www', 'public_html', 'httpdocs'];

function esci(messaggio) {
  console.error(`\n✗ ${messaggio}\n`);
  process.exit(1);
}

const kB = (byte) => `${Math.max(1, Math.round(byte / 1024))} kB`;

// ── credenziali ──────────────────────────────────────────────

if (existsSync('.env.pubblica')) {
  if (typeof process.loadEnvFile !== 'function') esci('Serve Node 20.12 o più recente.');
  process.loadEnvFile('.env.pubblica');
}

const MANCANTI = ['FTP_HOST', 'FTP_USER', 'FTP_PASSWORD', VARIABILE_CARTELLA].filter((k) => !process.env[k]);
if (MANCANTI.length) {
  esci(`Mancano ${MANCANTI.join(', ')}.\n  In locale: copia .env.pubblica.example in .env.pubblica e riempilo.\n  Su GitHub: Settings → Secrets and variables → Actions.`);
}

const sicuro = { true: true, false: false, implicit: 'implicit' }[process.env.FTP_SECURE || 'true'];
if (sicuro === undefined) esci('FTP_SECURE può valere true, false oppure implicit.');

const ACCESSO = {
  host: process.env.FTP_HOST,
  port: Number(process.env.FTP_PORT || 21),
  user: process.env.FTP_USER,
  password: process.env.FTP_PASSWORD,
  secure: sicuro,
};

// ── che cosa caricare ────────────────────────────────────────

function elenca(base = '') {
  const file = [];
  for (const nome of readdirSync(join(CARTELLA, base))) {
    if (DA_NON_CARICARE.has(nome)) continue;
    const rel = base ? `${base}/${nome}` : nome;
    const info = statSync(join(CARTELLA, rel));
    if (info.isDirectory()) file.push(...elenca(rel));
    else file.push({ rel, byte: info.size });
  }
  return file;
}

/** assets/ prima di tutto, perché index.html li nomina; poi le altre
 *  cartelle, poi i file in cima, e per ultimi sw.js e index.html. */
function turno({ rel }) {
  const ultimo = PER_ULTIMI.indexOf(rel);
  if (ultimo >= 0) return 3 + ultimo;
  if (rel.startsWith('assets/')) return 0;
  return rel.includes('/') ? 1 : 2;
}

let daCaricare = null;
if (existsSync(join(CARTELLA, 'index.html'))) {
  daCaricare = elenca().sort((a, b) => turno(a) - turno(b) || a.rel.localeCompare(b.rel));
} else if (!PROVA) {
  esci(`Non trovo ${CARTELLA}/index.html: prima va compilata la versione online (npm run build:online).`);
}

// ── consigli quando il collegamento non va ───────────────────

function consiglio(errore) {
  const m = `${errore.code ?? ''} ${errore.message ?? ''}`;
  if (/altname/i.test(m)) {
    return 'Il certificato del server FTP non è intestato a FTP_HOST. Nel messaggio qui sopra c\'è il nome a cui è intestato: usa quello come FTP_HOST.';
  }
  if (/certificate|self.signed|CERT_/i.test(m)) {
    return 'Il certificato del server FTP non è riconosciuto. Prova come FTP_HOST il nome del server che indica Register; se non basta, FTP_SECURE=false, sapendo che la password viaggia in chiaro.';
  }
  if (/ENOTFOUND|EAI_AGAIN/.test(m)) return 'FTP_HOST non esiste: controlla il nome del server nell\'area clienti Register.';
  if (/ETIMEDOUT|ECONNREFUSED|Timeout/i.test(m)) return 'Il server non risponde: controlla FTP_HOST e FTP_PORT.';
  if (/530|login|password|authentication/i.test(m)) return 'Utente o password FTP sbagliati.';
  if (/AUTH|TLS|SSL|534|500 |502 |504 /i.test(m)) {
    return 'Il server non accetta il collegamento cifrato. Si può mettere FTP_SECURE=false, sapendo che la password viaggia in chiaro.';
  }
  return null;
}

// ── la pubblicazione ─────────────────────────────────────────

const client = new Client(30_000);

async function contenuto(percorso) {
  const voci = await client.list(percorso);
  return new Map(voci.map((v) => [v.name, v]));
}

try {
  console.log(`Collegamento a ${ACCESSO.host}${ACCESSO.secure ? ' (cifrato)' : ' (in chiaro)'}…`);
  await client.access(ACCESSO);
  const iniziale = await client.pwd();

  try {
    await client.cd(process.env[VARIABILE_CARTELLA]);
  } catch {
    const voci = [...(await contenuto(iniziale)).keys()].join(', ') || '(vuota)';
    esci(`La cartella «${process.env[VARIABILE_CARTELLA]}» (${VARIABILE_CARTELLA}) non c'è.\n  Nella cartella iniziale dell'FTP (${iniziale}) ci sono: ${voci}\n  Ogni sottodominio creato dal pannello Register ha la sua: va indicata quella.`);
  }
  const radice = await client.pwd();
  const presenti = await contenuto(radice);
  console.log(`Cartella: ${radice} (${presenti.size} voci)`);

  const wordpress = SEGNI_DI_WORDPRESS.filter((n) => presenti.has(n));
  if (wordpress.length) esci(`In ${radice} c'è WordPress (${wordpress.join(', ')}). Il tavolo va nella cartella del sottodominio, non qui.`);
  const radiceHosting = SEGNI_DI_RADICE.filter((n) => presenti.get(n)?.isDirectory);
  if (radiceHosting.length) esci(`${radice} sembra la radice dell'hosting (contiene ${radiceHosting.join(', ')}). Il tavolo va nella cartella del sottodominio.`);

  if (PROVA) {
    if (presenti.size) console.log(`  dentro: ${[...presenti.keys()].sort().join(', ')}`);
    if (daCaricare) {
      const byte = daCaricare.reduce((s, f) => s + f.byte, 0);
      console.log(`\nDa caricare: ${daCaricare.length} file, ${kB(byte)}. Non ho caricato niente.`);
    }
    console.log('\n✓ Collegamento a posto, e la cartella è quella giusta.\n');
    process.exit(0);
  }

  let caricati = 0, saltati = 0, byteCaricati = 0;
  let cartellaCorrente = null, remoti = new Map();

  for (const { rel, byte } of daCaricare) {
    const cartella = posix.dirname(rel);
    const nome = posix.basename(rel);
    if (cartella !== cartellaCorrente) {
      await client.cd(radice);
      if (cartella !== '.') await client.ensureDir(cartella);
      remoti = cartella === '.' ? presenti : await contenuto();
      cartellaCorrente = cartella;
    }
    // I file nelle sottocartelle si ricaricano solo se sono cambiati:
    // in assets/ il nome cambia col contenuto, e immagini e musiche
    // pesano. Quelli in cima sono piccoli e si mandano sempre.
    if (!TUTTO && cartella !== '.' && remoti.get(nome)?.size === byte) {
      saltati++;
      continue;
    }
    await client.uploadFrom(join(CARTELLA, rel), nome);
    console.log(`  ↑ ${rel} (${kB(byte)})`);
    caricati++;
    byteCaricati += byte;
  }

  // Il controllo che conta: index.html di là è identico a quello di qua.
  const locale = statSync(join(CARTELLA, 'index.html')).size;
  const remoto = (await contenuto(radice)).get('index.html')?.size;
  if (remoto !== locale) esci(`index.html sul server è di ${remoto} byte, quello compilato di ${locale}: qualcosa si è interrotto.`);

  if (PULISCI) {
    const attuali = new Set(daCaricare.filter((f) => f.rel.startsWith('assets/')).map((f) => posix.basename(f.rel)));
    await client.cd(posix.join(radice, 'assets'));
    let tolti = 0;
    for (const voce of (await contenuto()).values()) {
      if (voce.isFile && !attuali.has(voce.name)) {
        await client.remove(voce.name);
        tolti++;
      }
    }
    console.log(`  tolti da assets/ ${tolti} file di versioni precedenti`);
  }

  console.log(`\n✓ Pubblicato: ${caricati} file caricati (${kB(byteCaricati)}), ${saltati} già a posto.\n`);
} catch (errore) {
  const aiuto = consiglio(errore);
  esci(`${errore.message}${aiuto ? `\n  ${aiuto}` : ''}`);
} finally {
  client.close();
}
