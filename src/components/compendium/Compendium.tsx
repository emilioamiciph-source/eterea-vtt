import { useState } from 'react';
import { RULES, type Block } from '@/data/compendium';
import { WEAPONS, ARMOR_MATERIALS, ARMOR_PIECES, PACCHETTI, MANOVRE, CAPACITA } from '@/data/game';
import { PREGEN } from '@/data/pregen';
import { CARATTERISTICHE, CARATTERISTICA_LABEL } from '@/data/types';
import { ritrattoPg } from '@/data/art';
import { CreaturePool } from './CreaturePool';
import './compendium.css';
import sfondoNebulosa from '@/assets/art/sfondo-nebulosa.webp';

type Tab = 'regole' | 'pregen' | 'armi' | 'armature' | 'pacchetti' | 'capacita' | 'creature';

const TABS: { id: Tab; label: string; soloNarratore?: boolean }[] = [
  { id: 'regole', label: 'Regolamento' },
  { id: 'pregen', label: 'Pregenerati' },
  { id: 'armi', label: 'Armi' },
  { id: 'armature', label: 'Armature' },
  { id: 'pacchetti', label: 'Pacchetti di Studio' },
  { id: 'capacita', label: 'Manovre & Capacità' },
  /* I profili dei PnG raccontano l'avventura prima che la si giochi: chi
     siede al tavolo da giocatore non deve nemmeno vedere la linguetta. */
  { id: 'creature', label: 'Pool creature / PnG', soloNarratore: true },
];

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p': return <p>{b.text}</p>;
    case 'ul': return <ul>{b.items.map((i, k) => <li key={k}>{i}</li>)}</ul>;
    case 'formula': return <div className="formula">{b.text}</div>;
    case 'callout': return <div className="callout"><strong>{b.title}</strong> {b.text}</div>;
  }
}

function Regolamento() {
  const [active, setActive] = useState(RULES[0].id);
  const sec = RULES.find((s) => s.id === active)!;
  return (
    <div className="rules">
      <aside className="rules__nav">
        {RULES.map((s) => (
          <button key={s.id} className={`rules__navlink ${s.id === active ? 'is-active' : ''}`} onClick={() => setActive(s.id)}>
            {s.titolo}
          </button>
        ))}
      </aside>
      <article className="rules__body">
        <h3>{sec.titolo}</h3>
        {sec.blocchi.map((b, k) => <BlockView key={k} b={b} />)}
      </article>
    </div>
  );
}

function Pregenerati() {
  return (
    <div className="cards">
      {PREGEN.map((p) => (
        <div className="pg-card panel" key={p.nome}>
          <div className="pg-card__top">
            {ritrattoPg(p.nome) && <img className="pg-card__art" src={ritrattoPg(p.nome)} alt={`Illustrazione di ${p.nome}`} loading="lazy" />}
            <div className="pg-card__intro">
              <header className="pg-card__head">
                <h3>{p.nome}</h3>
                <span className="pg-card__meta">{p.stirpe} · {p.classe}</span>
              </header>
              <p className="pg-card__desc">{p.descrizione}</p>
            </div>
          </div>
          <div className="stat-grid">
            {CARATTERISTICHE.map((c) => (
              <div className="stat" key={c}>
                <span className="stat__k">{CARATTERISTICA_LABEL[c].slice(0, 3)}</span>
                <span className="stat__v">{p.caratteristiche[c]}</span>
              </div>
            ))}
          </div>
          <div className="pg-card__derived">
            <span>Vitalità <b>{p.vitalita}</b></span>
            <span>PE <b>{p.puntiEnergia}</b></span>
            <span>Iniz. <b>+{p.iniziativa}</b></span>
            <span>Mov. <b>{p.movimentoBase}</b></span>
          </div>
          <details className="pg-card__more">
            <summary>Pacchetti, capacità ed equipaggiamento</summary>
            {p.pacchetti.length > 0 && <p><b>Pacchetti:</b> {p.pacchetti.map((x) => `${x.nome} ${x.livello}`).join(' · ')}</p>}
            {p.capacitaStirpe.length > 0 && <p><b>Stirpe:</b> {p.capacitaStirpe.join(', ')}</p>}
            {p.manovre.length > 0 && <p><b>Manovre:</b> {p.manovre.join(', ')}</p>}
            {p.capacitaSpeciali.length > 0 && <p><b>Speciali:</b> {p.capacitaSpeciali.join(', ')}</p>}
            <p><b>Equipaggiamento:</b> {p.equipaggiamento.join(', ')}</p>
          </details>
        </div>
      ))}
    </div>
  );
}

function Armi() {
  return (
    <div className="table-wrap">
      <table className="ref-table">
        <thead>
          <tr><th>Arma</th><th>Categoria</th><th>Mani</th><th>F.G.</th><th>B.D.</th><th>Taglia</th><th>Critico</th><th>Costo (Ma)</th></tr>
        </thead>
        <tbody>
          {WEAPONS.map((w) => (
            <tr key={w.nome}>
              <td>{w.nome}</td><td>{w.categoria}</td><td>{w.mani ?? '-'}</td>
              <td>{w.fg != null ? `${w.fg} m` : '-'}</td>
              <td>{w.bd != null ? `+${w.bd}` : '-'}</td>
              <td>{w.taglia ?? '-'}</td><td>{w.critico}</td><td>{w.costoMa ?? '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="table-note">F.G. corta = valore base (+1 al tiro), media = ×2, lunga = ×3 (−1). Ricarica: archi/fionde 0 azioni; balestre 1 azione.</p>
    </div>
  );
}

function Armature() {
  return (
    <div className="two-col">
      <div className="table-wrap">
        <h4>Materiali</h4>
        <table className="ref-table">
          <thead><tr><th>Materiale</th><th>Valore</th><th>Note</th></tr></thead>
          <tbody>
            {ARMOR_MATERIALS.map((m) => (
              <tr key={m.materiale}><td>{m.materiale}</td><td>{m.valore}</td><td>{m.note ?? ''}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="table-wrap">
        <h4>Pezzi</h4>
        <table className="ref-table">
          <thead><tr><th>Pezzo</th><th>Protez.</th><th>Costo</th><th>Parti</th></tr></thead>
          <tbody>
            {ARMOR_PIECES.map((a) => (
              <tr key={a.nome}><td>{a.nome}</td><td>{a.protezione}</td><td>{a.costoMa}</td><td>{a.parti}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Pacchetti() {
  return (
    <div className="deflist">
      {PACCHETTI.map((p) => (
        <div className="deflist__item" key={p.nome}>
          <div className="deflist__term">{p.nome}{p.asterisco && <span className="ast" title="Prove impossibili senza il pacchetto">*</span>}</div>
          <div className="deflist__def">{p.descr}</div>
        </div>
      ))}
    </div>
  );
}

function ManovreCapacita() {
  return (
    <>
      <h4 className="sub">Manovre di Combattimento</h4>
      <div className="deflist">
        {MANOVRE.map((m) => (
          <div className="deflist__item" key={m.nome}>
            <div className="deflist__term">{m.nome}</div>
            <div className="deflist__def">{m.descr}{m.formula && <div className="formula formula--inline">{m.formula}</div>}</div>
          </div>
        ))}
      </div>
      <h4 className="sub">Capacità di Stirpe e Speciali</h4>
      <div className="deflist">
        {CAPACITA.map((c) => (
          <div className="deflist__item" key={c.nome}>
            <div className="deflist__term">{c.nome} <span className="tagpill">{c.fonte}</span>{c.pe && <span className="tagpill tagpill--pe">PE {c.pe}</span>}</div>
            <div className="deflist__def">{c.descr}</div>
          </div>
        ))}
      </div>
    </>
  );
}

export interface CompendiumProps {
  /**
   * Al tavolo il ruolo è noto: al giocatore il compendio arriva senza i
   * profili dei PnG, che sono materiale del narratore. Fuori da una partita
   * nessuno sa chi sta guardando: il ruolo è «ignoto» e i profili restano
   * dietro una conferma, così non ci si rovina la sorpresa per sbaglio.
   */
  ruolo?: 'gm' | 'player' | 'ignoto';
}

/** Ricorda su questo dispositivo che chi guarda è il narratore. */
const MEMO_REGIA = 'eterea-compendio-narratore';

export function Compendium({ ruolo = 'ignoto' }: CompendiumProps = {}) {
  const [tab, setTab] = useState<Tab>('regole');
  const [regia, setRegia] = useState(() => localStorage.getItem(MEMO_REGIA) === 'si');
  const giocatore = ruolo === 'player';
  const linguette = TABS.filter((t) => !(t.soloNarratore && giocatore));
  const visibile = linguette.some((t) => t.id === tab) ? tab : 'regole';
  /* I profili si aprono solo a chi ha dichiarato di essere il narratore. */
  const mostraProfili = ruolo === 'gm' || (ruolo === 'ignoto' && regia);

  return (
    <section className="compendium sezione-atmosfera" data-mode="mondo" style={{ ['--atmosfera' as string]: `url(${sfondoNebulosa})` }}>
      <header className="compendium__head apertura">
        <span className="occhiello">Il manuale</span>
        <h2>Compendio</h2>
        <p className="sommario sommario--centro">
          {giocatore
            ? 'Regole, armi ed equipaggiamento di Eterea, quello che il tuo personaggio può sapere.'
            : 'Regole, riferimenti e schede di Eterea, a portata del Narratore.'}
        </p>
      </header>

      <nav className="compendium__tabs">
        {linguette.map((t) => (
          <button key={t.id} className={`ctab ${t.id === visibile ? 'is-active' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </nav>

      <div className="compendium__content panel">
        {visibile === 'regole' && <Regolamento />}
        {visibile === 'pregen' && <Pregenerati />}
        {visibile === 'armi' && <Armi />}
        {visibile === 'armature' && <Armature />}
        {visibile === 'pacchetti' && <Pacchetti />}
        {visibile === 'capacita' && <ManovreCapacita />}
        {visibile === 'creature' && !giocatore && (
          mostraProfili ? (
            <>
              <p className="compendium__riservato">
                Materiale del narratore: questi profili anticipano ciò che i giocatori
                incontreranno. Al tavolo non compaiono mai dalla loro parte.
                {ruolo === 'ignoto' && (
                  <button className="btn btn--ghost btn--sm compendium__richiudi"
                    onClick={() => { localStorage.removeItem(MEMO_REGIA); setRegia(false); }}>
                    Richiudi
                  </button>
                )}
              </p>
              <CreaturePool />
            </>
          ) : (
            <div className="compendium__sigillo">
              <h3>Profili dei PnG</h3>
              <p>
                Qui ci sono le creature e i personaggi che i giocatori incontreranno, con le loro
                statistiche. Leggerli da giocatore significa sapere in anticipo che cosa aspetta il
                proprio personaggio.
              </p>
              <button className="btn btn--primary"
                onClick={() => { localStorage.setItem(MEMO_REGIA, 'si'); setRegia(true); }}>
                Sono il narratore: mostra i profili
              </button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
