import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatPercent } from '../../../utils/formatDate';

export default function SiteDetails({ site, onClose, onEdit, onDelete, canManage, canDelete }) {
  if (!site) return null;

  return (
    <Modal
      isOpen={Boolean(site)}
      onClose={onClose}
      title={site.siteCode}
      subtitle={site.siteName}
      size="lg"
      footer={
        <>
          {canDelete && (
            <button type="button" className="btn btn-danger" onClick={() => onDelete(site)}>
              <Trash2 size={14} />
              <span>Delete</span>
            </button>
          )}
          {canManage && (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(site)}>
              <Pencil size={14} />
              <span>Edit site</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="detail-kv-grid">
        <div className="detail-kv">
          <div className="detail-kv-label">Status</div>
          <div className="detail-kv-value"><StatusBadge status={site.siteStatus} dot /></div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Tier</div>
          <div className="detail-kv-value">{site.tier || '—'}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Quality Score</div>
          <div className="detail-kv-value tabular">{formatPercent(site.qualityScore)}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Principal Investigator</div>
          <div className="detail-kv-value">{site.principalInvestigator || '—'}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Active Investigators</div>
          <div className="detail-kv-value tabular">{site.activeInvestigators ?? 0}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">City / State</div>
          <div className="detail-kv-value">{[site.city, site.state, site.country].filter(Boolean).join(', ') || '—'}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Contact Email</div>
          <div className="detail-kv-value">{site.contactEmail || '—'}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Contact Phone</div>
          <div className="detail-kv-value">{site.contactPhone || '—'}</div>
        </div>
      </div>
    </Modal>
  );
}
