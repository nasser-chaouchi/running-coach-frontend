import { lazy, Suspense } from 'react';
import type { LoadPoint, WeeklyPoint } from '../types';
import { Loading } from './Status';

// Plotly pèse ~1 Mo : chargé uniquement quand un graphique est affiché.
const PlotChart = lazy(() => import('./PlotChart'));

export function LoadChart({ points }: { points: LoadPoint[] }) {
  const x = points.map((p) => p.day);
  return (
    <Suspense fallback={<Loading label="Chargement du graphique…" />}>
      <PlotChart
        data={[
          {
            x, y: points.map((p) => p.tsb), type: 'scatter', mode: 'lines', name: 'Fraîcheur (TSB)',
            line: { color: '#7c8a97', width: 1 }, fill: 'tozeroy', fillcolor: 'rgba(124,138,151,0.16)',
          },
          { x, y: points.map((p) => p.ctl), type: 'scatter', mode: 'lines', name: 'Forme (CTL)',
            line: { color: '#0b6e99', width: 3 } },
          { x, y: points.map((p) => p.atl), type: 'scatter', mode: 'lines', name: 'Fatigue (ATL)',
            line: { color: '#d9822b', width: 2 } },
        ]}
        layout={{ yaxis: { title: { text: 'Charge' }, zeroline: true } }}
        height={320}
      />
    </Suspense>
  );
}

export function WeeklyChart({ weeks }: { weeks: WeeklyPoint[] }) {
  return (
    <Suspense fallback={<Loading label="Chargement du graphique…" />}>
      <PlotChart
        data={[
          {
            x: weeks.map((w) => w.week_start), y: weeks.map((w) => w.distance_km), type: 'bar',
            name: 'Distance', marker: { color: '#0b6e99' }, hovertemplate: '%{y:.1f} km',
          },
        ]}
        layout={{ yaxis: { title: { text: 'km / semaine' } }, showlegend: false }}
        height={240}
      />
    </Suspense>
  );
}
