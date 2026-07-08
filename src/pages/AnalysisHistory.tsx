import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { extractError } from "../api/client";
import { analysisHistoryApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import type { HistorialAnalisis } from "../types";
import { etiquetaCategoria } from "../utils/predictions";

const pct = (value: number) => `${Math.round(value * 100)}%`;

function formatDate(value: string): string {
  return new Date(value).toLocaleString("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AnalysisHistory() {
  const { sesionActiva, authDesactivado } = useAuth();
  const [historial, setHistorial] = useState<HistorialAnalisis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sesionActiva) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    analysisHistoryApi
      .list()
      .then(setHistorial)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, [sesionActiva]);

  async function quitar(id: number) {
    await analysisHistoryApi.remove(id);
    setHistorial((prev) => prev.filter((item) => item.id !== id));
  }

  if (!sesionActiva) {
    return (
      <div className="container">
        <h1>Historial de analisis</h1>
        <div className="alert warn">
          {authDesactivado
            ? "Modo invitado activo. Desactivalo para registrar historial con una sesion real."
            : "Inicia sesion para consultar tu historial de analisis."}
        </div>
        {!authDesactivado && (
          <p>
            <Link to="/login">Ir a login</Link>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Historial de analisis</h1>
      <p className="muted">
        HU-14: revisa los pronosticos que consultaste recientemente.
      </p>

      {error && <div className="alert error">{error}</div>}
      {loading ? (
        <div className="center-note">Cargando historial...</div>
      ) : historial.length === 0 ? (
        <div className="center-note">
          Aun no tienes analisis guardados. Abre el detalle de un partido para registrarlo.
        </div>
      ) : (
        <div className="grid">
          {historial.map((item) => (
            <div key={item.id} className="card">
              <div className="row spread">
                <div>
                  <h2 style={{ marginBottom: "0.25rem" }}>
                    {item.partido
                      ? `${item.partido.local.nombre} vs ${item.partido.visitante.nombre}`
                      : `Partido ${item.partido_id}`}
                  </h2>
                  <p className="muted" style={{ margin: 0 }}>
                    {etiquetaCategoria[item.categoria] ?? item.categoria} ·{" "}
                    {formatDate(item.actualizado_en)}
                  </p>
                </div>
                <button className="danger small" onClick={() => quitar(item.id)}>
                  Quitar
                </button>
              </div>

              <div className="row" style={{ marginTop: "1rem" }}>
                <div className="stat-tile">
                  <div className="value">{item.pronostico}</div>
                  <div className="label">Pronostico</div>
                </div>
                <div className="stat-tile">
                  <div className="value success">{pct(item.confianza)}</div>
                  <div className="label">Confianza</div>
                </div>
                {item.partido && (
                  <Link to={`/matches/${item.partido_id}`} className="button-link">
                    Ver partido
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
