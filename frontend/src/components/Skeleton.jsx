export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="p-3" aria-busy="true" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <div
          key={rowIdx}
          className={`d-flex align-items-center gap-3 py-3 ${
            rowIdx < rows - 1 ? 'border-bottom' : ''
          }`}
        >
          <span className="skeleton skeleton-circle flex-shrink-0" style={{ width: 38, height: 38 }} />
          <div className="flex-grow-1 row g-2 align-items-center">
            {Array.from({ length: cols }).map((__, colIdx) => (
              <div key={colIdx} className="col">
                <div
                  className="skeleton skeleton-line"
                  style={{
                    height: 12,
                    width: colIdx === 0 ? '82%' : colIdx === cols - 1 ? '55%' : '68%',
                  }}
                />
                {colIdx === 0 && (
                  <div className="skeleton skeleton-line mt-2" style={{ height: 10, width: '52%' }} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard">
      <div className="row g-3 mb-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div className="col-sm-6 col-lg-3" key={idx}>
            <div className="admin-stat-card p-3 shadow-sm">
              <div className="d-flex justify-content-between align-items-start">
                <div className="flex-grow-1 me-3">
                  <div className="skeleton skeleton-line mb-2" style={{ height: 11, width: '58%' }} />
                  <div className="skeleton skeleton-line mb-2" style={{ height: 28, width: '48%' }} />
                  <div className="skeleton skeleton-line" style={{ height: 10, width: '42%' }} />
                </div>
                <span className="skeleton skeleton-circle" style={{ width: 42, height: 42 }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="crm-surface-card p-4">
            <div className="skeleton skeleton-line mb-4" style={{ height: 18, width: '40%' }} />
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="mb-3">
                <div className="skeleton skeleton-line mb-2" style={{ height: 12, width: '70%' }} />
                <div className="skeleton skeleton-line rounded-pill" style={{ height: 9, width: '100%' }} />
              </div>
            ))}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="crm-surface-card p-4">
            <div className="skeleton skeleton-line mb-4" style={{ height: 18, width: '46%' }} />
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="d-flex justify-content-between align-items-center py-2 border-bottom">
                <div className="flex-grow-1 me-3">
                  <div className="skeleton skeleton-line mb-2" style={{ height: 13, width: '68%' }} />
                  <div className="skeleton skeleton-line" style={{ height: 10, width: '48%' }} />
                </div>
                <span className="skeleton rounded" style={{ width: 32, height: 32 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function KanbanSkeleton() {
  return (
    <div className="row g-3 flex-nowrap overflow-hidden pb-2" aria-busy="true" aria-label="Loading pipeline">
      {Array.from({ length: 4 }).map((_, colIdx) => (
        <div key={colIdx} className="col-10 col-md-5 col-lg-3" style={{ minWidth: '295px' }}>
          <div className="crm-kanban-col p-2">
            <div className="d-flex justify-content-between align-items-center p-2 mb-2 bg-white rounded-3">
              <div className="skeleton skeleton-line" style={{ height: 18, width: '40%' }} />
              <div className="skeleton skeleton-line" style={{ height: 18, width: '28%' }} />
            </div>
            {Array.from({ length: 2 }).map((__, cardIdx) => (
              <div key={cardIdx} className="bg-white rounded-3 p-3 mb-2 border">
                <div className="skeleton skeleton-line mb-2" style={{ height: 14, width: '78%' }} />
                <div className="skeleton skeleton-line mb-3" style={{ height: 11, width: '55%' }} />
                <div className="d-flex justify-content-between mb-2">
                  <div className="skeleton skeleton-line" style={{ height: 16, width: '35%' }} />
                  <div className="skeleton skeleton-line" style={{ height: 12, width: '28%' }} />
                </div>
                <div className="skeleton skeleton-line rounded" style={{ height: 30, width: '100%' }} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function BlogListSkeleton({ count = 3 }) {
  return (
    <div aria-busy="true" aria-label="Loading articles">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="blog-surface-card mb-4">
          <div className="skeleton" style={{ height: 190, width: '100%', borderRadius: 0 }} />
          <div className="p-4">
            <div className="d-flex gap-2 mb-3">
              <div className="skeleton rounded-pill" style={{ height: 22, width: 80 }} />
              <div className="skeleton rounded-pill" style={{ height: 22, width: 70 }} />
            </div>
            <div className="skeleton skeleton-line mb-2" style={{ height: 22, width: '72%' }} />
            <div className="skeleton skeleton-line mb-2" style={{ height: 13, width: '96%' }} />
            <div className="skeleton skeleton-line mb-3" style={{ height: 13, width: '80%' }} />
            <div className="d-flex justify-content-between align-items-center pt-3 border-top">
              <div className="d-flex align-items-center gap-2">
                <span className="skeleton skeleton-circle" style={{ width: 28, height: 28 }} />
                <div className="skeleton skeleton-line" style={{ height: 12, width: 120 }} />
              </div>
              <div className="skeleton rounded" style={{ height: 30, width: 108 }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading admin metrics">
      <div className="row g-3 mb-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div className="col-sm-6 col-xl-4" key={idx}>
            <div className="admin-stat-card p-3 shadow-sm">
              <div className="d-flex justify-content-between align-items-start">
                <div className="flex-grow-1 me-3">
                  <div className="skeleton skeleton-line mb-2" style={{ height: 11, width: '52%' }} />
                  <div className="skeleton skeleton-line mb-2" style={{ height: 28, width: '36%' }} />
                  <div className="skeleton skeleton-line" style={{ height: 10, width: '64%' }} />
                </div>
                <span className="skeleton rounded-3" style={{ width: 44, height: 44 }} />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="crm-surface-card p-4">
        <div className="skeleton skeleton-line mb-3" style={{ height: 16, width: '38%' }} />
        <div className="skeleton skeleton-line rounded-pill mb-3" style={{ height: 10, width: '100%' }} />
        <div className="skeleton skeleton-line rounded-pill" style={{ height: 10, width: '100%' }} />
      </div>
    </div>
  );
}
