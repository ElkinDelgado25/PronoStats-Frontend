import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthRequiredModal from "./AuthRequiredModal";

export default function ProtectedRoute({
  children,
  adminOnly = false,
}: {
  children: ReactNode;
  adminOnly?: boolean;
}) {
  const { usuario, isAdmin, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <div className="center-note">Cargando...</div>;
  }
  if (!usuario) {
    return <AuthRequiredModal onClose={() => navigate("/home", { replace: true })} />;
  }
  if (adminOnly && !isAdmin) {
    return <div className="container"><div className="alert warn">No tienes permisos para esta seccion.</div></div>;
  }
  return <>{children}</>;
}
