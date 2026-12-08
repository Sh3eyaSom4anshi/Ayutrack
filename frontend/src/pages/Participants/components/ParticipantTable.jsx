import React from 'react';
import { Eye, Pencil } from 'lucide-react';
import DataTable from '../../../components/common/DataTable';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatDate } from '../../../utils/formatDate';

export default function ParticipantTable({
  participants = [],
  loading,
  pagination,
  onPageChange,
  onSelect,
  onEdit,
  canEdit,
}) {
  const columns = [
    {
      key: 'participantCode',
      label: 'Participant',
      sortable: true,
      render: (row) => <span className="cell-primary mono">{row.participantCode}</span>,
    },
    {
      key: 'trialCode',
      label: 'Study',
      sortable: true,
      render: (row) => <span className="mono">{row.trialCode || `Trial #${row.trialId}`}</span>,
    },
    {
      key: 'siteCode',
      label: 'Site',
      sortable: true,
      render: (row) => <span className="mono">{row.siteCode || `Site #${row.siteId}`}</span>,
    },
    {
      key: 'enrollmentDate',
      label: 'Enrolled',
      sortable: true,
      render: (row) => formatDate(row.enrollmentDate),
    },
    {
      key: 'age',
      label: 'Age / Sex',
      render: (row) => `${row.age ?? '—'} yrs${row.sex ? ` • ${row.sex}` : ''}`,
    },
    {
      key: 'medicalHistoryScore',
      label: 'Med History',
      align: 'center',
      render: (row) => <span className="tabular">{row.medicalHistoryScore ?? 0}</span>,
    },
    {
      key: 'currentMedicationRisk',
      label: 'Med Risk',
      render: (row) => (
        <StatusBadge
          status={row.currentMedicationRisk === 1 ? 'MEDIUM' : 'LOW'}
          label={row.currentMedicationRisk === 1 ? 'Flagged' : 'Low'}
        />
      ),
    },
    {
      key: 'enrollmentStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.enrollmentStatus} dot />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(row)} title="View record">
            <Eye size={13} />
          </button>
          {canEdit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(row)} title="Edit">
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
      data={participants}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      onRowClick={onSelect}
      emptyTitle="No participants found"
      emptyDescription="Adjust filters or enroll a pseudonymous participant."
    />
  );
}
