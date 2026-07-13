import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import type { IconName } from "./Icon";

interface MobileNavItemProps {
  to: string;
  icon: IconName;
  label: string;
  onNavigate: () => void;
  featured?: boolean;
}

function MobileNavItem({ to, icon, label, onNavigate, featured }: MobileNavItemProps) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      className={({ isActive }) =>
        `mobile-nav-item${featured ? " mobile-nav-item-featured" : ""}${isActive ? " active" : ""}`
      }
      end={to === "/home"}
    >
      <Icon name={icon} size={22} className="mobile-nav-item-icon" />
      <span>{label}</span>
    </NavLink>
  );
}

interface Props {
  onClose: () => void;
  onLogout: () => void;
}

export default function MobileNavDrawer({ onClose, onLogout }: Props) {
  const { isAdmin, authDesactivado, sesionActiva, usuario } = useAuth();

  return (
    <nav id="mobile-navigation" className="mobile-nav-drawer" aria-label="Menu movil">
      <div className="mobile-nav-drawer-header">
        {!sesionActiva ? (
          <div className="mobile-nav-auth">
            <NavLink to="/login" className="mobile-nav-auth-login" onClick={onClose}>
              Iniciar sesion
            </NavLink>
            <NavLink to="/register" className="mobile-nav-auth-register" onClick={onClose}>
              Registrate
            </NavLink>
          </div>
        ) : (
          <div className="mobile-nav-user">
            <Icon name="user" size={20} />
            <span>Hola, {usuario?.nombre}</span>
          </div>
        )}
        <button type="button" className="mobile-nav-close" onClick={onClose} aria-label="Cerrar menu">
          <Icon name="x" size={22} />
        </button>
      </div>

      <div className="mobile-nav-divider" aria-hidden />

      <div className="mobile-nav-scroll">
        <p className="mobile-nav-section-label">Apuestas</p>
        <MobileNavItem to="/home" icon="chart" label="Inicio" onNavigate={onClose} featured />
        <MobileNavItem to="/matches" icon="ticket" label="Eventos" onNavigate={onClose} />
        <MobileNavItem to="/compare" icon="chart" label="Analisis" onNavigate={onClose} />

        <p className="mobile-nav-section-label">Mi actividad</p>
        <MobileNavItem to="/cupon" icon="receipt" label="Cupon" onNavigate={onClose} />
        <MobileNavItem to="/favorites" icon="star" label="Favoritos" onNavigate={onClose} />
        <MobileNavItem to="/history" icon="history" label="Historial" onNavigate={onClose} />

        <p className="mobile-nav-section-label">Cuenta</p>
        <MobileNavItem to="/cartera" icon="wallet" label="Cartera" onNavigate={onClose} />
        <MobileNavItem to="/consulta-boleto" icon="ticket" label="Consultar boleto" onNavigate={onClose} />

        {(isAdmin || authDesactivado) && (
          <>
            <p className="mobile-nav-section-label">Herramientas</p>
            {isAdmin && (
              <MobileNavItem to="/admin" icon="shield" label="Administracion" onNavigate={onClose} />
            )}
            {authDesactivado && (
              <MobileNavItem to="/datos-mock" icon="chart" label="Datos demo" onNavigate={onClose} />
            )}
          </>
        )}

        {sesionActiva && (
          <button type="button" className="mobile-nav-logout" onClick={onLogout}>
            Cerrar sesion
          </button>
        )}
      </div>
    </nav>
  );
}
