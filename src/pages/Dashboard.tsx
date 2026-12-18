import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadChart, WeeklyChart } from '../components/Charts';
import { Empty, ErrorMessage, Loading } from '../components/Status';
import { useAsync } from '../hooks/useAsync';
import { api } from '../services/api';
import type { Severity } from '../types';

const SEVERITY_LABEL: Record<Severity, string> = {
  info: 'Information',
  warning: 'À surveiller',
  critical: 'Important',
};

export default function Dashboard() {
  const load = useAsync((s) => api.load(s));
  const weekly = useAsync((s) => api.weekly(s));
  const recs = useAsync((s) => api.recommendations(s));
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<Error | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      recs.reload();
    } catch (e) {
      setActionError(e as Error);
    } finally {
      setBusy(false);
    }
  }

  const last = load.data?.at(-1);
  const hasData = (load.data?.length ?? 0) > 0;

  return (
    <div className="page">
      <h1>Tableau de bord</h1>

      {load.loading && !load.data && <Loading />}
      {load.error && <ErrorMessage error={load.error} onRetry={load.reload} />}
      {load.data && !hasData && (
        <Empty>
          Aucune activité pour l’instant. <Link to="/activities">Ajoutez votre première sortie</Link>{' '}
          pour voir apparaître votre charge d’entraînement.
        </Empty>
      )}

      {last && (
        <>
          <dl className="figures">
            <div><dt>Forme (CTL)</dt><dd>{last.ctl.toFixed(0)}</dd></div>
            <div><dt>Fatigue (ATL)</dt><dd>{last.atl.toFixed(0)}</dd></div>
            <div><dt>Fraîcheur (TSB)</dt><dd>{last.tsb > 0 ? '+' : ''}{last.tsb.toFixed(0)}</dd></div>
            <div><dt>Ratio de charge</dt><dd>{last.acwr === null ? '–' : last.acwr.toFixed(2)}</dd></div>
          </dl>
          <section>
            <h2>Charge d’entraînement</h2>
            <p className="muted">
              La forme progresse avec la régularité ; la fatigue monte et redescend plus vite. Une
              fraîcheur très négative signale une fatigue accumulée.
            </p>
            <LoadChart points={load.data!} />
          </section>
        </>
      )}

      {weekly.data && weekly.data.weeks.length > 0 && (
        <section>
          <h2>Volume hebdomadaire</h2>
          <WeeklyChart weeks={weekly.data.weeks} />
        </section>
      )}

      <section>
        <div className="row">
          <h2>Conseils</h2>
          <button type="button" disabled={busy} onClick={() => void run(api.refreshRecommendations)}>
            Actualiser les conseils
          </button>
        </div>
        {actionError && <ErrorMessage error={actionError} />}
        {recs.error && <ErrorMessage error={recs.error} onRetry={recs.reload} />}
        {recs.data && recs.data.length === 0 && (
          <Empty>Aucun conseil en cours. Actualisez après une nouvelle sortie.</Empty>
        )}
        <ul className="recs">
          {recs.data?.map((r) => (
            <li key={r.id} className={`rec ${r.severity}`}>
              <div>
                <strong>{SEVERITY_LABEL[r.severity]}</strong>
                <p>{r.message}</p>
              </div>
              <button type="button" className="link" disabled={busy}
                onClick={() => void run(() => api.ackRecommendation(r.id))}>
                Compris
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
