export function DataTable({ columns, rows, emptyMessage = 'No records found.' }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center text-sm text-slate-muted">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-xs">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-ivory/70 text-xs font-bold uppercase tracking-wider text-slate-muted">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className="h-10 px-3.5 whitespace-nowrap">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {rows.map((row, idx) => (
            <tr key={row.id || idx} className="hover:bg-ivory/50 transition-colors">
              {columns.map((col) => (
                <td key={col.key} className="px-3.5 py-3 align-middle text-slate whitespace-nowrap">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
