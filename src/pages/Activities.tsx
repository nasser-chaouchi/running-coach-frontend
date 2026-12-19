import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Empty, ErrorMessage, Loading } from '../components/Status';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatDuration, formatKm, formatPace } from '../lib/format';
import { api } from '../services/api';

function nowLocalInput(): string {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export default function Activities() {
  const list = useAsync((s) => api.listActivities(s));
  const coros = useAsync((s) => api.corosStatus(s));
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [when, setWhen] = useState(nowLocalInput);
  const [km, setKm] = useState('');
  const [minutes, setMinutes] = useState('');
  const [hr, setHr] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.createActivity({
        started_at: new Date(when).toISOString(),
        distance_m: Math.round(Number(km.replace(',', '.')) * 1000),
        duration_s: Math.round(Number(minutes.replace(',', '.')) * 60),
        avg_hr: hr ? Number(hr) : null,
      });
      setKm('');
      setMinutes('');
      setHr('');
      list.reload();
    } catch (err) {
      setError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  async function syncCoros() {
    setSyncing(true);
    setError(null);
    setSyncMessage(null);
    try {
      const r = await api.corosSync();
      setSyncMessage(`${r.created} nouvelle(s) activité(s), ${r.updated} mise(s) à jour.`);
      list.reload();
    } catch (err) {
      setError(err as Error);
    } finally {
      setSyncing(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Supprimer cette activité ?')) return;
    try {
      await api.deleteActivity(id);
      list.reload();
    } catch (err) {
      setError(err as Error);
    }
  }

  return (
    <div className="page">
      <div className="row">
        <h1>Activités</h1>
        {coros.data?.connected ? (
          <button type="button" disabled={syncing} onClick={() => void syncCoros()}>
            {syncing ? 'Synchronisation…' : 'Synchroniser COROS'}
          </button>
        ) : (
          coros.data && <Link to="/settings">Connecter COROS</Link>
        )}
      </div>
      {syncMessage && <div className="notice" role="status">{syncMessage}</div>}

      <section>
        <h2>Ajouter une sortie</h2>
        <form onSubmit={submit} className="grid-form">
          <label>Date et heure
            <input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} />
          </label>
          <label>Distance (km)
            <input inputMode="decimal" required pattern="[0-9]+([.,][0-9]+)?" value={km}
              onChange={(e) => setKm(e.target.value)} />
          </label>
          <label>Durée (minutes)
            <input inputMode="decimal" required pattern="[0-9]+([.,][0-9]+)?" value={minutes}
              onChange={(e) => setMinutes(e.target.value)} />
          </label>
          <label>FC moyenne (optionnel)
            <input inputMode="numeric" pattern="[0-9]{2,3}" value={hr} onChange={(e) => setHr(e.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={busy}>Ajouter la sortie</button>
        </form>
        {error && <ErrorMessage error={error} />}
      </section>

      <section>
        <h2>Historique</h2>
        {list.loading && !list.data && <Loading />}
        {list.error && <ErrorMessage error={list.error} onRetry={list.reload} />}
        {list.data && list.data.length === 0 && <Empty>Aucune activité enregistrée.</Empty>}
        {list.data && list.data.length > 0 && (
          <div className="table-wrap">
            <table className="cards">
              <thead>
                <tr><th>Date</th><th>Distance</th><th>Durée</th><th>Allure</th><th>FC moy.</th><th /></tr>
              </thead>
              <tbody>
                {list.data.map((a) => (
                  <tr key={a.id}>
                    <td data-label="Date">{formatDate(a.started_at)}</td>
                    <td data-label="Distance">{formatKm(a.distance_m)}</td>
                    <td data-label="Durée">{formatDuration(a.duration_s)}</td>
                    <td data-label="Allure">{formatPace(a.pace_s_per_km)}</td>
                    <td data-label="FC moy.">{a.avg_hr ?? '–'}</td>
                    <td><button type="button" className="link" onClick={() => void remove(a.id)}>Supprimer</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
