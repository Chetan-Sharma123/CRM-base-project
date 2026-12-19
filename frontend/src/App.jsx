import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import LoadingSpinner from './components/LoadingSpinner';
import TopProgressBar from './components/TopProgressBar';
import { AdminRoute, GuestRoute, ProtectedRoute } from './components/RouteGuards';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const ResendVerification = lazy(() => import('./pages/auth/ResendVerification'));
const VerifyAccount = lazy(() => import('./pages/auth/VerifyAccount'));

const CrmDashboard = lazy(() => import('./pages/crm/CrmDashboard'));
const Contacts = lazy(() => import('./pages/crm/Contacts'));
const ContactDetail = lazy(() => import('./pages/crm/ContactDetail'));
const LeadsPipeline = lazy(() => import('./pages/crm/LeadsPipeline'));
const Tasks = lazy(() => import('./pages/crm/Tasks'));

const BlogFeed = lazy(() => import('./pages/user/BlogFeed'));
const BlogDetail = lazy(() => import('./pages/user/BlogDetail'));
const Wishlist = lazy(() => import('./pages/user/Wishlist'));
const ManageBlogs = lazy(() => import('./pages/user/ManageBlogs'));
const BlogForm = lazy(() => import('./pages/user/BlogForm'));
const Profile = lazy(() => import('./pages/user/Profile'));
const UpdateProfile = lazy(() => import('./pages/user/UpdateProfile'));
const ChangePassword = lazy(() => import('./pages/user/ChangePassword'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const PublicInquiry = lazy(() => import('./pages/public/PublicInquiry'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <ErrorBoundary>
      <TopProgressBar />
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingSpinner label="Loading page..." />}>
              <Routes>
                <Route element={<GuestRoute />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password/:token" element={<ResetPassword />} />
                  <Route path="/resend-verification" element={<ResendVerification />} />
                </Route>

                <Route path="/verify-account/:token" element={<VerifyAccount />} />
                <Route path="/inquiry" element={<PublicInquiry />} />

                <Route element={<ProtectedRoute />}>
                  <Route path="/crm" element={<CrmDashboard />} />
                  <Route path="/crm/contacts" element={<Contacts />} />
                  <Route path="/crm/contacts/:id" element={<ContactDetail />} />
                  <Route path="/crm/leads" element={<LeadsPipeline />} />
                  <Route path="/crm/tasks" element={<Tasks />} />
                  <Route path="/blogs" element={<BlogFeed />} />
                  <Route path="/blogs/:id" element={<BlogDetail />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/manage-blogs" element={<ManageBlogs />} />
                  <Route path="/manage-blogs/new" element={<BlogForm />} />
                  <Route path="/manage-blogs/edit/:id" element={<BlogForm />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/profile/edit" element={<UpdateProfile />} />
                  <Route path="/change-password" element={<ChangePassword />} />
                </Route>

                <Route element={<AdminRoute />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/users" element={<UserManagement />} />
                </Route>

                <Route path="/" element={<Navigate to="/crm" replace />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
