import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../frontend/context/AuthContext';
import { ToastProvider } from '../frontend/context/ToastContext';
import { ErrorBoundary } from '../frontend/components/ErrorBoundary';
import { LandingPage } from '../frontend/pages/LandingPage';
import { EventsPage } from '../frontend/pages/EventsPage';
import { EventDetailsPage } from '../frontend/pages/EventDetailsPage';
import { AuthPage } from '../frontend/pages/AuthPages';
import {
  UserBookingsPage,
  UserDashboardPage,
  UserPaymentsPage,
  UserProfilePage,
  UserTicketDetailPage,
  UserTicketsPage,
} from '../frontend/pages/UserPages';
import {
  StaffDashboardPage,
  StaffHistoryPage,
  StaffScannerPage,
} from '../frontend/pages/StaffPages';
import {
  AdminEventFormPage,
  AdminEventsListPage,
} from '../frontend/pages/AdminEventPages';
import {
  AdminAnalyticsPage,
  AdminBlockchainPage,
  AdminBookingsPage,
  AdminDashboardPage,
  AdminScannerPage,
  AdminSettingsPage,
  AdminTicketsPage,
  AdminUsersPage,
} from '../frontend/pages/AdminDashboardPages';
import type { UserRole } from '../shared/types';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { firebaseUser, authReady, effectiveRole } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#060914] flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(effectiveRole)) {
    const fallback =
      effectiveRole === 'admin'
        ? '/admin/dashboard'
        : effectiveRole === 'staff'
          ? '/staff/dashboard'
          : '/user/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/events/:eventId" element={<EventDetailsPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />

      {/* Customer Routes */}
      <Route
        path="/user/dashboard"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/bookings"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserBookingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/tickets"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserTicketsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/tickets/:ticketId"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserTicketDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/payments"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserPaymentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/profile"
        element={
          <ProtectedRoute allowedRoles={['customer', 'admin', 'staff']}>
            <UserProfilePage />
          </ProtectedRoute>
        }
      />

      {/* Staff Routes */}
      <Route
        path="/staff/dashboard"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <StaffDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/scanner"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <StaffScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/history"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <StaffHistoryPage />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminEventsListPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/create"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminEventFormPage mode="create" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events/:eventId"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminEventFormPage mode="edit" />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminBookingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/tickets"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminTicketsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/scanner"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminAnalyticsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/blockchain"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminBlockchainPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSettingsPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
