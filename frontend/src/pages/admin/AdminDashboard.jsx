import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import AlertMessage from '../../components/AlertMessage';
import { AdminDashboardSkeleton } from '../../components/Skeleton';

const METRIC_CARDS = [
  {
    key: 'allRecords',
    label: 'Total Users',
    desc: 'All registered accounts',
    icon: 'bi-people-fill',
    iconBg: '#ede9fe',
    iconColor: '#5b21b6',
    valueColor: '#1e1b4b',
  },
  {
    key: 'activeAccounts',
    label: 'Active Accounts',
    desc: 'Verified & able to sign in',
    icon: 'bi-check-circle-fill',
    iconBg: '#dcfce7',
    iconColor: '#15803d',
    valueColor: '#166534',
  },
  {
    key: 'pendingAccounts',
    label: 'Pending Verification',
    desc: 'Awaiting email verification',
    icon: 'bi-envelope-exclamation-fill',
    iconBg: '#e0f2fe',
    iconColor: '#0369a1',
    valueColor: '#0c4a6e',
  },
  {
    key: 'suspendedAccounts',
    label: 'Suspended Accounts',
    desc: 'Blocked by administrator',
    icon: 'bi-pause-circle-fill',
    iconBg: '#fef3c7',
    iconColor: '#b45309',
    valueColor: '#92400e',
  },
  {
    key: 'adminUsers',
    label: 'Administrators',
    desc: 'Users with full access',
    icon: 'bi-shield-check',
    iconBg: '#dbeafe',
    iconColor: '#1d4ed8',
    valueColor: '#1e3a8a',
  },
  {
    key: 'regularUsers',
    label: 'Standard Users',
    desc: 'Team & CRM members',
    icon: 'bi-person-badge-fill',
    iconBg: '#f1f5f9',
    iconColor: '#475569',
    valueColor: '#1f2937',
  },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadStats() {
      try {
        const response = await api.get('/admin/dashboard');
        if (active) {
          setStats(response.data.data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const total = stats?.allRecords || 0;
  const activePct = total ? Math.round(((stats?.activeAccounts || 0) / total) * 100) : 0;
  const adminPct = total ? Math.round(((stats?.adminUsers || 0) / total) * 100) : 0;

  return (
    <AdminLayout>
      <div className="admin-hero p-4 mb-4 shadow-sm d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <span className="badge bg-white bg-opacity-25 text-white mb-2">
            <i className="bi bi-stars me-1" />
            Admin Overview
          </span>
          <h3 className="fw-bold mb-1">Platform Dashboard</h3>
          <p className="mb-0 text-white-50 small">
            Monitor account health, user roles, and manage access across the workspace.
          </p>
        </div>

        <Link to="/admin/users" className="btn btn-light fw-semibold text-dark">
          <i className="bi bi-people-fill me-2 text-primary" />
          Manage Users
        </Link>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        <AdminDashboardSkeleton />
      ) : (
        stats && (
          <>
            <div className="row g-3 mb-4">
              {METRIC_CARDS.map((card) => (
                <div className="col-sm-6 col-xl-4" key={card.key}>
                  <div className="admin-stat-card p-3 h-100 shadow-sm">
                    <div className="d-flex justify-content-between align-items-start">
                      <div>
                        <div className="text-muted small fw-semibold mb-1">{card.label}</div>
                        <div className="fs-2 fw-bold lh-1 mb-1" style={{ color: card.valueColor }}>
                          {stats[card.key] ?? 0}
                        </div>
                        <div className="text-muted" style={{ fontSize: '0.76rem' }}>
                          {card.desc}
                        </div>
                      </div>
                      <span
                        className="admin-icon-badge"
                        style={{ backgroundColor: card.iconBg, color: card.iconColor }}
                      >
                        <i className={`bi ${card.icon}`} />
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card border-0 shadow-sm" style={{ borderRadius: '14px' }}>
              <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h6 className="fw-bold mb-0">Account Health &amp; Role Distribution</h6>
                  <Link to="/admin/users" className="small text-decoration-none fw-semibold">
                    View Directory &rarr;
                  </Link>
                </div>

                <div className="mb-3">
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold">Active Accounts</span>
                    <span className="text-muted fw-semibold">
                      {stats.activeAccounts || 0} / {total} ({activePct}%)
                    </span>
                  </div>
                  <div className="progress rounded-pill" style={{ height: '10px', backgroundColor: '#f1f5f9' }}>
                    <div
                      className="progress-bar bg-success rounded-pill"
                      role="progressbar"
                      style={{ width: `${activePct}%` }}
                      aria-valuenow={activePct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="fw-semibold">Admin Coverage</span>
                    <span className="text-muted fw-semibold">
                      {stats.adminUsers || 0} / {total} ({adminPct}%)
                    </span>
                  </div>
                  <div className="progress rounded-pill" style={{ height: '10px', backgroundColor: '#f1f5f9' }}>
                    <div
                      className="progress-bar rounded-pill"
                      role="progressbar"
                      style={{ width: `${adminPct}%`, backgroundColor: '#6d4aff' }}
                      aria-valuenow={adminPct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </AdminLayout>
  );
}
