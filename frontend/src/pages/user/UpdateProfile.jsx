import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import FieldError from '../../components/FieldError';
import ImageUploadField from '../../components/ImageUploadField';
import LoadingSpinner from '../../components/LoadingSpinner';
import Navbar from '../../components/Navbar';
import { useAuth } from '../../context/authContextValue';
import { useToast } from '../../context/toastContextValue';
import {
  collectErrors,
  validateImageFile,
  validateRequired,
} from '../../utils/validation';

export default function UpdateProfile() {
  const { updateUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({ fname: '', lname: '', dob: '', gen: '', email: '', status: '', img: '' });
  const [imgFile, setImgFile] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await api.get('/users/profile');
        const user = response.data.data.user;
        if (active) {
          setForm({
            fname: user.firstname || '',
            lname: user.lastname || '',
            dob: user.dob || '',
            gen: user.gender || 'male',
            email: user.email || '',
            status: user.status || '',
            img: user.img || '',
          });
        }
      } catch (err) {
        if (active) {
          setServerError(getErrorMessage(err));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  function clearError(field) {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: '' } : prev));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const { isValid, errors } = collectErrors({
      fname: validateRequired(form.fname, 'First name'),
      lname: validateRequired(form.lname, 'Last name'),
      gen: validateRequired(form.gen, 'Gender'),
      img: validateImageFile(imgFile, { required: false }),
    });

    if (!isValid) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    const payload = new FormData();
    payload.append('fname', form.fname.trim());
    payload.append('lname', form.lname.trim());
    if (form.dob) {
      payload.append('dob', form.dob);
    }
    payload.append('gen', form.gen);
    if (imgFile) {
      payload.append('img', imgFile);
    }

    setSubmitting(true);
    try {
      const response = await api.put('/users/profile', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const updated = response.data.data.user;
      updateUser(updated);
      setForm((prev) => ({ ...prev, img: updated.img }));
      setImgFile(null);
      showToast(response.data.message);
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
              <h4 className="text-center mb-3">Update Profile</h4>
              <AlertMessage
                type="danger"
                message={serverError}
                onClose={() => setServerError('')}
              />

              {loading ? (
                <LoadingSpinner label="Loading profile..." />
              ) : (
                <form noValidate onSubmit={handleSubmit}>
                  <div className="text-center small text-muted mb-2">
                    Account Status: <strong className="text-success">{form.status}</strong>
                  </div>

                  <ImageUploadField
                    id="up-img"
                    label="Update Image"
                    file={imgFile}
                    currentImageUrl={getImageUrl(form.img)}
                    error={fieldErrors.img}
                    onChange={(file) => {
                      setImgFile(file);
                      clearError('img');
                    }}
                    onInstantError={(msg) =>
                      setFieldErrors((prev) => ({ ...prev, img: msg }))
                    }
                  />

                  <div className="mb-2">
                    <label htmlFor="up-fname" className="form-label">
                      First Name
                    </label>
                    <input
                      id="up-fname"
                      type="text"
                      className={`form-control ${fieldErrors.fname ? 'is-invalid' : ''}`}
                      value={form.fname}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, fname: e.target.value }));
                        clearError('fname');
                      }}
                    />
                    <FieldError message={fieldErrors.fname} />
                  </div>

                  <div className="mb-2">
                    <label htmlFor="up-lname" className="form-label">
                      Last Name
                    </label>
                    <input
                      id="up-lname"
                      type="text"
                      className={`form-control ${fieldErrors.lname ? 'is-invalid' : ''}`}
                      value={form.lname}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, lname: e.target.value }));
                        clearError('lname');
                      }}
                    />
                    <FieldError message={fieldErrors.lname} />
                  </div>

                  <div className="mb-2">
                    <label htmlFor="up-dob" className="form-label">
                      Date of Birth
                    </label>
                    <input
                      id="up-dob"
                      type="date"
                      className="form-control"
                      value={form.dob}
                      onChange={(e) => setForm((p) => ({ ...p, dob: e.target.value }))}
                    />
                  </div>

                  <div className="mb-2">
                    <label htmlFor="up-email" className="form-label">
                      Email
                    </label>
                    <input
                      id="up-email"
                      type="email"
                      className="form-control"
                      value={form.email}
                      disabled
                    />
                  </div>

                  <div className="mb-3">
                    <span className="form-label d-block">Gender</span>
                    <div className="d-flex gap-3">
                      {['male', 'female', 'other'].map((option) => (
                        <div className="form-check" key={option}>
                          <input
                            id={`up-gen-${option}`}
                            type="radio"
                            name="gen"
                            className="form-check-input"
                            value={option}
                            checked={form.gen === option}
                            onChange={(e) => {
                              setForm((p) => ({ ...p, gen: e.target.value }));
                              clearError('gen');
                            }}
                          />
                          <label htmlFor={`up-gen-${option}`} className="form-check-label text-capitalize">
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                    <FieldError message={fieldErrors.gen} />
                  </div>

                  <div className="d-flex gap-2">
                    <button
                      type="submit"
                      className="btn btn-success flex-grow-1"
                      disabled={submitting}
                    >
                      {submitting ? 'Updating...' : 'UPDATE'}
                    </button>
                    <Link to="/profile" className="btn btn-secondary">
                      Back
                    </Link>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
