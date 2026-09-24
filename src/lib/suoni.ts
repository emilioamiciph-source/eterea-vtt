/* ============================================================
   Il rumore dei dadi.

   Il suono è generato dal browser, non è un file: pesa zero, parte
   subito e funziona anche senza rete. È un rotolare, rimbalzi
   irregolari che si diradano, costruito con rumore filtrato.
   ============================================================ */

const MEMO = 'eterea-suoni';

let contesto: AudioContext | null = null;
let rumore: AudioBuffer | null = null;

export const suoniAccesi = () => localStorage.getItem(MEMO) !== 'no';
export const accendiSuoni = (acceso: boolean) => localStorage.setItem(MEMO, acceso ? 'si' : 'no');

function preparaContesto(): AudioContext | null {
  if (contesto) return contesto;
  const Audio = window.AudioContext ?? (window as any).webkitAudioContext;
  if (!Audio) return null;
  contesto = new Audio();
  return contesto;
}

/**
 * I browser tengono l'audio muto finché la pagina non viene toccata: al
 * primo tocco, ovunque sia, si risveglia il contesto. Serve a chi guarda
 * il tiro di un altro senza aver ancora premuto nulla.
 */
export function sbloccaSuoni() {
  const eventi = ['pointerdown', 'keydown', 'touchstart'];
  const risveglia = () => {
    const ctx = preparaContesto();
    if (!ctx) return smetti();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    if (ctx.state === 'running') smetti();   // una volta sveglio, resta sveglio
  };
  const smetti = () => eventi.forEach((e) => window.removeEventListener(e, risveglia));
  eventi.forEach((e) => window.addEventListener(e, risveglia, { passive: true }));
}

/** Rumore bianco, riusato per tutti i rimbalzi. */
function preparaRumore(ctx: AudioContext): AudioBuffer {
  if (rumore) return rumore;
  const campioni = Math.floor(ctx.sampleRate * 0.4);
  const buf = ctx.createBuffer(1, campioni, ctx.sampleRate);
  const dati = buf.getChannelData(0);
  for (let i = 0; i < campioni; i++) dati[i] = Math.random() * 2 - 1;
  rumore = buf;
  return buf;
}

/** Un singolo colpo: legno o osso che tocca il tavolo. */
function colpo(ctx: AudioContext, quando: number, forza: number, acuto: number) {
  const sorgente = ctx.createBufferSource();
  sorgente.buffer = preparaRumore(ctx);
  sorgente.playbackRate.value = 0.8 + Math.random() * 0.6;

  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = acuto;
  filtro.Q.value = 1.1;

  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, quando);
  volume.gain.exponentialRampToValueAtTime(forza, quando + 0.004);
  volume.gain.exponentialRampToValueAtTime(0.0001, quando + 0.055 + Math.random() * 0.05);

  sorgente.connect(filtro).connect(volume).connect(ctx.destination);
  sorgente.start(quando);
  sorgente.stop(quando + 0.25);
}

/**
 * Il rotolare dei dadi: molti colpi ravvicinati che si diradano e si
 * spengono, tanti quanti sono i dadi in gioco.
 */
export function suonaDadi(quantiDadi = 3) {
  if (!suoniAccesi()) return;
  const ctx = preparaContesto();
  if (!ctx) return;
  // i browser sospendono l'audio finché non si tocca la pagina
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  const ora = ctx.currentTime + 0.02;
  const colpi = Math.min(26, 8 + quantiDadi * 2);
  const durata = 0.75 + Math.min(0.5, quantiDadi * 0.03);

  for (let i = 0; i < colpi; i++) {
    // i rimbalzi si diradano: all'inizio fitti, poi sempre più radi
    const avanzamento = (i / colpi) ** 1.7;
    const quando = ora + avanzamento * durata + Math.random() * 0.02;
    const forza = 0.24 * (1 - avanzamento * 0.75) * (0.7 + Math.random() * 0.6);
    colpo(ctx, quando, Math.max(0.012, forza), 900 + Math.random() * 2600);
  }

  // l'ultimo dado che si posa
  colpo(ctx, ora + durata + 0.1, 0.15, 700);
}
