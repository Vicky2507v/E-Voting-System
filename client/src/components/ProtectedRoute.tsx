import React from "react";
import { Navigate } from "react-router-dom";
import type { Role } from "../contexts/AuthContext";
import { useAuth } from "../contexts/AuthContext";

export function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: Role[] }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-6 text-sm text-slate-600">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

