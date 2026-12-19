import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AdminLayout from '../../components/AdminLayout';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';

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

  async function handleToggleStatus(targetUser) {
    try {
      const response = await api.patch(`/admin/users/${targetUser._id}/status`);
      const updatedUser = response.data.data.user;
      setUsers((prev) =>
        prev.map((u) => (u._id === targetUser._id ? updatedUser : u))
      );
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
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
      <h3 className="mb-3">User Management</h3>
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="row g-2 mb-3">
        <div className="col-md-6">
          <input
            type="text"
            className="form-control"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="col-md-3">
          <select
            className="form-select"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="col-md-3">
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading users..." />
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>S.NO.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Gender</th>
                  <th>Joined</th>
                  <th>Delete</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-4 text-muted">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u, index) => {
                    const isSelf = currentUser?._id === u._id;
                    return (
                      <tr key={u._id}>
                        <td>{index + 1}</td>
                        <td>
                          {u.firstname} {u.lastname}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className="badge bg-secondary text-uppercase">{u.role}</span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(u)}
                            disabled={isSelf}
                            className={`btn btn-sm ${
                              u.status === 'active' ? 'btn-success' : 'btn-warning'
                            }`}
                          >
                            {u.status}
                          </button>
                        </td>
                        <td className="text-capitalize">{u.gender}</td>
                        <td>{new Date(u.createdate).toLocaleDateString()}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            disabled={isSelf}
                            className="btn btn-sm btn-danger"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete User"
        message={
          deleteTarget
            ? `Are you sure you want to delete user "${deleteTarget.email}"?`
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
