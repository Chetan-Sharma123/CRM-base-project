import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import {
  collectErrors,
  validateConfirmPassword,
  validatePassword,
  validateRequired,
} from '../../utils/validation';

export default function ChangePassword() {
  const [cpass, setCpass] = useState('');
  const [npass, setNpass] = useState('');
  const [confirmpass, setConfirmpass] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  function clearError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccess('');

    const { isValid, errors } = collectErrors({
      cpass: validateRequired(cpass, 'Current password'),
      npass: validatePassword(npass, 'New password'),
      confirmpass: validateConfirmPassword(npass, confirmpass),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const response = await api.put('/users/change-password', { cpass, npass, confirmpass });
      setSuccess(`${response.data.message} Redirecting to login...`);
      showToast(response.data.message);
      setCpass('');
      setNpass('');
      setConfirmpass('');
      setTimeout(() => {
        logout();
        navigate('/login');
      }, 1500);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-md-5">
            <div className="card border-0 shadow-sm p-4">
              <h4 className="text-center text-primary mb-3">Change Password</h4>
              <AlertMessage
                type="danger"
                message={serverError}
                onClose={() => setServerError('')}
              />
              <AlertMessage type="success" message={success} />

              <form noValidate onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label htmlFor="cpass" className="form-label">
                    Current Password
                  </label>
                  <input
                    id="cpass"
                    type="password"
                    className={`form-control ${fieldErrors.cpass ? 'is-invalid' : ''}`}
                    value={cpass}
                    onChange={(e) => {
                      setCpass(e.target.value);
                      clearError('cpass');
                    }}
                  />
                  <FieldError message={fieldErrors.cpass} />
                </div>

                <div className="mb-3">
                  <label htmlFor="npass" className="form-label">
                    New Password
                  </label>
                  <input
                    id="npass"
                    type="password"
                    className={`form-control ${fieldErrors.npass ? 'is-invalid' : ''}`}
                    value={npass}
                    onChange={(e) => {
                      setNpass(e.target.value);
                      clearError('npass');
                    }}
                  />
                  <FieldError message={fieldErrors.npass} />
                </div>

                <div className="mb-3">
                  <label htmlFor="confirmpass" className="form-label">
                    Confirm Password
                  </label>
                  <input
                    id="confirmpass"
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
                  {submitting ? 'Updating...' : 'Submit'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
