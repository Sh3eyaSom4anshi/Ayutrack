import React from 'react';
import SearchBar from '../../../components/common/SearchBar';
import FilterDropdown from '../../../components/common/FilterDropdown';
import { TRIAL_PHASES, TRIAL_STATUSES, STATUS_LABELS } from '../../../utils/constants';

export default function TrialFilters({
  search,
  onSearchChange,
  status,
  onStatusChange,
  phase,
  onPhaseChange,
}) {
  return (
    <div className="toolbar-row">
      <SearchBar
        value={search}
        onChange={onSearchChange}
        placeholder="Search by study code, title, protocol or sponsor..."
      />
      <div className="toolbar-filters">
        <FilterDropdown
          label="Status"
          value={status}
          onChange={onStatusChange}
          options={TRIAL_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] || s }))}
        />
        <FilterDropdown
          label="Phase"
          value={phase}
          onChange={onPhaseChange}
          options={TRIAL_PHASES}
        />
      </div>
    </div>
  );
}
