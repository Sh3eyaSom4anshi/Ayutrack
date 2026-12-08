import React, { useMemo, useState } from 'react';
import './BarChart.css';

export default function BarChart({
  data = [],
  xKey = 'label',
  series = [],
  height = 230,
  horizontal = false,
}) {
  const [hoverIdx, setHoverIdx] = useState(null);

  const maxVal = useMemo(() => {
    const vals = [];
    data.forEach((d) => {
      series.forEach((s) => {
        const v = Math.abs(Number(d[s.key]) || 0);
        vals.push(v);
      });
    });
    const raw = Math.max(1, ...vals);
    return raw <= 10 ? Math.ceil(raw) : Math.ceil(raw / 10) * 10;
  }, [data, series]);

  if (!data.length || !series.length) {
    return <div className="bar-chart-empty">No chart data available</div>;
  }

  if (horizontal) {
    const primary = series[0];
    return (
      <div className="hbar-list">
        {data.map((row, idx) => {
          const val = Number(row[primary.key]) || 0;
          const pct = Math.min(100, (Math.abs(val) / maxVal) * 100);
          const color = row.color || primary.color || 'var(--color-teal)';
          return (
            <div key={row[xKey] || idx} className="hbar-row">
              <div className="hbar-meta">
                <span className="hbar-label">{row[xKey]}</span>
                <span className="hbar-val tabular">{row.displayValue ?? val}</span>
              </div>
              <div className="hbar-track">
                <div
                  className="hbar-fill"
                  style={{ width: `${Math.max(4, pct)}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  const width = 560;
  const pad = { top: 14, right: 16, bottom: 32, left: 38 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const groupW = plotW / data.length;
  const barGap = 4;
  const maxBarW = Math.min(28, (groupW * 0.72) / series.length);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((r) => Math.round(maxVal * r));

  return (
    <div className="bar-chart-wrap">
      <div className="bar-chart-svg-box">
        <svg viewBox={`0 0 ${width} ${height}`} className="bar-chart-svg" role="img">
          {ticks.map((tick) => {
            const y = pad.top + plotH - (tick / maxVal) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  className="bar-grid-line"
                />
                <text x={pad.left - 7} y={y + 4} textAnchor="end" className="bar-axis-text">
                  {tick}
                </text>
              </g>
            );
          })}

          {data.map((row, idx) => {
            const groupCenter = pad.left + idx * groupW + groupW / 2;
            const totalBarsW = series.length * maxBarW + (series.length - 1) * barGap;
            const startX = groupCenter - totalBarsW / 2;

            return (
              <g
                key={row[xKey] || idx}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {series.map((s, sIdx) => {
                  const val = Math.max(0, Number(row[s.key]) || 0);
                  const barH = (val / maxVal) * plotH;
                  const x = startX + sIdx * (maxBarW + barGap);
                  const y = pad.top + plotH - barH;
                  return (
                    <rect
                      key={s.key}
                      x={x}
                      y={y}
                      width={maxBarW}
                      height={Math.max(2, barH)}
                      rx={4}
                      fill={row.color || s.color || '#0d9488'}
                      opacity={hoverIdx === null || hoverIdx === idx ? 1 : 0.65}
                      className="bar-rect-animated"
                      style={{ animationDelay: `${idx * 45}ms` }}
                    />
                  );
                })}
                <text
                  x={groupCenter}
                  y={height - 10}
                  textAnchor="middle"
                  className="bar-axis-text"
                >
                  {String(row[xKey]).slice(0, 11)}
                </text>
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && data[hoverIdx] && (
          <div className="bar-tooltip">
            <div className="bar-tooltip-title">{data[hoverIdx][xKey]}</div>
            {series.map((s) => (
              <div key={s.key} className="bar-tooltip-row">
                <span className="bar-tooltip-dot" style={{ background: s.color || '#0d9488' }} />
                <span>{s.label}:</span>
                <strong className="tabular">{data[hoverIdx][s.key]}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      {series.length > 1 && (
        <div className="bar-legend">
          {series.map((s) => (
            <div key={s.key} className="bar-legend-item">
              <span className="bar-legend-box" style={{ background: s.color || '#0d9488' }} />
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
