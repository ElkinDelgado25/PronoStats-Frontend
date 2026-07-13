import { createPortal } from "react-dom";
import { Link } from "react-router-dom";

export default function AuthRequiredModal({ onClose }: { onClose?: () => void }) {
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-required-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "grid",
        placeItems: "center",
        padding: "1rem",
        background: "rgb(0 0 0 / 55%)",
      }}
    >
      <section className="card" style={{ width: "min(100%, 25rem)", textAlign: "center" }}>
        <h2 id="auth-required-title">Necesitas iniciar sesion</h2>
        <p className="muted">para utilizar esta funcion.</p>
        <div className="row" style={{ justifyContent: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <Link to="/login" className="button-link" onClick={onClose}>Iniciar sesion</Link>
          <Link to="/register" className="secondary button-link" onClick={onClose}>Registrarse</Link>
        </div>
        {onClose && <button type="button" className="secondary small" style={{ marginTop: "1rem" }} onClick={onClose}>Cerrar</button>}
      </section>
    </div>,
    document.body,
  );
}
