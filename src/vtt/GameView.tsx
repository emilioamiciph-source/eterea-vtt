/* ============================================================
   La partita: carica i dati, tiene il tavolo allineato in tempo reale
   e mostra a ciascuno la propria plancia, regia per il narratore,
   dadi e scheda per il giocatore.
   ============================================================ */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase, type Game, type Token } from '@/lib/supabase';
import {
  getGame, myRole, listTokens, addToken, moveToken, removeToken,
  setGameMapPage, setScenaPubblica, setTokenIniziativa, getMembers,
  aggiornaPartita, caricaImmagineAppunto, setTokenNome, setTokenVitalita,
} from '@/games/api';
import { leggiScheda } from '@/data/scheda-lettura';
import { useScheda, type ValoriScheda } from '@/store/scheda';
import { useSincronizzaSchede } from '@/schede/sync';
import { schedaDaPregenerato } from '@/data/scheda-scrittura';
import { PREGEN } from '@/data/pregen';
import { TavoloNarratore } from './TavoloNarratore';
import { TavoloGiocatore } from './TavoloGiocatore';
import { AppuntiInVista } from './AppuntiInVista';
import { MessaggiGiocatore } from './MessaggiGiocatore';
import { useMessaggi, SPIEGAZIONE_MESSAGGI } from './messaggi';
import { useAppunti, inVista, type AppuntoPubblico } from './appunti';
import {
  GRIGLIA_PREDEFINITA, GRIGLIA_MIN, GRIGLIA_MAX,
  SCALA_PREDEFINITA, SCALA_MIN, PASSO_SCALA, NOME_UNITA, convertiScala,
  type StrumentoMappa, type Tratto, type ScalaMappa, type UnitaMappa,
} from './Mappa';
import { useSchedeGiocatori, type PannelloProps } from './PannelloNarratore';
import { SchedaGiocatore } from './SchedaGiocatore';
import { SchedaInLettura } from '@/components/scheda/SchedaCompilabile';
import { useCoda, type VoceCoda } from './coda';
import { WORLD } from './Mappa';
import { componiEtichetta, datiSegnalino, separaNumero, statoSegnalino, type StatiVitali } from './segnalini';
import { useTiri } from './tiri';
import { TiroInScena } from './TiroInScena';
import { useTurni } from './turni';
import type { EsitoTiro } from '@/components/dice/Lanciatore';
import './gameview.css';
import { NESSUNO } from '@/lib/vuoti';
import { Icona } from '@/components/comune/Icona';

const PAGES = [1, 2, 3];

export interface Membro {
  user_id: string;
  role: string;
  display_name: string | null;
  avatar_url: string | null;
}

/** Iniziale del nome, quando il giocatore non ha scelto un'immagine. */
const iniziale = (s?: string | null) => (s || '?').trim().charAt(0).toUpperCase();

/** Giocatore d'esempio per l'anteprima del tavolo (nessuna partita aperta). */
const GIOCATORI_ESEMPIO = (() => {
  const p = PREGEN.find((x) => x.nome === 'Lysah');
  if (!p) return [];
  const { valori, immagine } = schedaDaPregenerato(p);
  return [{ id: 'esempio', userId: '2', nome: p.nome, img: immagine, valori }];
})();

export interface GameViewProps {
  /** Dove torna il pulsante in alto a sinistra. Senza, si torna alle Partite. */
  uscita?: { etichetta: string; onEsci: () => void };
}

export function GameView({ uscita }: GameViewProps = {}) {
  const { id: gameId } = useParams<{ id: string }>();
  const nav = useNavigate();

  const [game, setGame] = useState<Game | null>(null);
  const [role, setRole] = useState<'gm' | 'player' | null>(null);
  const [members, setMembers] = useState<Membro[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [apertoGiocatore, setApertoGiocatore] = useState<string | null>(null);
  const [mostraOrdine, setMostraOrdine] = useState(false);
  /* --- griglia, matita e appunti --- */
  const [strumento, setStrumento] = useState<StrumentoMappa>('nessuno');
  const [tratti, setTratti] = useState<Tratto[]>([]);
  const [griglia, setGriglia] = useState(GRIGLIA_PREDEFINITA);
  const [scala, setScala] = useState<ScalaMappa>(SCALA_PREDEFINITA);
  const [grigliaVisibile, setGrigliaVisibile] = useState(true);
  const [impostazioni, setImpostazioni] = useState(false);
  const [appuntiVisti, setAppuntiVisti] = useState<AppuntoPubblico[]>([]);
  const [appuntiAperti, setAppuntiAperti] = useState(true);
  const [erroreAppunti, setErroreAppunti] = useState<string | null>(null);

  /* Scene celate: la 1 è sempre in chiaro, le altre le scopre il narratore. */
  const scenePubbliche: Record<string, boolean> = { '1': true, ...(game?.scene_pubbliche ?? {}) };
  const scenaVisibile = (p: number) => p === 1 || scenePubbliche[String(p)] === true;

  const demo = !gameId;
  const partita = gameId ?? 'demo';
  const isGm = role === 'gm';

  const { metti, segnaInCampo, seleziona } = useCoda();
  const vociCoda = useCoda((s) => s.code[gameId ?? 'demo'] ?? NESSUNO);
  const giocatoriVeri = useSchedeGiocatori(gameId, members);
  /* Nell'anteprima senza partita si mostra un giocatore d'esempio, così la
     regia si può provare anche prima di invitare qualcuno. */
  const giocatori: PannelloProps['giocatori'] = demo ? GIOCATORI_ESEMPIO : giocatoriVeri;
  const {
    tiri, pubblica, svuota: svuotaTiri, condiviso: tiriCondivisi, motivo: motivoTiri,
    inScena, chiudiScena,
  } = useTiri(gameId);

  /* --- caricamento --- */
  useEffect(() => {
    if (demo) {
      setGame({ id: 'demo', name: 'Partita di prova', gm_id: 'me', map_url: null, maps: {}, grid_size: 50, created_at: '', updated_at: '' } as Game);
      setRole((localStorage.getItem('eterea-demo-ruolo') as 'gm' | 'player') || 'gm');
      setMembers([
        { user_id: '1', role: 'gm', display_name: 'Emilio', avatar_url: null },
        { user_id: '2', role: 'player', display_name: 'Lysah', avatar_url: null },
        { user_id: '3', role: 'player', display_name: 'Rauk', avatar_url: null },
      ]);
      setLoading(false);
      return;
    }
    let vivo = true;
    (async () => {
      try {
        const g = await getGame(gameId!);
        if (!g) { setError('Partita non trovata o accesso negato.'); return; }
        const [r, tk, ms] = await Promise.all([myRole(gameId!), listTokens(gameId!), getMembers(gameId!)]);
        if (!vivo) return;
        setGame(g); setRole(r); setTokens(tk); setMembers(ms as Membro[]);
      } catch (e: any) { if (vivo) setError(e.message); }
      finally { if (vivo) setLoading(false); }
    })();
    return () => { vivo = false; };
  }, [gameId]);

  useEffect(() => { if (gameId) localStorage.setItem('eterea-ultima-partita', gameId); }, [gameId]);

  /* Se il narratore cela la scena che un giocatore sta guardando, lo riporta alla prima. */
  useEffect(() => {
    if (!isGm && page !== 1 && !scenaVisibile(page)) setPage(1);
  }, [isGm, page, game?.scene_pubbliche]);

  /* La coda ricorda quali voci sono in campo: se un segnalino è sparito
     (tolto da un altro dispositivo, o da una sessione precedente) la voce
     torna disponibile invece di restare bloccata su "Ritira". */
  useEffect(() => {
    if (loading) return;
    const vivi = new Set(tokens.map((t) => t.id));
    for (const v of useCoda.getState().vociDi(partita)) {
      if (v.tokenId && !vivi.has(v.tokenId)) segnaInCampo(partita, v.id, null);
    }
  }, [tokens, loading, partita, segnaInCampo]);

  /* --- tempo reale --- */
  useEffect(() => {
    if (!gameId) return;
    const ch = supabase.channel(`game:${gameId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tokens', filter: `game_id=eq.${gameId}` }, (p) => {
        setTokens((cur) => {
          if (p.eventType === 'INSERT') return cur.some((t) => t.id === (p.new as Token).id) ? cur : [...cur, p.new as Token];
          if (p.eventType === 'DELETE') return cur.filter((t) => t.id !== (p.old as Token).id);
          const nt = p.new as Token;
          return cur.map((t) => (t.id === nt.id ? nt : t));
        });
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${gameId}` }, (p) => setGame(p.new as Game))
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [gameId]);

  /* La scheda si compila anche al tavolo, ed è lì che si compila di più:
     la vitalità cala a ogni colpo. Finora l'allineamento col server stava
     solo nella pagina «Gestisci le tue schede», così quello che si
     scriveva durante la partita non usciva dal dispositivo — e sulla
     mappa il segnalino restava fermo ai valori dell'ultima visita.
     Da qui in avanti si allinea anche mentre si gioca. */
  useSincronizzaSchede();

  /** Chi sono: serve alla presenza, ai messaggi privati e al registro dei tiri. */
  const [mioId, setMioId] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setMioId(data.user?.id ?? null)); }, []);

  /* --- chi è al tavolo adesso ---------------------------------------
     Il pallino verde diceva «ha una scheda in uso», che è un'altra cosa:
     restava acceso anche per chi aveva chiuso tutto giorni prima. Ora
     dice quello che promette, è collegato in questo momento, e lo
     dice a tutti, narratore e giocatori.

     La presenza vive su un canale suo: chi apre la partita si annuncia,
     chi chiude la scheda del browser sparisce da sé. Nessuna riga sul
     database, nessuna pulizia da fare. */
  const [collegati, setCollegati] = useState<string[]>([]);

  useEffect(() => {
    if (!gameId || !mioId) return;
    const nome = `presenza:${gameId}`;

    /* Se da un montaggio precedente è rimasto un canale con lo stesso nome,
       va tolto prima: riagganciare gli ascoltatori a un canale già iscritto
       fa fallire l'iscrizione, e la spia non si accenderebbe per nessuno. */
    supabase.getChannels()
      .filter((c) => c.topic === `realtime:${nome}`)
      .forEach((c) => { supabase.removeChannel(c); });

    const ch = supabase.channel(nome, { config: { presence: { key: mioId } } });
    const leggi = () => setCollegati(Object.keys(ch.presenceState()));
    ch.on('presence', { event: 'sync' }, leggi)
      .on('presence', { event: 'join' }, leggi)
      .on('presence', { event: 'leave' }, leggi)
      .subscribe((stato) => {
        if (stato === 'SUBSCRIBED') ch.track({ da: new Date().toISOString() }).catch(() => {});
      });
    return () => { supabase.removeChannel(ch); };
  }, [gameId, mioId]);

  /** È collegato in questo momento? */
  const inLinea = useCallback((userId: string) => {
    /* Al tavolo di prova non c'è nessuno davvero: si mostrano collegati il
       narratore e il ruolo che si sta vestendo, così si vede la differenza
       fra una spia accesa e una spenta. */
    if (demo) return userId === '1' || userId === (isGm ? '1' : '2');
    return collegati.includes(userId);
  }, [demo, isGm, collegati]);

  /* --- azioni sul tavolo --- */
  const spostaSegnalino = useCallback((id: string, x: number, y: number) => {
    setTokens((ts) => ts.map((t) => (t.id === id ? { ...t, x, y } : t)));
    if (!demo) moveToken(id, x, y).catch(() => {});
  }, [demo]);

  const rimuoviSegnalino = useCallback((id: string) => {
    setTokens((ts) => ts.filter((t) => t.id !== id));
    useTurni.getState().togli(partita, id);
    const voce = useCoda.getState().perToken(partita, id);
    if (voce) segnaInCampo(partita, voce.id, null);
    if (!demo) removeToken(id).catch(() => {});
  }, [demo, partita, segnaInCampo]);

  /** Dalla coda al tavolo: il segnalino nasce al centro della griglia. */
  const mettiInCampo = useCallback(async (v: VoceCoda) => {
    /* Se in campo c'è già una creatura uguale, la nuova prende un numero:
       due Lupi indistinguibili sulla mappa non servono a nessuno. */
    const gemelli = tokens.filter((t) => (t.page ?? 1) === page && datiSegnalino(t).ref === v.ref);
    const nomeInCampo = gemelli.length > 0
      ? `${separaNumero(v.nome).base} ${gemelli.length + 1}`
      : v.nome;
    /* Il segnalino nasce al centro, incasellato nella griglia. */
    const incasella = (n: number) => Math.round(n / griglia) * griglia;
    const nuovo = {
      kind: (v.origine === 'giocatore' ? 'pg' : 'png') as 'pg' | 'png',
      x: incasella(WORLD.w / 2 + (Math.random() * 160 - 80)),
      y: incasella(WORLD.h / 2 + (Math.random() * 120 - 60)),
      page,
      nome: nomeInCampo, ref: v.ref, etichetta: componiEtichetta(nomeInCampo, v.ref),
      vitalita: v.vitalita, vitalitaMax: v.vitalitaMax,
    };
    if (demo) {
      const finto = {
        id: Math.random().toString(36).slice(2), game_id: 'demo', owner_id: null, created_at: '',
        label: componiEtichetta(nomeInCampo, v.ref), kind: nuovo.kind, x: nuovo.x, y: nuovo.y, page,
        nome: nomeInCampo, ref: v.ref, img: null, vitalita: v.vitalita, vitalita_max: v.vitalitaMax,
      } as Token;
      setTokens((ts) => [...ts, finto]);
      segnaInCampo(partita, v.id, finto.id);
      setMostraOrdine(true);
      return;
    }
    try {
      const t = await addToken(gameId!, nuovo);
      if (t) segnaInCampo(partita, v.id, t.id);
      setMostraOrdine(true);   // chi entra in campo va messo nell'ordine di turno
    } catch (e: any) { setError('Non riesco a mettere in campo: ' + e.message); }
  }, [demo, gameId, page, partita, segnaInCampo, tokens, griglia]);

  /**
   * Cambia la vitalità di un segnalino in campo.
   *
   * Prima qui, subito, perché chi la sta cambiando non deve aspettare il
   * viaggio; poi sulla riga del segnalino, che è quella che arriva a tutti
   * gli altri in tempo reale.
   */
  const cambiaVitaSegnalino = useCallback((tokenId: string, vitalita: number, vitalitaMax?: number) => {
    setTokens((ts) => ts.map((t) => (t.id === tokenId
      ? { ...t, vitalita, vitalita_max: vitalitaMax ?? t.vitalita_max }
      : t)));
    if (!demo) setTokenVitalita(tokenId, vitalita, vitalitaMax).catch(() => {});
  }, [demo]);


  /** L'iniziativa vive sul segnalino: così l'ordine lo vedono anche i giocatori. */
  const cambiaIniziativa = useCallback((tokenId: string, valore: number) => {
    setTokens((ts) => ts.map((t) => (t.id === tokenId ? { ...t, iniziativa: valore } : t)));
    useTurni.getState().imposta(partita, tokenId, valore);
    if (!demo) setTokenIniziativa(tokenId, valore).catch(() => {});
  }, [demo, partita]);

  async function cambiaScena(p: number, visibile: boolean) {
    if (!gameId) {
      setGame((g) => (g ? { ...g, scene_pubbliche: { ...(g.scene_pubbliche ?? {}), [String(p)]: visibile, '1': true } } : g));
      return;
    }
    try {
      const scene = await setScenaPubblica(gameId, p, visibile);
      setGame((g) => (g ? { ...g, scene_pubbliche: scene } : g));
    } catch {
      setError('Per celare le scene serve l\'aggiornamento del database (file Eterea-AGGIORNA-DATABASE.sql).');
    }
  }

  /* --- griglia, matita e appunti: la riga della partita è la fonte --- */
  const noteLocali = useAppunti((s) => s.note[partita] ?? NESSUNO);

  /* La riga della partita comanda solo sui campi che esistono davvero:
     se il database non è ancora aggiornato quei campi arrivano vuoti, e
     sovrascriverli cancellerebbe quello che il narratore ha appena fatto. */
  useEffect(() => {
    if (!game) return;
    if (game.disegni != null) setTratti(game.disegni as Tratto[]);
    if (game.griglia != null) setGriglia(game.griglia);
    if (game.scala?.unita) setScala({ per: Number(game.scala.per) || SCALA_PREDEFINITA.per, unita: game.scala.unita });
    // il narratore vede i propri appunti dal suo dispositivo; i giocatori solo ciò che è stato mostrato
    if (!isGm && game.appunti != null) setAppuntiVisti(game.appunti as AppuntoPubblico[]);
  }, [game, isGm]);

  useEffect(() => {
    if (isGm) setAppuntiVisti(inVista(noteLocali));
  }, [isGm, noteLocali]);

  /** Scrive sulla partita, spiegando se manca l'aggiornamento del database. */
  const salvaSullaPartita = useCallback(async (patch: Record<string, unknown>, dove: string) => {
    if (demo || !gameId) return;
    try {
      await aggiornaPartita(gameId, patch);
      setErroreAppunti(null);
    } catch (e: any) {
      const manca = e?.message === 'AGGIORNAMENTO_DATABASE';
      const testo = manca
        ? `Per condividere ${dove} serve l'aggiornamento del database (file Eterea-AGGIORNA-DATABASE.sql).`
        : `Non riesco a salvare ${dove}: ${e?.message ?? 'errore'}`;
      setErroreAppunti(testo);
      setError(null);
    }
  }, [demo, gameId]);

  const disegnaTratto = useCallback((t: Tratto) => {
    const nuovi = [...tratti, t];
    setTratti(nuovi);
    salvaSullaPartita({ disegni: nuovi }, 'i segni sulla mappa');
  }, [tratti, salvaSullaPartita]);

  const cancellaTratti = useCallback((ids: string[]) => {
    const via = new Set(ids);
    const nuovi = tratti.filter((t) => !via.has(t.id));
    setTratti(nuovi);
    salvaSullaPartita({ disegni: nuovi }, 'i segni sulla mappa');
  }, [tratti, salvaSullaPartita]);

  const cambiaGriglia = useCallback((v: number) => {
    const lato = Math.max(GRIGLIA_MIN, Math.min(GRIGLIA_MAX, Math.round(v)));
    setGriglia(lato);
    salvaSullaPartita({ griglia: lato }, 'la griglia');
  }, [salvaSullaPartita]);

  /** La scala vale per tutti: il righello deve dire lo stesso a ciascuno. */
  const cambiaScala = useCallback((s: ScalaMappa) => {
    setScala(s);
    salvaSullaPartita({ scala: s }, 'la scala della mappa');
  }, [salvaSullaPartita]);

  const cambiaUnita = useCallback(
    (u: UnitaMappa) => cambiaScala(convertiScala(scala, u)),
    [scala, cambiaScala],
  );

  /** Mette in comune l'elenco degli appunti mostrati (solo quelli). */
  const pubblicaAppunti = useCallback(() => {
    const visti = inVista(useAppunti.getState().note[partita] ?? []);
    setAppuntiVisti(visti);
    salvaSullaPartita({ appunti: visti }, 'gli appunti');
  }, [partita, salvaSullaPartita]);

  const caricaImmagine = useCallback(
    (file: File) => caricaImmagineAppunto(gameId ?? 'demo', file),
    [gameId],
  );

  /* Vitalità ed energia dei personaggi, lette dalle loro schede: il
     segnalino sulla mappa le mostra e le aggiorna mentre loro scrivono.

     Le schede degli altri arrivano dal server, e ci mettono il tempo di
     un viaggio. La propria no: sta qui, e il proprio segnalino deve
     cambiare nello stesso momento in cui si cambia il numero sulla
     scheda, senza aspettare che il giro sia finito. */
  const idSchedaMia = useScheda((s) => s.attive[partita] ?? null);
  const valoriMiei = useScheda((s) => (idSchedaMia ? s.schede[idSchedaMia]?.valori : undefined));

  const statiVitali: StatiVitali = useMemo(() => {
    const out: StatiVitali = {};
    const da = (v: ValoriScheda) => {
      const l = leggiScheda(v);
      /* Si prende il valore com'è scritto sulla scheda, zero compreso:
         il segnalino deve dire quello che dice la scheda, sempre. */
      return { vitalita: l.vitalita, vitalitaMax: l.vitalitaMax, energia: l.energia, energiaMax: l.energiaMax };
    };
    for (const g of giocatori) out[g.userId] = da(g.valori);
    if (mioId && valoriMiei) out[mioId] = da(valoriMiei);
    return out;
  }, [giocatori, mioId, valoriMiei]);

  /**
   * Quando scrivo la vitalità sulla mia scheda, lo dico al mio segnalino.
   *
   * Si guarda che sia cambiata la SCHEDA, non che scheda e segnalino
   * differiscano: se il narratore toglie cinque punti dalla coda, il mio
   * segnalino scende e la mia scheda resta dov'era — e se bastasse la
   * differenza, il mio dispositivo rimanderebbe subito indietro il
   * vecchio numero, cancellando il colpo. Il segnalino è il tavolo, e
   * l'ultima mano che lo tocca ha ragione; la scheda parla solo quando
   * è lei a cambiare.
   *
   * All'apertura non si pubblica niente: si prende nota e basta,
   * altrimenti rientrare in partita riporterebbe tutti in piena salute.
   */
  const ultimaVitaMia = useRef<string | null>(null);
  /* L'attesa vive in un ref e non nella pulizia dell'effetto: aggiornando
     il segnalino qui l'effetto si rimette in moto da solo, e una pulizia
     spegnerebbe l'invio un istante prima che parta. Così invece sopravvive
     ai rigiri e si spegne solo uscendo dal tavolo. */
  const invioVita = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(invioVita.current), []);

  useEffect(() => {
    if (!mioId || !valoriMiei) return;
    const l = leggiScheda(valoriMiei);
    if (!l.vitalitaMax) return;

    const firma = `${l.vitalita}/${l.vitalitaMax}`;
    if (ultimaVitaMia.current === firma) return;
    const appenaArrivato = ultimaVitaMia.current === null;
    ultimaVitaMia.current = firma;
    if (appenaArrivato) return;

    const mio = tokens.find((t) => datiSegnalino(t).ref === `utente:${mioId}`);
    if (!mio) return;
    setTokens((ts) => ts.map((t) => (t.id === mio.id
      ? { ...t, vitalita: l.vitalita, vitalita_max: l.vitalitaMax } : t)));
    if (demo) return;
    /* Un attimo di attesa: mentre si digita «12» si passa da «1», e non
       serve annunciare anche quello. */
    clearTimeout(invioVita.current);
    invioVita.current = setTimeout(() => {
      setTokenVitalita(mio.id, l.vitalita, l.vitalitaMax).catch(() => {});
    }, 400);
  }, [valoriMiei, mioId, tokens, demo]);

  /* Quanta vitalità ha adesso ciascun segnalino in campo: la coda la
     legge da qui, invece che dal valore con cui la voce è entrata. */
  const vitaInCampo = useMemo(() => {
    const out: Record<string, { vitalita: number; vitalitaMax: number }> = {};
    for (const t of tokens) {
      const s = statoSegnalino(t, statiVitali);
      if (s) out[t.id] = { vitalita: s.vitalita, vitalitaMax: s.vitalitaMax };
    }
    return out;
  }, [tokens, statiVitali]);

  /** Cambia il numero che distingue un segnalino sulla mappa. */
  const numeraSegnalino = useCallback((tokenId: string, nome: string) => {
    setTokens((ts) => ts.map((t) => (t.id === tokenId ? { ...t, nome } : t)));
    if (!demo) setTokenNome(tokenId, nome).catch(() => {});
  }, [demo]);

  /** Riporta in coda una voce già sul tavolo, togliendone il segnalino. */
  const ritiraDalCampo = useCallback((v: VoceCoda) => {
    if (v.tokenId) rimuoviSegnalino(v.tokenId);
    segnaInCampo(partita, v.id, null);   // il collegamento va sciolto comunque
  }, [rimuoviSegnalino, segnaInCampo, partita]);

  async function caricaMappa(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; if (!f) return;
    e.target.value = '';

    /* Al tavolo di prova la mappa non va da nessuna parte: resta in questo
       browser, il tempo della prova. Così il pulsante fa davvero qualcosa. */
    if (demo) {
      const url = URL.createObjectURL(f);
      setGame((g) => (g ? { ...g, maps: { ...(g.maps ?? {}), [String(page)]: url } } : g));
      return;
    }
    if (!gameId) return;
    try {
      const ext = f.name.split('.').pop() || 'jpg';
      const path = `${gameId}/p${page}-${Date.now()}.${ext}`;
      const up = await supabase.storage.from('maps').upload(path, f, { upsert: true });
      if (up.error) throw up.error;
      const { data } = supabase.storage.from('maps').getPublicUrl(path);
      const maps = await setGameMapPage(gameId, page, data.publicUrl);
      setGame((g) => (g ? { ...g, maps } : g));
    } catch (er: any) { setError('Caricamento della mappa non riuscito: ' + er.message); }
  }

  /* La testata cresce quando il contenuto va a capo: la si misura e la
     sua altezza diventa una variabile CSS, così pannelli e linguette
     partono sempre da sotto invece che da una posizione fissa. */
  const testa = useRef<HTMLDivElement>(null);
  const guscio = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = testa.current, g = guscio.current;
    if (!t || !g) return;
    const misura = () => g.style.setProperty('--testa', `${Math.round(t.getBoundingClientRect().height)}px`);
    const ro = new ResizeObserver(misura);
    ro.observe(t);
    misura();
    return () => ro.disconnect();
  }, [loading, isGm]);


  /* --- messaggi privati: dal narratore a una persona sola --- */
  const {
    messaggi, miei: mieiMessaggi, invia: inviaMessaggio, segnaLetti, ritira: ritiraMessaggio,
    motivo: motivoMessaggi,
  } = useMessaggi(gameId, mioId);
  const [cassettaAperta, setCassettaAperta] = useState(false);
  /** la scheda di un giocatore aperta a tutto schermo */
  const [schedaGrande, setSchedaGrande] = useState<string | null>(null);
  const mioNome = members.find((m) => m.user_id === mioId)?.display_name
    ?? (isGm ? 'Narratore' : 'Giocatore');

  const registraTiro = useCallback((esito: EsitoTiro) => {
    pubblica(
      esito.facce, mioNome, isGm ? 'gm' : 'player',
      esito.nota, esito.tipo, esito.modificatore, esito.celato,
    );
  }, [pubblica, mioNome, isGm]);

  function copiaCodice() {
    if (!gameId) return;
    navigator.clipboard.writeText(gameId).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  }

  if (loading) return <div className="gv-msg">Caricamento partita…</div>;
  if (error) return <div className="gv-msg gv-msg--err">{error} <button className="btn btn--ghost btn--sm" onClick={() => nav('/dashboard')}>← Partite</button></div>;

  const mapUrl = game?.maps?.[String(page)] ?? (page === 1 ? game?.map_url ?? null : null);
  const fonti = { avatar: Object.fromEntries(members.map((m) => [m.user_id, m.avatar_url])) };

  return (
    <div className="gameview" ref={guscio}>
      <div className="gv-testa" ref={testa}>
      {/* ---- intestazione ---- */}
      <header className="gv-head">
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => (uscita ? uscita.onEsci() : nav('/dashboard'))}
        >← {uscita?.etichetta ?? 'Partite'}</button>
        <div className="gv-titolo">
          <h1>{game?.name}</h1>
          {/* Nella prova il ruolo si cambia al volo: è il modo più diretto per
              vedere che cosa arriva ai giocatori e che cosa resta al narratore. */}
          {demo ? (
            <span className="gv-ruoli" role="group" aria-label="Ruolo al tavolo di prova" data-tut="ruolo">
              {(['gm', 'player'] as const).map((r) => (
                <button
                  key={r}
                  className={`gv-ruoli__btn${role === r ? ' is-on' : ''}`}
                  aria-pressed={role === r}
                  onClick={() => { setRole(r); localStorage.setItem('eterea-demo-ruolo', r); }}
                >{r === 'gm' ? 'Narratore' : 'Giocatore'}</button>
              ))}
            </span>
          ) : (
            <span className={`gv-role ${isGm ? 'is-gm' : ''}`}>{isGm ? 'Narratore' : 'Giocatore'}</span>
          )}
        </div>

        {/* icone dei partecipanti: il narratore ci clicca per vedere la scheda */}
        <div className="gv-avatar-bar" data-tut="partecipanti">
          {members.map((m) => {
            const scheda = giocatori.find((g) => g.userId === m.user_id);
            const cliccabile = isGm && m.role !== 'gm';
            const conScheda = Boolean(scheda);
            const acceso = inLinea(m.user_id);
            /* Il titolo dice le due cose separate, perché sono separate:
               essere collegati e avere una scheda in uso. */
            const chi = m.display_name ?? (m.role === 'gm' ? 'Narratore' : 'Giocatore');
            const stato = acceso ? 'al tavolo adesso' : 'non collegato';
            const foglio = m.role === 'gm'
              ? ''
              : ` · ${conScheda ? `scheda in uso: ${scheda!.nome}` : 'nessuna scheda in uso'}`;
            return (
              <button
                key={m.user_id}
                className={`gv-avatar${m.role === 'gm' ? ' is-gm' : ''}${apertoGiocatore === m.user_id ? ' is-aperto' : ''}${conScheda ? ' ha-scheda' : ''}${acceso ? ' is-collegato' : ''}`}
                onClick={() => cliccabile && setApertoGiocatore(apertoGiocatore === m.user_id ? null : m.user_id)}
                disabled={!cliccabile}
                title={`${chi}, ${stato}${foglio}`}
              >
                <span className="gv-avatar__cerchio">
                  {(scheda?.img || m.avatar_url)
                    ? <img src={scheda?.img || m.avatar_url!} alt="" />
                    : <span className="gv-avatar__ini">{iniziale(scheda?.nome || m.display_name)}</span>}
                  {/* La spia la vedono tutti, narratore compreso: sapere chi
                      c'è al tavolo serve a chiunque stia giocando. */}
                  <span
                    className={`gv-avatar__spia${acceso ? ' is-on' : ''}`}
                    title={`${chi}: ${stato}`}
                  />
                </span>
                <span className="gv-avatar__nome">{m.display_name || 'Giocatore'}</span>
              </button>
            );
          })}
        </div>

        {/* senza una partita vera non c'è codice da passare a nessuno */}
        {!demo && (
          <button className="btn btn--ghost btn--sm gv-invita" onClick={copiaCodice}>{copied ? 'Copiato!' : 'Invita'}</button>
        )}
      </header>

      {/* ---- barra: scene, mappa e zoom ---- */}
      <div className="gv-bar">
        <div className="gv-bar__grp" data-tut="scene">
          <span className="gv-bar__lbl">Scena</span>
          {PAGES.filter((p) => isGm || scenaVisibile(p)).map((p) => (
            <span key={p} className={`scena${p === page ? ' is-active' : ''}${scenaVisibile(p) ? '' : ' is-celata'}`}>
              <button className="scena__num" onClick={() => setPage(p)}>{p}</button>
              {isGm && p !== 1 && (
                <button
                  className="scena__occhio"
                  title={scenaVisibile(p) ? 'Scena visibile ai giocatori, premi per celarla' : 'Scena celata, premi per mostrarla'}
                  onClick={() => cambiaScena(p, !scenaVisibile(p))}
                ><Icona nome="occhio" /></button>
              )}
            </span>
          ))}
        </div>
        {isGm && (
          <div className="gv-bar__grp">
            <label className="btn btn--primary btn--sm" data-tut="mappa">
              Mappa scena {page}
              <input type="file" accept="image/*" hidden onChange={caricaMappa} />
            </label>
            <span className="gv-bar__lbl">{tokens.filter((t) => (t.page ?? 1) === page).length} in campo</span>
            {/* Tutto ciò che riguarda la griglia sta qui dentro: la barra
                resta corta e le regolazioni si trovano dove si cercano. */}
            <button
              className={`btn btn--ghost btn--sm${impostazioni ? ' is-on' : ''}`}
              onClick={() => setImpostazioni((v) => !v)}
              aria-expanded={impostazioni}
              data-tut="griglia"
            >Impostazioni</button>
          </div>
        )}
        <div className="gv-bar__grp gv-bar__grp--end">
          <div className="zoomctl" data-tut="zoom">
            <button onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}>−</button>
            <span>{Math.round(zoom * 100)}%</span>
            <button onClick={() => setZoom((z) => Math.min(3, +(z + 0.1).toFixed(2)))}>+</button>
          </div>
        </div>
      </div>
      </div>

      {/* le regolazioni della griglia, aperte dalla barra */}
      {isGm && impostazioni && (
        <div className="gv-impostazioni">
          <div className="gv-imp__testa">
            <h4>Impostazioni della griglia</h4>
            <button className="icon-btn" onClick={() => setImpostazioni(false)} title="Chiudi">✕</button>
          </div>

          <label className="gv-imp__riga gv-imp__riga--spunta">
            <input
              type="checkbox"
              checked={grigliaVisibile}
              onChange={(e) => setGrigliaVisibile(e.target.checked)}
            />
            <span>
              <b>Mostra la griglia</b>
              <small>Nascosta, i segnalini restano comunque incasellati</small>
            </span>
          </label>

          <div className="gv-imp__riga">
            <span>
              <b>Grandezza delle caselle</b>
              <small>La vedono anche i giocatori</small>
            </span>
            <div className="zoomctl">
              <button onClick={() => cambiaGriglia(griglia - 10)} disabled={griglia <= GRIGLIA_MIN} aria-label="Caselle più piccole">−</button>
              <span>{griglia}</span>
              <button onClick={() => cambiaGriglia(griglia + 10)} disabled={griglia >= GRIGLIA_MAX} aria-label="Caselle più grandi">+</button>
            </div>
          </div>

          <div className="gv-imp__riga">
            <span>
              <b>Quanto vale una casella</b>
              <small>Serve al righello per misurare le distanze</small>
            </span>
            <div className="gv-imp__scala">
              <input
                className="gv-imp__numero"
                type="number" min={SCALA_MIN[scala.unita]} step={PASSO_SCALA[scala.unita]}
                value={scala.per}
                aria-label={`Quanti ${NOME_UNITA[scala.unita]} vale una casella`}
                onChange={(e) => cambiaScala({
                  ...scala,
                  per: Math.max(SCALA_MIN[scala.unita], Number(e.target.value) || SCALA_MIN[scala.unita]),
                })}
              />
              <div className="gv-imp__unita" role="group" aria-label="Unità di misura della mappa">
                {(['m', 'km'] as UnitaMappa[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    className={scala.unita === u ? 'is-on' : ''}
                    aria-pressed={scala.unita === u}
                    title={`Una casella vale ${NOME_UNITA[u]}`}
                    onClick={() => cambiaUnita(u)}
                  >{u}</button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* profilo del giocatore scelto dall'icona in alto */}
      {isGm && apertoGiocatore && (() => {
        const m = members.find((x) => x.user_id === apertoGiocatore);
        const sch = giocatori.find((g) => g.userId === apertoGiocatore);
        const rif = `utente:${apertoGiocatore}`;
        const voce = vociCoda.find((v) => v.ref === rif);
        return (
          <div className="gv-pannello-giocatore">
            <SchedaGiocatore
              g={{
                userId: apertoGiocatore,
                giocatore: m?.display_name || 'Giocatore',
                nome: sch?.nome || '',
                img: sch?.img || m?.avatar_url || null,
                valori: sch?.valori ?? null,
              }}
              inCoda={Boolean(voce)}
              inCampo={Boolean(voce?.tokenId)}
              onCoda={() => {
                if (!sch) return;
                const l = leggiScheda(sch.valori);
                const v = metti(partita, {
                  origine: 'giocatore', ref: rif,
                  nome: l.nome || sch.nome, img: sch.img ?? null,
                  vitalita: l.vitalita || l.vitalitaMax, vitalitaMax: l.vitalitaMax,
                });
                seleziona(v.id);
              }}
              onTogli={() => { if (voce) ritiraDalCampo(voce); }}
              onChiudi={() => setApertoGiocatore(null)}
              onInvia={(testo) => inviaMessaggio(apertoGiocatore, testo)}
              inviati={messaggi.filter((x) => x.destinatario === apertoGiocatore)}
              onRitira={ritiraMessaggio}
              erroreMessaggi={motivoMessaggi ? SPIEGAZIONE_MESSAGGI[motivoMessaggi] : null}
              onIngrandisci={sch?.valori ? () => setSchedaGrande(apertoGiocatore) : undefined}
            />
          </div>
        );
      })()}

      {isGm ? (
        <TavoloNarratore
          partita={partita} mapUrl={mapUrl} tokens={tokens} page={page} zoom={zoom}
          giocatori={giocatori} fonti={fonti}
          tiri={tiri} tiriCondivisi={tiriCondivisi} motivoTiri={motivoTiri} onTiro={registraTiro} onSvuotaTiri={svuotaTiri}
          mostraOrdine={mostraOrdine} onOrdine={setMostraOrdine} onIniziativa={cambiaIniziativa}
          onInCampo={mettiInCampo} onFuoriCampo={ritiraDalCampo} onSposta={spostaSegnalino} onRimuovi={rimuoviSegnalino}
          vitaInCampo={vitaInCampo} onVitaInCampo={cambiaVitaSegnalino}
          griglia={griglia} grigliaVisibile={grigliaVisibile} tratti={tratti} strumento={strumento} onStrumento={setStrumento}
          scala={scala} onScala={setScala}
          stati={statiVitali} onNumera={numeraSegnalino}
          onDisegna={disegnaTratto} onCancella={cancellaTratti}
          onCaricaImmagine={caricaImmagine} onCambiaVista={pubblicaAppunti} erroreAppunti={erroreAppunti}
          appuntiInVista={
            <AppuntiInVista appunti={appuntiVisti} aperto={appuntiAperti} onApri={setAppuntiAperti} />
          }
        />
      ) : (
        <TavoloGiocatore
          partita={partita} mapUrl={mapUrl} tokens={tokens} page={page} zoom={zoom}
          fonti={fonti} onSposta={spostaSegnalino}
          tiri={tiri} tiriCondivisi={tiriCondivisi} motivoTiri={motivoTiri} onTiro={registraTiro}
          griglia={griglia} grigliaVisibile={grigliaVisibile} tratti={tratti} stati={statiVitali}
          appuntiInVista={
            <AppuntiInVista appunti={appuntiVisti} aperto={appuntiAperti} onApri={setAppuntiAperti} />
          }
          messaggiPrivati={
            <MessaggiGiocatore
              messaggi={mieiMessaggi} aperto={cassettaAperta}
              onApri={setCassettaAperta} onLetti={segnaLetti}
            />
          }
        />
      )}

      {/* la scheda di un giocatore, a tutto schermo */}
      {isGm && schedaGrande && (() => {
        const m = members.find((x) => x.user_id === schedaGrande);
        const sch = giocatori.find((g) => g.userId === schedaGrande);
        if (!sch?.valori) return null;
        return (
          <div className="tv-modale" role="dialog" aria-label={`Scheda di ${m?.display_name ?? 'un giocatore'}`}>
            <div className="tv-modale__barra">
              <h3>{sch.nome || m?.display_name || 'Scheda del giocatore'}</h3>
              <button className="btn btn--ghost btn--sm" onClick={() => setSchedaGrande(null)}>Chiudi ✕</button>
            </div>
            <div className="tv-modale__corpo">
              <SchedaInLettura valori={sch.valori} formato="mobile" />
            </div>
          </div>
        );
      })()}

      {/* i dadi di chi lancia rotolano davanti a tutto il tavolo */}
      {inScena && (
        <TiroInScena
          tiro={inScena}
          ritratto={
            giocatori.find((g) => g.userId === inScena.user_id)?.img
            ?? members.find((m) => m.user_id === inScena.user_id)?.avatar_url
            ?? null
          }
          onChiudi={chiudiScena}
        />
      )}
    </div>
  );
}
