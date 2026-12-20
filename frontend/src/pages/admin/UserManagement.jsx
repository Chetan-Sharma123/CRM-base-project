import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import { TableSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';

function formatJoinDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function UserAvatar({ user }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initials = `${user.firstname?.[0] || ''}${user.lastname?.[0] || user.email?.[0] || 'U'}`.toUpperCase();

  if (user.img && !imgFailed) {
    return (
      <img
        src={getImageUrl(user.img)}
        alt={`${user.firstname} ${user.lastname}`}
        className="user-avatar-sm"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return <span className="user-avatar-initials">{initials}</span>;
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      try {
        const response = await api.get('/admin/users');
        if (active) {
          setUsers(response.data.data.users || []);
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

    loadUsers();
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(() => {
    return users.reduce(
      (acc, u) => {
        acc.total += 1;
        if (u.status === 'active') acc.active += 1;
        else if (u.status === 'pending') acc.pending += 1;
        else acc.suspended += 1;
        if (u.role === 'admin') acc.admins += 1;
        return acc;
      },
      { total: 0, active: 0, pending: 0, suspended: 0, admins: 0 }
    );
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
      const fullName = `${u.firstname} ${u.lastname}`.toLowerCase();
      const matchesQuery =
        !query || fullName.includes(query) || u.email.toLowerCase().includes(query);
      return matchesRole && matchesStatus && matchesQuery;
    });
  }, [users, search, roleFilter, statusFilter]);

  const hasFilters = Boolean(search.trim()) || roleFilter !== 'all' || statusFilter !== 'all';

  async function handleToggleStatus(targetUser) {
    setStatusUpdatingId(targetUser._id);
    try {
      const response = await api.patch(`/admin/users/${targetUser._id}/status`);
      const updatedUser = response.data.data.user;
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? updatedUser : u))
      );
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function confirmDeleteUser() {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      const response = await api.delete(`/admin/users/${deleteTarget._id}`);
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      showToast(response.data.message);
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <AdminLayout>
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <h3 className="fw-bold mb-0 crm-page-title">User Management</h3>
            <span className="soft-pill soft-pill-admin">
              {users.length} {users.length === 1 ? 'member' : 'members'}
            </span>
          </div>
          <p className="text-muted small mb-0">
            Search accounts, control access status, and monitor team roles.
          </p>
        </div>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {!loading && (
        <div className="row g-2 mb-3">
          <div className="col-6 col-md">
            <div className="admin-mini-stat shadow-sm">
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>TOTAL</div>
              <div className="fs-5 fw-bold text-dark">{summary.total}</div>
            </div>
          </div>
          <div className="col-6 col-md">
            <div className="admin-mini-stat shadow-sm">
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>ACTIVE</div>
              <div className="fs-5 fw-bold text-success">{summary.active}</div>
            </div>
          </div>
          <div className="col-6 col-md">
            <div className="admin-mini-stat shadow-sm">
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>PENDING</div>
              <div className="fs-5 fw-bold text-info-emphasis">{summary.pending}</div>
            </div>
          </div>
          <div className="col-6 col-md">
            <div className="admin-mini-stat shadow-sm">
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>SUSPENDED</div>
              <div className="fs-5 fw-bold text-warning-emphasis">{summary.suspended}</div>
            </div>
          </div>
          <div className="col-6 col-md">
            <div className="admin-mini-stat shadow-sm">
              <div className="text-muted" style={{ fontSize: '0.72rem' }}>ADMINS</div>
              <div className="fs-5 fw-bold" style={{ color: '#5b21b6' }}>{summary.admins}</div>
            </div>
          </div>
        </div>
      )}

      <div className="card border-0 shadow-sm overflow-hidden" style={{ borderRadius: '14px' }}>
        <div className="card-body bg-white border-bottom p-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-5">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control border-start-0 bg-light"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select bg-light"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="user">Standard Users</option>
                <option value="admin">Admins</option>
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select bg-light"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
            {hasFilters && (
              <div className="col-md-1 text-end">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary w-100"
                  title="Clear filters"
                  onClick={() => {
                    setSearch('');
                    setRoleFilter('all');
                    setStatusFilter('all');
                  }}
                >
                  <i className="bi bi-x-lg" />
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={4} />
        ) : (
          <div className="table-responsive">
            <table className="table admin-table mb-0">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5 text-muted">
                      <i className="bi bi-person-x fs-2 d-block mb-2 opacity-50" />
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelf = currentUser?._id === u._id;
                    const isAdminRole = u.role === 'admin';
                    const isActive = u.status === 'active';
                    const isPending = u.status === 'pending';

                    return (
                      <tr key={u._id}>
                        <td>
                          <div className="d-flex align-items-center gap-3">
                            <UserAvatar user={u} />
                            <div>
                              <div className="fw-semibold text-dark text-nowrap d-flex align-items-center gap-2">
                                <span>
                                  {u.firstname} {u.lastname}
                                </span>
                                {isSelf && (
                                  <span
                                    className="badge rounded-pill text-bg-light border text-muted"
                                    style={{ fontSize: '0.66rem' }}
                                  >
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="text-muted small">{u.email}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span
                            className={`soft-pill ${
                              isAdminRole ? 'soft-pill-admin' : 'soft-pill-user'
                            }`}
                          >
                            <i
                              className={`bi ${
                                isAdminRole ? 'bi-shield-fill-check' : 'bi-person-fill'
                              }`}
                            />
                            {isAdminRole ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`soft-pill ${
                              isActive
                                ? 'soft-pill-active'
                                : isPending
                                  ? 'soft-pill-info'
                                  : 'soft-pill-suspended'
                            }`}
                          >
                            <span
                              className="status-dot"
                              style={{
                                backgroundColor: isActive
                                  ? '#16a34a'
                                  : isPending
                                    ? '#0284c7'
                                    : '#d97706',
                              }}
                            />
                            {isActive ? 'Active' : isPending ? 'Pending' : 'Suspended'}
                          </span>
                        </td>
                        <td className="text-muted small text-nowrap">
                          {formatJoinDate(u.createdate || u.createdAt)}
                        </td>
                        <td className="text-end text-nowrap">
                          {isSelf ? (
                            <span className="text-muted small fst-italic">Current session</span>
                          ) : (
                            <div className="d-inline-flex gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                disabled={statusUpdatingId === u._id}
                                className={`btn btn-sm ${
                                  isActive
                                    ? 'btn-outline-warning'
                                    : 'btn-outline-success'
                                }`}
                              >
                                {statusUpdatingId === u._id ? (
                                  <span
                                    className="spinner-border spinner-border-sm me-1"
                                    role="status"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <i
                                    className={`bi ${
                                      isActive ? 'bi-pause-fill' : 'bi-check-lg'
                                    } me-1`}
                                  />
                                )}
                                {statusUpdatingId === u._id
                                  ? 'Updating...'
                                  : isActive
                                    ? 'Suspend'
                                    : 'Activate'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(u)}
                                className="btn btn-sm btn-outline-danger"
                                title={`Delete ${u.email}`}
                              >
                                <i className="bi bi-trash" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User"
        message={
          deleteTarget
            ? `Are you sure you want to permanently delete "${deleteTarget.email}"?`
            : ''
        }
        confirmText="Delete User"
        loading={deleting}
        onConfirm={confirmDeleteUser}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}
