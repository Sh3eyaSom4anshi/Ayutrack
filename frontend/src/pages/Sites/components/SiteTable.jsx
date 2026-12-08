import React from 'react';
import { Pencil, Eye } from 'lucide-react';
import DataTable from '../../../components/common/DataTable';
import StatusBadge from '../../../components/common/StatusBadge';

export default function SiteTable({
  sites = [],
  loading,
  pagination,
  onPageChange,
  onSelect,
  onEdit,
  canEdit,
}) {
  const columns = [
    {
      key: 'siteCode',
      label: 'Site',
      sortable: true,
      render: (row) => (
        <div>
          <div className="cell-primary mono">{row.siteCode}</div>
          <div className="cell-sub">{row.siteName}</div>
        </div>
      ),
    },
    {
      key: 'city',
      label: 'Location',
      render: (row) => [row.city, row.state, row.country].filter(Boolean).join(', ') || '—',
    },
    {
      key: 'tier',
      label: 'Tier',
      sortable: true,
      render: (row) => row.tier || '—',
    },
    {
      key: 'principalInvestigator',
      label: 'Principal Investigator',
      render: (row) => row.principalInvestigator || '—',
    },
    {
      key: 'qualityScore',
      label: 'Quality',
      sortable: true,
      render: (row) => {
        const pct = row.qualityScore != null ? Math.round(Number(row.qualityScore) * 100) : 0;
        return (
          <div className="progress-wrap">
            <div className="progress-track">
              <div className={`progress-fill ${pct >= 75 ? 'teal' : 'amber'}`} style={{ width: `${pct}%` }} />
            </div>
            <span className="progress-caption">{pct}%</span>
          </div>
        );
      },
    },
    {
      key: 'siteStatus',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.siteStatus} dot />,
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'inline-flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onSelect(row)} title="View site">
            <Eye size={13} />
          </button>
          {canEdit && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(row)} title="Edit site">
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
      data={sites}
      loading={loading}
      pagination={pagination}
      onPageChange={onPageChange}
      onRowClick={onSelect}
      emptyTitle="No research sites found"
      emptyDescription="Register a site or adjust your search query."
    />
  );
}
