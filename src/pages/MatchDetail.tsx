import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import ProbabilityBar from "../components/ProbabilityBar";
import { catalogApi, favoritesApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { EnfrentamientoH2H, Favorito, Partido, Prediccion } from "../types";

const etiquetaPronostico: Record<string, string> = {
  local: "Gana el local",
  empate: "Empate",
  visitante: "Gana el visitante",
};

export default function MatchDetail() {
  const { id } = useParams();
  const partidoId = Number(id);
  const [partido, setPartido] = useState<Partido | null>(null);
  const [prediccion, setPrediccion] = useState<Prediccion | null>(null);
  const [h2h, setH2h] = useState<EnfrentamientoH2H | null>(null);
  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      catalogApi.match(partidoId),
      catalogApi.prediction(partidoId),
      catalogApi.h2h(partidoId),
    ])
      .then(([m, p, h]) => {
        setPartido(m);
        setPrediccion(p);
        setH2h(h);
      })
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));

    favoritesApi
      .list()
      .then((favs: Favorito[]) => setFavoritos(favs.map((f) => f.equipo.id)))
      .catch(() => undefined);
  }, [partidoId]);

  async function toggleFavorito(equipoId: number) {
    try {
      if (favoritos.includes(equipoId)) {
        await favoritesApi.remove(equipoId);
        setFavoritos((prev) => prev.filter((x) => x !== equipoId));
      } else {
        await favoritesApi.add(equipoId);
        setFavoritos((prev) => [...prev, equipoId]);
      }
    } catch {
      /* ignore */
    }
  }

  if (loading) return <div className="container center-note">Cargando...</div>;
  if (error) return <div className="container"><div className="alert error">{error}</div></div>;
  if (!partido) return null;

  return (
    <div className="container">
      <p>
        <Link to="/matches">&larr; Volver a partidos</Link>
      </p>

      <div className="card">
        <div className="row spread">
          <h1 style={{ margin: 0 }}>
            {partido.local.nombre} vs {partido.visitante.nombre}
          </h1>
          <span className={`badge ${partido.estado}`}>{partido.estado}</span>
        </div>
        <p className="muted">{new Date(partido.fecha).toLocaleString("es")}</p>
        {partido.resultado && (
          <h2>
            Resultado: {partido.resultado.goles_local} - {partido.resultado.goles_visitante}
          </h2>
        )}
        <div className="row" style={{ marginTop: "0.5rem" }}>
          <button
            className={favoritos.includes(partido.local.id) ? "small" : "secondary small"}
            onClick={() => toggleFavorito(partido.local.id)}
          >
            {favoritos.includes(partido.local.id) ? "★" : "☆"} {partido.local.nombre}
          </button>
          <button
            className={favoritos.includes(partido.visitante.id) ? "small" : "secondary small"}
            onClick={() => toggleFavorito(partido.visitante.id)}
          >
            {favoritos.includes(partido.visitante.id) ? "★" : "☆"} {partido.visitante.nombre}
          </button>
        </div>
      </div>

      {prediccion && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h2>Pronostico</h2>
          <ProbabilityBar
            local={prediccion.prob_local}
            empate={prediccion.prob_empate}
            visitante={prediccion.prob_visitante}
            nombreLocal={partido.local.nombre}
            nombreVisitante={partido.visitante.nombre}
          />
          <div className="row spread" style={{ marginTop: "1rem" }}>
            <div className="stat-tile">
              <div className="value">{etiquetaPronostico[prediccion.pronostico]}</div>
              <div className="label">Resultado mas probable</div>
            </div>
            <div className="stat-tile">
              <div className="value success">{Math.round(prediccion.confianza * 100)}%</div>
              <div className="label">Nivel de confianza (HU-09)</div>
            </div>
            <div className="stat-tile">
              <div className="value" style={{ fontSize: "1.1rem" }}>{prediccion.modelo_version}</div>
              <div className="label">Version del modelo</div>
            </div>
          </div>

          <h3 className="section-title">Estadisticas utilizadas (HU-08)</h3>
          <table>
            <thead>
              <tr>
                <th>Equipo</th>
                <th>Forma reciente</th>
                <th>Prom. goles a favor</th>
                <th>Prom. goles en contra</th>
              </tr>
            </thead>
            <tbody>
              {prediccion.factores.map((f) => (
                <tr key={f.equipo}>
                  <td>{f.equipo}</td>
                  <td>{Math.round(f.forma_reciente * 100)}%</td>
                  <td>{f.promedio_goles_favor}</td>
                  <td>{f.promedio_goles_contra}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {h2h && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <h2>Historial de enfrentamientos (HU-06)</h2>
          {h2h.total_partidos === 0 ? (
            <p className="muted">No hay enfrentamientos previos registrados.</p>
          ) : (
            <>
              <div className="row spread">
                <div className="stat-tile">
                  <div className="value">{h2h.victorias_local}</div>
                  <div className="label">Victorias {partido.local.nombre}</div>
                </div>
                <div className="stat-tile">
                  <div className="value">{h2h.empates}</div>
                  <div className="label">Empates</div>
                </div>
                <div className="stat-tile">
                  <div className="value">{h2h.victorias_visitante}</div>
                  <div className="label">Victorias {partido.visitante.nombre}</div>
                </div>
              </div>
              <table style={{ marginTop: "1rem" }}>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Local</th>
                    <th>Marcador</th>
                    <th>Visitante</th>
                  </tr>
                </thead>
                <tbody>
                  {h2h.historial.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.fecha).toLocaleDateString("es")}</td>
                      <td>{p.local.nombre}</td>
                      <td>
                        {p.resultado
                          ? `${p.resultado.goles_local} - ${p.resultado.goles_visitante}`
                          : "-"}
                      </td>
                      <td>{p.visitante.nombre}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      )}
    </div>
  );
}
