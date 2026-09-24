/* ============================================================
   La musica del tavolo: il motore.

   Sta qui, fuori dai componenti, e non dentro il pannello che la
   mostra. Il motivo è semplice: il pannello si apre e si chiude
   continuamente durante una partita, e la musica non deve accorgersene.
   Finché si è al tavolo la traccia suona; si spegne quando il narratore
   preme «Ferma», o quando si esce dalla partita. Chiudere la finestrella
   della musica non è nessuna delle due cose.

   Il narratore decide cosa suona: quale traccia, se è in ciclo, da che
   punto. Quella scelta viaggia a tutti; il volume resta di ciascuno —
   chi ha le cuffie e chi la stanza rumorosa non vogliono lo stesso
   volume, e nessuno deve deciderlo per gli altri.

   Perché la presenza e non un messaggio: un messaggio lo riceve solo
   chi è già collegato, e chi entra dopo non saprebbe cosa sta suonando.
   La presenza è uno stato, e arriva completa anche a chi arriva tardi.

   Perché un registro e non un canale per componente: Supabase tiene un
   canale solo per nome, e gli ascoltatori della presenza si agganciano
   SOLTANTO prima dell'iscrizione. Un secondo componente che chiedesse
   lo stesso canale se lo vedrebbe restituire già iscritto, e i suoi
   ascoltatori verrebbero rifiutati in silenzio, lasciando il tavolo muto.
   ============================================================ */
import { useEffect, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface StatoMusica {
  /** il file scelto dal narratore, o null se ha fermato tutto */
  file: string | null;
  suona: boolean;
  ciclo: boolean;
  /** a che punto era la traccia quando l'annuncio è partito */
  posizione: number;
  /** quando è partito l'annuncio, per recuperare il tempo passato */
  quando: number;
}

export const NIENTE_MUSICA: StatoMusica = {
  file: null, suona: false, ciclo: true, posizione: 0, quando: 0,
};

/** Quello che il pannello mostra, oltre allo stato deciso dal narratore. */
export interface Ascolto {
  volume: number;
  segui: boolean;
  posizione: number;
  lunghezza: number;
  /** il browser aspetta un gesto prima di far partire il suono */
  serveGesto: boolean;
}

const indirizzo = (file: string) => `${import.meta.env.BASE_URL}musiche/${file}`;

/**
 * Da che punto della traccia partire adesso.
 *
 * L'annuncio dice «ero al secondo 40, alle 21:03:11». Chi lo riceve tre
 * secondi dopo deve partire dal 43, non dal 40: altrimenti ognuno
 * sentirebbe la stessa musica sfasata di quanto ci ha messo ad arrivare.
 */
export function puntoDiPartenza(s: StatoMusica): number {
  if (!s.suona || !s.quando) return s.posizione;
  return s.posizione + Math.max(0, (Date.now() - s.quando) / 1000);
}

/* ------------------------------------------------------- il lettore */

const MEMO_VOLUME = 'eterea-musica-volume';
const MEMO_SEGUI = 'eterea-musica-segui';

const leggiNumero = (k: string, d: number) => {
  try { const v = Number(localStorage.getItem(k)); return Number.isFinite(v) && v >= 0 ? v : d; } catch { return d; }
};

let elemento: HTMLAudioElement | null = null;
let stato: StatoMusica = NIENTE_MUSICA;
let comandaQui = false;
let ascolto: Ascolto = {
  volume: leggiNumero(MEMO_VOLUME, 0.6),
  segui: (() => { try { return localStorage.getItem(MEMO_SEGUI) !== 'no'; } catch { return true; } })(),
  posizione: 0,
  lunghezza: 0,
  serveGesto: false,
};

const spettatori = new Set<() => void>();
const avvisa = () => spettatori.forEach((f) => f());

function lettore(): HTMLAudioElement {
  if (elemento) return elemento;
  const a = new Audio();
  a.preload = 'auto';
  a.addEventListener('timeupdate', () => { ascolto = { ...ascolto, posizione: a.currentTime }; avvisa(); });
  a.addEventListener('loadedmetadata', () => { ascolto = { ...ascolto, lunghezza: a.duration }; avvisa(); });
  elemento = a;
  return a;
}

/** Porta il suono in accordo con quello che il narratore ha deciso. */
function applica() {
  const a = lettore();

  if (!stato.file || !stato.suona || !ascolto.segui) {
    a.pause();
    return;
  }

  if (!a.src.endsWith(stato.file)) {
    a.src = indirizzo(stato.file);
    a.currentTime = comandaQui ? stato.posizione : puntoDiPartenza(stato);
  } else if (!comandaQui) {
    /* Riallineo solo se siamo andati alla deriva: correggere di continuo
       farebbe sobbalzare la traccia a ogni annuncio. */
    const dovrebbe = puntoDiPartenza(stato);
    if (Number.isFinite(a.duration) && Math.abs(a.currentTime - dovrebbe) > 3) a.currentTime = dovrebbe;
  }

  a.loop = stato.ciclo;
  a.volume = ascolto.volume;
  a.play()
    .then(() => { if (ascolto.serveGesto) { ascolto = { ...ascolto, serveGesto: false }; avvisa(); } })
    .catch(() => { if (!ascolto.serveGesto) { ascolto = { ...ascolto, serveGesto: true }; avvisa(); } });
}

export function impostaVolume(v: number) {
  ascolto = { ...ascolto, volume: v };
  if (elemento) elemento.volume = v;
  try { localStorage.setItem(MEMO_VOLUME, String(v)); } catch { /* niente */ }
  avvisa();
}

export function impostaSegui(v: boolean) {
  ascolto = { ...ascolto, segui: v };
  try { localStorage.setItem(MEMO_SEGUI, v ? 'si' : 'no'); } catch { /* niente */ }
  applica();
  avvisa();
}

/** Il pulsante che il giocatore preme quando il browser ha bloccato il suono. */
export function riprova() {
  applica();
}

/** Si esce dalla partita: la musica finisce lì. */
export function spegniMusica() {
  elemento?.pause();
  if (elemento) elemento.src = '';
  stato = NIENTE_MUSICA;
  ascolto = { ...ascolto, posizione: 0, lunghezza: 0, serveGesto: false };
  avvisa();
}

/* ------------------------------------------------ il registro dei canali */

interface Voce {
  ch: RealtimeChannel;
  ascoltatori: Set<() => void>;
  spegnimento?: number;
}

const registro = new Map<string, Voce>();

function apri(partita: string, comanda: boolean): Voce {
  const nome = `musica:${partita}`;
  const gia = registro.get(nome);
  if (gia) {
    window.clearTimeout(gia.spegnimento);
    gia.spegnimento = undefined;
    return gia;
  }

  const ch = supabase.channel(nome, {
    config: {
      presence: {
        key: comanda ? 'narratore' : `ascolto-${Math.random().toString(36).slice(2, 9)}`,
      },
    },
  });
  const voce: Voce = { ch, ascoltatori: new Set() };

  const leggi = () => {
    /* Chi comanda non si rilegge da solo: sa già cosa sta suonando, e
       rileggersi l'annuncio farebbe ripartire la traccia da capo. */
    if (comanda) return;

    /* Sotto la chiave del narratore non c'è un annuncio solo: ogni volta
       che cambia traccia se ne aggiunge uno, e restano tutti in fila.
       Vale il più recente, non il primo, che è quello di quando ha
       cominciato. Ci si arriva dall'ora che ogni annuncio si porta
       dietro: è l'unico ordine di cui ci si può fidare. */
    const tutti = ch.presenceState() as Record<string, Array<Record<string, unknown>>>;
    const annunci = (tutti['narratore'] ?? [])
      .map((v) => v.musica as StatoMusica | undefined)
      .filter((m): m is StatoMusica => Boolean(m));
    const ultimo = annunci.reduce<StatoMusica | null>(
      (piu, m) => (!piu || m.quando > piu.quando ? m : piu),
      null,
    );

    stato = ultimo ?? NIENTE_MUSICA;
    applica();
    avvisa();
  };

  /* Gli ascoltatori vanno agganciati PRIMA dell'iscrizione: dopo, Supabase
     li rifiuta. È tutto il motivo per cui questo registro esiste. */
  ch.on('presence', { event: 'sync' }, leggi)
    .on('presence', { event: 'join' }, leggi)
    .on('presence', { event: 'leave' }, leggi)
    .subscribe((s) => {
      if (s !== 'SUBSCRIBED') return;
      if (!comanda) ch.track({ ascolta: true }).catch(() => {});
    });

  registro.set(nome, voce);
  return voce;
}

function chiudi(partita: string) {
  const nome = `musica:${partita}`;
  const voce = registro.get(nome);
  if (!voce || voce.ascoltatori.size > 0) return;
  /* Ritardato: in sviluppo React monta, smonta e rimonta subito. Spegnere
     all'istante vorrebbe dire riaprire il canale un attimo dopo. */
  voce.spegnimento = window.setTimeout(() => {
    if (voce.ascoltatori.size > 0) return;
    supabase.removeChannel(voce.ch);
    registro.delete(nome);
  }, 1500);
}

/** Il narratore dice al tavolo cosa sta suonando. */
export function annuncia(partita: string, s: StatoMusica) {
  stato = s;
  applica();
  avvisa();
  const voce = registro.get(`musica:${partita}`);
  /* Si annuncia e basta, senza prima ritirare il vecchio: ritirare e
     riannunciare sono due viaggi separati, e fra l'uno e l'altro il
     tavolo restava per un attimo senza musica — a volte l'annuncio nuovo
     si perdeva. La fila dei vecchi non dà fastidio: si legge il più recente. */
  voce?.ch.track({ musica: s }).catch(() => {});
}

/* ------------------------------------------------------------------ hook */

export interface OpzioniMusica {
  /** chi tiene in vita la musica per tutta la partita, e la spegne uscendo */
  padrone?: boolean;
}

/**
 * Aggancia un componente alla musica del tavolo.
 *
 * Il tavolo lo chiama da padrone, e così canale e suono restano vivi per
 * tutta la partita. Il pannello lo chiama solo per mostrare: aprirlo e
 * chiuderlo non tocca quello che sta suonando.
 */
export function useMusicaTavolo(partita: string, comanda: boolean, opzioni: OpzioniMusica = {}) {
  const condiviso = isSupabaseConfigured && partita !== 'demo';
  const [, ridisegna] = useState(0);

  useEffect(() => {
    comandaQui = comanda;
    const sveglia = () => ridisegna((n) => n + 1);
    spettatori.add(sveglia);

    const voce = condiviso ? apri(partita, comanda) : null;
    voce?.ascoltatori.add(sveglia);

    return () => {
      spettatori.delete(sveglia);
      voce?.ascoltatori.delete(sveglia);
      if (condiviso) chiudi(partita);
      /* Solo chi tiene il tavolo spegne la musica uscendo: il pannello
         che si chiude non deve fermare niente. */
      if (opzioni.padrone) spegniMusica();
    };
  }, [condiviso, partita, comanda, opzioni.padrone]);

  return {
    stato,
    ascolto,
    condiviso,
    annuncia: (s: StatoMusica) => annuncia(partita, s),
    impostaVolume,
    impostaSegui,
    riprova,
  };
}
