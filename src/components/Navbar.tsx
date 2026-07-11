import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import NavbarLatamTicker from "./NavbarLatamTicker";

function NavLinks({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin, authDesactivado } = useAuth();

  return (
    <>
      <div className="nav-group">
        <span className="nav-group-label">Apuestas</span>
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
        <span className="nav-group-label">Mi actividad</span>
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
          <span className="nav-group-label">Herramientas</span>
          {isAdmin && (
            <NavLink to="/admin" onClick={onNavigate}>
              <Icon name="shield" size={17} /> Administracion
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
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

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

        <nav
          id="primary-navigation"
          className={`nav-drawer${menuOpen ? " open" : ""}`}
          aria-label="Navegacion principal"
        >
          <div className="nav-drawer-inner">
            <NavLinks onNavigate={closeMenu} />
            <div className="nav-drawer-user">
              {usuario && (
                <>
                  <NavLink to="/cartera" className="wallet-link" onClick={closeMenu}>
                    <Icon name="wallet" size={18} />
                    Cartera
                  </NavLink>
                  {sesionActiva && (
                    <button className="nav-logout" type="button" onClick={handleLogout}>
                      Cerrar sesion
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </nav>

        <div className="user-box user-box-header">
          {usuario && (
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
          )}
        </div>

        <button
          className="nav-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Cerrar menu" : "Abrir menu"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? "x" : "menu"} />
        </button>

        {menuOpen && (
          <button
            type="button"
            className="nav-drawer-backdrop"
            aria-label="Cerrar menu"
            onClick={closeMenu}
          />
        )}
      </div>

      <NavbarLatamTicker />
    </header>
  );
}
