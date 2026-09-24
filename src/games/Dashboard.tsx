import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/AuthProvider';
import { type Game } from '@/lib/supabase';
import { listMyGames, createGame, joinGame, deleteGame } from './api';
import { HERO_DASHBOARD } from '@/data/art';
import './dashboard.css';
import { Conferma } from '@/components/comune/Conferma';
import { Icona } from '@/components/comune/Icona';

export function Dashboard() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [nome, setNome] = useState('');
  const [joinId, setJoinId] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    try { setGames(await listMyGames()); } catch (e: any) { setErr(e.message); } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    if (!nome.trim()) return;
    try { const g = await createGame(nome.trim()); if (g) nav(`/game/${g.id}`); }
    catch (e: any) { setErr(e.message); }
  }
  async function onJoin(e: React.FormEvent) {
    e.preventDefault(); setErr(null);
    const id = joinId.trim();
    if (!id) return;
    const { error } = await joinGame(id);
    if (error) setErr('Impossibile entrare: verifica il codice partita.');
    else nav(`/game/${id}`);
  }

  return (
    <div className="dash" style={{ ['--hero' as string]: `url(${HERO_DASHBOARD})` }}>
      <div className="dash__main">
        <section className="dash__actions">
          <form className="dash__panel" onSubmit={onCreate}>
            <h3>Crea una partita</h3>
            <p className="muted">Sarai il Game Master. Potrai invitare i giocatori con il codice partita.</p>
            <div className="dash__row">
              <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome della partita" />
              <button className="btn btn--primary">Crea</button>
            </div>
          </form>
          <form className="dash__panel" onSubmit={onJoin}>
            <h3>Entra in una partita</h3>
            <p className="muted">Incolla il codice (ID) che ti ha dato il Game Master.</p>
            <div className="dash__row">
              <input value={joinId} onChange={(e) => setJoinId(e.target.value)} placeholder="Codice partita" />
              <button className="btn btn--ghost">Entra</button>
            </div>
          </form>
        </section>

        {err && <div className="dash__err">{err}</div>}

        <section>
          <h2 className="dash__h">Le tue partite</h2>
          {loading ? <p className="muted">Caricamento…</p> : games.length === 0 ? (
            <div className="dash__empty">Non partecipi ancora a nessuna partita. Creane una o entra con un codice.</div>
          ) : (
            <div className="dash__grid">
              {games.map((g) => {
                const isGm = g.gm_id === user?.id;
                return (
                  <div key={g.id} className="game-card" onClick={() => nav(`/game/${g.id}`)}>
                    <div className="game-card__head">
                      <span className={`game-card__role ${isGm ? 'is-gm' : ''}`}>{isGm ? 'Game Master' : 'Giocatore'}</span>
                      {isGm && (
                        <span onClick={(e) => e.stopPropagation()}>
                          <Conferma
                            className="game-card__del"
                            title={`Elimina «${g.name}», mappa e segnalini andranno persi`}
                            chiedi="Elimino?"
                            onConferma={async () => { await deleteGame(g.id); refresh(); }}
                          ><Icona nome="cestino" /></Conferma>
                        </span>
                      )}
                    </div>
                    <span className="game-card__name">{g.name}</span>
                    <span className="game-card__meta">Aggiornata {new Date(g.updated_at).toLocaleDateString('it-IT')}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
