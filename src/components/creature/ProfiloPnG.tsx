/* ============================================================
   La scheda di un PnG, nell'ordine dell'Appendice III.

   Si legge come sul manuale: prima il riquadro dei valori (Vitalità,
   Iniziativa, Movimento, Armatura, Habitat, Tesori, Esemplari), poi
   le dieci Caratteristiche, poi i tre livelli di competenza, e in
   fondo attacchi, capacità, manovre e Parole Chiave.
   ============================================================ */
import {
  CARATTERISTICHE_PNG, CARATTERISTICA_LABEL, LIVELLI_COMPETENZA, LIVELLO_LABEL,
  type Creatura,
} from '@/data/types';
import { gddDaLivelloTotale, livelloTotale } from '@/data/png';
import './profilo-png.css';

/** Come si scrive un attacco sul manuale: nome (B.D. +2/Critico 7). */
export function testoAttacco(a: Creatura['attacchi'][number]): string {
  const parti: string[] = [];
  if (a.bd != null) parti.push(`B.D. ${a.bd >= 0 ? '+' : ''}${a.bd}`);
  if (a.critico != null) parti.push(`Critico ${a.critico}`);
  if (a.fg != null) parti.push(`F.G. ${a.fg}`);
  const fra = parti.length ? ` (${parti.join('/')})` : '';
  return `${a.nome}${fra}${a.note ? `, ${a.note}` : ''}`;
}

/** Una riga «Etichetta: valore», omessa quando non c'è niente da dire. */
function Voce({ etichetta, valore }: { etichetta: string; valore?: string | number | null }) {
  if (valore === undefined || valore === null || valore === '') return null;
  return <p className="pf__voce"><b>{etichetta}:</b> {valore}</p>;
}

/** Un elenco separato da virgole; «nessuna» quando il manuale lo dichiara vuoto. */
function Elenco({ etichetta, voci, vuoto }: { etichetta: string; voci?: string[]; vuoto?: string }) {
  if (!voci) return null;
  if (voci.length === 0 && !vuoto) return null;
  return <p className="pf__voce"><b>{etichetta}:</b> {voci.length ? voci.join(', ') : vuoto}</p>;
}

export interface ProfiloPnGProps {
  c: Creatura;
  /** l'illustrazione, quando c'è */
  immagine?: string | null;
  /** in versione compatta si nasconde il testo descrittivo */
  compatto?: boolean;
}

export function ProfiloPnG({ c, immagine, compatto = false }: ProfiloPnGProps) {
  const vitalita = c.vitalitaMax || c.vitalita;
  const simulacro = c.formato === 'simulacro';
  /* Il «-» del manuale: chi è radicato al terreno non ha movimento. */
  const movimento = c.movimentoBase === null
    ? '-'
    : c.movimentoBase != null ? `${c.movimentoBase} metri` : null;

  return (
    <article className="pf">
      {!compatto && (c.descrizione || immagine) && (
        <div className="pf__apertura">
          {immagine && <img className="pf__art" src={immagine} alt={`Illustrazione di ${c.nome}`} loading="lazy" />}
          {c.descrizione && <p className="pf__descr">{c.descrizione}</p>}
        </div>
      )}

      {/* Un simulacro astrideo non ha Caratteristiche né competenze: il
          manuale lo stampa con sigillo, struttura e nucleo. */}
      {simulacro ? (
        <div className="pf__riquadro pf__riquadro--simulacro">
          <div className="pf__blocco">
            <Voce etichetta="Sigillo" valore={c.sigillo} />
            <Voce etichetta="Taglia" valore={c.taglia} />
            <Voce etichetta="Livello totale" valore={c.livelloTotale} />
            <Voce etichetta="Livello percezione" valore={c.livelloPercezione} />
            <Voce etichetta="Movimento base" valore={movimento} />
          </div>
          <div className="pf__blocco">
            <Voce etichetta="Punti struttura" valore={c.puntiStruttura} />
            <Voce etichetta="Valore Armatura" valore={c.valoreArmatura ?? null} />
            <Voce etichetta="Nucleo" valore={c.nucleo} />
            <Voce etichetta="Azioni" valore={c.azioni} />
          </div>
        </div>
      ) : (
        <div className="pf__riquadro">
          {/* --- i valori di apertura --- */}
          <div className="pf__blocco">
            <Voce etichetta="Vitalità" valore={vitalita || null} />
            <Voce etichetta="Iniziativa" valore={c.iniziativaBonus != null ? `+${c.iniziativaBonus}` : null} />
            <Voce etichetta="Movimento Base" valore={movimento} />
            <Voce etichetta="Infravisione" valore={c.infravisione != null ? `${c.infravisione} metri` : null} />
            <Voce etichetta="Valore Armatura" valore={c.valoreArmatura ?? null} />
            <Voce etichetta="Bestialità" valore={c.bestialita} />
            <Voce etichetta="Habitat" valore={c.habitat} />
            <Voce etichetta="Tesori" valore={c.tesori} />
            <Voce etichetta="Esemplari" valore={c.esemplari} />
          </div>

          {/* --- le dieci Caratteristiche, nell'ordine stampato --- */}
          <div className="pf__blocco">
            <h5 className="pf__tit">Caratteristiche</h5>
            <dl className="pf__car">
              {CARATTERISTICHE_PNG.map((k) => {
                const v = c.caratteristiche[k];
                return (
                  <div className="pf__car-riga" key={k}>
                    <dt>{CARATTERISTICA_LABEL[k]}</dt>
                    <dd className={v === null ? 'is-preclusa' : v === undefined ? 'is-vuota' : ''}>
                      {v === null ? '-' : v ?? '-'}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </div>

          {/* --- i tre livelli che sostituiscono i Pacchetti --- */}
          <div className="pf__blocco">
            <h5 className="pf__tit">Livello di Competenza</h5>
            <dl className="pf__car pf__car--comp">
              {LIVELLI_COMPETENZA.map((l) => (
                <div className="pf__car-riga" key={l}>
                  <dt>{LIVELLO_LABEL[l]}</dt>
                  <dd>{c.competenza?.[l] ?? 0}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {/* --- la parte scritta del profilo --- */}
      <div className="pf__coda">
        {c.attacchi.length > 0 && (
          <p className="pf__voce">
            <b>{simulacro || c.tipo === 'png' ? 'Armi' : 'Attacchi'}:</b> {c.attacchi.map(testoAttacco).join('; ')}
          </p>
        )}
        {!simulacro && <Elenco etichetta="Capacità di Stirpe" voci={c.capacitaStirpe} vuoto="nessuna" />}
        {!simulacro && <Elenco etichetta="Capacità Speciali" voci={c.capacitaSpeciali} vuoto="nessuna" />}
        <Elenco etichetta="Manovre di Combattimento" voci={c.manovre} />
        {c.paroleChiave.length > 0 && (
          <p className="pf__voce pf__parole">
            <b>Parole Chiave:</b>{' '}
            {c.paroleChiave.map((p) => <span className="pf__parola" key={p}>{p}</span>)}
          </p>
        )}
        {c.note && <p className="pf__nota">{c.note}</p>}
        {c.daCompletare && (
          <p className="pf__avviso">︎ Profilo incompleto: i valori vanno trascritti dall'Appendice III.</p>
        )}
      </div>
    </article>
  );
}

/**
 * Il promemoria del narratore: dal profilo al Grado di Difficoltà.
 * Mostra, per la Caratteristica scelta, che cosa cambia se la Parola
 * Chiave gioca a favore o contro.
 */
export function GdDProfilo({ c, caratteristica }: { c: Creatura; caratteristica: keyof typeof CARATTERISTICA_LABEL }) {
  const righe = LIVELLI_COMPETENZA.map((l) => {
    const tot = livelloTotale(c, caratteristica, l);
    return { l, tot, gdd: tot === null ? null : gddDaLivelloTotale(tot) };
  });
  const preclusa = righe[0].tot === null;

  return (
    <div className="pf__gdd">
      {preclusa ? (
        <p className="pf__nota">Su {CARATTERISTICA_LABEL[caratteristica]} questo profilo non compie prove.</p>
      ) : (
        <>
          {righe.map((r) => (
            <span key={r.l} className={`pf__gdd-voce${r.l === 'medio' ? ' is-norma' : ''}`}>
              <b>{LIVELLO_LABEL[r.l]}</b>
              <span>{r.tot}</span>
              <em>GdD {r.gdd}</em>
            </span>
          ))}
          <p className="pf__nota">
            Di norma vale il Medio; l'Alto se una Parola Chiave è un vantaggio, il Basso se è uno svantaggio.
          </p>
        </>
      )}
    </div>
  );
}
