import { Link } from "react-router-dom";

/** Barra fija inferior en movil: Iniciar sesion / Registrarse (estilo Ecuabet). */
export default function MobileAuthBar() {
  return (
    <div className="mobile-auth-bar" role="region" aria-label="Acceso a cuenta">
      <Link to="/login" className="mobile-auth-bar-login">
        Iniciar sesion
      </Link>
      <Link to="/register" className="mobile-auth-bar-register">
        Registrate
      </Link>
    </div>
  );
}
