/* ============================================================
   Lo specchietto dell'ordine di turno.

   Elenca chi è sulla griglia (creature, PnG e personaggi) e accanto
   a ogni nome il risultato del tiro di iniziativa, quanti turni ha già
   giocato e il numero che lo distingue sulla mappa quando ce n'è più
   d'uno uguale. L'elenco si riordina dal valore più alto al più basso.
   ============================================================ */
import type { Token } from '@/lib/supabase';
import {
  datiSegnalino, immagineSegnalino, separaNumero, componiNumerato,
  type FontiImmagine,
} from './segnalini';
import { useTurni } from './turni';
import { NULLA } from '@/lib/vuoti';

export interface OrdineTurnoProps {
  partita: string;
  /** i segnalini della scena in corso */
  tokens: Token[];
  fonti?: FontiImmagine;
  /** solo il narratore scrive i valori; i giocatori li leggono */
  scrivibile?: boolean;
  onCambia?: (tokenId: string, valore: number) => void;
  /** cambia il numero che distingue il segnalino sulla mappa */
  onNumera?: (tokenId: string, nome: string) => void;
  onChiudi: () => void;
}

export function OrdineTurno({
  partita, tokens, fonti = {}, scrivibile = false, onCambia, onNumera, onChiudi,
}: OrdineTurnoProps) {
  const locali = useTurni((s) => s.ordini[partita] ?? NULLA);
  const conteggi = useTurni((s) => s.conteggi[partita] ?? NULLA);
  const { imposta, azzera, conta, azzeraConteggi } = useTurni();

  /* Il valore vive sul segnalino, così lo vedono tutti; la copia locale
     serve solo finché il database non ha la colonna. */
  const valore = (t: Token) => t.iniziativa ?? locali[t.id] ?? 0;

  const righe = tokens
    .map((t) => {
      const { nome } = datiSegnalino(t);
      const { base, numero } = separaNumero(nome);
      return { t, valore: valore(t), nome, base, numero, giocati: conteggi[t.id] ?? 0 };
    })
    .sort((a, b) => (b.valore - a.valore) || a.nome.localeCompare(b.nome, 'it'));

  const gia = righe.some((r) => r.valore > 0);

  return (
    <section className="ot" aria-label="Turno e iniziativa">
      <header className="ot__testa">
        <h4>Turno e iniziativa</h4>
        {scrivibile && (
          <>
            <button
              className="ot__azzera"
              onClick={() => { azzeraConteggi(partita); }}
              title="Azzera i turni giocati"
            >⟲</button>
            <button
              className="ot__azzera"
              onClick={() => { azzera(partita); tokens.forEach((t) => onCambia?.(t.id, 0)); }}
              title="Azzera i valori di iniziativa"
            >↺</button>
          </>
        )}
        <button className="icon-btn" onClick={onChiudi} title="Chiudi">✕</button>
      </header>

      {righe.length === 0 ? (
        <p className="ot__vuoto">Nessuno è ancora sulla griglia di questa scena.</p>
      ) : (
        <>
          <ol className="ot__lista">
            {righe.map((r, i) => (
              <li key={r.t.id} className={`ot__riga${r.t.kind === 'pg' ? ' is-pg' : ''}`}>
                <span className="ot__posto">{gia ? i + 1 : '-'}</span>
                {immagineSegnalino(r.t, fonti)
                  ? <img className="ot__art" src={immagineSegnalino(r.t, fonti)!} alt="" />
                  : <span className="ot__art ot__art--vuoto">{r.nome.charAt(0).toUpperCase()}</span>}

                <span className="ot__nome">
                  <b>{r.base}</b>
                  {r.t.vitalita != null && r.t.vitalita_max
                    ? <small>{r.t.vitalita}/{r.t.vitalita_max}</small>
                    : null}
                </span>

                {/* Il numero che rende riconoscibile sulla mappa una creatura
                    fra tante uguali: sta in colonna propria, non dentro il
                    nome, così tutte le righe si incolonnano. */}
                {scrivibile && onNumera ? (
                  <input
                    className="ot__numero"
                    type="number" min={0} max={99}
                    value={r.numero ?? ''}
                    placeholder="n°"
                    aria-label={`Numero di ${r.base} sulla mappa`}
                    title="Numero che distingue questo segnalino sulla mappa"
                    onChange={(e) => {
                      const n = e.target.value === '' ? null : Math.max(0, Math.min(99, Number(e.target.value)));
                      onNumera(r.t.id, componiNumerato(r.base, n || null));
                    }}
                  />
                ) : (
                  <b className="ot__numero-letto">{r.numero ?? '-'}</b>
                )}

                {/* turni già giocati da questo personaggio */}
                <span className="ot__turni" title="Turni giocati">
                  {scrivibile && (
                    <button onClick={() => conta(partita, r.t.id, -1)} disabled={r.giocati === 0} aria-label="Un turno in meno">−</button>
                  )}
                  <b>{r.giocati}</b>
                  {scrivibile && (
                    <button onClick={() => conta(partita, r.t.id, 1)} aria-label="Un turno in più">+</button>
                  )}
                </span>

                {scrivibile ? (
                  <input
                    className="ot__valore"
                    type="number"
                    inputMode="numeric"
                    value={r.valore || ''}
                    placeholder="-"
                    aria-label={`Iniziativa di ${r.nome}`}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 0;
                      imposta(partita, r.t.id, v);
                      onCambia?.(r.t.id, v);
                    }}
                  />
                ) : (
                  <span className="ot__valore ot__valore--letto">{r.valore || '-'}</span>
                )}
              </li>
            ))}
          </ol>
          <p className="ot__nota">
            {scrivibile
              ? "Scrivi l'iniziativa di ciascuno: l'elenco si dispone dal più alto al più basso. La colonna dei turni conta quanti ne ha già giocati, il numero accanto al nome lo distingue sulla mappa."
              : "L'ordine lo stabilisce il narratore dopo i tiri di iniziativa."}
          </p>
        </>
      )}
    </section>
  );
}
