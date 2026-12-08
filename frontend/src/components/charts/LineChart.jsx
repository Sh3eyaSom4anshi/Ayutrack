import React, { useId, useMemo, useState } from 'react';
import './LineChart.css';

export default function LineChart({
  data = [],
  xKey = 'label',
  series = [],
  height = 240,
  valueSuffix = '',
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const clipId = useId().replace(/:/g, '');

  const width = 640;
  const pad = { top: 16, right: 20, bottom: 32, left: 44 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const { maxVal, yTicks } = useMemo(() => {
    const allVals = [];
    data.forEach((row) => {
      series.forEach((s) => {
        const v = Number(row[s.key]);
        if (!Number.isNaN(v)) allVals.push(v);
      });
    });
    const rawMax = Math.max(10, ...allVals);
    const step = Math.ceil(rawMax / 4 / 5) * 5 || Math.ceil(rawMax / 4);
    const top = step * 4;
    return {
      maxVal: top,
      yTicks: [0, step, step * 2, step * 3, top],
    };
  }, [data, series]);

  if (!data.length || !series.length) {
    return <div className="chart-empty">No trend data available</div>;
  }

  const getX = (idx) => {
    if (data.length === 1) return pad.left + plotW / 2;
    return pad.left + (idx / (data.length - 1)) * plotW;
  };

  const getY = (val) => {
    const clamped = Math.max(0, Number(val) || 0);
    return pad.top + plotH - (clamped / maxVal) * plotH;
  };

  const buildPath = (key) => {
    const pts = data.map((d, i) => ({ x: getX(i), y: getY(d[key]) }));
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let path = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      path += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return path;
  };

  const buildAreaPath = (key) => {
    const line = buildPath(key);
    const lastX = getX(data.length - 1);
    const firstX = getX(0);
    const baseY = pad.top + plotH;
    return `${line} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  return (
    <div className="line-chart-container">
      <div className="line-chart-svg-wrap">
        <svg viewBox={`0 0 ${width} ${height}`} className="line-chart-svg" role="img">
          <defs>
            <clipPath id={`reveal-${clipId}`}>
              <rect
                x={pad.left - 4}
                y={0}
                width={plotW + 8}
                height={height}
                className="line-chart-reveal-rect"
              />
            </clipPath>
            {series.map((s) => (
              <linearGradient
                key={s.key}
                id={`grad-${clipId}-${s.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.color || '#1d4f8c'} stopOpacity="0.24" />
                <stop offset="100%" stopColor={s.color || '#1d4f8c'} stopOpacity="0.01" />
              </linearGradient>
            ))}
          </defs>

          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  className="chart-grid-line"
                />
                <text
                  x={pad.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="chart-axis-text"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <g clipPath={`url(#reveal-${clipId})`}>
            {series.map((s) =>
              s.area ? (
                <path
                  key={`area-${s.key}`}
                  d={buildAreaPath(s.key)}
                  fill={`url(#grad-${clipId}-${s.key})`}
                  className="line-chart-area-enter"
                />
              ) : null
            )}

            {series.map((s) => (
              <path
                key={`line-${s.key}`}
                d={buildPath(s.key)}
                fill="none"
                stroke={s.color || '#1d4f8c'}
                strokeWidth={s.dashed ? 2 : 2.5}
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinecap="round"
              />
            ))}
          </g>

          {data.map((row, i) => {
            const x = getX(i);
            return (
              <g key={row[xKey] || i}>
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="chart-axis-text"
                >
                  {row[xKey]}
                </text>
                {hoverIdx === i && (
                  <line
                    x1={x}
                    y1={pad.top}
                    x2={x}
                    y2={pad.top + plotH}
                    className="chart-hover-line"
                  />
                )}
                {hoverIdx === i &&
                  series.map((s) => (
                    <circle
                      key={s.key}
                      cx={x}
                      cy={getY(row[s.key])}
                      r={4.5}
                      fill="#ffffff"
                      stroke={s.color || '#0e4f8b'}
                      strokeWidth={2.5}
                    />
                  ))}
                <rect
                  x={x - plotW / Math.max(2, data.length * 2)}
                  y={pad.top}
                  width={plotW / Math.max(1, data.length)}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                />
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && data[hoverIdx] && (
          <div
            className="chart-tooltip"
            style={{
              left: `${Math.min(82, Math.max(14, ((getX(hoverIdx)) / width) * 100))}%`,
            }}
          >
            <div className="chart-tooltip-title">{data[hoverIdx][xKey]}</div>
            {series.map((s) => (
              <div key={s.key} className="chart-tooltip-row">
                <span
                  className="chart-tooltip-dot"
                  style={{ background: s.color || '#0e4f8b' }}
                />
                <span>{s.label}:</span>
                <strong className="tabular">
                  {data[hoverIdx][s.key]}
                  {valueSuffix}
                </strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="chart-legend">
        {series.map((s) => (
          <div key={s.key} className="chart-legend-item">
            <span
              className={`chart-legend-swatch ${s.dashed ? 'dashed' : ''}`}
              style={{ borderColor: s.color || '#0e4f8b', background: s.dashed ? 'transparent' : s.color || '#0e4f8b' }}
            />
            <span>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
