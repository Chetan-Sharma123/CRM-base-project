import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import LoadingSpinner from './LoadingSpinner';

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingSpinner label="Checking session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return <Outlet />;
}

export function AdminRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) return <LoadingSpinner label="Checking permissions..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/blogs" replace />;

  return <Outlet />;
}

export function GuestRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();

  if (loading) return <LoadingSpinner label="Loading..." />;
  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin' : '/blogs'} replace />;
  }

  return <Outlet />;
}
