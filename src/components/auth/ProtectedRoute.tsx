import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types/gigst';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole;
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, account, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-[#A5A8B0]">
          <span className="h-4 w-4 rounded-full border-2 border-[#F04452] border-t-transparent animate-spin" />
          <span>Checking your GigST session…</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (requiredRole && account && account.role !== requiredRole) {
    const targetHome = account.role === 'student' ? '/student/home' : '/provider/home';
    return <Navigate to={targetHome} replace />;
  }

  return <>{children}</>;
}
