import { Link, NavLink } from 'react-router-dom';
import Navbar from './Navbar';

export default function AdminLayout({ children }) {
  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row g-4">
          <div className="col-lg-3">
            <aside className="admin-sidebar card border-0 shadow-sm p-3 sticky-top" style={{ top: '1.25rem' }}>
              <div className="d-flex align-items-center gap-2 px-2 pb-3 mb-2 border-bottom">
                <span className="admin-brand-icon">
                  <i className="bi bi-shield-lock-fill" />
                </span>
                <div>
                  <div className="fw-bold small lh-sm">Admin Console</div>
                  <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                    Platform Management
                  </div>
                </div>
              </div>

              <div className="text-uppercase text-muted fw-semibold px-2 mb-2" style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}>
                Navigation
              </div>

              <nav className="d-grid gap-1">
                <NavLink
                  to="/admin"
                  end
                  className={({ isActive }) =>
                    `admin-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  <i className="bi bi-grid-1x2-fill" />
                  <span>Dashboard</span>
                </NavLink>
                <NavLink
                  to="/admin/users"
                  className={({ isActive }) =>
                    `admin-nav-link ${isActive ? 'active' : ''}`
                  }
                >
                  <i className="bi bi-people-fill" />
                  <span>User Management</span>
                </NavLink>
              </nav>

              <div className="mt-3 pt-3 border-top">
                <Link to="/crm" className="admin-nav-link text-muted">
                  <i className="bi bi-arrow-left" />
                  <span>Back to CRM</span>
                </Link>
              </div>
            </aside>
          </div>

          <div className="col-lg-9">{children}</div>
        </div>
      </div>
    </>
  );
}
