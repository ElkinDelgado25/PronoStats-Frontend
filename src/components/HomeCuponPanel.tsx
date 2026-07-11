import { Link } from "react-router-dom";
import { useCupon } from "../context/CuponContext";

export default function HomeCuponPanel() {
  const { legs, panelOpen, setPanelOpen, removeLeg, clearLegs } = useCupon();

  if (!panelOpen || legs.length === 0) return null;

  return (
    <>
      <button
        type="button"
        className="home-cupon-backdrop"
        aria-label="Cerrar cupon"
        onClick={() => setPanelOpen(false)}
      />
      <aside className="home-cupon-panel" aria-label="Cupon de pronostico">
        <header className="home-cupon-header">
          <div>
            <strong>Cupon</strong>
            <span className="home-cupon-count">{legs.length}</span>
          </div>
          <button
            type="button"
            className="secondary small"
            onClick={() => setPanelOpen(false)}
            aria-label="Minimizar cupon"
          >
            ×
          </button>
        </header>

        <ul className="home-cupon-list">
          {legs.map((leg) => (
            <li key={leg.key} className="home-cupon-item">
              <div className="home-cupon-item-body">
                <span className="home-cupon-item-label">{leg.label}</span>
                {leg.probabilidad != null && (
                  <span className="home-cupon-item-prob">
                    {Math.round(leg.probabilidad * 100)}% prob.
                  </span>
                )}
              </div>
              <button
                type="button"
                className="danger small"
                onClick={() => removeLeg(leg.key)}
                aria-label="Quitar seleccion"
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>

        <footer className="home-cupon-footer">
          <Link to="/cupon" className="home-cupon-link-btn">
            Ver cupon completo
          </Link>
          <button type="button" className="secondary small" onClick={clearLegs}>
            Vaciar
          </button>
        </footer>
      </aside>
    </>
  );
}
