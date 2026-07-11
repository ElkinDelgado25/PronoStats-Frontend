import type { ReactNode } from "react";
import CuponSidebar from "./CuponSidebar";

/** Contenedor de apuestas: contenido a ancho completo + cupon flotante abajo-derecha. */
export default function BettingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="betting-layout">
      <div className="betting-main">{children}</div>
      <CuponSidebar />
    </div>
  );
}
