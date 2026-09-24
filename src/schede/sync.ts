/* ============================================================
   Allineamento delle schede col server.

   Regola: si scrive sempre prima sul dispositivo. Quando c'è rete
   vince la versione modificata più di recente, così la partita può
   interrompersi, il telefono restare offline, e le schede continuano
   a vivere lo stesso.
   ============================================================ */
import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { useScheda, PERSONALE, type Scheda } from '@/store/scheda';
import { attivaRemota, daRemota, leggiMie, salva } from './api';

export type StatoSync = 'spento' | 'attesa' | 'invio' | 'allineata' | 'offline' | 'errore';

const ATTESA_MS = 1500;

const piene = (v: Record<string, string> | undefined) =>
  Object.values(v ?? {}).filter((x) => x !== '').length;

/** Manda al server ciò che è cambiato qui e adotta ciò che è più recente là. */
export interface EsitoSync { esito: 'fatto' | 'anonimo'; remote: number }

async function allinea(): Promise<EsitoSync> {
  const { data: sessione } = await supabase.auth.getSession();
  if (!sessione.session) return { esito: 'anonimo', remote: 0 };

  const remote = await leggiMie();
  const perId = new Map(remote.map((r) => [r.id, r]));
  const gemellate = new Set<string>();   // id locali già abbinati a una riga del server

  // dal server verso il dispositivo
  for (const r of remote) {
    const locali = Object.values(useScheda.getState().schede);
    /* Prima si cerca per identificativo; se non c'è — ed è il caso della
       prima sincronizzazione, quando nessuna scheda locale conosce ancora il
       proprio id sul server, si cerca la stessa scheda per partita e nome.
       Senza questo passaggio ogni riga del server diventerebbe una scheda
       nuova, e l'elenco si riempirebbe di doppioni. */
    const locale =
      locali.find((s) => s.remota === r.id || s.id === r.id)
      ?? locali.find((s) => !s.remota && !gemellate.has(s.id)
        && s.partita === (r.game_id ?? PERSONALE)
        && s.nome === (r.nome ?? ''));

    if (!locale) {
      const s = daRemota(r);
      useScheda.getState().adottaRemota(s);
      if (r.attiva) useScheda.getState().attiva(s.partita, s.id);
      continue;
    }

    gemellate.add(locale.id);
    const remotaPiuRecente = Date.parse(r.aggiornata) > Date.parse(locale.aggiornata);
    /* Una riga vuota sul server non deve mai cancellare una scheda compilata
       qui: è quasi sempre un residuo di una versione precedente. */
    const cancellerebbe = piene(r.valori) === 0 && piene(locale.valori) > 0;

    if (remotaPiuRecente && !cancellerebbe) {
      useScheda.getState().adottaRemota({ ...daRemota(r), id: locale.id, remota: r.id });
      if (r.attiva) useScheda.getState().attiva(locale.partita, locale.id);
    } else {
      // si tiene la copia locale, ma si ricorda a quale riga corrisponde
      useScheda.getState().adottaRemota({ ...locale, remota: r.id });
    }
  }

  // dal dispositivo verso il server
  for (const s of Object.values(useScheda.getState().schede)) {
    const r = s.remota ? perId.get(s.remota) : undefined;
    const piuRecente = !r || Date.parse(s.aggiornata) > Date.parse(r.aggiornata);
    if (!piuRecente) continue;
    const attivaQui = useScheda.getState().attive[s.partita] === s.id;
    try {
      const remota = await salva(s, attivaQui);
      if (!s.remota) useScheda.getState().adottaRemota({ ...s, remota });
      useScheda.getState().segnaSincronizzata(s.id, new Date().toISOString());
    } catch {
      // una scheda che non passa non deve bloccare le altre
    }
  }

  // una sola scheda attiva per partita, anche sul server
  for (const [partita, id] of Object.entries(useScheda.getState().attive)) {
    const s = id ? useScheda.getState().schede[id] : undefined;
    try { await attivaRemota(partita, s?.remota ?? null); } catch { /* si riprova al prossimo giro */ }
  }

  return { esito: 'fatto', remote: remote.length };
}

/** Tiene allineate le schede: al caricamento, dopo ogni modifica e al ritorno della rete. */
export function useSincronizzaSchede() {
  const [stato, setStato] = useState<StatoSync>(isSupabaseConfigured ? 'attesa' : 'spento');
  const [remote, setRemote] = useState<number | null>(null);
  const impronta = useScheda((s) =>
    Object.values(s.schede).map((x) => x.aggiornata).join('|') + '#' + JSON.stringify(s.attive));
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inCorso = useRef(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let vivo = true;

    async function prova() {
      if (inCorso.current) return;
      if (!navigator.onLine) { if (vivo) setStato('offline'); return; }
      inCorso.current = true;
      if (vivo) setStato('invio');
      try {
        const r = await allinea();
        if (vivo) {
          setStato(r.esito === 'anonimo' ? 'spento' : 'allineata');
          setRemote(r.esito === 'anonimo' ? null : r.remote);
        }
      } catch {
        if (vivo) setStato(navigator.onLine ? 'errore' : 'offline');
      } finally {
        inCorso.current = false;
      }
    }

    clearTimeout(timer.current);
    timer.current = setTimeout(prova, ATTESA_MS);

    const torna = () => prova();
    window.addEventListener('online', torna);
    document.addEventListener('visibilitychange', torna);
    return () => {
      vivo = false;
      clearTimeout(timer.current);
      window.removeEventListener('online', torna);
      document.removeEventListener('visibilitychange', torna);
    };
  }, [impronta]);

  const locali = useScheda((s) => Object.keys(s.schede).length);
  return { stato, locali, remote };
}

/** Cancella anche sul server, oltre che qui. */
export function useEliminaScheda() {
  const elimina = useScheda((s) => s.elimina);
  return useCallback(async (s: Scheda) => {
    elimina(s.id);
    if (s.remota && isSupabaseConfigured) {
      const { eliminaRemota } = await import('./api');
      await eliminaRemota(s.remota).catch(() => {});
    }
  }, [elimina]);
}

export const ETICHETTA_SYNC: Record<StatoSync, string> = {
  spento: 'Solo su questo dispositivo',
  attesa: 'In attesa…',
  invio: 'Salvataggio…',
  allineata: 'Salvate e sincronizzate',
  offline: 'Offline: salvate qui, si allineeranno da sole',
  errore: 'Non allineate: riprovo tra poco',
};
