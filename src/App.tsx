import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { GigDetailModal } from './components/ui/GigDetailModal';
import { ToastRegion } from './components/ui/ToastRegion';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuthPage } from './pages/AuthPage';
import { LandingPage } from './pages/LandingPage';
import { NotFound } from './pages/NotFound';
import { ProviderActiveWork } from './pages/provider/ProviderActiveWork';
import { ProviderApplicants } from './pages/provider/ProviderApplicants';
import { ProviderCreateGig } from './pages/provider/ProviderCreateGig';
import { ProviderGigs } from './pages/provider/ProviderGigs';
import { ProviderHome } from './pages/provider/ProviderHome';
import { ProviderOnboarding } from './pages/provider/ProviderOnboarding';
import { ProviderProfilePage } from './pages/provider/ProviderProfile';
import { ProviderReviews } from './pages/provider/ProviderReviews';
import { ExploreGigs } from './pages/student/ExploreGigs';
import { GigDetails } from './pages/student/GigDetails';
import { QuickGigs } from './pages/student/QuickGigs';
import { StudentEarnings } from './pages/student/StudentEarnings';
import { StudentHome } from './pages/student/StudentHome';
import { StudentMentor } from './pages/student/StudentMentor';
import { StudentOnboarding } from './pages/student/StudentOnboarding';
import { StudentProfilePage } from './pages/student/StudentProfile';
import { StudentReminders } from './pages/student/StudentReminders';
import { StudentSquad } from './pages/student/StudentSquad';
import { StudentWork } from './pages/student/StudentWork';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <ThemeProvider>
          <AuthProvider>
            <AppProvider>
              <BrowserRouter>
                <ScrollToTop />
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<AuthPage defaultMode="login" />} />
                  <Route path="/register" element={<AuthPage defaultMode="register" />} />

                  <Route
                    path="/student/onboarding"
                    element={
                      <ProtectedRoute requiredRole="student">
                        <StudentOnboarding />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/provider/onboarding"
                    element={
                      <ProtectedRoute requiredRole="provider">
                        <ProviderOnboarding />
                      </ProtectedRoute>
                    }
                  />

                  {/* Protected Student routes */}
                  <Route
                    path="/student"
                    element={
                      <ProtectedRoute requiredRole="student">
                        <AppShell expectedRole="student" />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/student/home" replace />} />
                    <Route path="home" element={<StudentHome />} />
                    <Route path="gigs" element={<ExploreGigs />} />
                    <Route path="gigs/:id" element={<GigDetails />} />
                    <Route path="providers/:id" element={<ProviderProfilePage viewerRole="student" />} />
                    <Route path="quick-gigs" element={<QuickGigs />} />
                    <Route path="work" element={<StudentWork />} />
                    <Route path="squad" element={<StudentSquad />} />
                    <Route path="earnings" element={<StudentEarnings />} />
                    <Route path="mentor" element={<StudentMentor />} />
                    <Route path="reminders" element={<StudentReminders />} />
                    <Route path="profile" element={<StudentProfilePage />} />
                  </Route>

                  {/* Protected Provider routes */}
                  <Route
                    path="/provider"
                    element={
                      <ProtectedRoute requiredRole="provider">
                        <AppShell expectedRole="provider" />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Navigate to="/provider/home" replace />} />
                    <Route path="home" element={<ProviderHome />} />
                    <Route path="gigs" element={<ProviderGigs />} />
                    <Route path="create" element={<ProviderCreateGig />} />
                    <Route path="applicants" element={<ProviderApplicants />} />
                    <Route path="active-work" element={<ProviderActiveWork />} />
                    <Route path="reviews" element={<ProviderReviews />} />
                    <Route path="profile" element={<ProviderProfilePage viewerRole="provider" />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Routes>

                <GigDetailModal />
                <ToastRegion />
              </BrowserRouter>
            </AppProvider>
          </AuthProvider>
        </ThemeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

