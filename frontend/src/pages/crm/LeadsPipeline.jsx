import { useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import CrmLayout from '../../components/CrmLayout';
import FieldError from '../../components/FieldError';
import ModalDialog from '../../components/ModalDialog';
import { KanbanSkeleton, TableSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import {
  LEAD_STAGES,
  PRIORITY_COLORS,
  STAGE_COLORS,
  TASK_TYPES,
  formatCurrency,
} from '../../utils/crmConstants';
import { downloadCsv } from '../../utils/downloadCsv';
import { collectErrors, validateEmail, validateRequired } from '../../utils/validation';
import { useCrmScope } from '../../utils/useCrmScope';

const EMPTY_LEAD = {
  title: '',
  contact: '',
  contactName: '',
  company: '',
  email: '',
  phone: '',
  value: '',
  stage: 'New',
  priority: 'medium',
  expectedCloseDate: '',
  notes: '',
};

export default function LeadsPipeline() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [scope, setScope] = useCrmScope();
  const [viewMode, setViewMode] = useState('board');
  const [leads, setLeads] = useState([]);
  const [contactOptions, setContactOptions] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [draggedLeadId, setDraggedLeadId] = useState(null);
  const [dropStage, setDropStage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_LEAD);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [activityLead, setActivityLead] = useState(null);
  const [activityForm, setActivityForm] = useState({ type: 'Note', note: '' });
  const [activityError, setActivityError] = useState('');
  const [loggingActivity, setLoggingActivity] = useState(false);

  const [quickTaskLead, setQuickTaskLead] = useState(null);
  const [quickTaskForm, setQuickTaskForm] = useState({
    title: '',
    type: 'Follow-up',
    priority: 'medium',
    dueDate: '',
  });
  const [quickTaskError, setQuickTaskError] = useState('');
  const [savingQuickTask, setSavingQuickTask] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [movingLeadId, setMovingLeadId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadPipeline() {
      try {
        const params = new URLSearchParams({
          limit: '100',
          scope,
          priority: priorityFilter,
        });
        if (appliedSearch) params.set('search', appliedSearch);

        const [leadsRes, contactsRes] = await Promise.all([
          api.get(`/crm/leads?${params.toString()}`),
          api.get(`/crm/contacts/options?scope=${scope}`),
        ]);

        if (active) {
          setLeads(leadsRes.data.data.leads || []);
          setContactOptions(contactsRes.data.data.contacts || []);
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

    loadPipeline();
    return () => {
      active = false;
    };
  }, [scope, appliedSearch, priorityFilter, reloadTick]);

  const leadsByStage = useMemo(() => {
    const grouped = LEAD_STAGES.reduce((acc, st) => {
      acc[st] = { items: [], totalValue: 0 };
      return acc;
    }, {});

    for (const lead of leads) {
      const stage = LEAD_STAGES.includes(lead.stage) ? lead.stage : 'New';
      grouped[stage].items.push(lead);
      grouped[stage].totalValue += Number(lead.value) || 0;
    }
    return grouped;
  }, [leads]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_LEAD);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(lead) {
    setEditingId(lead._id);
    setForm({
      title: lead.title || '',
      contact: lead.contact?._id || '',
      contactName: lead.contactName || '',
      company: lead.company || '',
      email: lead.email || '',
      phone: lead.phone || '',
      value: lead.value ?? '',
      stage: lead.stage || 'New',
      priority: lead.priority || 'medium',
      expectedCloseDate: lead.expectedCloseDate || '',
      notes: lead.notes || '',
    });
    setFieldErrors({});
    setModalOpen(true);
  }

  function openQuickTaskModal(lead) {
    setQuickTaskLead(lead);
    setQuickTaskForm({
      title: `Follow up on ${lead.title}`,
      type: 'Follow-up',
      priority: lead.priority || 'medium',
      dueDate: '',
    });
    setQuickTaskError('');
  }

  function handleContactSelect(contactId) {
    const found = contactOptions.find((c) => c._id === contactId);
    setForm((prev) => ({
      ...prev,
      contact: contactId,
      contactName: found ? found.name : prev.contactName,
      company: found?.company || prev.company,
      email: found?.email || prev.email,
      phone: found?.phone || prev.phone,
    }));
  }

  async function handleSaveLead(e) {
    e.preventDefault();

    const valueNum = form.value === '' ? 0 : Number(form.value);
    const valueErr =
      Number.isNaN(valueNum) || valueNum < 0 ? 'Deal value must be 0 or greater.' : '';

    const { isValid, errors } = collectErrors({
      title: validateRequired(form.title, 'Deal title', 140),
      email: form.email.trim() ? validateEmail(form.email) : '',
      value: valueErr,
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);

    const payload = {
      ...form,
      contact: form.contact || null,
      value: valueNum,
    };

    try {
      const response = editingId
        ? await api.put(`/crm/leads/${editingId}`, payload)
        : await api.post('/crm/leads', payload);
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

  async function handleStageChange(leadId, nextStage) {
    const current = leads.find((l) => l._id === leadId);
    if (current && current.stage === nextStage) return;

    setMovingLeadId(leadId);
    try {
      const response = await api.patch(`/crm/leads/${leadId}/stage`, { stage: nextStage });
      const updated = response.data.data.lead;
      setLeads((prev) => prev.map((item) => (item._id === leadId ? updated : item)));
      if (activityLead?._id === leadId) {
        setActivityLead(updated);
      }
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setMovingLeadId(null);
    }
  }

  async function handleDropOnStage(targetStage) {
    setDropStage('');
    if (!draggedLeadId) return;
    const leadId = draggedLeadId;
    setDraggedLeadId(null);
    await handleStageChange(leadId, targetStage);
  }

  async function handleAddActivity(e) {
    e.preventDefault();
    if (!activityLead) return;

    const errMsg = validateRequired(activityForm.note, 'Activity note', 1000);
    if (errMsg) {
      setActivityError(errMsg);
      return;
    }

    setActivityError('');
    setLoggingActivity(true);
    try {
      const response = await api.post(`/crm/leads/${activityLead._id}/activities`, {
        type: activityForm.type,
        note: activityForm.note.trim(),
      });
      const updated = response.data.data.lead;
      setActivityLead(updated);
      setLeads((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      setActivityForm((prev) => ({ ...prev, note: '' }));
      showToast(response.data.message);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setLoggingActivity(false);
    }
  }

  async function handleCreateQuickTask(e) {
    e.preventDefault();
    if (!quickTaskLead) return;

    const titleErr = validateRequired(quickTaskForm.title, 'Task title', 140);
    if (titleErr) {
      setQuickTaskError(titleErr);
      return;
    }

    setQuickTaskError('');
    setSavingQuickTask(true);
    try {
      const response = await api.post('/crm/tasks', {
        title: quickTaskForm.title.trim(),
        type: quickTaskForm.type,
        priority: quickTaskForm.priority,
        dueDate: quickTaskForm.dueDate,
        relatedLead: quickTaskLead._id,
        relatedContact: quickTaskLead.contact?._id || null,
      });
      showToast(response.data.message);
      setQuickTaskLead(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setSavingQuickTask(false);
    }
  }

  async function confirmDeleteLead() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await api.delete(`/crm/leads/${deleteTarget._id}`);
      showToast(response.data.message);
      setDeleteTarget(null);
      setLeads((prev) => prev.filter((item) => item._id !== deleteTarget._id));
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <CrmLayout
      title="Leads & Deals Pipeline"
      subtitle="Drag & drop deals between stages, log activities, or schedule quick follow-up tasks"
      scope={scope}
      onScopeChange={(next) => {
        setLoading(true);
        setScope(next);
      }}
      actions={
        <div className="d-flex flex-wrap gap-2">
          <div className="btn-group btn-group-sm" role="group">
            <button
              type="button"
              className={`btn ${viewMode === 'board' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setViewMode('board')}
            >
              <i className="bi bi-kanban me-1" />
              Board
            </button>
            <button
              type="button"
              className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-outline-primary'}`}
              onClick={() => setViewMode('table')}
            >
              <i className="bi bi-table me-1" />
              Table
            </button>
          </div>

          <button
            type="button"
            disabled={exportingCsv}
            onClick={async () => {
              setExportingCsv(true);
              try {
                await downloadCsv(`/crm/leads/export?scope=${scope}`, 'crm-leads.csv');
                showToast('Deals exported as CSV.');
              } catch (err) {
                showToast(getErrorMessage(err), 'danger');
              } finally {
                setExportingCsv(false);
              }
            }}
            className="btn btn-sm btn-outline-secondary"
          >
            {exportingCsv ? (
              <span
                className="spinner-border spinner-border-sm me-1"
                role="status"
                aria-hidden="true"
              />
            ) : (
              <i className="bi bi-download me-1" />
            )}
            {exportingCsv ? 'Exporting...' : 'Export CSV'}
          </button>

          <button type="button" onClick={openCreateModal} className="btn btn-sm btn-success">
            <i className="bi bi-plus-lg me-1" />
            Add Deal
          </button>
        </div>
      }
    >
      <div className="crm-surface-card mb-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setLoading(true);
            setAppliedSearch(searchInput.trim());
          }}
          className="crm-toolbar border-bottom-0"
        >
          <div className="row g-2 align-items-center">
            <div className="col-md-8">
              <div className="input-group">
                <span className="input-group-text bg-light border-end-0 text-muted">
                  <i className="bi bi-search" />
                </span>
                <input
                  type="text"
                  className="form-control bg-light border-start-0"
                  placeholder="Search deal title, contact, company, or email..."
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
            <div className="col-md-4">
              <select
                className="form-select bg-light"
                value={priorityFilter}
                onChange={(e) => {
                  setLoading(true);
                  setPriorityFilter(e.target.value);
                }}
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
          </div>
        </form>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        viewMode === 'board' ? (
          <KanbanSkeleton />
        ) : (
          <div className="crm-surface-card">
            <TableSkeleton rows={6} cols={isAdmin ? 6 : 5} />
          </div>
        )
      ) : viewMode === 'board' ? (
        <div className="row g-3 flex-nowrap overflow-auto pb-2">
          {LEAD_STAGES.map((stage) => {
            const col = leadsByStage[stage];
            const color = STAGE_COLORS[stage] || 'secondary';
            const isDropTarget = dropStage === stage;

            return (
              <div
                key={stage}
                className="col-10 col-md-5 col-lg-4"
                style={{ minWidth: '305px' }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dropStage !== stage) setDropStage(stage);
                }}
                onDragLeave={() => {
                  if (dropStage === stage) setDropStage('');
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  handleDropOnStage(stage);
                }}
              >
                <div
                  className={`crm-kanban-col h-100 ${
                    isDropTarget ? 'kanban-drop-active' : ''
                  }`}
                >
                  <div className="crm-kanban-header d-flex justify-content-between align-items-center">
                    <div className="d-flex align-items-center gap-2">
                      <span className={`soft-pill soft-pill-${color}`}>{stage}</span>
                      <span className="badge rounded-pill text-bg-light border text-muted">
                        {col.items.length}
                      </span>
                    </div>
                    <span className="soft-pill soft-pill-success">
                      {formatCurrency(col.totalValue)}
                    </span>
                  </div>

                  <div
                    className="p-2 d-flex flex-column gap-2"
                    style={{ maxHeight: '65vh', overflowY: 'auto' }}
                  >
                    {col.items.length === 0 ? (
                      <div className="text-muted small text-center py-4 opacity-75">
                        <i className="bi bi-inbox fs-4 d-block mb-1" />
                        Drop deals here
                      </div>
                    ) : (
                      col.items.map((lead) => {
                        const contactLabel = lead.contactName || lead.contact?.name || 'No contact';
                        const contactInitials = contactLabel
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join('')
                          .toUpperCase();

                        return (
                          <div
                            key={lead._id}
                            draggable
                            onDragStart={() => setDraggedLeadId(lead._id)}
                            onDragEnd={() => {
                              setDraggedLeadId(null);
                              setDropStage('');
                            }}
                            className="card shadow-sm kanban-card bg-white"
                          >
                            <div className="card-body p-3">
                              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                                <h6 className="mb-0 small fw-bold text-dark lh-sm">{lead.title}</h6>
                                <span
                                  className={`soft-pill soft-pill-${
                                    PRIORITY_COLORS[lead.priority] || 'secondary'
                                  } text-capitalize`}
                                >
                                  {lead.priority}
                                </span>
                              </div>

                              <div className="d-flex align-items-center gap-2 small text-muted mb-2">
                                <span className="mini-initials">{contactInitials}</span>
                                <span className="text-truncate">
                                  {contactLabel}
                                  {lead.company ? ` · ${lead.company}` : ''}
                                </span>
                              </div>

                              <div className="d-flex justify-content-between align-items-center small mb-2 pt-2 border-top">
                                <strong className="text-success fs-6">
                                  {formatCurrency(lead.value)}
                                </strong>
                                {lead.expectedCloseDate && (
                                  <span className="text-muted">
                                    <i className="bi bi-calendar3 me-1" />
                                    {lead.expectedCloseDate}
                                  </span>
                                )}
                              </div>

                              <select
                                aria-label={`Move ${lead.title} stage`}
                                className="form-select form-select-sm bg-light mb-2"
                                value={lead.stage}
                                disabled={movingLeadId === lead._id}
                                onChange={(e) => handleStageChange(lead._id, e.target.value)}
                              >
                                {LEAD_STAGES.map((opt) => (
                                  <option key={opt} value={opt}>
                                    Stage: {opt}
                                  </option>
                                ))}
                              </select>

                              <div className="d-flex justify-content-between gap-1">
                                <button
                                  type="button"
                                  className="btn btn-sm btn-light border text-secondary flex-grow-1"
                                  onClick={() => {
                                    setActivityLead(lead);
                                    setActivityError('');
                                  }}
                                >
                                  <i className="bi bi-clock-history me-1" />
                                  {lead.activities?.length || 0}
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-success"
                                  onClick={() => openQuickTaskModal(lead)}
                                  title="Schedule follow-up task"
                                >
                                  <i className="bi bi-calendar-plus" />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-edit btn-edit-icon"
                                  onClick={() => openEditModal(lead)}
                                  title="Edit deal"
                                >
                                  <i className="bi bi-pencil-square" />
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => setDeleteTarget(lead)}
                                  title="Delete deal"
                                >
                                  <i className="bi bi-trash" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="crm-surface-card">
          <div className="table-responsive">
            <table className="table admin-table mb-0">
              <thead>
                <tr>
                  <th>Deal</th>
                  <th>Contact</th>
                  <th>Value</th>
                  <th>Stage</th>
                  <th>Priority</th>
                  {isAdmin && <th>Owner</th>}
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className="text-center py-5 text-muted">
                      <i className="bi bi-kanban fs-2 d-block mb-2 opacity-50" />
                      No deals found.
                    </td>
                  </tr>
                ) : (
                  leads.map((lead) => (
                    <tr key={lead._id}>
                      <td className="fw-semibold text-dark">{lead.title}</td>
                      <td>
                        <div className="small fw-medium text-dark">
                          {lead.contactName || lead.contact?.name || '—'}
                        </div>
                        {lead.company && <div className="small text-muted">{lead.company}</div>}
                      </td>
                      <td className="fw-bold text-success text-nowrap">
                        {formatCurrency(lead.value)}
                      </td>
                      <td>
                        <select
                          className="form-select form-select-sm bg-light"
                          style={{ minWidth: '130px' }}
                          value={lead.stage}
                          disabled={movingLeadId === lead._id}
                          onChange={(e) => handleStageChange(lead._id, e.target.value)}
                        >
                          {LEAD_STAGES.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span
                          className={`soft-pill soft-pill-${
                            PRIORITY_COLORS[lead.priority] || 'secondary'
                          } text-capitalize`}
                        >
                          {lead.priority}
                        </span>
                      </td>
                      {isAdmin && (
                        <td className="small text-muted text-nowrap">{lead.ownerEmail}</td>
                      )}
                      <td className="text-end text-nowrap">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border text-secondary"
                            onClick={() => {
                              setActivityLead(lead);
                              setActivityError('');
                            }}
                            title="Activity timeline"
                          >
                            <i className="bi bi-clock-history me-1" />
                            {lead.activities?.length || 0}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success"
                            onClick={() => openQuickTaskModal(lead)}
                            title="Schedule follow-up task"
                          >
                            <i className="bi bi-calendar-plus" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-edit btn-edit-icon"
                            onClick={() => openEditModal(lead)}
                            title="Edit deal"
                          >
                            <i className="bi bi-pencil-square" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget(lead)}
                            title="Delete deal"
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        title={editingId ? 'Edit Deal / Lead' : 'Create New Deal / Lead'}
        size="lg"
        onClose={() => setModalOpen(false)}
      >
        <form noValidate onSubmit={handleSaveLead}>
          <div className="mb-2">
            <label htmlFor="lead-title" className="form-label">
              Deal Title *
            </label>
            <input
              id="lead-title"
              type="text"
              className={`form-control ${fieldErrors.title ? 'is-invalid' : ''}`}
              placeholder="e.g. Annual SaaS Subscription - Acme Corp"
              value={form.title}
              onChange={(e) => {
                setForm((p) => ({ ...p, title: e.target.value }));
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
              }}
            />
            <FieldError message={fieldErrors.title} />
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="lead-contact-select" className="form-label">
                Link Existing Contact (optional)
              </label>
              <select
                id="lead-contact-select"
                className="form-select"
                value={form.contact}
                onChange={(e) => handleContactSelect(e.target.value)}
              >
                <option value="">-- Select Contact --</option>
                {contactOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} {c.company ? `(${c.company})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="lead-contact-name" className="form-label">
                Contact Name
              </label>
              <input
                id="lead-contact-name"
                type="text"
                className="form-control"
                value={form.contactName}
                onChange={(e) => setForm((p) => ({ ...p, contactName: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <label htmlFor="lead-company" className="form-label">
                Company
              </label>
              <input
                id="lead-company"
                type="text"
                className="form-control"
                value={form.company}
                onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
              />
            </div>
            <div className="col-md-4">
              <label htmlFor="lead-email" className="form-label">
                Email
              </label>
              <input
                id="lead-email"
                type="email"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                value={form.email}
                onChange={(e) => {
                  setForm((p) => ({ ...p, email: e.target.value }));
                  if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
                }}
              />
              <FieldError message={fieldErrors.email} />
            </div>
            <div className="col-md-4">
              <label htmlFor="lead-phone" className="form-label">
                Phone
              </label>
              <input
                id="lead-phone"
                type="text"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-3">
              <label htmlFor="lead-value" className="form-label">
                Deal Value (INR)
              </label>
              <input
                id="lead-value"
                type="number"
                min="0"
                className={`form-control ${fieldErrors.value ? 'is-invalid' : ''}`}
                value={form.value}
                onChange={(e) => {
                  setForm((p) => ({ ...p, value: e.target.value }));
                  if (fieldErrors.value) setFieldErrors((p) => ({ ...p, value: '' }));
                }}
              />
              <FieldError message={fieldErrors.value} />
            </div>
            <div className="col-md-3">
              <label htmlFor="lead-stage" className="form-label">
                Stage
              </label>
              <select
                id="lead-stage"
                className="form-select"
                value={form.stage}
                onChange={(e) => setForm((p) => ({ ...p, stage: e.target.value }))}
              >
                {LEAD_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-3">
              <label htmlFor="lead-priority" className="form-label">
                Priority
              </label>
              <select
                id="lead-priority"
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
              <label htmlFor="lead-close" className="form-label">
                Expected Close
              </label>
              <input
                id="lead-close"
                type="date"
                className="form-control"
                value={form.expectedCloseDate}
                onChange={(e) => setForm((p) => ({ ...p, expectedCloseDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="lead-notes" className="form-label">
              Notes
            </label>
            <textarea
              id="lead-notes"
              rows={3}
              className="form-control"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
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
              {saving ? 'Saving...' : editingId ? 'Update Deal' : 'Create Deal'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(activityLead)}
        title={activityLead ? `Activity Timeline: ${activityLead.title}` : 'Timeline'}
        size="lg"
        onClose={() => setActivityLead(null)}
      >
        {activityLead && (
          <>
            <form noValidate onSubmit={handleAddActivity} className="mb-4">
              <div className="row g-2">
                <div className="col-sm-3">
                  <select
                    className="form-select"
                    value={activityForm.type}
                    onChange={(e) =>
                      setActivityForm((p) => ({ ...p, type: e.target.value }))
                    }
                  >
                    <option value="Note">Note</option>
                    <option value="Call">Call</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
                <div className="col-sm-7">
                  <input
                    type="text"
                    className={`form-control ${activityError ? 'is-invalid' : ''}`}
                    placeholder="Log call summary, meeting outcome, or note..."
                    value={activityForm.note}
                    onChange={(e) => {
                      setActivityForm((p) => ({ ...p, note: e.target.value }));
                      if (activityError) setActivityError('');
                    }}
                  />
                  <FieldError message={activityError} />
                </div>
                <div className="col-sm-2">
                  <button
                    type="submit"
                    className="btn btn-primary w-100"
                    disabled={loggingActivity}
                  >
                    {loggingActivity ? '...' : 'Log'}
                  </button>
                </div>
              </div>
            </form>

            {!activityLead.activities || activityLead.activities.length === 0 ? (
              <p className="text-muted small mb-0">No activities logged yet.</p>
            ) : (
              <div className="list-group list-group-flush">
                {activityLead.activities.map((entry) => (
                  <div key={entry._id} className="list-group-item px-0">
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="badge bg-secondary">{entry.type}</span>
                      <span className="text-muted">
                        {entry.by} · {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mb-0 small">{entry.note}</p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </ModalDialog>

      <ModalDialog
        open={Boolean(quickTaskLead)}
        title={quickTaskLead ? `Quick Follow-up: ${quickTaskLead.title}` : 'Quick Task'}
        onClose={() => setQuickTaskLead(null)}
      >
        <form noValidate onSubmit={handleCreateQuickTask}>
          <div className="mb-2">
            <label htmlFor="qt-title" className="form-label">
              Task Title *
            </label>
            <input
              id="qt-title"
              type="text"
              className={`form-control ${quickTaskError ? 'is-invalid' : ''}`}
              value={quickTaskForm.title}
              onChange={(e) => {
                setQuickTaskForm((p) => ({ ...p, title: e.target.value }));
                if (quickTaskError) setQuickTaskError('');
              }}
            />
            <FieldError message={quickTaskError} />
          </div>

          <div className="row g-2 mb-3">
            <div className="col-4">
              <label htmlFor="qt-type" className="form-label">
                Type
              </label>
              <select
                id="qt-type"
                className="form-select"
                value={quickTaskForm.type}
                onChange={(e) =>
                  setQuickTaskForm((p) => ({ ...p, type: e.target.value }))
                }
              >
                {TASK_TYPES.map((tp) => (
                  <option key={tp} value={tp}>
                    {tp}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-4">
              <label htmlFor="qt-priority" className="form-label">
                Priority
              </label>
              <select
                id="qt-priority"
                className="form-select"
                value={quickTaskForm.priority}
                onChange={(e) =>
                  setQuickTaskForm((p) => ({ ...p, priority: e.target.value }))
                }
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="col-4">
              <label htmlFor="qt-due" className="form-label">
                Due Date
              </label>
              <input
                id="qt-due"
                type="date"
                className="form-control"
                value={quickTaskForm.dueDate}
                onChange={(e) =>
                  setQuickTaskForm((p) => ({ ...p, dueDate: e.target.value }))
                }
              />
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setQuickTaskLead(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-success" disabled={savingQuickTask}>
              {savingQuickTask ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Deal"
        message={deleteTarget ? `Delete deal "${deleteTarget.title}"?` : ''}
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDeleteLead}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmLayout>
  );
}
