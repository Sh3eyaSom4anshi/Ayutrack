import React from 'react';
import { Pencil } from 'lucide-react';
import Modal from '../../../components/common/Modal';
import StatusBadge from '../../../components/common/StatusBadge';
import { formatDate } from '../../../utils/formatDate';

export default function VisitDetails({ visit, onClose, onEdit, canEdit }) {
  if (!visit) return null;

  return (
    <Modal
      isOpen={Boolean(visit)}
      onClose={onClose}
      title={visit.visitCode}
      subtitle={`Participant: ${visit.participantCode || `#${visit.participantId}`}`}
      size="md"
      footer={
        <>
          {canEdit && (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(visit)}>
              <Pencil size={14} />
              <span>Edit visit</span>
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
          <div className="detail-kv-value"><StatusBadge status={visit.visitStatus} dot /></div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Visit # / Type</div>
          <div className="detail-kv-value">#{visit.visitNumber ?? 1} &bull; {visit.visitType || 'Clinic'}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Scheduled Date</div>
          <div className="detail-kv-value">{formatDate(visit.scheduledDate)}</div>
        </div>
        <div className="detail-kv">
          <div className="detail-kv-label">Actual Date</div>
          <div className="detail-kv-value">{formatDate(visit.actualDate)}</div>
        </div>
        <div className="detail-kv" style={{ gridColumn: '1 / -1' }}>
          <div className="detail-kv-label">Clinical Notes</div>
          <div className="detail-kv-value" style={{ fontWeight: 400 }}>{visit.notes || 'No notes recorded.'}</div>
        </div>
      </div>
    </Modal>
  );
}
