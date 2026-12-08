import React from 'react';
import Breadcrumb from '../navigation/Breadcrumb';
import './PageHeader.css';

export default function PageHeader({ kicker, title, subtitle, breadcrumb, actions }) {
  return (
    <div className="page-header">
      <div className="page-header-left">
        {breadcrumb && <Breadcrumb items={breadcrumb} />}
        {kicker && <div className="page-kicker">{kicker}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
