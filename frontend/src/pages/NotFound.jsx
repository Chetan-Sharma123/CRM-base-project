import { Link } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';

export default function NotFound() {
  const { isAuthenticated, isAdmin } = useAuth();
  const homePath = !isAuthenticated ? '/login' : isAdmin ? '/admin' : '/blogs';

  return (
    <div className="auth-wrapper">
      <div className="auth-card text-center">
        <h1 className="display-4 fw-bold text-primary mb-2">404</h1>
        <h4 className="mb-2">Page Not Found</h4>
        <p className="text-muted small mb-4">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to={homePath} className="btn btn-primary w-100">
          Go Back Home
        </Link>
      </div>
    </div>
  );
}
