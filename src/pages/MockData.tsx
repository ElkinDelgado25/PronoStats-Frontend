import { Link } from "react-router-dom";
import PredictionCategoryView from "../components/PredictionCategoryView";
import LeagueFlag from "../components/LeagueFlag";
import { MOCK_LIGA, MOCK_PARTIDO, MOCK_PREDICCIONES, MOCK_PREDICCION_1X2 } from "../data/mockPredictions";
import {
  camposCategoria,
  descripcionCategoria,
  etiquetaCategoria,
  ordenCategorias,
  prediccion1x2DesdeCategoria,
} from "../utils/predictions";

export default function MockData() {
  return (
    <div className="container">
      <p>
        <Link to="/home">&larr; Volver al inicio</Link>
      </p>

      <div className="mock-banner">
        <span className="badge mock">Datos mock</span>
        <div>
          <strong>Vista previa de categorias de apuesta</strong>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Datos de ejemplo para revisar campos y estructura. No provienen del backend en
            tiempo real.
          </p>
        </div>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h1 style={{ margin: 0 }}>Partido de ejemplo</h1>
        <p className="muted">
          <LeagueFlag pais={MOCK_LIGA.pais} escudoUrl={MOCK_LIGA.escudo_url} size={20} />{" "}
          {MOCK_LIGA.nombre} ({MOCK_LIGA.pais}) — {MOCK_PARTIDO.local.nombre} vs{" "}
          {MOCK_PARTIDO.visitante.nombre} — {new Date(MOCK_PARTIDO.fecha).toLocaleString("es")}
        </p>
      </div>

      <div className="grid" style={{ marginTop: "1rem", gap: "1rem" }}>
        {ordenCategorias.map((catKey) => {
          const pred = MOCK_PREDICCIONES.find((p) => p.categoria === catKey)!;
          const pred1x2 =
            catKey === "match_result"
              ? MOCK_PREDICCION_1X2
              : prediccion1x2DesdeCategoria(MOCK_PARTIDO.id, pred);

          return (
            <div key={catKey} className="card mock-category-card">
              <div className="row spread" style={{ alignItems: "flex-start" }}>
                <div>
                  <h2 style={{ margin: 0 }}>{etiquetaCategoria[catKey]}</h2>
                  <p className="muted" style={{ marginTop: "0.35rem" }}>
                    {descripcionCategoria[catKey]}
                  </p>
                </div>
                <span className="badge mock">Mock</span>
              </div>

              <details className="mock-fields" open>
                <summary>Campos de la categoria</summary>
                <ul>
                  {camposCategoria[catKey].map((campo) => (
                    <li key={campo}>
                      <code>{campo}</code>
                    </li>
                  ))}
                </ul>
              </details>

              <p className="muted" style={{ marginBottom: "0.5rem" }}>
                Modelo: {pred.modelo_version}
              </p>

              <PredictionCategoryView
                cat={pred}
                partido={MOCK_PARTIDO}
                prediccion1x2={pred1x2}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
