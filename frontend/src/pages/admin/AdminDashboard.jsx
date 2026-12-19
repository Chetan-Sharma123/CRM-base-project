import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import AlertMessage from '../../components/AlertMessage';
import LoadingSpinner from '../../components/LoadingSpinner';

const METRIC_CARDS = [
  { key: 'allRecords', label: 'All Users', color: 'primary', icon: 'bi-people-fill' },
  { key: 'adminUsers', label: 'Admin Users', color: 'dark', icon: 'bi-shield-lock-fill' },
  { key: 'regularUsers', label: 'Regular Users', color: 'info', icon: 'bi-person-fill' },
  { key: 'activeAccounts', label: 'Active Accounts', color: 'success', icon: 'bi-check-circle-fill' },
  { key: 'suspendedAccounts', label: 'Suspended Accounts', color: 'warning', icon: 'bi-pause-circle-fill' },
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

  return (
    <AdminLayout>
      <h3 className="mb-4">Dashboard Management</h3>
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading metrics..." />
      ) : (
        stats && (
          <div className="row g-3">
            {METRIC_CARDS.map((card) => (
              <div className="col-sm-6 col-lg-4" key={card.key}>
                <div className="card stat-card p-3">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small text-uppercase fw-semibold">
                        {card.label}
                      </div>
                      <div className={`fs-2 fw-bold text-${card.color}`}>
                        {stats[card.key] ?? 0}
                      </div>
                    </div>
                    <i className={`bi ${card.icon} fs-2 text-${card.color}`} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </AdminLayout>
  );
}
