import { useEffect, useState } from 'react';


export default function DataTable({
  columns,
  rows,
  caption,
  page = 1,
  totalPages = 1,
  onPageChange,
  search = '',
  onSearchChange,
  searchPlaceholder = 'Rechercher',
  renderActions,
  emptyMessage = 'Rien à afficher pour le moment.',
}) {
  const [draft, setDraft] = useState(search);

  
  useEffect(() => {
    if (!onSearchChange || draft === search) return undefined;
    const timer = setTimeout(() => onSearchChange(draft), 300);
    return () => clearTimeout(timer);
  }, [draft, search, onSearchChange]);

  const colCount = columns.length + (renderActions ? 1 : 0);

  return (
    <div className="datatable">
      {onSearchChange && (
        <input
          type="search"
          className="datatable-search"
          value={draft}
          placeholder={searchPlaceholder}
          aria-label={searchPlaceholder}
          onChange={(e) => setDraft(e.target.value)}
        />
      )}
      <div className="datatable-scroll">
        <table>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col">{c.label}</th>
              ))}
              {renderActions && (
                <th scope="col"><span className="sr-only">Actions</span></th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="empty">{emptyMessage}</td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => (
                    <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>
                  ))}
                  {renderActions && <td className="row-actions">{renderActions(row)}</td>}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {onPageChange && totalPages > 1 && (
        <nav className="pager" aria-label="Pagination">
          <button className="btn ghost" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
            Page précédente
          </button>
          <span>Page {page} sur {totalPages}</span>
          <button className="btn ghost" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
            Page suivante
          </button>
        </nav>
      )}
    </div>
  );
}
