import { Routes, Route, Navigate, Link } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import BusinessDashboard from '../pages/business/BusinessDashboard';
import InfluencerDashboard from '../pages/influencer/InfluencerDashboard';
import AdminDashboard from '../pages/admin/AdminDashboard';
import LandingPage from '../pages/public/LandingPage';
import AppHealth from '../App';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing Page */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/health" element={<AppHealth />} />

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Role-Specific Protected Dashboards */}
      <Route
        path="/business/dashboard"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <BusinessDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/influencer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <InfluencerDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Unauthorized fallback */}
      <Route
        path="/unauthorized"
        element={
          <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-surface-ground text-center">
            <h1 className="text-3xl font-extrabold text-rose-600">403 — Access Denied</h1>
            <p className="mt-2 text-ink-muted text-sm max-w-md">
              You do not have the required permissions to access this portal.
            </p>
            <Link
              to="/login"
              className="mt-6 px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-semibold hover:bg-brand-700 transition-colors"
            >
              Return to Login
            </Link>
          </div>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
