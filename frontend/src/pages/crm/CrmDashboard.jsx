import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import CrmLayout from '../../components/CrmLayout';
import { DashboardSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import {
  LEAD_STAGES,
  PRIORITY_COLORS,
  STAGE_COLORS,
  formatCurrency,
} from '../../utils/crmConstants';
import { useCrmScope } from '../../utils/useCrmScope';

export default function CrmDashboard() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [scope, setScope] = useCrmScope();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [todayStr] = useState(() => new Date().toISOString().slice(0, 10));
  const inquiryUrl = `${window.location.origin}/inquiry`;

  useEffect(() => {
    let active = true;

    async function loadSummary() {
      try {
        const response = await api.get(`/crm/summary?scope=${scope}`);
        if (active) {
          setSummary(response.data.data);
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

    loadSummary();
    return () => {
      active = false;
    };
  }, [scope]);

  async function handleCompleteTask(taskId) {
    try {
      await api.patch(`/crm/tasks/${taskId}/status`, { status: 'completed' });
      showToast('Task marked as completed.');
      const response = await api.get(`/crm/summary?scope=${scope}`);
      setSummary(response.data.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'danger');
    }
  }

  async function handleCopyInquiryLink() {
    try {
      await navigator.clipboard.writeText(inquiryUrl);
      setCopiedLink(true);
      showToast('Public inquiry link copied!');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Could not copy automatically. Please copy the URL manually.', 'warning');
    }
  }

  const hasContacts = (summary?.contacts?.total || 0) > 0;
  const hasLeads = (summary?.leads?.total || 0) > 0;
  const hasTasks = (summary?.tasks?.total || 0) > 0;
  const completedSteps = [hasContacts, hasLeads, hasTasks].filter(Boolean).length;
  const showQuickStart = Boolean(summary) && completedSteps < 3;

  return (
    <CrmLayout
      title="CRM Overview"
      subtitle={
        isAdmin && scope === 'all'
          ? 'Team-wide contacts, sales pipeline, and follow-up overview'
          : 'Your personal contacts, deals pipeline, and tasks overview'
      }
      scope={scope}
      onScopeChange={(nextScope) => {
        setLoading(true);
        setScope(nextScope);
      }}
      actions={
        <div className="d-flex gap-2">
          <Link to="/crm/contacts" className="btn btn-sm btn-outline-primary">
            <i className="bi bi-person-plus me-1" />
            Add Contact
          </Link>
          <Link to="/crm/leads" className="btn btn-sm btn-success">
            <i className="bi bi-plus-lg me-1" />
            Manage Deals
          </Link>
        </div>
      }
    >
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {loading ? (
        <DashboardSkeleton />
      ) : (
        summary && (
          <>
            {showQuickStart && (
              <div className="card quick-start-card shadow-sm mb-4">
                <div className="card-body">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                    <div>
                      <h5 className="fw-bold mb-0">
                        <i className="bi bi-rocket-takeoff-fill text-primary me-2" />
                        Quick Start Guide
                      </h5>
                      <p className="text-muted small mb-0">
                        Follow these 3 simple steps to start tracking your sales ({completedSteps}/3 done)
                      </p>
                    </div>
                    <span className="badge bg-primary-subtle text-primary fs-6">
                      {Math.round((completedSteps / 3) * 100)}% complete
                    </span>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-4">
                      <div className="quick-start-step h-100 d-flex flex-column justify-content-between">
                        <div className="mb-2">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <i
                              className={`bi ${
                                hasContacts
                                  ? 'bi-check-circle-fill text-success'
                                  : 'bi-1-circle-fill text-primary'
                              } fs-5`}
                            />
                            <strong className="small">Add your first contact</strong>
                          </div>
                          <p className="text-muted small mb-0">
                            Save a customer or prospect with phone, email, and company.
                          </p>
                        </div>
                        <Link
                          to="/crm/contacts"
                          className={`btn btn-sm ${hasContacts ? 'btn-outline-success' : 'btn-primary'}`}
                        >
                          {hasContacts ? 'View Contacts' : 'Go to Contacts'}
                        </Link>
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="quick-start-step h-100 d-flex flex-column justify-content-between">
                        <div className="mb-2">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <i
                              className={`bi ${
                                hasLeads
                                  ? 'bi-check-circle-fill text-success'
                                  : 'bi-2-circle-fill text-primary'
                              } fs-5`}
                            />
                            <strong className="small">Create a deal</strong>
                          </div>
                          <p className="text-muted small mb-0">
                            Track potential revenue across New, Qualified, Proposal, and Won stages.
                          </p>
                        </div>
                        <Link
                          to="/crm/leads"
                          className={`btn btn-sm ${hasLeads ? 'btn-outline-success' : 'btn-primary'}`}
                        >
                          {hasLeads ? 'Open Pipeline' : 'Go to Deals'}
                        </Link>
                      </div>
                    </div>

                    <div className="col-md-4">
                      <div className="quick-start-step h-100 d-flex flex-column justify-content-between">
                        <div className="mb-2">
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <i
                              className={`bi ${
                                hasTasks
                                  ? 'bi-check-circle-fill text-success'
                                  : 'bi-3-circle-fill text-primary'
                              } fs-5`}
                            />
                            <strong className="small">Schedule a follow-up</strong>
                          </div>
                          <p className="text-muted small mb-0">
                            Never miss a call, meeting, or demo with due-date reminders.
                          </p>
                        </div>
                        <Link
                          to="/crm/tasks"
                          className={`btn btn-sm ${hasTasks ? 'btn-outline-success' : 'btn-primary'}`}
                        >
                          {hasTasks ? 'View Tasks' : 'Go to Tasks'}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="row g-3 mb-4">
              <div className="col-sm-6 col-lg-3">
                <div className="card stat-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small text-uppercase fw-semibold">
                        Contacts
                      </div>
                      <div className="fs-2 fw-bold text-primary">
                        {summary.contacts.total}
                      </div>
                      <div className="small text-muted">
                        {summary.contacts.active} active
                      </div>
                    </div>
                    <i className="bi bi-people-fill fs-1 text-primary opacity-75" />
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card stat-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small text-uppercase fw-semibold">
                        Open Pipeline
                      </div>
                      <div className="fs-3 fw-bold text-info">
                        {formatCurrency(summary.leads.openPipelineValue)}
                      </div>
                      <div className="small text-muted">
                        {summary.leads.total} total deals
                      </div>
                    </div>
                    <i className="bi bi-graph-up-arrow fs-1 text-info opacity-75" />
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card stat-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small text-uppercase fw-semibold">
                        Won Revenue
                      </div>
                      <div className="fs-3 fw-bold text-success">
                        {formatCurrency(summary.leads.wonValue)}
                      </div>
                      <div className="small text-muted">
                        {summary.leads.stages.Won?.count || 0} deals won
                      </div>
                    </div>
                    <i className="bi bi-trophy-fill fs-1 text-success opacity-75" />
                  </div>
                </div>
              </div>

              <div className="col-sm-6 col-lg-3">
                <div className="card stat-card p-3 h-100">
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <div className="text-muted small text-uppercase fw-semibold">
                        Open Tasks
                      </div>
                      <div className="fs-2 fw-bold text-warning">
                        {summary.tasks.pending + summary.tasks.inProgress}
                      </div>
                      <div className="small text-danger fw-semibold">
                        {summary.tasks.overdue} overdue
                      </div>
                    </div>
                    <i className="bi bi-calendar-check-fill fs-1 text-warning opacity-75" />
                  </div>
                </div>
              </div>
            </div>

            <div className="row g-4">
              <div className="col-lg-6">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="mb-0">Pipeline by Stage</h5>
                      <Link to="/crm/leads" className="small text-decoration-none">
                        Open Pipeline &rarr;
                      </Link>
                    </div>

                    {LEAD_STAGES.map((stage) => {
                      const info = summary.leads.stages[stage] || { count: 0, value: 0 };
                      const pct = summary.leads.total
                        ? Math.round((info.count / summary.leads.total) * 100)
                        : 0;
                      const color = STAGE_COLORS[stage] || 'secondary';

                      return (
                        <div key={stage} className="mb-3">
                          <div className="d-flex justify-content-between small mb-1">
                            <span className="fw-semibold">
                              <span className={`badge bg-${color} me-2`}>{stage}</span>
                              {info.count} {info.count === 1 ? 'deal' : 'deals'}
                            </span>
                            <span className="text-muted fw-semibold">
                              {formatCurrency(info.value)}
                            </span>
                          </div>
                          <div className="progress" style={{ height: '8px' }}>
                            <div
                              className={`progress-bar bg-${color}`}
                              role="progressbar"
                              style={{ width: `${pct}%` }}
                              aria-valuenow={pct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="col-lg-6">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                      <h5 className="mb-0">Upcoming Follow-ups</h5>
                      <Link to="/crm/tasks" className="small text-decoration-none">
                        View All Tasks &rarr;
                      </Link>
                    </div>

                    {summary.upcomingTasks.length === 0 ? (
                      <p className="text-muted small mb-0">
                        No pending tasks right now. Great job!
                      </p>
                    ) : (
                      <div className="list-group list-group-flush">
                        {summary.upcomingTasks.map((task) => {
                          const isOverdue = task.dueDate && task.dueDate < todayStr;
                          return (
                            <div
                              key={task._id}
                              className="list-group-item px-0 d-flex justify-content-between align-items-start gap-2"
                            >
                              <div>
                                <div className="fw-semibold d-flex align-items-center gap-2">
                                  <span>{task.title}</span>
                                  <span
                                    className={`badge bg-${
                                      PRIORITY_COLORS[task.priority] || 'secondary'
                                    }`}
                                  >
                                    {task.priority}
                                  </span>
                                </div>
                                <div className="small text-muted">
                                  <span>{task.type}</span>
                                  {task.relatedContact && (
                                    <span> · Contact: {task.relatedContact.name}</span>
                                  )}
                                  {task.relatedLead && (
                                    <span> · Deal: {task.relatedLead.title}</span>
                                  )}
                                </div>
                                {task.dueDate && (
                                  <div
                                    className={`small ${
                                      isOverdue ? 'text-danger fw-semibold' : 'text-muted'
                                    }`}
                                  >
                                    Due: {task.dueDate} {isOverdue ? '(Overdue)' : ''}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => handleCompleteTask(task._id)}
                                className="btn btn-sm btn-outline-success"
                                title="Mark completed"
                              >
                                <i className="bi bi-check-lg" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm mt-4">
              <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                  <h6 className="fw-bold mb-1">
                    <i className="bi bi-link-45deg text-primary me-1" />
                    Shareable Customer Inquiry Form
                  </h6>
                  <p className="text-muted small mb-0">
                    Send this link to prospective customers — submissions automatically create a Contact and New Deal in your pipeline.
                  </p>
                </div>

                <div className="d-flex flex-wrap align-items-center gap-2">
                  <code className="bg-light border rounded px-2 py-1 small">{inquiryUrl}</code>
                  <button
                    type="button"
                    className={`btn btn-sm ${copiedLink ? 'btn-success' : 'btn-outline-primary'}`}
                    onClick={handleCopyInquiryLink}
                  >
                    <i className={`bi ${copiedLink ? 'bi-check-lg' : 'bi-clipboard'} me-1`} />
                    {copiedLink ? 'Copied' : 'Copy Link'}
                  </button>
                  <Link to="/inquiry" className="btn btn-sm btn-outline-secondary">
                    Preview Form
                  </Link>
                </div>
              </div>
            </div>
          </>
        )
      )}
    </CrmLayout>
  );
}
