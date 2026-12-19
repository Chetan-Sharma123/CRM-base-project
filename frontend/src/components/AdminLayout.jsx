import { NavLink } from 'react-router-dom';
import Navbar from './Navbar';

export default function AdminLayout({ children }) {
  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row g-4">
          <div className="col-md-3">
            <div className="admin-sidebar d-grid gap-2">
              <h6 className="text-uppercase text-muted mb-2">Admin Navigation</h6>
              <NavLink
                to="/admin"
                end
                className={({ isActive }) =>
                  `btn ${isActive ? 'btn-success' : 'btn-outline-success'}`
                }
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/admin/users"
                className={({ isActive }) =>
                  `btn ${isActive ? 'btn-success' : 'btn-outline-success'}`
                }
              >
                User Management
              </NavLink>
            </div>
          </div>

          <div className="col-md-9">{children}</div>
        </div>
      </div>
    </>
  );
}
