import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { usuario, isAdmin, logout, authDesactivado, sesionActiva } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="brand">
        Prono<span>Stats</span>
      </div>
      <nav>
        <NavLink to="/home">Inicio</NavLink>
        <NavLink to="/matches">Partidos</NavLink>
        <NavLink to="/compare">Comparar</NavLink>
        <NavLink to="/cupon">Cupon</NavLink>
        <NavLink to="/consulta-boleto">Consulta</NavLink>
        <NavLink to="/cartera">Cartera</NavLink>
        <NavLink to="/dashboard">Rendimiento</NavLink>
        <NavLink to="/favorites">Favoritos</NavLink>
        <NavLink to="/history">Historial</NavLink>
        <NavLink to="/datos-mock">Datos mock</NavLink>
        {isAdmin && <NavLink to="/admin">Administracion</NavLink>}
      </nav>
      <div className="user-box">
        {usuario && (
          <>
            <span>
              {usuario.nombre}
              {authDesactivado ? " (invitado)" : ""}
              {isAdmin ? " (admin)" : ""}
            </span>
            {sesionActiva && (
              <button className="secondary small" onClick={handleLogout}>
                Salir
              </button>
            )}
          </>
        )}
      </div>
    </header>
  );
}
