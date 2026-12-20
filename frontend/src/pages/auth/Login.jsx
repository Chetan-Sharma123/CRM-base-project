import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import { collectErrors, validateEmail, validateRequired } from '../../utils/validation';

export default function Login() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  function clearError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setNeedsVerification(false);

    const { isValid, errors } = collectErrors({
      email: validateEmail(email),
      pass: validateRequired(pass, 'Password'),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await api.post('/auth/login', { email: email.trim(), pass });
      const { user } = response.data.data;
      login(user);
      showToast('Welcome back!');
      navigate('/crm', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      if (err?.response?.status === 403 && err?.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2 className="text-center text-success mb-3">Login Here</h2>
        <AlertMessage
          type="danger"
          message={serverError}
          onClose={() => {
            setServerError('');
            setNeedsVerification(false);
          }}
        />
        {needsVerification && (
          <div className="alert alert-info small">
            Need a new activation link?{' '}
            <Link to="/resend-verification" className="fw-semibold">
              Resend verification email
            </Link>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="login-email" className="form-label">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              placeholder="Enter your email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                clearError('email');
              }}
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div className="mb-2">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className={`form-control ${fieldErrors.pass ? 'is-invalid' : ''}`}
              placeholder="Enter your password"
              value={pass}
              onChange={(e) => {
                setPass(e.target.value);
                clearError('pass');
              }}
            />
            <FieldError message={fieldErrors.pass} />
          </div>

          <div className="form-check mb-3">
            <input
              id="show-password"
              type="checkbox"
              className="form-check-input"
              checked={showPassword}
              onChange={(e) => setShowPassword(e.target.checked)}
            />
            <label htmlFor="show-password" className="form-check-label">
              Show password
            </label>
          </div>

          <button type="submit" className="btn btn-primary w-100 fw-semibold" disabled={submitting}>
            {submitting && (
              <span
                className="spinner-border spinner-border-sm me-2"
                role="status"
                aria-hidden="true"
              />
            )}
            {submitting ? 'Logging in...' : 'LOGIN'}
          </button>
        </form>

        <div className="d-flex justify-content-between mt-3 small">
          <Link to="/forgot-password" className="text-decoration-none">
            Forgotten account?
          </Link>
          <Link to="/register" className="text-decoration-none fw-semibold">
            Sign up for account
          </Link>
        </div>
        <div className="text-center mt-2 small d-flex flex-column gap-1">
          <Link to="/resend-verification" className="text-decoration-none text-muted">
            Resend verification email
          </Link>
          <Link to="/inquiry" className="text-decoration-none text-primary">
            Have a sales query? Submit an inquiry
          </Link>
        </div>
      </div>
    </div>
  );
}
