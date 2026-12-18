import { useMemo, useState, type FormEvent } from 'react';
import { Empty, ErrorMessage, Loading } from '../components/Status';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatDuration, formatKm, weekStart } from '../lib/format';
import { api } from '../services/api';
import type { PlannedSession, SessionStatus } from '../types';

const DISTANCES = [
  { label: '5 km', m: 5000 },
  { label: '10 km', m: 10000 },
  { label: 'Semi-marathon', m: 21097 },
  { label: 'Marathon', m: 42195 },
];
const STATUS_LABEL: Record<SessionStatus, string> = {
  planned: 'Prévue',
  done: 'Faite',
  skipped: 'Manquée',
};

function groupByWeek(sessions: PlannedSession[]): [string, PlannedSession[]][] {
  const weeks = new Map<string, PlannedSession[]>();
  for (const s of sessions) {
    const key = weekStart(s.date);
    weeks.set(key, [...(weeks.get(key) ?? []), s]);
  }
  return [...weeks.entries()];
}

export default function Plan() {
  const plans = useAsync((s) => api.plans(s));
  const activeId = plans.data?.find((p) => p.status === 'active')?.id;
  const detail = useAsync(
    (s) => (activeId ? api.plan(activeId, s) : Promise.resolve(null)),
    [activeId],
  );
  const [name, setName] = useState('');
  const [raceDate, setRaceDate] = useState('');
  const [distance, setDistance] = useState(10000);
  const [days, setDays] = useState(4);
  const [weeklyKm, setWeeklyKm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const weeks = useMemo(() => groupByWeek(detail.data?.sessions ?? []), [detail.data]);

  async function generate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await api.generatePlan({
        goal: { name: name || 'Objectif', race_date: raceDate, distance_m: distance },
        days_per_week: days,
        current_weekly_km: weeklyKm ? Number(weeklyKm.replace(',', '.')) : null,
      });
      plans.reload();
    } catch (err) {
      setError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: SessionStatus) {
    try {
      await api.patchSession(id, status);
      detail.reload();
    } catch (err) {
      setError(err as Error);
    }
  }

  async function adapt() {
    if (!activeId) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.adaptPlan(activeId);
      setMessage(result ? result.reason : 'Le plan est cohérent avec vos dernières sorties : aucune adaptation nécessaire.');
      detail.reload();
    } catch (err) {
      setError(err as Error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page">
      <h1>Plan d’entraînement</h1>
      {error && <ErrorMessage error={error} />}
      {message && <div className="notice" role="status">{message}</div>}

      {plans.loading && !plans.data && <Loading />}
      {plans.error && <ErrorMessage error={plans.error} onRetry={plans.reload} />}

      {detail.data && (
        <section>
          <div className="row">
            <h2>
              Du {formatDate(detail.data.start_date)} au {formatDate(detail.data.end_date)}
            </h2>
            <button type="button" disabled={busy} onClick={() => void adapt()}>Adapter le plan</button>
          </div>
          {weeks.map(([monday, sessions]) => (
            <div key={monday} className="week">
              <h3>Semaine du {formatDate(monday)}</h3>
              <ul className="sessions">
                {sessions.map((s) => (
                  <li key={s.id} className={`session ${s.status} ${s.kind}`}>
                    <div className="when">{formatDate(s.date, true)}</div>
                    <div className="what">
                      <strong>{s.title}</strong>
                      <span>{s.description}</span>
                      <span className="muted">
                        {formatKm(s.target_distance_m)} · {formatDuration(s.target_duration_s)}
                      </span>
                    </div>
                    <select aria-label={`Statut de la séance du ${formatDate(s.date, true)}`}
                      value={s.status} onChange={(e) => void setStatus(s.id, e.target.value as SessionStatus)}>
                      {(Object.keys(STATUS_LABEL) as SessionStatus[]).map((k) => (
                        <option key={k} value={k}>{STATUS_LABEL[k]}</option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      {plans.data && plans.data.length === 0 && <Empty>Aucun plan pour l’instant. Créez-en un ci-dessous.</Empty>}

      <section>
        <h2>{activeId ? 'Créer un nouveau plan' : 'Créer un plan'}</h2>
        {activeId && <p className="muted">Le plan actuel sera archivé.</p>}
        <form onSubmit={generate} className="grid-form">
          <label>Nom de l’objectif
            <input value={name} maxLength={120} placeholder="Semi de printemps" onChange={(e) => setName(e.target.value)} />
          </label>
          <label>Date de la course
            <input type="date" required value={raceDate} onChange={(e) => setRaceDate(e.target.value)} />
          </label>
          <label>Distance
            <select value={distance} onChange={(e) => setDistance(Number(e.target.value))}>
              {DISTANCES.map((d) => <option key={d.m} value={d.m}>{d.label}</option>)}
            </select>
          </label>
          <label>Séances par semaine
            <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
              {[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>Volume actuel (km/semaine, optionnel)
            <input inputMode="decimal" value={weeklyKm} onChange={(e) => setWeeklyKm(e.target.value)} />
          </label>
          <button type="submit" className="primary" disabled={busy}>Générer le plan</button>
        </form>
      </section>
    </div>
  );
}
