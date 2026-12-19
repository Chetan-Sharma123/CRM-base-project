import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import { useToast } from '../../context/toastContextValue';
import { collectErrors, validateEmail } from '../../utils/validation';

export default function ResendVerification() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [devVerifyLink, setDevVerifyLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccess('');
    setDevVerifyLink('');

    const { isValid, errors } = collectErrors({
      email: validateEmail(email),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await api.post('/auth/resend-verification', { email: email.trim() });
      setSuccess(response.data.message);
      showToast('Verification link sent.');
      const token = response.data?.data?.devVerificationToken;
      if (token) {
        setDevVerifyLink(`/verify-account/${token}`);
      }
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2 className="text-primary mb-2">Resend Verification</h2>
        <p className="text-muted small">
          Enter your registered email address to get a fresh account activation link.
        </p>

        <AlertMessage
          type="danger"
          message={serverError}
          onClose={() => setServerError('')}
        />
        <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

        {devVerifyLink && (
          <div className="alert alert-info small">
            <strong>Dev Mode Verification:</strong>{' '}
            <Link to={devVerifyLink} className="fw-semibold">
              Click here to verify &amp; activate account
            </Link>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="resend-email" className="form-label">
              Email Address
            </label>
            <input
              id="resend-email"
              type="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              placeholder="Enter registered email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors({});
              }}
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div className="d-flex gap-2">
            <button type="submit" className="btn btn-primary flex-grow-1" disabled={submitting}>
              {submitting ? 'Sending...' : 'Resend Link'}
            </button>
            <Link to="/login" className="btn btn-secondary">
              Back
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
