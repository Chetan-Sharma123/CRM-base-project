import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import ImageUploadField from '../../components/ImageUploadField';
import PasswordInput from '../../components/PasswordInput';
import { useToast } from '../../context/toastContextValue';
import {
  collectErrors,
  validateEmail,
  validateImageFile,
  validatePassword,
  validateRequired,
} from '../../utils/validation';

const INITIAL_FORM = {
  fname: '',
  lname: '',
  email: '',
  pass: '',
  dob: '',
  gen: '',
};

export default function Register() {
  const { showToast } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [imgFile, setImgFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [success, setSuccess] = useState('');
  const [devVerifyLink, setDevVerifyLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    setSuccess('');
    setDevVerifyLink('');

    const { isValid, errors } = collectErrors({
      fname: validateRequired(form.fname, 'First name'),
      lname: validateRequired(form.lname, 'Last name'),
      email: validateEmail(form.email),
      pass: validatePassword(form.pass),
      dob: validateRequired(form.dob, 'Date of birth'),
      img: validateImageFile(imgFile, { required: true }),
      gen: validateRequired(form.gen, 'Gender'),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    const payload = new FormData();
    Object.entries(form).forEach(([key, val]) => payload.append(key, val.trim()));
    payload.append('img', imgFile);

    setSubmitting(true);
    try {
      const response = await api.post('/auth/register', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSuccess(response.data.message);
      showToast('Account created successfully.');
      const token = response.data?.data?.devVerificationToken;
      if (token) {
        setDevVerifyLink(`/verify-account/${token}`);
      }
      setForm(INITIAL_FORM);
      setImgFile(null);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: '540px' }}>
        <h2 className="text-center text-success mb-3">Create Your Account</h2>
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
          <ImageUploadField
            id="reg-img"
            label="Profile Image"
            file={imgFile}
            error={fieldErrors.img}
            onChange={(file) => {
              setImgFile(file);
              setFieldErrors((prev) => (prev.img ? { ...prev, img: '' } : prev));
            }}
            onInstantError={(msg) =>
              setFieldErrors((prev) => ({ ...prev, img: msg }))
            }
          />

          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <label htmlFor="fname" className="form-label">
                First Name
              </label>
              <input
                id="fname"
                name="fname"
                type="text"
                className={`form-control ${fieldErrors.fname ? 'is-invalid' : ''}`}
                value={form.fname}
                onChange={handleChange}
              />
              <FieldError message={fieldErrors.fname} />
            </div>
            <div className="col-md-6">
              <label htmlFor="lname" className="form-label">
                Last Name
              </label>
              <input
                id="lname"
                name="lname"
                type="text"
                className={`form-control ${fieldErrors.lname ? 'is-invalid' : ''}`}
                value={form.lname}
                onChange={handleChange}
              />
              <FieldError message={fieldErrors.lname} />
            </div>
          </div>

          <div className="mb-2">
            <label htmlFor="reg-email" className="form-label">
              Email
            </label>
            <input
              id="reg-email"
              name="email"
              type="email"
              className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
              value={form.email}
              onChange={handleChange}
            />
            <FieldError message={fieldErrors.email} />
          </div>

          <div className="mb-2">
            <label htmlFor="reg-pass" className="form-label">
              Password (min 6 characters)
            </label>
            <PasswordInput
              id="reg-pass"
              name="pass"
              value={form.pass}
              hasError={Boolean(fieldErrors.pass)}
              onChange={handleChange}
            />
            <FieldError message={fieldErrors.pass} />
          </div>

          <div className="mb-2">
            <label htmlFor="reg-dob" className="form-label">
              Date of Birth
            </label>
            <input
              id="reg-dob"
              name="dob"
              type="date"
              className={`form-control ${fieldErrors.dob ? 'is-invalid' : ''}`}
              value={form.dob}
              onChange={handleChange}
            />
            <FieldError message={fieldErrors.dob} />
          </div>

          <div className="mb-3">
            <span className="form-label d-block">Gender</span>
            <div className="d-flex gap-3">
              {['male', 'female', 'other'].map((option) => (
                <div className="form-check" key={option}>
                  <input
                    id={`gen-${option}`}
                    name="gen"
                    type="radio"
                    className="form-check-input"
                    value={option}
                    checked={form.gen === option}
                    onChange={handleChange}
                  />
                  <label htmlFor={`gen-${option}`} className="form-check-label text-capitalize">
                    {option}
                  </label>
                </div>
              ))}
            </div>
            <FieldError message={fieldErrors.gen} />
          </div>

          <button type="submit" className="btn btn-success w-100 fw-semibold mb-2" disabled={submitting}>
            {submitting ? 'Creating Account...' : 'CREATE ACCOUNT'}
          </button>
          <Link to="/login" className="btn btn-dark w-100">
            Back to Login
          </Link>
        </form>
      </div>
    </div>
  );
}
