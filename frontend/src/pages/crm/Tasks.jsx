import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import CrmLayout from '../../components/CrmLayout';
import FieldError from '../../components/FieldError';
import ModalDialog from '../../components/ModalDialog';
import Pagination from '../../components/Pagination';
import { TableSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import {
  PRIORITY_COLORS,
  TASK_STATUSES,
  TASK_TYPES,
} from '../../utils/crmConstants';
import { collectErrors, validateRequired } from '../../utils/validation';
import { useCrmScope } from '../../utils/useCrmScope';

const EMPTY_TASK = {
  title: '',
  description: '',
  type: 'Follow-up',
  status: 'pending',
  priority: 'medium',
  dueDate: '',
  relatedContact: '',
  relatedLead: '',
};

export default function Tasks() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [scope, setScope] = useCrmScope();
  const [tasks, setTasks] = useState([]);
  const [contactOptions, setContactOptions] = useState([]);
  const [leadOptions, setLeadOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_TASK);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    let active = true;

    async function loadTasks() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '10',
          scope,
          status: statusFilter,
          priority: priorityFilter,
          type: typeFilter,
        });
        if (appliedSearch) params.set('search', appliedSearch);

        const [tasksRes, contactsRes, leadsRes] = await Promise.all([
          api.get(`/crm/tasks?${params.toString()}`),
          api.get(`/crm/contacts/options?scope=${scope}`),
          api.get(`/crm/leads/options?scope=${scope}`),
        ]);

        if (active) {
          const { tasks: list, pagination } = tasksRes.data.data;
          setTasks(list || []);
          setTotalPages(pagination?.totalPages || 1);
          setContactOptions(contactsRes.data.data.contacts || []);
          setLeadOptions(leadsRes.data.data.leads || []);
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

    loadTasks();
    return () => {
      active = false;
    };
  }, [page, scope, appliedSearch, statusFilter, priorityFilter, typeFilter, reloadTick]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_TASK);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(task) {
    setEditingId(task._id);
    setForm({
      title: task.title || '',
      description: task.description || '',
      type: task.type || 'Follow-up',
      status: task.status || 'pending',
      priority: task.priority || 'medium',
      dueDate: task.dueDate || '',
      relatedContact: task.relatedContact?._id || '',
      relatedLead: task.relatedLead?._id || '',
    });
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const { isValid, errors } = collectErrors({
      title: validateRequired(form.title, 'Task title', 140),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    const payload = {
      ...form,
      relatedContact: form.relatedContact || null,
      relatedLead: form.relatedLead || null,
    };

    try {
      const response = editingId
        ? await api.put(`/crm/tasks/${editingId}`, payload)
        : await api.post('/crm/tasks', payload);
      showToast(response.data.message);
      setModalOpen(false);
      setLoading(true);
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(taskId, nextStatus) {
    try {
      const response = await api.patch(`/crm/tasks/${taskId}/status`, { status: nextStatus });
      const updated = response.data.data.task;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await api.delete(`/crm/tasks/${deleteTarget._id}`);
      showToast(response.data.message);
      setDeleteTarget(null);
      setLoading(true);
      setReloadTick((t) => t + 1);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <CrmLayout
      title="Follow-up Tasks"
      subtitle="Schedule calls, meetings, demos, and follow-ups linked to contacts & deals"
      scope={scope}
      onScopeChange={(next) => {
        setLoading(true);
        setPage(1);
        setScope(next);
      }}
      actions={
        <button type="button" onClick={openCreateModal} className="btn btn-sm btn-success">
          <i className="bi bi-plus-lg me-1" />
          Add Task
        </button>
      }
    >
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="crm-surface-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLoading(true);
            setPage(1);
            setAppliedSearch(searchInput.trim());
          }}
          className="crm-toolbar"
        >
          <div className="row g-2 align-items-center">
            <div className="col-md-4">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control bg-light border-start-0"
                  placeholder="Search task title or notes..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                {searchInput && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    title="Clear search"
                    onClick={() => {
                      setSearchInput('');
                      if (appliedSearch) {
                        setLoading(true);
                        setPage(1);
                        setAppliedSearch('');
                      }
                    }}
                  >
                    <i className="bi bi-x-lg" />
                  </button>
                )}
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
              </div>
            </div>

            <div className="col-4 col-md-3">
              <select
                className="form-select bg-light"
                value={statusFilter}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setStatusFilter(e.target.value);
                }}
              >
                <option value="all">All Status</option>
                {TASK_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-4 col-md-3">
              <select
                className="form-select bg-light"
                value={typeFilter}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setTypeFilter(e.target.value);
                }}
              >
                <option value="all">All Types</option>
                {TASK_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-4 col-md-2">
              <select
                className="form-select bg-light"
                value={priorityFilter}
                onChange={(e) => {
                  setLoading(true);
                  setPage(1);
                  setPriorityFilter(e.target.value);
                }}
              >
                <option value="all">All Priority</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>
        </form>

        {loading ? (
          <TableSkeleton rows={6} cols={isAdmin ? 7 : 6} />
        ) : (
          <div className="table-responsive">
            <table className="table admin-table mb-0">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Type</th>
                  <th>Linked To</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                  {isAdmin && <th>Owner</th>}
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 8 : 7} className="text-center py-5 text-muted">
                      <i className="bi bi-check2-square fs-2 d-block mb-2 opacity-50" />
                      No follow-up tasks found.
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => {
                    const isCompleted = task.status === 'completed';
                    const isOverdue = !isCompleted && task.dueDate && task.dueDate < todayStr;
                    return (
                      <tr key={task._id} className={isCompleted ? 'opacity-75' : ''}>
                        <td style={{ maxWidth: '250px' }}>
                          <div
                            className={`fw-semibold ${
                              isCompleted ? 'text-decoration-line-through text-muted' : 'text-dark'
                            }`}
                          >
                            {task.title}
                          </div>
                          {task.description && (
                            <div className="small text-muted text-truncate">
                              {task.description}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="soft-pill soft-pill-admin">{task.type}</span>
                        </td>
                        <td className="small">
                          {task.relatedContact && (
                            <div className="fw-medium text-dark">
                              <i className="bi bi-person me-1 text-muted" />
                              {task.relatedContact.name}
                            </div>
                          )}
                          {task.relatedLead && (
                            <div className="text-muted">
                              <i className="bi bi-kanban me-1" />
                              {task.relatedLead.title}
                            </div>
                          )}
                          {!task.relatedContact && !task.relatedLead && (
                            <span className="text-muted">—</span>
                          )}
                        </td>
                        <td className="small text-nowrap">
                          {isOverdue ? (
                            <span className="soft-pill soft-pill-danger">
                              <i className="bi bi-exclamation-circle" />
                              {task.dueDate}
                            </span>
                          ) : (
                            <span className="text-muted">{task.dueDate || '—'}</span>
                          )}
                        </td>
                        <td>
                          <span
                            className={`soft-pill soft-pill-${
                              PRIORITY_COLORS[task.priority] || 'secondary'
                            } text-capitalize`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td>
                          <select
                            className="form-select form-select-sm bg-light"
                            style={{ minWidth: '130px' }}
                            value={task.status}
                            onChange={(e) => handleStatusChange(task._id, e.target.value)}
                          >
                            {TASK_STATUSES.map((st) => (
                              <option key={st.value} value={st.value}>
                                {st.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        {isAdmin && (
                          <td className="small text-muted text-nowrap">{task.ownerEmail}</td>
                        )}
                        <td className="text-end text-nowrap">
                          <div className="d-inline-flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              className="btn btn-sm btn-edit"
                              title={`Edit ${task.title}`}
                            >
                              <i className="bi bi-pencil-square" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(task)}
                              className="btn btn-sm btn-outline-danger"
                              title={`Delete ${task.title}`}
                            >
                              <i className="bi bi-trash" />
                            </button>
                          </div>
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

      {!loading && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onPageChange={(next) => {
            setLoading(true);
            setPage(next);
          }}
        />
      )}

      <ModalDialog
        open={modalOpen}
        title={editingId ? 'Edit Task' : 'Create Follow-up Task'}
        onClose={() => setModalOpen(false)}
      >
        <form noValidate onSubmit={handleSave}>
          <div className="mb-2">
            <label htmlFor="task-title" className="form-label">
              Task Title *
            </label>
            <input
              id="task-title"
              type="text"
              className={`form-control ${fieldErrors.title ? 'is-invalid' : ''}`}
              placeholder="e.g. Call client to review pricing proposal"
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
              }}
            />
            <FieldError message={fieldErrors.title} />
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-3">
              <label htmlFor="task-type" className="form-label">
                Type
              </label>
              <select
                id="task-type"
                className="form-select"
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              >
                {TASK_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="task-status" className="form-label">
                Status
              </label>
              <select
                id="task-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                {TASK_STATUSES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="task-priority" className="form-label">
                Priority
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={form.priority}
                onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="task-due" className="form-label">
                Due Date
              </label>
              <input
                id="task-due"
                type="date"
                className="form-control"
                value={form.dueDate}
                onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="task-contact" className="form-label">
                Related Contact (optional)
              </label>
              <select
                id="task-contact"
                className="form-select"
                value={form.relatedContact}
                onChange={(e) => setForm((p) => ({ ...p, relatedContact: e.target.value }))}
              >
                <option value="">-- None --</option>
                {contactOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.company ? `(${c.company})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="task-lead" className="form-label">
                Related Deal (optional)
              </label>
              <select
                id="task-lead"
                className="form-select"
                value={form.relatedLead}
                onChange={(e) => setForm((p) => ({ ...p, relatedLead: e.target.value }))}
              >
                <option value="">-- None --</option>
                {leadOptions.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.title} ({l.stage})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="task-desc" className="form-label">
              Description
            </label>
            <textarea
              id="task-desc"
              rows={3}
              className="form-control"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Task"
        message={deleteTarget ? `Delete task "${deleteTarget.title}"?` : ''}
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmLayout>
  );
}
