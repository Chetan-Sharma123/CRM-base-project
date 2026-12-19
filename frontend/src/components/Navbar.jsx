import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { getImageUrl } from '../api/axios';
import { useAuth } from '../context/authContextValue';
import { useToast } from '../context/toastContextValue';
import ConfirmModal from './ConfirmModal';

const BLOG_ROUTES = ['/blogs', '/wishlist', '/manage-blogs'];

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [openMenu, setOpenMenu] = useState(null); // 'resources' | 'user' | null
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navRef = useRef(null);

  const isResourcesActive = BLOG_ROUTES.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  useEffect(() => {
    if (!openMenu) return;

    function handleClickOutside(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    }

    function handleEscape(e) {
      if (e.key === 'Escape') setOpenMenu(null);
    }

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [openMenu]);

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

  function toggleMenu(name) {
    setOpenMenu((prev) => (prev === name ? null : name));
  }

  return (
    <>
      <nav ref={navRef} className="navbar navbar-expand-lg brand-navbar shadow-sm mb-4">
        <div className="container">
          <NavLink className="navbar-brand d-flex align-items-center gap-2" to="/crm">
            <i className="bi bi-briefcase-fill fs-5" />
            <span>CRM Workspace</span>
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
            <ul className="navbar-nav me-auto mb-2 mb-lg-0 gap-lg-1">
              <li className="nav-item">
                <NavLink className="nav-link d-flex align-items-center gap-1" to="/crm" end>
                  <i className="bi bi-speedometer2" />
                  <span>Overview</span>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link d-flex align-items-center gap-1" to="/crm/contacts">
                  <i className="bi bi-people" />
                  <span>Contacts</span>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link d-flex align-items-center gap-1" to="/crm/leads">
                  <i className="bi bi-kanban" />
                  <span>Deals</span>
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className="nav-link d-flex align-items-center gap-1" to="/crm/tasks">
                  <i className="bi bi-check2-square" />
                  <span>Tasks</span>
                </NavLink>
              </li>

              <li className="nav-item dropdown">
                <button
                  type="button"
                  className={`nav-link dropdown-toggle btn btn-link text-decoration-none d-flex align-items-center gap-1 ${
                    isResourcesActive ? 'active' : ''
                  }`}
                  aria-expanded={openMenu === 'resources'}
                  onClick={() => toggleMenu('resources')}
                >
                  <i className="bi bi-journals" />
                  <span>Resources</span>
                </button>
                <ul
                  className={`dropdown-menu nav-dropdown-menu shadow border-0 ${
                    openMenu === 'resources' ? 'show' : ''
                  }`}
                >
                  <li>
                    <NavLink
                      className="dropdown-item"
                      to="/blogs"
                      onClick={() => setOpenMenu(null)}
                    >
                      <i className="bi bi-newspaper me-2 text-primary" />
                      Blog Feed
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      className="dropdown-item"
                      to="/wishlist"
                      onClick={() => setOpenMenu(null)}
                    >
                      <i className="bi bi-heart me-2 text-danger" />
                      Saved Wishlist
                    </NavLink>
                  </li>
                  <li>
                    <NavLink
                      className="dropdown-item"
                      to="/manage-blogs"
                      onClick={() => setOpenMenu(null)}
                    >
                      <i className="bi bi-pencil-square me-2 text-success" />
                      Manage Blogs
                    </NavLink>
                  </li>
                </ul>
              </li>
            </ul>

            <div className="dropdown position-relative">
              <button
                type="button"
                className="btn btn-sm user-menu-btn d-flex align-items-center gap-2 text-white"
                aria-expanded={openMenu === 'user'}
                onClick={() => toggleMenu('user')}
              >
                {user?.img ? (
                  <img
                    src={getImageUrl(user.img)}
                    alt={user.firstname || 'User'}
                    className="nav-avatar"
                  />
                ) : (
                  <span className="nav-avatar-fallback">
                    {(user?.firstname?.[0] || user?.email?.[0] || 'U').toUpperCase()}
                  </span>
                )}
                <span className="small fw-semibold d-none d-sm-inline">
                  {user?.firstname || user?.email || 'Account'}
                </span>
                <i className="bi bi-chevron-down small" />
              </button>

              <ul
                className={`dropdown-menu nav-dropdown-menu nav-dropdown-end shadow border-0 ${
                  openMenu === 'user' ? 'show' : ''
                }`}
              >
                {user && (
                  <li className="px-3 py-2 border-bottom">
                    <div className="fw-semibold small">
                      {user.firstname} {user.lastname}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                      {user.email}
                    </div>
                  </li>
                )}
                <li>
                  <NavLink
                    className="dropdown-item"
                    to="/profile"
                    onClick={() => setOpenMenu(null)}
                  >
                    <i className="bi bi-person me-2" />
                    My Profile
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    className="dropdown-item"
                    to="/change-password"
                    onClick={() => setOpenMenu(null)}
                  >
                    <i className="bi bi-shield-lock me-2" />
                    Change Password
                  </NavLink>
                </li>
                <li>
                  <NavLink
                    className="dropdown-item"
                    to="/inquiry"
                    onClick={() => setOpenMenu(null)}
                  >
                    <i className="bi bi-box-arrow-up-right me-2" />
                    Public Inquiry Form
                  </NavLink>
                </li>
                {isAdmin && (
                  <>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <NavLink
                        className="dropdown-item fw-semibold text-success"
                        to="/admin"
                        onClick={() => setOpenMenu(null)}
                      >
                        <i className="bi bi-sliders me-2" />
                        Admin Panel
                      </NavLink>
                    </li>
                  </>
                )}
                <li>
                  <hr className="dropdown-divider" />
                </li>
                <li>
                  <button
                    type="button"
                    className="dropdown-item text-danger"
                    onClick={() => {
                      setOpenMenu(null);
                      setShowLogoutModal(true);
                    }}
                  >
                    <i className="bi bi-box-arrow-right me-2" />
                    Log Out
                  </button>
                </li>
              </ul>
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
