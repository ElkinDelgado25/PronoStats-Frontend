import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const { usuario, isAdmin, loading } = useAuth();

  if (loading) {
    return <div className="center-note">Cargando...</div>;
  }
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/matches" replace />;
  }
  return <>{children}</>;
}
