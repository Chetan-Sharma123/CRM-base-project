import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import { useToast } from '../../context/toastContextValue';
import { collectErrors, validateEmail } from '../../utils/validation';

export default function ForgotPassword() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [devResetLink, setDevResetLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccess('');
    setDevResetLink('');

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
      const response = await api.post('/auth/forgot-password', { email: email.trim() });
      setSuccess(response.data.message);
      showToast('Reset link generated.');
      const token = response.data?.data?.devResetToken;
      if (token) {
        setDevResetLink(`/reset-password/${token}`);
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
        <h2 className="text-primary mb-2">Find Your Account</h2>
        <p className="text-muted small">
          Enter your registered email address to receive a password reset link.
        </p>

        <AlertMessage
          type="danger"
          message={serverError}
          onClose={() => setServerError('')}
        />
        <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

        {devResetLink && (
          <div className="alert alert-info small">
            <strong>Dev Mode Reset:</strong>{' '}
            <Link to={devResetLink} className="fw-semibold">
              Click here to reset password
            </Link>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="forgot-email" className="form-label">
              Email Address
            </label>
            <input
              id="forgot-email"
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
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
            <Link to="/login" className="btn btn-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
