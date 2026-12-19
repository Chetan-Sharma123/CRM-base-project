import { useAuth } from '../context/authContextValue';
import Navbar from './Navbar';

export default function CrmLayout({
  title,
  subtitle,
  scope = 'all',
  onScopeChange,
  actions,
  children,
}) {
  const { isAdmin } = useAuth();

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
          <div>
            <h2 className="fw-bold mb-1 crm-page-title">{title}</h2>
            {subtitle && <p className="text-muted small mb-0">{subtitle}</p>}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {isAdmin && onScopeChange && (
              <div className="btn-group btn-group-sm" role="group" aria-label="CRM scope">
                <button
                  type="button"
                  className={`btn ${scope === 'all' ? 'btn-dark' : 'btn-outline-dark'}`}
                  onClick={() => onScopeChange('all')}
                >
                  Team View
                </button>
                <button
                  type="button"
                  className={`btn ${scope === 'mine' ? 'btn-dark' : 'btn-outline-dark'}`}
                  onClick={() => onScopeChange('mine')}
                >
                  My Records
                </button>
              </div>
            )}
            {actions}
          </div>
        </div>

        {children}
      </div>
    </>
  );
}
