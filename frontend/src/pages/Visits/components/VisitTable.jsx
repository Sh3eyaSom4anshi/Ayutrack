import React from 'react';
import { Eye, Pencil } from 'lucide-react';
import DataTable from '../../../components/common/DataTable';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatDate } from '../../../utils/formatDate';

export default function VisitTable({
  visits = [],
  loading,
  pagination,
  onPageChange,
  onSelect,
  onEdit,
  canEdit,
}) {
  const columns = [
    {
      key: 'visitCode',
      label: 'Visit',
      sortable: true,
      render: (row) => (
        <div>
          <div className="cell-primary mono">{row.visitCode}</div>
          <div className="cell-sub">{row.visitType || `Visit #${row.visitNumber || 1}`}</div>
        </div>
      ),
    },
    {
      key: 'participantCode',
      label: 'Participant',
      sortable: true,
      render: (row) => <span className="mono">{row.participantCode || `#${row.participantId}`}</span>,
    },
    {
      key: 'visitNumber',
      label: 'Visit #',
      align: 'center',
      sortable: true,
      render: (row) => <span className="tabular">{row.visitNumber ?? 1}</span>,
    },
    {
      key: 'scheduledDate',
      label: 'Scheduled Date',
      sortable: true,
      render: (row) => formatDate(row.scheduledDate),
    },
    {
      key: 'actualDate',
      label: 'Actual Date',
      sortable: true,
      render: (row) => formatDate(row.actualDate),
    },
    {
      key: 'visitStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.visitStatus} dot />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(row)} title="View visit">
            <Eye size={13} />
          </button>
          {canEdit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(row)} title="Edit visit">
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
      data={visits}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      onRowClick={onSelect}
      emptyTitle="No visits found"
      emptyDescription="Schedule or log a participant clinic visit."
    />
  );
}
