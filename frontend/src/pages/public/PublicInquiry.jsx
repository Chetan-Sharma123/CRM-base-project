import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import { CONTACT_SOURCES } from '../../utils/crmConstants';
import { collectErrors, validateEmail, validateRequired } from '../../utils/validation';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  subject: '',
  estimatedBudget: '',
  source: 'Website',
  message: '',
};

export default function PublicInquiry() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const budgetNum = form.estimatedBudget === '' ? 0 : Number(form.estimatedBudget);
    const budgetErr =
      Number.isNaN(budgetNum) || budgetNum < 0
        ? 'Estimated budget must be 0 or greater.'
        : '';

    const { isValid, errors } = collectErrors({
      name: validateRequired(form.name, 'Your name', 100),
      email: validateEmail(form.email),
      subject: validateRequired(form.subject, 'Inquiry subject', 140),
      estimatedBudget: budgetErr,
      message: validateRequired(form.message, 'Message', 2000),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await api.post('/crm/public/inquiry', {
        ...form,
        estimatedBudget: budgetNum,
      });
      setSubmittedRef(response.data?.data?.referenceId || 'CRM-NEW');
      showToast(response.data.message);
      setForm(INITIAL_FORM);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: '620px' }}>
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="text-primary mb-0">Contact &amp; Sales Inquiry</h2>
          <Link
            to={isAuthenticated ? '/crm' : '/login'}
            className="btn btn-sm btn-outline-secondary"
          >
            {isAuthenticated ? 'Back to CRM' : 'Staff Login'}
          </Link>
        </div>
        <p className="text-muted small mb-3">
          Submit your requirement below. Our CRM automatically captures your query as a new deal for our team.
        </p>

        <AlertMessage
          type="danger"
          message={serverError}
          onClose={() => setServerError('')}
        />

        {submittedRef ? (
          <div className="text-center py-4">
            <i className="bi bi-check-circle-fill text-success fs-1 d-block mb-2" />
            <h4>Inquiry Submitted!</h4>
            <p className="text-muted small">
              Reference Code: <strong>#{submittedRef}</strong>. Our team will reach out shortly.
            </p>
            <div className="d-flex justify-content-center gap-2 mt-3">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setSubmittedRef('')}
              >
                Submit Another Inquiry
              </button>
              {isAuthenticated && (
                <Link to="/crm/leads" className="btn btn-success">
                  View in CRM Pipeline
                </Link>
              )}
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            <div className="row g-2 mb-2">
              <div className="col-md-6">
                <label htmlFor="inq-name" className="form-label">
                  Your Name *
                </label>
                <input
                  id="inq-name"
                  type="text"
                  className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                  value={form.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                />
                <FieldError message={fieldErrors.name} />
              </div>

              <div className="col-md-6">
                <label htmlFor="inq-email" className="form-label">
                  Email Address *
                </label>
                <input
                  id="inq-email"
                  type="email"
                  className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                />
                <FieldError message={fieldErrors.email} />
              </div>
            </div>

            <div className="row g-2 mb-2">
              <div className="col-md-6">
                <label htmlFor="inq-phone" className="form-label">
                  Phone Number
                </label>
                <input
                  id="inq-phone"
                  type="text"
                  className="form-control"
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                />
              </div>

              <div className="col-md-6">
                <label htmlFor="inq-company" className="form-label">
                  Company Name
                </label>
                <input
                  id="inq-company"
                  type="text"
                  className="form-control"
                  value={form.company}
                  onChange={(e) => handleChange('company', e.target.value)}
                />
              </div>
            </div>

            <div className="mb-2">
              <label htmlFor="inq-subject" className="form-label">
                Requirement / Subject *
              </label>
              <input
                id="inq-subject"
                type="text"
                className={`form-control ${fieldErrors.subject ? 'is-invalid' : ''}`}
                placeholder="e.g. Need CRM setup for 20 sales reps"
                value={form.subject}
                onChange={(e) => handleChange('subject', e.target.value)}
              />
              <FieldError message={fieldErrors.subject} />
            </div>

            <div className="row g-2 mb-2">
              <div className="col-md-6">
                <label htmlFor="inq-budget" className="form-label">
                  Estimated Budget (INR)
                </label>
                <input
                  id="inq-budget"
                  type="number"
                  min="0"
                  className={`form-control ${fieldErrors.estimatedBudget ? 'is-invalid' : ''}`}
                  placeholder="e.g. 50000"
                  value={form.estimatedBudget}
                  onChange={(e) => handleChange('estimatedBudget', e.target.value)}
                />
                <FieldError message={fieldErrors.estimatedBudget} />
              </div>

              <div className="col-md-6">
                <label htmlFor="inq-source" className="form-label">
                  How did you hear about us?
                </label>
                <select
                  id="inq-source"
                  className="form-select"
                  value={form.source}
                  onChange={(e) => handleChange('source', e.target.value)}
                >
                  {CONTACT_SOURCES.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="inq-message" className="form-label">
                Message / Details *
              </label>
              <textarea
                id="inq-message"
                rows={4}
                className={`form-control ${fieldErrors.message ? 'is-invalid' : ''}`}
                placeholder="Tell us about your project, timeline, or questions..."
                value={form.message}
                onChange={(e) => handleChange('message', e.target.value)}
              />
              <FieldError message={fieldErrors.message} />
            </div>

            <button
              type="submit"
              className="btn btn-primary w-100 fw-semibold"
              disabled={submitting}
            >
              {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
