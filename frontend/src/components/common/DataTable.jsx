import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import Loading from './Loading';
import EmptyState from './EmptyState';
import Pagination from './Pagination';
import './DataTable.css';

export default function DataTable({
  columns = [],
  data = [],
  rowKey = 'id',
  loading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your filters or add a new record.',
  onRowClick,
  sortBy,
  sortDirection = 'ASC',
  onSortChange,
  pagination,
  onPageChange,
}) {
  const [localSort, setLocalSort] = useState({ key: null, dir: 'ASC' });

  const activeSortKey = sortBy !== undefined ? sortBy : localSort.key;
  const activeSortDir = sortBy !== undefined ? sortDirection : localSort.dir;

  const handleSort = (col) => {
    if (!col.sortable) return;
    const key = col.sortKey || col.key;
    const nextDir =
      activeSortKey === key && activeSortDir === 'ASC' ? 'DESC' : 'ASC';

    if (onSortChange) {
      onSortChange(key, nextDir);
    } else {
      setLocalSort({ key, dir: nextDir });
    }
  };

  const rows = useMemo(() => {
    if (onSortChange || !localSort.key) return data;
    const col = columns.find((c) => (c.sortKey || c.key) === localSort.key);
    if (!col) return data;
    const factor = localSort.dir === 'ASC' ? 1 : -1;
    return [...data].sort((a, b) => {
      const va = col.sortValue ? col.sortValue(a) : a[col.key];
      const vb = col.sortValue ? col.sortValue(b) : b[col.key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * factor;
      }
      return String(va).localeCompare(String(vb)) * factor;
    });
  }, [data, columns, localSort, onSortChange]);

  if (loading) {
    return (
      <div className="data-table-loading">
        <Loading text="Loading clinical records..." />
      </div>
    );
  }

  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="data-table-wrapper">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const key = col.sortKey || col.key;
                const isSorted = activeSortKey === key;
                return (
                  <th
                    key={col.key}
                    className={`${col.sortable ? 'sortable' : ''} ${col.align ? `align-${col.align}` : ''}`}
                    style={col.width ? { width: col.width } : undefined}
                    onClick={() => handleSort(col)}
                  >
                    <span className="th-inner">
                      <span>{col.label}</span>
                      {col.sortable && (
                        <span className={`sort-icon ${isSorted ? 'active' : ''}`}>
                          {!isSorted ? (
                            <ArrowUpDown size={12} />
                          ) : activeSortDir === 'ASC' ? (
                            <ArrowUp size={12} />
                          ) : (
                            <ArrowDown size={12} />
                          )}
                        </span>
                      )}
                    </span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={typeof rowKey === 'function' ? rowKey(row) : row[rowKey] ?? idx}
                className={onRowClick ? 'clickable' : ''}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.align ? `align-${col.align}` : ''}
                  >
                    {col.render ? col.render(row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && (
        <Pagination
          page={pagination.page}
          size={pagination.size}
          totalElements={pagination.totalElements}
          totalPages={pagination.totalPages}
          onPageChange={onPageChange}
        />
      )}
    </div>
  );
}
