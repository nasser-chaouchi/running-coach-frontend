import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthContext';
import { ErrorMessage, Loading } from '../components/Status';
import { useAsync } from '../hooks/useAsync';
import { formatPaceInput, parsePace } from '../lib/format';
import { api } from '../services/api';

const toNumber = (v: string): number | null => (v.trim() === '' ? null : Number(v));

export default function Settings() {
  const { signOut } = useAuth();
  const profile = useAsync((s) => api.getProfile(s));
  const [name, setName] = useState('');
  const [maxHr, setMaxHr] = useState('');
  const [restHr, setRestHr] = useState('');
  const [pace, setPace] = useState('');
  const [days, setDays] = useState('');
  const [error, setError] = useState<Error | null>(null);
  const [saved, setSaved] = useState(false);
  const [alsoAccount, setAlsoAccount] = useState(false);

  useEffect(() => {
    const p = profile.data;
    if (!p) return;
    setName(p.display_name ?? '');
    setMaxHr(p.max_hr?.toString() ?? '');
    setRestHr(p.resting_hr?.toString() ?? '');
    setPace(formatPaceInput(p.threshold_pace_s_per_km));
    setDays(p.default_days_per_week?.toString() ?? '');
  }, [profile.data]);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (pace && parsePace(pace) === null) {
      setError(new Error('Allure seuil invalide : utilisez le format minutes:secondes, par exemple 4:45.'));
      return;
    }
    try {
      const current = profile.data;
      await api.saveProfile({
        display_name: name || null,
        birth_year: current?.birth_year ?? null,
        max_hr: toNumber(maxHr),
        resting_hr: toNumber(restHr),
        threshold_pace_s_per_km: pace ? parsePace(pace) : null,
        default_days_per_week: toNumber(days),
      });
      setSaved(true);
    } catch (err) {
      setError(err as Error);
    }
  }

  async function exportData() {
    try {
      const data = await api.exportData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'running-coach-export.json';
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err as Error);
    }
  }

  async function deleteAll() {
    const message = alsoAccount
      ? 'Supprimer définitivement toutes vos données ET votre compte ?'
      : 'Supprimer définitivement toutes vos données (activités, plans, conseils) ?';
    if (!window.confirm(message)) return;
    try {
      await api.deleteData(alsoAccount);
      if (alsoAccount) await signOut();
      else window.location.reload();
    } catch (err) {
      setError(err as Error);
    }
  }

  return (
    <div className="page">
      <h1>Réglages</h1>
      {profile.loading && !profile.data && <Loading />}
      {profile.error && <ErrorMessage error={profile.error} onRetry={profile.reload} />}
      {error && <ErrorMessage error={error} />}

      <section>
        <h2>Profil sportif</h2>
        <p className="muted">
          Ces valeurs affinent le calcul de la charge d’entraînement et les allures du plan.
        </p>
        <form onSubmit={save} className="grid-form">
          <label>Prénom<input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
          <label>FC maximale<input inputMode="numeric" value={maxHr} onChange={(e) => setMaxHr(e.target.value)} /></label>
          <label>FC au repos<input inputMode="numeric" value={restHr} onChange={(e) => setRestHr(e.target.value)} /></label>
          <label>Allure seuil (min:sec par km)
            <input placeholder="4:45" value={pace} onChange={(e) => setPace(e.target.value)} />
          </label>
          <label>Séances par semaine (3 à 6)
            <input inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value)} />
          </label>
          <button type="submit" className="primary">Enregistrer</button>
        </form>
        {saved && <div className="notice" role="status">Profil enregistré.</div>}
      </section>

      <section>
        <h2>Vos données</h2>
        <p className="muted">
          Vos activités sont des données personnelles. Vous pouvez les exporter ou les supprimer à tout moment.
        </p>
        <div className="row-buttons">
          <button type="button" onClick={() => void exportData()}>Exporter mes données</button>
        </div>
        <div className="danger">
          <label className="inline">
            <input type="checkbox" checked={alsoAccount} onChange={(e) => setAlsoAccount(e.target.checked)} />
            Supprimer aussi mon compte
          </label>
          <button type="button" className="destructive" onClick={() => void deleteAll()}>
            Supprimer mes données
          </button>
        </div>
      </section>
    </div>
  );
}
