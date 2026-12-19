import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import { useToast } from '../../context/toastContextValue';
import {
  collectErrors,
  validateConfirmPassword,
  validatePassword,
} from '../../utils/validation';

export default function ResetPassword() {
  const { showToast } = useToast();
  const { token } = useParams();
  const [pass, setPass] = useState('');
  const [confirmpass, setConfirmpass] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function clearError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccess('');

    const { isValid, errors } = collectErrors({
      pass: validatePassword(pass, 'New password'),
      confirmpass: validateConfirmPassword(pass, confirmpass),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const response = await api.post(`/auth/reset-password/${token}`, { pass, confirmpass });
      setSuccess(response.data.message);
      showToast(response.data.message);
      setPass('');
      setConfirmpass('');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2 className="text-center text-success mb-3">Set New Password</h2>
        <AlertMessage
          type="danger"
          message={serverError}
          onClose={() => setServerError('')}
        />
        <AlertMessage type="success" message={success} />

        {success ? (
          <Link to="/login" className="btn btn-primary w-100 mt-2">
            Go to Login
          </Link>
        ) : (
          <form noValidate onSubmit={handleSubmit}>
            <div className="mb-3">
              <label htmlFor="new-pass" className="form-label">
                New Password
              </label>
              <input
                id="new-pass"
                type="password"
                className={`form-control ${fieldErrors.pass ? 'is-invalid' : ''}`}
                value={pass}
                onChange={(e) => {
                  setPass(e.target.value);
                  clearError('pass');
                }}
              />
              <FieldError message={fieldErrors.pass} />
            </div>

            <div className="mb-3">
              <label htmlFor="confirm-pass" className="form-label">
                Confirm Password
              </label>
              <input
                id="confirm-pass"
                type="password"
                className={`form-control ${fieldErrors.confirmpass ? 'is-invalid' : ''}`}
                value={confirmpass}
                onChange={(e) => {
                  setConfirmpass(e.target.value);
                  clearError('confirmpass');
                }}
              />
              <FieldError message={fieldErrors.confirmpass} />
            </div>

            <button type="submit" className="btn btn-success w-100" disabled={submitting}>
              {submitting ? 'Updating...' : 'CHANGE PASSWORD'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
