import { TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  buildTradingChartSeries,
  type ChartRangeMode,
} from '../../domain/calculations/chartSeries';
import type { Trade } from '../../domain/models';
import { formatRupees, paiseToRupees } from '../../utils/money/money';

interface TradingPerformanceChartProps {
  trades: readonly Trade[];
}

function buildSmoothPath(coords: ReadonlyArray<{ x: number; y: number }>): string {
  if (coords.length === 0) return '';
  const first = coords[0];
  if (!first) return '';
  if (coords.length === 1) return `M ${String(first.x)} ${String(first.y)}`;

  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i];
    const p1 = coords[i + 1];
    if (!p0 || !p1) continue;
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function formatCompactAxis(paise: number): string {
  const rupees = paiseToRupees(paise);
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(1)}L`;
  if (rupees >= 1000) return `₹${(rupees / 1000).toFixed(0)}k`;
  return `₹${String(Math.round(rupees))}`;
}

export function TradingPerformanceChart({ trades }: TradingPerformanceChartProps) {
  const [mode, setMode] = useState<ChartRangeMode>('week');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const series = useMemo(() => buildTradingChartSeries(trades, mode), [trades, mode]);

  const width = 320;
  const chartLeft = 42;
  const chartRight = 308;
  const chartTop = 16;
  const chartBottom = 90;

  const maxPaise = useMemo(() => {
    let max = 0;
    for (const p of series.points) {
      if (p.totalPaise > max) max = p.totalPaise;
    }
    return max > 0 ? max : 100;
  }, [series.points]);

  const coords = useMemo(() => {
    const count = series.points.length;
    const spanX = chartRight - chartLeft;
    const spanY = chartBottom - chartTop;

    return series.points.map((pt, idx) => {
      const x = count <= 1 ? (chartLeft + chartRight) / 2 : chartLeft + (idx / (count - 1)) * spanX;
      const y = chartBottom - (pt.totalPaise / maxPaise) * spanY;
      return { ...pt, x, y };
    });
  }, [series.points, maxPaise]);

  const linePath = useMemo(() => buildSmoothPath(coords), [coords]);
  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const first = coords[0];
    const last = coords[coords.length - 1];
    if (!first || !last) return '';
    return `${linePath} L ${last.x.toFixed(1)} ${String(chartBottom)} L ${first.x.toFixed(1)} ${String(chartBottom)} Z`;
  }, [linePath, coords]);

  const activePoint =
    selectedIndex !== null ? (coords[selectedIndex] ?? null) : null;

  const xLabelIndices = useMemo(() => {
    if (coords.length <= 7) {
      return coords.map((_, i) => i);
    }
    const last = coords.length - 1;
    const mid = Math.floor(last / 2);
    return [0, mid, last];
  }, [coords]);

  return (
    <section className="chart-card" aria-label="Trading performance">
      <div className="chart-header">
        <div>
          <h2 className="section-heading">Trading Progress</h2>
          <div className="chart-total">{formatRupees(series.totalPaise)}</div>
        </div>
        <div className="chart-toggle" role="group" aria-label="Graph timeframe">
          <button
            type="button"
            className={`chart-toggle-btn${mode === 'week' ? ' chart-toggle-btn--active' : ''}`}
            onClick={() => {
              setMode('week');
              setSelectedIndex(null);
            }}
          >
            Week
          </button>
          <button
            type="button"
            className={`chart-toggle-btn${mode === 'month' ? ' chart-toggle-btn--active' : ''}`}
            onClick={() => {
              setMode('month');
              setSelectedIndex(null);
            }}
          >
            Month
          </button>
        </div>
      </div>

      {!series.hasTrades ? (
        <div className="chart-empty">
          <TrendingUp size={20} strokeWidth={1.75} aria-hidden="true" />
          <span>No trade data for this period</span>
        </div>
      ) : (
        <div className="chart-canvas-wrap">
          {activePoint && (
            <div className="chart-tooltip" role="status">
              <span>{activePoint.label}</span>
              <strong>{formatRupees(activePoint.totalPaise)}</strong>
            </div>
          )}

          <svg viewBox={`0 0 ${String(width)} 114`} className="chart-svg">
            <defs>
              <linearGradient id="wyparAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8C7358" stopOpacity="0.24" />
                <stop offset="75%" stopColor="#C8B6A2" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#FAF5EE" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="wyparLineGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#523B2D" />
                <stop offset="50%" stopColor="#3E2B20" />
                <stop offset="100%" stopColor="#1C110C" />
              </linearGradient>
            </defs>

            {[0.2, 0.55, 0.9].map((ratio) => {
              const y = chartTop + (chartBottom - chartTop) * (1 - ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={chartLeft}
                    y1={y}
                    x2={chartRight}
                    y2={y}
                    stroke="var(--border-stroke)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x="0"
                    y={y + 3}
                    fontSize="9"
                    fill="var(--text-muted)"
                    fontFamily="Manrope, sans-serif"
                  >
                    {formatCompactAxis(Math.round(maxPaise * ratio))}
                  </text>
                </g>
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#wyparAreaGrad)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="var(--text-secondary)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((pt, idx) => {
              const isSelected = selectedIndex === idx;
              return (
                <circle
                  key={pt.dateKey}
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5 : pt.totalPaise > 0 ? 3.2 : 2.2}
                  fill={isSelected ? 'var(--text-primary)' : 'var(--text-secondary)'}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                  style={{ cursor: 'pointer' }}
                  aria-label={`${pt.label}: ${formatRupees(pt.totalPaise)}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedIndex(isSelected ? null : idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedIndex(isSelected ? null : idx);
                    }
                  }}
                />
              );
            })}

            {xLabelIndices.map((idx) => {
              const pt = coords[idx];
              if (!pt) return null;
              return (
                <text
                  key={pt.dateKey}
                  x={pt.x}
                  y="108"
                  textAnchor={idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle'}
                  fontSize="9"
                  fontWeight={pt.label === 'Today' ? '600' : '400'}
                  fill={pt.label === 'Today' ? 'var(--text-primary)' : 'var(--text-muted)'}
                  fontFamily="Manrope, sans-serif"
                >
                  {pt.label}
                </text>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}
