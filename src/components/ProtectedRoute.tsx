import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { UserRole } from '../types';
import { Link } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-ivory-100">
        <div className="flex flex-col items-center gap-3 text-navy-800">
          <Loader2 className="h-8 w-8 animate-spin text-gold-600" />
          <p className="text-xs font-semibold uppercase tracking-widest">Verifying access…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 pt-24 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-gold-300 shadow-luxury">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h2 className="font-serif text-3xl font-semibold text-navy-900">Restricted Atelier Access</h2>
        <p className="mt-3 text-sm leading-relaxed text-navy-600">
          Your current account role is <strong className="uppercase text-navy-900">{user.role}</strong>. This portal
          requires <strong className="uppercase text-navy-900">{allowedRoles.join(' or ')}</strong> permissions.
        </p>
        <div className="mt-7 flex gap-3">
          <Link to="/" className="btn-outline-navy">Return Home</Link>
          <Link to="/dashboard/customer" className="btn-gold">My Dashboard</Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
