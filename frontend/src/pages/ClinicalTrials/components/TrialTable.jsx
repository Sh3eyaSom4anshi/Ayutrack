import React from 'react';
import { Pencil, Eye } from 'lucide-react';
import DataTable from '../../../components/common/DataTable';
import StatusBadge from '../../../components/common/StatusBadge';

export default function TrialTable({
  trials = [],
  loading,
  sortBy,
  sortDirection,
  onSortChange,
  pagination,
  onPageChange,
  onSelect,
  onEdit,
  canEdit,
}) {
  const columns = [
    {
      key: 'trialCode',
      label: 'Study',
      sortable: true,
      render: (row) => (
        <div>
          <div className="cell-primary mono">{row.trialCode}</div>
          <div className="cell-sub">{row.trialTitle}</div>
        </div>
      ),
    },
    {
      key: 'phase',
      label: 'Phase',
      sortable: true,
    },
    {
      key: 'therapeuticArea',
      label: 'Area',
      render: (row) => row.therapeuticArea || row.studyType || 'Ayurveda',
    },
    {
      key: 'sponsor',
      label: 'Sponsor',
    },
    {
      key: 'numberOfSites',
      label: 'Sites',
      sortable: true,
      align: 'center',
      render: (row) => <span className="tabular">{row.numberOfSites ?? 0}</span>,
    },
    {
      key: 'enrolledParticipants',
      label: 'Recruitment',
      sortable: true,
      render: (row) => {
        const planned = row.plannedParticipants || 0;
        const enrolled = row.enrolledParticipants || 0;
        const pct = planned > 0 ? Math.min(100, Math.round((enrolled / planned) * 100)) : 0;
        return (
          <div className="progress-wrap">
            <div className="progress-track">
              <div
                className={`progress-fill ${pct >= 70 ? 'teal' : 'amber'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="progress-caption">
              {enrolled}/{planned} &bull; {pct}%
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} dot />,
    },
    {
      key: 'protocolDeviations',
      label: 'Deviations',
      sortable: true,
      align: 'center',
      render: (row) => (
        <StatusBadge
          status={(row.protocolDeviations || 0) > 8 ? 'HIGH' : (row.protocolDeviations || 0) > 3 ? 'MEDIUM' : 'LOW'}
          label={`${row.protocolDeviations ?? 0}`}
        />
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div
          style={{ display: 'inline-flex', gap: 6 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSelect(row)}
            title="Inspect trial"
          >
            <Eye size={13} />
          </button>
          {canEdit && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(row)}
              title="Edit trial"
            >
              <Pencil size={13} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={trials}
      loading={loading}
      sortBy={sortBy}
      sortDirection={sortDirection}
      onSortChange={onSortChange}
      pagination={pagination}
      onPageChange={onPageChange}
      onRowClick={onSelect}
      emptyTitle="No clinical trials match your filters"
      emptyDescription="Adjust search or create a new clinical study."
    />
  );
}
