/* ============================================================
   Guarda il sito pubblicato come lo vede un giocatore, e dice se il
   server si comporta come deve: chi risponde, se il certificato è
   valido, se le regole di cache arrivano davvero, se la versione
   online è quella compilata qui.

       npm run verifica
       npm run verifica -- https://un-altro-indirizzo

   Esce con errore se qualcosa non va, così su GitHub il passaggio
   diventa rosso. Le voci con «·» sono informazioni, non errori.
   ============================================================ */
import { promises as dns } from 'node:dns';
import { existsSync, readFileSync } from 'node:fs';
import tls from 'node:tls';

const SITO = new URL(process.argv[2] || 'https://connection.etereagdr.com/');
const host = SITO.hostname;

let errori = 0;
const bene = (testo) => console.log(`  ✓ ${testo}`);
const male = (testo) => { console.log(`  ✗ ${testo}`); errori++; };
const nota = (testo) => console.log(`  · ${testo}`);
const controlla = (ok, testo, perche = '') => (ok ? bene(testo) : male(perche ? `${testo} — ${perche}` : testo));

async function chiedi(percorso, opzioni = {}) {
  return fetch(new URL(percorso, SITO), {
    redirect: 'manual',
    headers: { 'accept-encoding': 'gzip, br' },
    ...opzioni,
  });
}

const cache = (r) => r.headers.get('cache-control') ?? '(nessuna)';
const tipo = (r) => r.headers.get('content-type') ?? '(nessuno)';
/** «no-cache» e «max-age=0, must-revalidate» dicono la stessa cosa. */
const fresco = (r) => /no-cache|max-age=0/.test(cache(r));
const scriptPrincipale = (html) => html.match(/assets\/index-[\w-]+\.js/)?.[0] ?? null;

console.log(`\nVerifica di ${SITO.href}\n`);

// ── dove punta l'indirizzo ───────────────────────────────────

console.log('Indirizzo');
const cname = await dns.resolveCname(host).catch(() => []);
const ip = await dns.lookup(host, { all: true }).catch(() => []);
if (cname.length) nota(`${host} → ${cname.join(', ')}`);
if (ip.length) nota(`${host} → ${ip.map((a) => a.address).join(', ')}`);
else male(`${host} non risolve a niente`);
if (cname.some((c) => c.includes('netlify'))) nota('punta ancora a Netlify');
const dominio = host.split('.').slice(-2).join('.');
const ns = await dns.resolveNs(dominio).catch(() => []);
if (ns.length) nota(`il DNS di ${dominio} lo gestisce ${ns.join(', ')}`);

// ── certificato ──────────────────────────────────────────────

console.log('\nCertificato');
await new Promise((fatto) => {
  // Si accetta qualsiasi certificato solo per poterlo guardare: su questo
  // collegamento non passa niente, e il giudizio lo dà il controllo sotto.
  const s = tls.connect({ host, port: Number(SITO.port) || 443, servername: host, timeout: 15_000, rejectUnauthorized: false }, () => {
    const c = s.getPeerCertificate();
    const scade = new Date(c.valid_to);
    const giorni = Math.round((scade - Date.now()) / 86_400_000);
    const nome = tls.checkServerIdentity(host, c);
    controlla(s.authorized && !nome, `valido per ${host}`, nome?.message ?? s.authorizationError);
    const intestato = (c.subjectaltname ?? `CN=${c.subject?.CN}`).replaceAll('DNS:', '').split(', ').slice(0, 4).join(', ');
    nota(`intestato a ${intestato}; emesso da ${c.issuer?.O ?? c.issuer?.CN ?? '?'}, scade fra ${giorni} giorni`);
    s.end();
    fatto();
  });
  s.on('timeout', () => { male('il server non risponde sulla porta 443'); s.destroy(); fatto(); });
  s.on('error', (e) => { male(`collegamento sicuro impossibile — ${e.message}`); fatto(); });
});

// ── la pagina e le regole di cache ───────────────────────────

console.log('\nRisposte');
const inChiaro = await fetch(`http://${host}/`, { redirect: 'manual' }).catch(() => null);
if (inChiaro) {
  const dove = inChiaro.headers.get('location');
  nota(`http:// risponde ${inChiaro.status} da ${inChiaro.headers.get('server') ?? '(server senza nome)'}${dove ? ` → ${dove}` : ''}`);
}
let html = '';
try {
  const pagina = await chiedi('./');
  html = await pagina.text();
  nota(`risponde: ${pagina.headers.get('server') ?? '(server senza nome)'}`);
  controlla(pagina.status === 200 && html.includes('id="root"'), 'la pagina si apre', `stato ${pagina.status}`);
  controlla(fresco(pagina), 'index.html si ricontrolla ogni volta', cache(pagina));

  const sw = await chiedi('sw.js');
  controlla(sw.status === 200 && fresco(sw), 'sw.js si ricontrolla ogni volta', `stato ${sw.status}, ${cache(sw)}`);

  const principale = scriptPrincipale(html);
  if (principale) {
    const js = await chiedi(principale);
    controlla(js.status === 200 && cache(js).includes('immutable'), 'assets/ in cache per un anno', `stato ${js.status}, ${cache(js)}`);
    const compresso = js.headers.get('content-encoding');
    if (compresso) bene(`javascript compresso (${compresso})`);
    else nota('javascript non compresso: funziona, ma pesa il triplo');
  } else {
    male('in index.html non trovo lo script dell\'applicazione');
  }

  const manifest = await chiedi('manifest.webmanifest');
  controlla(tipo(manifest).includes('manifest+json') || tipo(manifest).includes('json'), 'manifest con il tipo giusto', tipo(manifest));

  const mappa = await chiedi('mappe/agar-00.webp', { method: 'HEAD' });
  controlla(tipo(mappa).startsWith('image/webp') && cache(mappa).includes('max-age=2592000'), 'mappe: webp, un mese di cache', `${tipo(mappa)}, ${cache(mappa)}`);

  const musica = await chiedi('musiche/eterea-theme.m4a', { method: 'HEAD' });
  controlla(musica.status === 200 && tipo(musica).startsWith('audio/'), 'musiche: tipo audio', `stato ${musica.status}, ${tipo(musica)}`);

  const icona = await chiedi('icone/icona-192.png', { method: 'HEAD' });
  controlla(icona.status === 200 && tipo(icona).startsWith('image/png'), 'icone: si vedono', `stato ${icona.status}, ${tipo(icona)}`);

  const scheda = await chiedi('schede/pagine/desktop-1.webp', { method: 'HEAD' });
  controlla(cache(scheda).includes('max-age=604800'), 'schede: una settimana di cache', cache(scheda));

  const htaccess = await chiedi('.htaccess');
  controlla(htaccess.status !== 200, '.htaccess non si legge da fuori', `stato ${htaccess.status}`);

} catch (e) {
  male(`il sito non risponde — ${e.cause?.message ?? e.message}`);
}

// ── il vecchio indirizzo ─────────────────────────────────────
// Solo informazioni: finché tavolo sta su Netlify non rimanda ancora.

if (host === 'connection.etereagdr.com') {
  console.log('\nVecchio indirizzo');
  try {
    const vecchio = await fetch('https://tavolo.etereagdr.com/');
    const rimanda = (await vecchio.text()).includes("location.replace('https://connection.etereagdr.com'");
    nota(rimanda ? 'tavolo.etereagdr.com rimanda qui' : `tavolo.etereagdr.com non rimanda ancora qui (risponde ${vecchio.headers.get('server') ?? '?'})`);
    if (rimanda) {
      const ponte = await fetch('https://tavolo.etereagdr.com/ponte.html');
      nota(`ponte per i dati: ${ponte.status === 200 ? 'c\'è' : `manca (stato ${ponte.status})`}`);
      const anteprima = await fetch('https://tavolo.etereagdr.com/social/anteprima.jpg', { redirect: 'manual' });
      nota(`le anteprime vecchie rimandano: ${anteprima.headers.get('location') ?? `no (stato ${anteprima.status})`}`);
    }
  } catch (e) {
    nota(`tavolo.etereagdr.com non risponde — ${e.cause?.message ?? e.message}`);
  }
}

// ── è la versione compilata qui? ─────────────────────────────

const compilato = 'dist-online/index.html';
if (html && existsSync(compilato)) {
  console.log('\nVersione');
  const qui = scriptPrincipale(readFileSync(compilato, 'utf8'));
  const online = scriptPrincipale(html);
  if (qui && qui === online) bene(`online c'è la versione compilata qui (${qui})`);
  else nota(`online c'è un'altra versione (${online ?? '?'}), qui è compilata ${qui ?? '?'}`);
}

console.log(errori ? `\n✗ ${errori} cose da sistemare\n` : '\n✓ Tutto a posto\n');
process.exit(errori ? 1 : 0);
