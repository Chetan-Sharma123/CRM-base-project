import { NavLink } from 'react-router-dom';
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
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body py-3">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
              <div>
                <h3 className="mb-0">{title}</h3>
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

            <ul className="nav nav-pills gap-2">
              <li className="nav-item">
                <NavLink className="nav-link" to="/crm" end>
                  <i className="bi bi-speedometer2 me-1" />
                  Overview
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/crm/contacts">
                  <i className="bi bi-person-lines-fill me-1" />
                  Contacts
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/crm/leads">
                  <i className="bi bi-kanban-fill me-1" />
                  Leads Pipeline
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/crm/tasks">
                  <i className="bi bi-check2-square me-1" />
                  Tasks &amp; Follow-ups
                </NavLink>
              </li>
              <li className="nav-item ms-auto">
                <NavLink className="nav-link text-primary" to="/inquiry">
                  <i className="bi bi-box-arrow-up-right me-1" />
                  Public Inquiry Form
                </NavLink>
              </li>
            </ul>
          </div>
        </div>

        {children}
      </div>
    </>
  );
}
