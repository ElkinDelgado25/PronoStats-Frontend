import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import MobileNavDrawer from "./MobileNavDrawer";
import NavbarLatamTicker from "./NavbarLatamTicker";

function DesktopNavLinks({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin, authDesactivado } = useAuth();

  return (
    <>
      <div className="nav-group">
        <NavLink to="/home" onClick={onNavigate}>
          <Icon name="chart" size={17} /> Inicio
        </NavLink>
        <NavLink to="/matches" onClick={onNavigate}>
          <Icon name="ticket" size={17} /> Eventos
        </NavLink>
        <NavLink to="/compare" onClick={onNavigate}>
          <Icon name="chart" size={17} /> Analisis
        </NavLink>
      </div>
      <div className="nav-group">
        <NavLink to="/cupon" onClick={onNavigate}>
          <Icon name="receipt" size={17} /> Cupon
        </NavLink>
        <NavLink to="/favorites" onClick={onNavigate}>
          <Icon name="star" size={17} /> Favoritos
        </NavLink>
        <NavLink to="/history" onClick={onNavigate}>
          <Icon name="history" size={17} /> Historial
        </NavLink>
      </div>
      {(isAdmin || authDesactivado) && (
        <div className="nav-group nav-group-utility">
          {isAdmin && (
            <NavLink to="/admin" onClick={onNavigate}>
              <Icon name="shield" size={17} /> Admin
            </NavLink>
          )}
          {authDesactivado && (
            <NavLink to="/datos-mock" onClick={onNavigate}>
              Datos demo
            </NavLink>
          )}
        </div>
      )}
    </>
  );
}

export default function Navbar() {
  const { usuario, logout, sesionActiva } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("mobile-menu-open", menuOpen);
    return () => document.body.classList.remove("mobile-menu-open");
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleLogout() {
    closeMenu();
    logout();
    navigate("/login");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className={`navbar-shell${menuOpen ? " menu-open" : ""}`}>
      <div className="navbar-top">
        <NavLink className="brand" to="/home" aria-label="PronoStats, ir a inicio" onClick={closeMenu}>
          PRONO<span>STATS</span>
        </NavLink>

        <nav className="nav-drawer nav-drawer-desktop" aria-label="Navegacion principal">
          <div className="nav-drawer-inner">
            <DesktopNavLinks onNavigate={closeMenu} />
          </div>
        </nav>

        <div className="user-box user-box-header">
          {sesionActiva && usuario ? (
            <>
              <NavLink to="/cartera" className="wallet-link" onClick={closeMenu}>
                <Icon name="wallet" size={18} />
                <span className="wallet-link-text">Cartera</span>
              </NavLink>
              <span className="user-name">
                <Icon name="user" size={18} />
                {usuario.nombre}
              </span>
              {sesionActiva && (
                <button className="nav-logout" type="button" onClick={handleLogout}>
                  Salir
                </button>
              )}
            </>
          ) : (
            <>
              <NavLink to="/cartera" className="wallet-link" onClick={closeMenu}>
                <Icon name="wallet" size={18} />
                <span className="wallet-link-text">Saldo: $0.00</span>
              </NavLink>
              <NavLink to="/login" className="nav-logout" onClick={closeMenu}>Iniciar sesion</NavLink>
              <NavLink to="/register" className="nav-logout" onClick={closeMenu}>Registrarse</NavLink>
            </>
          )}
        </div>

        <button
          className="nav-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Cerrar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? "x" : "menu"} />
        </button>
      </div>

      {menuOpen &&
        createPortal(
          <>
            <button
              type="button"
              className="nav-drawer-backdrop"
              aria-label="Cerrar menu"
              onClick={closeMenu}
            />
            <MobileNavDrawer onClose={closeMenu} onLogout={handleLogout} />
          </>,
          document.body,
        )}

      <NavbarLatamTicker />
    </header>
  );
}
