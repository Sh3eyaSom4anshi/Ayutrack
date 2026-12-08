import React, { useState } from 'react';
import './DonutChart.css';

export default function DonutChart({ segments = [], centerLabel = 'Total' }) {
  const [hovered, setHovered] = useState(null);

  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  if (total === 0) {
    return <div className="donut-empty">No distribution data available</div>;
  }

  const size = 188;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const slices = segments.map((s) => {
    const value = Number(s.value) || 0;
    const fraction = value / total;
    const dash = Math.max(0, fraction * circumference - 3);
    const offset = -cumulative * circumference;
    cumulative += fraction;
    return { ...s, value, dash, offset };
  });

  const active = hovered !== null ? slices[hovered] : null;

  return (
    <div className="donut-wrap">
      <div className="donut-svg-box">
        <svg viewBox={`0 0 ${size} ${size}`} className="donut-svg" role="img">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {slices.map((s, idx) => (
            <circle
              key={s.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={hovered === idx ? strokeWidth + 4 : strokeWidth}
              strokeDasharray={`${s.dash} ${circumference}`}
              strokeDashoffset={s.offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              className="donut-slice"
              style={{
                '--target-dash': `${s.dash}`,
                '--circumference': `${circumference}`,
                animationDelay: `${idx * 75}ms`,
              }}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            />
          ))}
        </svg>
        <div className="donut-center">
          <div className="donut-center-value tabular">
            {active ? active.value : total}
          </div>
          <div className="donut-center-label">
            {active ? active.label : centerLabel}
          </div>
        </div>
      </div>

      <div className="donut-legend">
        {slices.map((s, idx) => (
          <div
            key={s.label}
            className={`donut-legend-item ${hovered === idx ? 'active' : ''}`}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <span className="donut-legend-dot" style={{ background: s.color }} />
            <span className="donut-legend-label">{s.label}</span>
            <span className="donut-legend-val tabular">{s.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
