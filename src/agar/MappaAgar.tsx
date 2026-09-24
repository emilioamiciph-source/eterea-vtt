/* ============================================================
   MAPPA DI AGAR

   La mappa del mondo, da guardare e da annotare. Col puntatore in
   modalità spillo si fissa un segnalino su un luogo, e accanto alla
   mappa si srotola la pergamena dell'appunto: nome, testo e quante
   cartelle si vogliono, annidate. Tutto si salva mentre si scrive, e
   il diario a sinistra tiene il conto di ogni modifica.
   ============================================================ */
import { useEffect, useMemo, useState } from 'react';
import { listMyGames } from '@/games/api';
import type { Game } from '@/lib/supabase';
import { VisoreMappa } from './VisoreMappa';
import { useNoteAgar, quanteCartelle, type Cartella, type NotaMappa } from './note';
import './mappa-agar.css';
import { NESSUNO } from '@/lib/vuoti';
import { Icona } from '@/components/comune/Icona';

const ULTIMA = 'eterea-ultima-partita';
const SENZA_PARTITA = 'personale';

const ORARIO = new Intl.DateTimeFormat('it-IT', {
  day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
});
const quando = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : ORARIO.format(d);
};

/* ------------------------------------------------------------ cartelle */

function Ramo({
  partita, percorso, c, profondita,
}: { partita: string; percorso: string[]; c: Cartella; profondita: number }) {
  const { scrivi, aggiungi, togli } = useNoteAgar();
  const [aperta, setAperta] = useState(true);

  return (
    <li className="ag-ramo" style={{ ['--profondita' as string]: profondita }}>
      <div className="ag-ramo__riga">
        <button className="ag-ramo__freccia" onClick={() => setAperta((v) => !v)}
          aria-expanded={aperta} title={aperta ? 'Chiudi' : 'Apri'}>
          {c.figlie.length > 0 ? (aperta ? '▾' : '▸') : '·'}
        </button>
        <input
          className="ag-ramo__nome"
          value={c.nome}
          onChange={(e) => scrivi(partita, percorso, { nome: e.target.value })}
          placeholder="Nome della cartella"
        />
        <button className="icon-btn" title="Nuova cartella qui dentro"
          onClick={() => { aggiungi(partita, percorso); setAperta(true); }}>＋</button>
        <button className="icon-btn icon-btn--danger" title="Elimina la cartella"
          onClick={() => togli(partita, percorso)}><Icona nome="cartella" /></button>
      </div>

      {aperta && (
        <>
          <textarea
            className="ag-ramo__testo"
            rows={2}
            value={c.testo}
            placeholder="Che cosa c'è da ricordare…"
            onChange={(e) => scrivi(partita, percorso, { testo: e.target.value })}
          />
          {c.figlie.length > 0 && (
            <ul className="ag-rami">
              {c.figlie.map((f) => (
                <Ramo key={f.id} partita={partita} percorso={[...percorso, f.id]} c={f} profondita={profondita + 1} />
              ))}
            </ul>
          )}
        </>
      )}
    </li>
  );
}

/* -------------------------------------------------------------- pagina */

export function MappaAgar() {
  const [partite, setPartite] = useState<Game[]>([]);
  const [partita, setPartita] = useState<string>(() => localStorage.getItem(ULTIMA) || SENZA_PARTITA);
  const [scelto, setScelto] = useState<string | null>(null);
  const [punta, setPunta] = useState(false);

  const note = useNoteAgar((s) => s.note[partita] ?? NESSUNO);
  const diario = useNoteAgar((s) => s.diario[partita] ?? NESSUNO);
  const salvato = useNoteAgar((s) => s.salvato[partita]);
  const { crea, togli, sposta, aggiungi, scrivi, svuotaDiario } = useNoteAgar();

  useEffect(() => { listMyGames().then(setPartite).catch(() => {}); }, []);

  const segni = useMemo(
    () => note.map((n) => ({ id: n.id, nome: n.nome || 'senza nome', x: n.x, y: n.y })),
    [note],
  );
  const nota: NotaMappa | undefined = note.find((n) => n.id === scelto);

  /** Un clic sulla mappa pianta lo spillo e apre subito la pergamena. */
  function piantaQui(x: number, y: number) {
    const n = crea(partita, x, y);
    setScelto(n.id);
    setPunta(false);       // piantato uno, si torna a spostare la mappa
  }

  return (
    <section className="agar">
      <header className="agar__testa">
        <div>
          <h2>Mappa di Agar</h2>
          <p className="agar__sub">
            Trascina per spostarti, rotella o + per ingrandire fino al disegno originale.
            Premi <b>Punta un luogo</b> e poi clicca sulla mappa: nasce uno spillo e si apre la sua pergamena.
          </p>
        </div>
        <label className="agar__partita">
          Appunti della partita
          <select value={partita} onChange={(e) => { setPartita(e.target.value); setScelto(null); }}>
            <option value={SENZA_PARTITA}>Personali (nessuna partita)</option>
            {partite.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </label>
      </header>

      <div className="agar__corpo">
        {/* --- diario delle modifiche --- */}
        <aside className="agar__diario">
          <div className="agar__diario-testa">
            <h3>Modifiche</h3>
            {diario.length > 0 && (
              <button className="icon-btn" title="Svuota il diario" onClick={() => svuotaDiario(partita)}><Icona nome="scopa" /></button>
            )}
          </div>
          {diario.length === 0 ? (
            <p className="agar__vuoto">Qui compare, in ordine di tempo, tutto quello che cambi.</p>
          ) : (
            <ol className="agar__diario-lista">
              {diario.map((v) => (
                <li key={v.id}>
                  <span className="agar__diario-ora">{quando(v.quando)}</span>
                  <span className="agar__diario-testo">{v.testo}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>

        {/* --- la mappa --- */}
        <div className="agar__mappa">
          <div className="agar__strumenti">
            <span className="agar__salvato">
              {salvato ? `salvato alle ${quando(salvato)}` : 'tutto si salva da sé'}
            </span>
          </div>

          <VisoreMappa
            segni={segni}
            scelto={scelto}
            punta={punta}
            onPunta={piantaQui}
            onScegli={setScelto}
            onSposta={(id, x, y) => sposta(partita, id, x, y)}
            onElimina={(id) => { togli(partita, [id]); if (scelto === id) setScelto(null); }}
            /* il puntatore sta accanto alle lenti, sotto la mappa */
            azioni={(
              <button
                className={`agar__punta${punta ? ' is-on' : ''}`}
                aria-pressed={punta}
                onClick={() => setPunta((v) => !v)}
              >{punta ? 'Clicca sulla mappa…' : 'Punta un luogo'}</button>
            )}
          />
        </div>

        {/* --- la pergamena --- */}
        <aside className="agar__note">
          {nota ? (
            <div className="agar__pergamena" key={nota.id}>
              <div className="agar__pergamena-cima" aria-hidden="true" />
              <div className="agar__pergamena-corpo">
                <div className="ag-ramo__riga">
                  <input
                    className="ag-ramo__nome ag-ramo__nome--titolo"
                    value={nota.nome}
                    placeholder="Nome dell'appunto"
                    autoFocus
                    onChange={(e) => scrivi(partita, [nota.id], { nome: e.target.value })}
                  />
                  <button className="icon-btn" title="Nuova cartella"
                    onClick={() => aggiungi(partita, [nota.id])}>＋</button>
                  <button className="icon-btn icon-btn--danger" title="Elimina l'appunto"
                    onClick={() => { togli(partita, [nota.id]); setScelto(null); }}><Icona nome="cartella" /></button>
                  <button className="icon-btn" title="Chiudi la pergamena"
                    onClick={() => setScelto(null)}>✕</button>
                </div>

                <textarea
                  className="ag-ramo__testo"
                  rows={4}
                  value={nota.testo}
                  placeholder="Che cosa c'è in questo luogo…"
                  onChange={(e) => scrivi(partita, [nota.id], { testo: e.target.value })}
                />

                {nota.figlie.length > 0 ? (
                  <ul className="ag-rami">
                    {nota.figlie.map((f) => (
                      <Ramo key={f.id} partita={partita} percorso={[nota.id, f.id]} c={f} profondita={1} />
                    ))}
                  </ul>
                ) : (
                  <p className="agar__suggerimento">
                    Con ＋ crei una cartella dentro l'appunto, e dentro ogni cartella un'altra ancora.
                  </p>
                )}
              </div>
              <div className="agar__pergamena-fondo" aria-hidden="true" />
            </div>
          ) : (
            <div className="agar__elenco-guscio">
              <div className="agar__note-testa">
                <h3>Appunti sulla mappa</h3>
                <span className="agar__conto">{note.length || 'nessuno'}</span>
              </div>
              {note.length === 0 ? (
                <p className="agar__vuoto">
                  Premi <b>Punta un luogo</b> qui accanto e poi clicca sulla mappa:
                  nascerà uno spillo, e qui si aprirà la sua pergamena.
                </p>
              ) : (
                <ul className="agar__elenco">
                  {note.map((n) => (
                    <li key={n.id}>
                      <button className="agar__voce" onClick={() => setScelto(n.id)}>
                        <span className="agar__voce-nome">{n.nome || 'senza nome'}</span>
                        <span className="agar__voce-sotto">
                          {quanteCartelle(n) === 0 ? 'nessuna cartella' : `${quanteCartelle(n)} cartelle`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="agar__dove">
                Gli appunti restano su questo dispositivo, divisi per partita.
              </p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
