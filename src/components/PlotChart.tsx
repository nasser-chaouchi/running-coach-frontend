import Plotly from 'plotly.js-basic-dist-min';
import { useEffect, useState, type ComponentType } from 'react';
import * as factoryModule from 'react-plotly.js/factory';

type PlotProps = Record<string, unknown>;
// Interopérabilité CJS/ESM : selon l'outil, la factory est sur .default ou .default.default.
const mod = factoryModule as unknown as { default?: { default?: unknown } | unknown };
const createPlotlyComponent = ((mod.default as { default?: unknown })?.default ??
  mod.default ??
  mod) as (plotly: unknown) => ComponentType<PlotProps>;
const Plot = createPlotlyComponent(Plotly);

function readColors() {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string) => css.getPropertyValue(name).trim();
  return { ink: get('--ink'), muted: get('--muted'), grid: get('--line') };
}

function useChartColors() {
  const [colors, setColors] = useState(readColors);
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setColors(readColors());
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return colors;
}

interface Props {
  data: unknown[];
  layout?: Record<string, unknown>;
  height?: number;
}

export default function PlotChart({ data, layout = {}, height = 300 }: Props) {
  const c = useChartColors();
  return (
    <Plot
      data={data}
      layout={{
        autosize: true,
        margin: { l: 44, r: 12, t: 8, b: 40 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { color: c.ink, family: 'inherit', size: 12 },
        legend: { orientation: 'h', y: -0.18 },
        xaxis: { gridcolor: c.grid, linecolor: c.grid },
        yaxis: { gridcolor: c.grid, zerolinecolor: c.muted },
        hovermode: 'x unified',
        ...layout,
      }}
      config={{ displayModeBar: false, responsive: true }}
      useResizeHandler
      style={{ width: '100%', height }}
    />
  );
}
