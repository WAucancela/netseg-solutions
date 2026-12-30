export default function AdminLoading() {
  return (
    <div aria-hidden="true">
      <div className="admin-page-head">
        <span className="skeleton" style={{ width: 160, height: 28 }} />
        <span className="skeleton" style={{ width: 120, height: 36, borderRadius: 9 }} />
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              {Array.from({ length: 4 }).map((_, i) => (
                <th key={i}>
                  <span className="skeleton" style={{ width: 70, height: 10 }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 6 }).map((_, row) => (
              <tr key={row}>
                {Array.from({ length: 4 }).map((_, col) => (
                  <td key={col}>
                    <span className="skeleton" style={{ width: col === 0 ? "70%" : "50%", height: 13 }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
