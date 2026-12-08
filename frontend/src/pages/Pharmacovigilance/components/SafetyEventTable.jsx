import React from 'react';
import { Eye, Pencil } from 'lucide-react';
import DataTable from '../../../components/common/DataTable';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatDate, formatRelativeDays } from '../../../utils/formatDate';

export default function SafetyEventTable({
  events = [],
  loading,
  pagination,
  onPageChange,
  onSelect,
  onEdit,
  canEdit,
}) {
  const columns = [
    {
      key: 'eventCode',
      label: 'Event',
      sortable: true,
      render: (row) => (
        <div>
          <div className="cell-primary">{row.eventTerm}</div>
          <div className="cell-sub mono">{row.eventCode}</div>
        </div>
      ),
    },
    {
      key: 'participantCode',
      label: 'Participant',
      render: (row) => <span className="mono">{row.participantCode || `#${row.participantId}`}</span>,
    },
    {
      key: 'eventDate',
      label: 'Onset Date',
      sortable: true,
      render: (row) => formatDate(row.eventDate),
    },
    {
      key: 'severity',
      label: 'Severity',
      sortable: true,
      render: (row) => <StatusBadge status={row.severity} />,
    },
    {
      key: 'serious',
      label: 'Classification',
      render: (row) => (
        <StatusBadge
          status={row.serious ? 'CRITICAL' : 'LOW'}
          label={row.serious ? 'SAE' : 'AE'}
        />
      ),
    },
    {
      key: 'reportingDeadline',
      label: 'Reporting SLA',
      render: (row) => {
        if (!row.reportingDeadline) return '—';
        const rel = formatRelativeDays(row.reportingDeadline);
        return (
          <div>
            <div>{formatDate(row.reportingDeadline)}</div>
            {rel && <div className="cell-sub">{rel}</div>}
          </div>
        );
      },
    },
    {
      key: 'eventStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.eventStatus} dot />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(row)} title="Causality & Details">
            <Eye size={13} />
          </button>
          {canEdit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(row)} title="Edit event">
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
      data={events}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      onRowClick={onSelect}
      emptyTitle="No adverse events match your filters"
      emptyDescription="Adjust filters or log a safety event."
    />
  );
}
