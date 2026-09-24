import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';
import logoUrl from '@/assets/brand/eterea-logo.webp';
import './auth.css';

export function ResetPassword() {
  const { updatePassword, fineRecupero } = useAuth();
  const nav = useNavigate();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr(null); setBusy(true);
    const { error } = await updatePassword(password);
    setBusy(false);
    if (error) setErr(error);
    else {
      setOk(true);
      // finito il recupero si torna a essere un utente qualunque, già dentro
      setTimeout(() => { fineRecupero(); nav('/dashboard'); }, 1200);
    }
  }

  return (
    <div className="auth">
      <form className="auth__card" onSubmit={submit}>
        <img className="auth__logo" src={logoUrl} alt="Eterea" />
        <p className="auth__tag">Imposta una nuova password</p>
        <label className="auth__fld">Nuova password
          <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="almeno 6 caratteri" autoComplete="new-password" />
        </label>
        {err && <div className="auth__msg auth__msg--err">{err}</div>}
        {ok && <div className="auth__msg auth__msg--ok">Password aggiornata. Reindirizzamento…</div>}
        <button className="btn btn--primary auth__submit" disabled={busy}>{busy ? '…' : 'Salva password'}</button>
      </form>
    </div>
  );
}
