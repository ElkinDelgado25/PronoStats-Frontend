import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";

export default function Navbar() {
  const { usuario, isAdmin, logout, authDesactivado, sesionActiva } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="navbar">
      <NavLink className="brand" to="/home" aria-label="PronoStats, ir a inicio">
        PRONO<span>STATS</span>
      </NavLink>

      <button
        className="nav-menu-toggle"
        type="button"
        aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <Icon name={menuOpen ? "x" : "menu"} />
      </button>

      <nav id="primary-navigation" className={menuOpen ? "open" : ""} aria-label="Navegación principal">
        <div className="nav-group">
          <span className="nav-group-label">Apuestas</span>
          <NavLink to="/home" onClick={closeMenu}>
            <Icon name="chart" size={17} /> Inicio
          </NavLink>
          <NavLink to="/matches" onClick={closeMenu}>
            <Icon name="ticket" size={17} /> Eventos
          </NavLink>
          <NavLink to="/compare" onClick={closeMenu}>
            <Icon name="chart" size={17} /> Análisis
          </NavLink>
        </div>
        <div className="nav-group">
          <span className="nav-group-label">Mi actividad</span>
          <NavLink to="/cupon" onClick={closeMenu}>
            <Icon name="receipt" size={17} /> Cupón
          </NavLink>
          <NavLink to="/favorites" onClick={closeMenu}>
            <Icon name="star" size={17} /> Favoritos
          </NavLink>
          <NavLink to="/history" onClick={closeMenu}>
            <Icon name="history" size={17} /> Historial
          </NavLink>
        </div>
        {(isAdmin || authDesactivado) && (
          <div className="nav-group nav-group-utility">
            <span className="nav-group-label">Herramientas</span>
            {isAdmin && (
              <NavLink to="/admin" onClick={closeMenu}>
                <Icon name="shield" size={17} /> Administración
              </NavLink>
            )}
            {authDesactivado && <NavLink to="/datos-mock" onClick={closeMenu}>Datos demo</NavLink>}
          </div>
        )}
      </nav>

      <div className="user-box">
        {usuario && (
          <>
            <NavLink to="/cartera" className="wallet-link" onClick={closeMenu}>
              <Icon name="wallet" size={18} />
              <span>Cartera</span>
            </NavLink>
            <span className="user-name">
              <Icon name="user" size={18} />
              {usuario.nombre}
            </span>
            {sesionActiva && (
              <button className="nav-logout" onClick={handleLogout}>
                Salir
              </button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
