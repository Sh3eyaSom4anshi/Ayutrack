import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import './ErrorMessage.css';

export default function ErrorMessage({
  title = 'Unable to load data',
  message,
  onRetry,
}) {
  if (!message) return null;

  return (
    <div className="error-banner" role="alert">
      <div className="error-banner-left">
        <AlertCircle size={18} className="error-banner-icon" />
        <div>
          <div className="error-banner-title">{title}</div>
          <div className="error-banner-msg">{message}</div>
        </div>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={13} />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
