import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import WakeBanner from '../components/WakeBanner';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === 'signin') await signIn(email, password);
      else if (await signUp(email, password))
        setNotice('Compte créé. Cliquez sur le lien envoyé par e-mail pour le confirmer, puis connectez-vous.');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <WakeBanner />
      <main className="narrow">
        <h1>Running Coach</h1>
        <p className="muted">
          Analysez vos sorties, suivez votre charge d’entraînement et préparez votre prochaine course.
        </p>
        <form onSubmit={submit} className="stack">
          <label>
            Adresse e-mail
            <input type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Mot de passe
            <input type="password" required minLength={8}
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <div className="error" role="alert">{error}</div>}
          {notice && <div className="notice" role="status">{notice}</div>}
          <button type="submit" className="primary" disabled={busy}>
            {mode === 'signin' ? 'Se connecter' : 'Créer mon compte'}
          </button>
          <button type="button" className="link"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); }}>
            {mode === 'signin' ? 'Pas encore de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
          </button>
        </form>
      </main>
    </>
  );
}
