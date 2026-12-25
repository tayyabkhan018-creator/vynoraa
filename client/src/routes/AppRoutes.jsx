import { Routes, Route, Navigate, Link } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import AccountSecurityPage from '../pages/auth/AccountSecurityPage';
import BusinessDashboard from '../pages/business/BusinessDashboard';
import BusinessProfilePage from '../pages/business/BusinessProfilePage';
import DiscoverInfluencersPage from '../pages/business/DiscoverInfluencersPage';
import ManageCampaignsPage from '../pages/business/ManageCampaignsPage';
import CreateCampaignPage from '../pages/business/CreateCampaignPage';
import ReviewApplicantsPage from '../pages/business/ReviewApplicantsPage';
import BusinessCollaborationsPage from '../pages/business/BusinessCollaborationsPage';
import SubscriptionBillingPage from '../pages/business/SubscriptionBillingPage';
import InfluencerDashboard from '../pages/influencer/InfluencerDashboard';
import InfluencerProfilePage from '../pages/influencer/InfluencerProfilePage';
import MyApplicationsPage from '../pages/influencer/MyApplicationsPage';
import InfluencerCollaborationsPage from '../pages/influencer/InfluencerCollaborationsPage';
import InfluencerEarningsPage from '../pages/influencer/InfluencerEarningsPage';
import CollaborationDetailPage from '../pages/collaborations/CollaborationDetailPage';
import MessagesPage from '../pages/messages/MessagesPage';
import AdminDashboard from '../pages/admin/AdminDashboard';
import LandingPage from '../pages/public/LandingPage';
import BrowseCampaignsPage from '../pages/public/BrowseCampaignsPage';
import CampaignDetailPage from '../pages/public/CampaignDetailPage';
import AppHealth from '../App';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Landing, Catalog & Diagnostic Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/campaigns" element={<BrowseCampaignsPage />} />
      <Route path="/campaigns/:id" element={<CampaignDetailPage />} />
      <Route path="/health" element={<AppHealth />} />

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route
        path="/account/security"
        element={
          <ProtectedRoute allowedRoles={['business', 'influencer', 'admin']}>
            <AccountSecurityPage />
          </ProtectedRoute>
        }
      />

      {/* Business Portal & Campaign Management */}
      <Route
        path="/business/dashboard"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <BusinessDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/campaigns"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <ManageCampaignsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/campaigns/new"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <CreateCampaignPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/campaigns/:id/applications"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <ReviewApplicantsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/collaborations"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <BusinessCollaborationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/profile"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <BusinessProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/discover"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <DiscoverInfluencersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/business/billing"
        element={
          <ProtectedRoute allowedRoles={['business']}>
            <SubscriptionBillingPage />
          </ProtectedRoute>
        }
      />

      {/* Influencer Portal */}
      <Route
        path="/influencer/dashboard"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <InfluencerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/influencer/applications"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <MyApplicationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/influencer/collaborations"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <InfluencerCollaborationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/influencer/earnings"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <InfluencerEarningsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/influencer/profile"
        element={
          <ProtectedRoute allowedRoles={['influencer']}>
            <InfluencerProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Shared Active Collaboration Detail Workspace */}
      <Route
        path="/collaborations/:id"
        element={
          <ProtectedRoute allowedRoles={['business', 'influencer', 'admin']}>
            <CollaborationDetailPage />
          </ProtectedRoute>
        }
      />

      {/* 1-on-1 Direct Messaging Hub */}
      <Route
        path="/messages"
        element={
          <ProtectedRoute allowedRoles={['business', 'influencer', 'admin']}>
            <MessagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages/:collaborationId"
        element={
          <ProtectedRoute allowedRoles={['business', 'influencer', 'admin']}>
            <MessagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages/support/:supportUserId"
        element={
          <ProtectedRoute allowedRoles={['business', 'influencer', 'admin']}>
            <MessagesPage />
          </ProtectedRoute>
        }
      />

      {/* Superadmin Command Center */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      {/* Unauthorized Access Denied Fallback */}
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
