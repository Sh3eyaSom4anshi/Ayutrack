import React from 'react';
import './FilterDropdown.css';

export default function FilterDropdown({
  label,
  value,
  onChange,
  options = [],
  allLabel = 'All',
}) {
  return (
    <label className="filter-dropdown">
      {label && <span className="filter-dropdown-label">{label}:</span>}
      <select
        className="filter-dropdown-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{allLabel}</option>
        {options.map((opt) => {
          const optValue = typeof opt === 'string' ? opt : opt.value;
          const optLabel = typeof opt === 'string' ? opt : opt.label;
          return (
            <option key={optValue} value={optValue}>
              {optLabel}
            </option>
          );
        })}
      </select>
    </label>
  );
}
