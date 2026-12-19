import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import CrmLayout from '../../components/CrmLayout';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useToast } from '../../context/toastContextValue';
import {
  PRIORITY_COLORS,
  STAGE_COLORS,
  formatCurrency,
} from '../../utils/crmConstants';

export default function ContactDetail() {
  const { id } = useParams();
  const { showToast } = useToast();
  const [contact, setContact] = useState(null);
  const [leads, setLeads] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      title={contact ? `Contact 360°: ${contact.name}` : 'Contact 360°'}
      subtitle="Customer profile with all linked sales deals and follow-up tasks"
      actions={
        <Link to="/crm/contacts" className="btn btn-sm btn-outline-secondary">
          <i className="bi bi-arrow-left me-1" />
          Back to Contacts
        </Link>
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
                  <Link to="/crm/leads" className="small text-decoration-none">
                    Go to Pipeline &rarr;
                  </Link>
                </div>

                {leads.length === 0 ? (
                  <p className="text-muted small mb-0">No deals linked to this contact yet.</p>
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
                  <Link to="/crm/tasks" className="small text-decoration-none">
                    Go to Tasks &rarr;
                  </Link>
                </div>

                {tasks.length === 0 ? (
                  <p className="text-muted small mb-0">No tasks linked to this contact yet.</p>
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
    </CrmLayout>
  );
}
