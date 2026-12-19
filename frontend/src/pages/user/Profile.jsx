import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage, getImageUrl } from '../../api/axios';
import AlertMessage from '../../components/AlertMessage';
import LoadingSpinner from '../../components/LoadingSpinner';
import Navbar from '../../components/Navbar';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await api.get('/users/profile');
        if (active) {
          setProfile(response.data.data.user);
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

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Navbar />
      <div className="container pb-5">
        <div className="row justify-content-center">
          <div className="col-md-6">
            <AlertMessage type="danger" message={error} onClose={() => setError('')} />

            {loading ? (
              <LoadingSpinner label="Loading profile..." />
            ) : (
              profile && (
                <div className="card border-0 shadow-sm p-4 text-center">
                  <div className="mb-3">
                    <img
                      src={getImageUrl(profile.img)}
                      alt={profile.firstname}
                      className="profile-avatar"
                    />
                  </div>
                  <h4 className="mb-1">
                    {profile.firstname} {profile.lastname}
                  </h4>
                  <p className="text-muted mb-3">{profile.email}</p>

                  <div className="list-group list-group-flush text-start mb-4">
                    <div className="list-group-item d-flex justify-content-between">
                      <span className="fw-semibold">Account Status</span>
                      <span className="badge bg-success text-uppercase">{profile.status}</span>
                    </div>
                    <div className="list-group-item d-flex justify-content-between">
                      <span className="fw-semibold">Role</span>
                      <span className="text-capitalize">{profile.role}</span>
                    </div>
                    <div className="list-group-item d-flex justify-content-between">
                      <span className="fw-semibold">Gender</span>
                      <span className="text-capitalize">{profile.gender}</span>
                    </div>
                    <div className="list-group-item d-flex justify-content-between">
                      <span className="fw-semibold">Date of Birth</span>
                      <span>{profile.dob}</span>
                    </div>
                  </div>

                  <Link to="/profile/edit" className="btn btn-edit w-100 py-2">
                    <i className="bi bi-pencil-square" />
                    <span>Edit Profile</span>
                  </Link>
                </div>
              )
            )}
          </div>
        </div>
      </div>
    </>
  );
}
