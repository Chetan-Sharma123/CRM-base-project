import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import CrmLayout from '../../components/CrmLayout';
import FieldError from '../../components/FieldError';
import LoadingSpinner from '../../components/LoadingSpinner';
import ModalDialog from '../../components/ModalDialog';
import { useToast } from '../../context/toastContextValue';
import {
  CONTACT_SOURCES,
  LEAD_STAGES,
  PRIORITY_COLORS,
  STAGE_COLORS,
  TASK_TYPES,
  formatCurrency,
} from '../../utils/crmConstants';
import { collectErrors, validateEmail, validateRequired } from '../../utils/validation';

export default function ContactDetail() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [contact, setContact] = useState(null);
  const [leads, setLeads] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [editErrors, setEditErrors] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);

  const [dealOpen, setDealOpen] = useState(false);
  const [dealForm, setDealForm] = useState({
    title: '',
    value: '',
    stage: 'New',
    priority: 'medium',
    expectedCloseDate: '',
  });
  const [dealErrors, setDealErrors] = useState({});
  const [savingDeal, setSavingDeal] = useState(false);

  const [taskOpen, setTaskOpen] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: '',
    type: 'Follow-up',
    priority: 'medium',
    dueDate: '',
    description: '',
  });
  const [taskErrors, setTaskErrors] = useState({});
  const [savingTask, setSavingTask] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadContact360() {
      try {
        const response = await api.get(`/crm/contacts/${id}`);
        if (!active) return;
        const { contact: c, leads: l, tasks: t } = response.data.data;
        setContact(c);
        setLeads(l || []);
        setTasks(t || []);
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

    loadContact360();
    return () => {
      active = false;
    };
  }, [id]);

  function openEditModal() {
    if (!contact) return;
    setEditForm({
      name: contact.name || '',
      email: contact.email || '',
      phone: contact.phone || '',
      company: contact.company || '',
      jobTitle: contact.jobTitle || '',
      source: contact.source || 'Website',
      status: contact.status || 'active',
      notes: contact.notes || '',
    });
    setEditErrors({});
    setEditOpen(true);
  }

  function openDealModal() {
    setDealForm({
      title: contact?.company ? `Deal with ${contact.company}` : '',
      value: '',
      stage: 'New',
      priority: 'medium',
      expectedCloseDate: '',
    });
    setDealErrors({});
    setDealOpen(true);
  }

  function openTaskModal() {
    setTaskForm({
      title: contact?.name ? `Follow up with ${contact.name}` : '',
      type: 'Follow-up',
      priority: 'medium',
      dueDate: '',
      description: '',
    });
    setTaskErrors({});
    setTaskOpen(true);
  }

  async function handleSaveContact(e) {
    e.preventDefault();
    const { isValid, errors } = collectErrors({
      name: validateRequired(editForm.name, 'Contact name', 100),
      email: editForm.email?.trim() ? validateEmail(editForm.email) : '',
    });
    if (!isValid) {
      setEditErrors(errors);
      return;
    }

    setEditErrors({});
    setSavingEdit(true);
    try {
      const response = await api.put(`/crm/contacts/${id}`, editForm);
      setContact(response.data.data.contact);
      setEditOpen(false);
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateDeal(e) {
    e.preventDefault();
    const valueNum = dealForm.value === '' ? 0 : Number(dealForm.value);
    const valueErr =
      Number.isNaN(valueNum) || valueNum < 0 ? 'Deal value must be 0 or greater.' : '';
    const { isValid, errors } = collectErrors({
      title: validateRequired(dealForm.title, 'Deal title', 140),
      value: valueErr,
    });
    if (!isValid) {
      setDealErrors(errors);
      return;
    }

    setDealErrors({});
    setSavingDeal(true);
    try {
      const response = await api.post('/crm/leads', {
        title: dealForm.title.trim(),
        contact: contact._id,
        contactName: contact.name,
        company: contact.company,
        email: contact.email,
        phone: contact.phone,
        value: valueNum,
        stage: dealForm.stage,
        priority: dealForm.priority,
        expectedCloseDate: dealForm.expectedCloseDate,
      });
      setLeads((prev) => [response.data.data.lead, ...prev]);
      setDealOpen(false);
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setSavingDeal(false);
    }
  }

  async function handleCreateTask(e) {
    e.preventDefault();
    const { isValid, errors } = collectErrors({
      title: validateRequired(taskForm.title, 'Task title', 140),
    });
    if (!isValid) {
      setTaskErrors(errors);
      return;
    }

    setTaskErrors({});
    setSavingTask(true);
    try {
      const response = await api.post('/crm/tasks', {
        title: taskForm.title.trim(),
        type: taskForm.type,
        priority: taskForm.priority,
        dueDate: taskForm.dueDate,
        description: taskForm.description.trim(),
        relatedContact: contact._id,
      });
      setTasks((prev) => [response.data.data.task, ...prev]);
      setTaskOpen(false);
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setSavingTask(false);
    }
  }

  async function handleCompleteTask(taskId) {
    try {
      const response = await api.patch(`/crm/tasks/${taskId}/status`, { status: 'completed' });
      const updated = response.data.data.task;
      setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    }
  }

  return (
    <CrmLayout
      title={contact ? contact.name : 'Contact Details'}
      subtitle="Customer profile with all linked sales deals and follow-up tasks"
      actions={
        <div className="d-flex flex-wrap gap-2">
          {contact && (
            <>
              <button
                type="button"
                className="btn btn-sm btn-edit"
                onClick={openEditModal}
              >
                <i className="bi bi-pencil-square" />
                <span>Edit Contact</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-success"
                onClick={openDealModal}
              >
                <i className="bi bi-plus-lg me-1" />
                Add Deal
              </button>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={openTaskModal}
              >
                <i className="bi bi-calendar-plus me-1" />
                Add Task
              </button>
            </>
          )}
          <Link to="/crm/contacts" className="btn btn-sm btn-outline-secondary">
            <i className="bi bi-arrow-left me-1" />
            Back
          </Link>
        </div>
      }
    >
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading contact details..." />
      ) : (
        contact && (
          <div className="row g-4">
            <div className="col-lg-4">
              <div className="card border-0 shadow-sm p-3 h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div>
                    <h4 className="mb-0">{contact.name}</h4>
                    {contact.jobTitle && (
                      <div className="text-muted small">{contact.jobTitle}</div>
                    )}
                  </div>
                  <span
                    className={`badge ${
                      contact.status === 'active' ? 'bg-success' : 'bg-secondary'
                    }`}
                  >
                    {contact.status}
                  </span>
                </div>

                <hr />
                <div className="small d-flex flex-column gap-2">
                  <div>
                    <strong>Company:</strong> {contact.company || '—'}
                  </div>
                  <div>
                    <strong>Email:</strong> {contact.email || '—'}
                  </div>
                  <div>
                    <strong>Phone:</strong> {contact.phone || '—'}
                  </div>
                  <div>
                    <strong>Source:</strong> {contact.source}
                  </div>
                  <div>
                    <strong>Owner:</strong> {contact.ownerEmail}
                  </div>
                  {contact.notes && (
                    <div className="mt-2 p-2 bg-light rounded">
                      <strong>Notes:</strong>
                      <div className="text-secondary mt-1">{contact.notes}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-lg-8 d-flex flex-column gap-4">
              <div className="card border-0 shadow-sm p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0">Linked Deals ({leads.length})</h5>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-success"
                    onClick={openDealModal}
                  >
                    <i className="bi bi-plus-lg me-1" />
                    Add Deal
                  </button>
                </div>

                {leads.length === 0 ? (
                  <p className="text-muted small mb-0">
                    No deals linked to this contact yet. Click &ldquo;Add Deal&rdquo; to create one right here.
                  </p>
                ) : (
                  <div className="list-group list-group-flush">
                    {leads.map((lead) => (
                      <div
                        key={lead._id}
                        className="list-group-item px-0 d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <div className="fw-semibold">{lead.title}</div>
                          <div className="small text-muted">
                            <span
                              className={`badge bg-${
                                STAGE_COLORS[lead.stage] || 'secondary'
                              } me-2`}
                            >
                              {lead.stage}
                            </span>
                            <span
                              className={`badge bg-${
                                PRIORITY_COLORS[lead.priority] || 'secondary'
                              }`}
                            >
                              {lead.priority}
                            </span>
                          </div>
                        </div>
                        <strong className="text-success">
                          {formatCurrency(lead.value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="card border-0 shadow-sm p-3">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="mb-0">Linked Follow-up Tasks ({tasks.length})</h5>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary"
                    onClick={openTaskModal}
                  >
                    <i className="bi bi-calendar-plus me-1" />
                    Add Task
                  </button>
                </div>

                {tasks.length === 0 ? (
                  <p className="text-muted small mb-0">
                    No follow-up tasks linked yet. Schedule a call or reminder right here.
                  </p>
                ) : (
                  <div className="list-group list-group-flush">
                    {tasks.map((task) => (
                      <div
                        key={task._id}
                        className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2"
                      >
                        <div>
                          <div
                            className={`fw-semibold ${
                              task.status === 'completed'
                                ? 'text-decoration-line-through text-muted'
                                : ''
                            }`}
                          >
                            {task.title}
                          </div>
                          <div className="small text-muted">
                            {task.type} · Status: {task.status.replace('_', ' ')}
                            {task.dueDate ? ` · Due: ${task.dueDate}` : ''}
                          </div>
                        </div>
                        {task.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleCompleteTask(task._id)}
                            className="btn btn-sm btn-outline-success"
                            title="Mark completed"
                          >
                            <i className="bi bi-check-lg" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      <ModalDialog open={editOpen} title="Edit Contact" onClose={() => setEditOpen(false)}>
        <form noValidate onSubmit={handleSaveContact}>
          <div className="mb-2">
            <label htmlFor="cd-name" className="form-label">
              Full Name *
            </label>
            <input
              id="cd-name"
              type="text"
              className={`form-control ${editErrors.name ? 'is-invalid' : ''}`}
              value={editForm.name || ''}
              onChange={(e) => {
                setEditForm((p) => ({ ...p, name: e.target.value }));
                if (editErrors.name) setEditErrors((p) => ({ ...p, name: '' }));
              }}
            />
            <FieldError message={editErrors.name} />
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="cd-email" className="form-label">
                Email
              </label>
              <input
                id="cd-email"
                type="email"
                className={`form-control ${editErrors.email ? 'is-invalid' : ''}`}
                value={editForm.email || ''}
                onChange={(e) => {
                  setEditForm((p) => ({ ...p, email: e.target.value }));
                  if (editErrors.email) setEditErrors((p) => ({ ...p, email: '' }));
                }}
              />
              <FieldError message={editErrors.email} />
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-phone" className="form-label">
                Phone
              </label>
              <input
                id="cd-phone"
                type="text"
                className="form-control"
                value={editForm.phone || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="cd-company" className="form-label">
                Company
              </label>
              <input
                id="cd-company"
                type="text"
                className="form-control"
                value={editForm.company || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, company: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-job" className="form-label">
                Job Title
              </label>
              <input
                id="cd-job"
                type="text"
                className="form-control"
                value={editForm.jobTitle || ''}
                onChange={(e) => setEditForm((p) => ({ ...p, jobTitle: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="cd-source" className="form-label">
                Source
              </label>
              <select
                id="cd-source"
                className="form-select"
                value={editForm.source || 'Website'}
                onChange={(e) => setEditForm((p) => ({ ...p, source: e.target.value }))}
              >
                {CONTACT_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-status" className="form-label">
                Status
              </label>
              <select
                id="cd-status"
                className="form-select"
                value={editForm.status || 'active'}
                onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="cd-notes" className="form-label">
              Notes
            </label>
            <textarea
              id="cd-notes"
              rows={3}
              className="form-control"
              value={editForm.notes || ''}
              onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Update Contact'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={dealOpen}
        title={contact ? `Add Deal for ${contact.name}` : 'Add Deal'}
        onClose={() => setDealOpen(false)}
      >
        <form noValidate onSubmit={handleCreateDeal}>
          <div className="mb-2">
            <label htmlFor="cd-deal-title" className="form-label">
              Deal Title *
            </label>
            <input
              id="cd-deal-title"
              type="text"
              className={`form-control ${dealErrors.title ? 'is-invalid' : ''}`}
              placeholder="e.g. Annual SaaS Plan"
              value={dealForm.title}
              onChange={(e) => {
                setDealForm((p) => ({ ...p, title: e.target.value }));
                if (dealErrors.title) setDealErrors((p) => ({ ...p, title: '' }));
              }}
            />
            <FieldError message={dealErrors.title} />
          </div>

          <div className="row g-2 mb-3">
            <div className="col-md-6">
              <label htmlFor="cd-deal-value" className="form-label">
                Deal Value (INR)
              </label>
              <input
                id="cd-deal-value"
                type="number"
                min="0"
                className={`form-control ${dealErrors.value ? 'is-invalid' : ''}`}
                value={dealForm.value}
                onChange={(e) => {
                  setDealForm((p) => ({ ...p, value: e.target.value }));
                  if (dealErrors.value) setDealErrors((p) => ({ ...p, value: '' }));
                }}
              />
              <FieldError message={dealErrors.value} />
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-deal-stage" className="form-label">
                Stage
              </label>
              <select
                id="cd-deal-stage"
                className="form-select"
                value={dealForm.stage}
                onChange={(e) => setDealForm((p) => ({ ...p, stage: e.target.value }))}
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-deal-priority" className="form-label">
                Priority
              </label>
              <select
                id="cd-deal-priority"
                className="form-select"
                value={dealForm.priority}
                onChange={(e) => setDealForm((p) => ({ ...p, priority: e.target.value }))}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="cd-deal-close" className="form-label">
                Expected Close Date
              </label>
              <input
                id="cd-deal-close"
                type="date"
                className="form-control"
                value={dealForm.expectedCloseDate}
                onChange={(e) =>
                  setDealForm((p) => ({ ...p, expectedCloseDate: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setDealOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={savingDeal}>
              {savingDeal ? 'Creating...' : 'Create Deal'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={taskOpen}
        title={contact ? `Schedule Follow-up for ${contact.name}` : 'Add Task'}
        onClose={() => setTaskOpen(false)}
      >
        <form noValidate onSubmit={handleCreateTask}>
          <div className="mb-2">
            <label htmlFor="cd-task-title" className="form-label">
              Task Title *
            </label>
            <input
              id="cd-task-title"
              type="text"
              className={`form-control ${taskErrors.title ? 'is-invalid' : ''}`}
              value={taskForm.title}
              onChange={(e) => {
                setTaskForm((p) => ({ ...p, title: e.target.value }));
                if (taskErrors.title) setTaskErrors((p) => ({ ...p, title: '' }));
              }}
            />
            <FieldError message={taskErrors.title} />
          </div>

          <div className="row g-2 mb-2">
            <div className="col-4">
              <label htmlFor="cd-task-type" className="form-label">
                Type
              </label>
              <select
                id="cd-task-type"
                className="form-select"
                value={taskForm.type}
                onChange={(e) => setTaskForm((p) => ({ ...p, type: e.target.value }))}
              >
                {TASK_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4">
              <label htmlFor="cd-task-priority" className="form-label">
                Priority
              </label>
              <select
                id="cd-task-priority"
                className="form-select"
                value={taskForm.priority}
                onChange={(e) => setTaskForm((p) => ({ ...p, priority: e.target.value }))}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="col-4">
              <label htmlFor="cd-task-due" className="form-label">
                Due Date
              </label>
              <input
                id="cd-task-due"
                type="date"
                className="form-control"
                value={taskForm.dueDate}
                onChange={(e) => setTaskForm((p) => ({ ...p, dueDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="cd-task-desc" className="form-label">
              Notes
            </label>
            <textarea
              id="cd-task-desc"
              rows={2}
              className="form-control"
              value={taskForm.description}
              onChange={(e) => setTaskForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setTaskOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingTask}>
              {savingTask ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </CrmLayout>
  );
}
