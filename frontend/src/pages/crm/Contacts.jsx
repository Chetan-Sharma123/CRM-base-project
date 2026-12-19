import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import ConfirmModal from '../../components/ConfirmModal';
import CrmLayout from '../../components/CrmLayout';
import FieldError from '../../components/FieldError';
import LoadingSpinner from '../../components/LoadingSpinner';
import ModalDialog from '../../components/ModalDialog';
import Pagination from '../../components/Pagination';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import { CONTACT_SOURCES } from '../../utils/crmConstants';
import { downloadCsv } from '../../utils/downloadCsv';
import { collectErrors, validateEmail, validateRequired } from '../../utils/validation';

const EMPTY_CONTACT = {
  name: '',
  email: '',
  phone: '',
  company: '',
  jobTitle: '',
  source: 'Website',
  status: 'active',
  notes: '',
};

export default function Contacts() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();

  const [scope, setScope] = useState('all');
  const [contacts, setContacts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_CONTACT);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadContacts() {
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '8',
          scope,
          source: sourceFilter,
          status: statusFilter,
        });
        if (appliedSearch) params.set('search', appliedSearch);

        const response = await api.get(`/crm/contacts?${params.toString()}`);
        if (active) {
          const { contacts: list, pagination } = response.data.data;
          setContacts(list || []);
          setTotalPages(pagination?.totalPages || 1);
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

    loadContacts();
    return () => {
      active = false;
    };
  }, [page, scope, appliedSearch, sourceFilter, statusFilter, reloadTick]);

  function openCreateModal() {
    setEditingId(null);
    setForm(EMPTY_CONTACT);
    setFieldErrors({});
    setModalOpen(true);
  }

  function openEditModal(contact) {
    setEditingId(contact._id);
    setForm({
      name: contact.name || '',
      email: contact.email || '',
      phone: contact.phone || '',
      company: contact.company || '',
      jobTitle: contact.jobTitle || '',
      source: contact.source || 'Website',
      status: contact.status || 'active',
      notes: contact.notes || '',
    });
    setFieldErrors({});
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const { isValid, errors } = collectErrors({
      name: validateRequired(form.name, 'Contact name', 100),
      email: form.email.trim() ? validateEmail(form.email) : '',
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const response = editingId
        ? await api.put(`/crm/contacts/${editingId}`, form)
        : await api.post('/crm/contacts', form);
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

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const response = await api.delete(`/crm/contacts/${deleteTarget._id}`);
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
      title="Contacts & Customers"
      subtitle="Manage customer profiles, company details, and acquisition sources"
      scope={scope}
      onScopeChange={(next) => {
        setLoading(true);
        setPage(1);
        setScope(next);
      }}
      actions={
        <div className="d-flex gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                await downloadCsv(`/crm/contacts/export?scope=${scope}`, 'crm-contacts.csv');
                showToast('Contacts exported as CSV.');
              } catch (err) {
                showToast(getErrorMessage(err), 'danger');
              }
            }}
            className="btn btn-sm btn-outline-secondary"
          >
            <i className="bi bi-download me-1" />
            Export CSV
          </button>
          <button type="button" onClick={openCreateModal} className="btn btn-sm btn-success">
            <i className="bi bi-plus-lg me-1" />
            Add Contact
          </button>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setLoading(true);
          setPage(1);
          setAppliedSearch(searchInput.trim());
        }}
        className="row g-2 mb-3"
      >
        <div className="col-md-5">
          <div className="input-group">
            <input
              type="text"
              className="form-control"
              placeholder="Search name, email, phone, company..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                type="button"
                className="btn btn-outline-secondary"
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
              <i className="bi bi-search" />
            </button>
          </div>
        </div>

        <div className="col-6 col-md-4">
          <select
            className="form-select"
            value={sourceFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setSourceFilter(e.target.value);
            }}
          >
            <option value="all">All Sources</option>
            {CONTACT_SOURCES.map((src) => (
              <option key={src} value={src}>
                {src}
              </option>
            ))}
          </select>
        </div>

        <div className="col-6 col-md-3">
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setPage(1);
              setStatusFilter(e.target.value);
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </form>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        <LoadingSpinner label="Loading contacts..." />
      ) : (
        <>
          <div className="card border-0 shadow-sm">
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Company</th>
                    <th>Email / Phone</th>
                    <th>Source</th>
                    <th>Status</th>
                    {isAdmin && <th>Owner</th>}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 7 : 6} className="text-center py-4 text-muted">
                        No contacts found. Add your first customer contact!
                      </td>
                    </tr>
                  ) : (
                    contacts.map((c) => (
                      <tr key={c._id}>
                        <td>
                          <Link to={`/crm/contacts/${c._id}`} className="fw-semibold text-decoration-none">
                            {c.name}
                          </Link>
                          {c.jobTitle && <div className="small text-muted">{c.jobTitle}</div>}
                        </td>
                        <td>{c.company || '—'}</td>
                        <td className="small">
                          <div>{c.email || '—'}</div>
                          <div className="text-muted">{c.phone}</div>
                        </td>
                        <td>
                          <span className="badge bg-info-subtle text-info-emphasis">
                            {c.source}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              c.status === 'active' ? 'bg-success' : 'bg-secondary'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        {isAdmin && <td className="small text-muted">{c.ownerEmail}</td>}
                        <td>
                          <div className="d-flex gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="btn btn-sm btn-outline-primary"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="btn btn-sm btn-outline-danger"
                            >
                              Delete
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

          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={(next) => {
              setLoading(true);
              setPage(next);
            }}
          />
        </>
      )}

      <ModalDialog
        open={modalOpen}
        title={editingId ? 'Edit Contact' : 'Add New Contact'}
        onClose={() => setModalOpen(false)}
      >
        <form noValidate onSubmit={handleSave}>
          <div className="mb-2">
            <label htmlFor="contact-name" className="form-label">
              Full Name *
            </label>
            <input
              id="contact-name"
              type="text"
              className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
              value={form.name}
              onChange={(e) => {
                setForm((p) => ({ ...p, name: e.target.value }));
                if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
              }}
            />
            <FieldError message={fieldErrors.name} />
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="contact-email" className="form-label">
                Email
              </label>
              <input
                id="contact-email"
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
            <div className="col-md-6">
              <label htmlFor="contact-phone" className="form-label">
                Phone
              </label>
              <input
                id="contact-phone"
                type="text"
                className="form-control"
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="contact-company" className="form-label">
                Company
              </label>
              <input
                id="contact-company"
                type="text"
                className="form-control"
                value={form.company}
                onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
              />
            </div>
            <div className="col-md-6">
              <label htmlFor="contact-job" className="form-label">
                Job Title
              </label>
              <input
                id="contact-job"
                type="text"
                className="form-control"
                value={form.jobTitle}
                onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
              />
            </div>
          </div>

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="contact-source" className="form-label">
                Lead Source
              </label>
              <select
                id="contact-source"
                className="form-select"
                value={form.source}
                onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
              >
                {CONTACT_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-6">
              <label htmlFor="contact-status" className="form-label">
                Status
              </label>
              <select
                id="contact-status"
                className="form-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="contact-notes" className="form-label">
              Notes
            </label>
            <textarea
              id="contact-notes"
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
              {saving ? 'Saving...' : editingId ? 'Update Contact' : 'Save Contact'}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Contact"
        message={
          deleteTarget
            ? `Delete contact "${deleteTarget.name}"? Linked leads and tasks will remain intact.`
            : ''
        }
        confirmText="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </CrmLayout>
  );
}
