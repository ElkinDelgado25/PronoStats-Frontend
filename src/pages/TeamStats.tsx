import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { GoalsChart, ResultDistributionChart } from "../components/StatsCharts";
import { catalogApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { EquipoStats } from "../types";

const pct = (value: number) => `${Math.round(value * 100)}%`;

export default function TeamStats() {
  const { id } = useParams();
  const equipoId = Number(id);
  const [stats, setStats] = useState<EquipoStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    catalogApi
      .teamStats(equipoId)
      .then(setStats)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, [equipoId]);

  if (loading) return <div className="container center-note">Cargando estadisticas...</div>;
  if (error) return <div className="container"><div className="alert error">{error}</div></div>;
  if (!stats) return null;

  return (
    <div className="container">
      <p>
        <Link to="/favorites">&larr; Volver a favoritos</Link>
      </p>

      <h1>{stats.nombre}</h1>
      <p className="muted">
        HU-12: estadisticas historicas del equipo para estudiar su desempeno.
      </p>

      <div className="grid cols-3">
        <div className="card stat-tile">
          <div className="value">{stats.partidos_jugados}</div>
          <div className="label">Partidos jugados</div>
        </div>
        <div className="card stat-tile">
          <div className="value success">{pct(stats.forma_reciente)}</div>
          <div className="label">Forma reciente</div>
        </div>
        <div className="card stat-tile">
          <div className="value">
            {stats.victorias}V · {stats.empates}E · {stats.derrotas}D
          </div>
          <div className="label">Balance</div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: "1rem" }}>
        <div className="card">
          <h2>Distribucion de resultados</h2>
          <ResultDistributionChart
            victorias={stats.victorias}
            empates={stats.empates}
            derrotas={stats.derrotas}
          />
        </div>
        <div className="card">
          <h2>Goles totales</h2>
          <GoalsChart golesFavor={stats.goles_favor} golesContra={stats.goles_contra} />
        </div>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <h2>Indicadores estadisticos</h2>
        <table style={{ marginTop: "1rem" }}>
          <tbody>
            <tr>
              <th>Victorias</th>
              <td>{stats.victorias}</td>
            </tr>
            <tr>
              <th>Empates</th>
              <td>{stats.empates}</td>
            </tr>
            <tr>
              <th>Derrotas</th>
              <td>{stats.derrotas}</td>
            </tr>
            <tr>
              <th>Goles a favor</th>
              <td>{stats.goles_favor}</td>
            </tr>
            <tr>
              <th>Goles en contra</th>
              <td>{stats.goles_contra}</td>
            </tr>
            <tr>
              <th>Promedio goles a favor</th>
              <td>{stats.promedio_goles_favor}</td>
            </tr>
            <tr>
              <th>Promedio goles en contra</th>
              <td>{stats.promedio_goles_contra}</td>
            </tr>
            <tr>
              <th>Forma reciente</th>
              <td>{pct(stats.forma_reciente)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="row" style={{ marginTop: "1rem" }}>
        <Link to="/compare" className="button-link">
          Comparar con otro equipo
        </Link>
        <Link to="/matches" className="button-link secondary">
          Ver partidos
        </Link>
      </div>
    </div>
  );
}
