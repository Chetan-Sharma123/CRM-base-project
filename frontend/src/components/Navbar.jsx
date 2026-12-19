import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { getImageUrl } from '../api/axios';
import { useAuth } from '../context/authContextValue';
import { useToast } from '../context/toastContextValue';
import ConfirmModal from './ConfirmModal';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await logout();
      showToast('Logged out successfully.', 'info');
      setShowLogoutModal(false);
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      <nav className="navbar navbar-expand-lg brand-navbar shadow-sm mb-4">
        <div className="container">
          <NavLink
            className="navbar-brand d-flex align-items-center gap-2"
            to={isAdmin ? '/admin' : '/crm'}
          >
            <i className="bi bi-journals fs-4" />
            <span>CRM Blogs</span>
          </NavLink>

          <button
            className="navbar-toggler bg-light"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#mainNavbar"
            aria-controls="mainNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className="collapse navbar-collapse" id="mainNavbar">
            <ul className="navbar-nav me-auto mb-2 mb-lg-0">
              <li className="nav-item">
                <NavLink className="nav-link" to="/crm">
                  CRM
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/blogs">
                  Blogs
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/wishlist">
                  Wishlist
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/manage-blogs">
                  Blog Management
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/profile">
                  Profile
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link" to="/change-password">
                  Change Password
                </NavLink>
              </li>
              {isAdmin && (
                <li className="nav-item">
                  <NavLink className="nav-link" to="/admin">
                    Admin Panel
                  </NavLink>
                </li>
              )}
            </ul>

            <div className="d-flex align-items-center gap-3">
              {user && (
                <div className="d-flex align-items-center gap-2 text-white">
                  {user.img && (
                    <img
                      src={getImageUrl(user.img)}
                      alt={user.firstname}
                      className="nav-avatar"
                    />
                  )}
                  <span className="small">
                    Welcome, <strong>{user.firstname || user.email}</strong>
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowLogoutModal(true)}
                className="btn btn-danger btn-sm"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <ConfirmModal
        open={showLogoutModal}
        title="Confirm Log Out"
        message="Are you sure you want to log out of your account?"
        confirmText="Log Out"
        confirmVariant="danger"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setShowLogoutModal(false)}
      />
    </>
  );
}
