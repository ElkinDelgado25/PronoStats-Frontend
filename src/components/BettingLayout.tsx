import { useEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useCupon } from "../context/CuponContext";
import CuponSidebar from "./CuponSidebar";

/** Contenedor de apuestas: contenido a ancho completo + cupon flotante abajo-derecha. */
export default function BettingLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { setPanelOpen } = useCupon();

  useEffect(() => {
    const state = location.state as { openCupon?: boolean } | null;
    if (state?.openCupon) {
      setPanelOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate, setPanelOpen]);

  return (
    <div className="betting-layout">
      <div className="betting-main">{children}</div>
      <CuponSidebar />
    </div>
  );
}
