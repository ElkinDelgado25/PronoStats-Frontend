import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { statsApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { ModelPerformance } from "../types";

export default function Dashboard() {
  const [data, setData] = useState<ModelPerformance | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    statsApi
      .modelPerformance()
      .then(setData)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="container center-note">Cargando metricas...</div>;
  if (error) return <div className="container"><div className="alert error">{error}</div></div>;
  if (!data) return null;

  const chartData = data.tendencia.map((t) => ({
    fecha: t.fecha,
    precision: Math.round(t.precision_acumulada * 100),
    aciertos: t.aciertos,
    fallos: t.fallos,
  }));

  return (
    <div className="container">
      <h1>Rendimiento del modelo</h1>
      <p className="muted">
        Aciertos vs fallos del motor de pronostico a lo largo del tiempo (fines analiticos).
      </p>

      <div className="grid cols-3">
        <div className="card stat-tile">
          <div className="value">{data.total_evaluadas}</div>
          <div className="label">Predicciones evaluadas</div>
        </div>
        <div className="card stat-tile">
          <div className="value success">{data.aciertos}</div>
          <div className="label">Aciertos</div>
        </div>
        <div className="card stat-tile">
          <div className="value danger">{data.fallos}</div>
          <div className="label">Fallos</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="row spread">
          <h2 style={{ margin: 0 }}>Precision global</h2>
          <span className="badge programado">modelo {data.modelo_version}</span>
        </div>
        <div className="stat-tile" style={{ margin: "1rem 0" }}>
          <div className="value">{Math.round(data.precision * 100)}%</div>
          <div className="label">de predicciones acertadas</div>
        </div>

        {chartData.length > 0 ? (
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#26324f" />
                <XAxis dataKey="fecha" stroke="#93a1c0" fontSize={12} />
                <YAxis stroke="#93a1c0" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    background: "#131c31",
                    border: "1px solid #26324f",
                    borderRadius: 8,
                    color: "#e6ecf7",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="precision"
                  name="Precision acumulada (%)"
                  stroke="#4f8cff"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="aciertos"
                  name="Aciertos"
                  stroke="#37d67a"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="fallos"
                  name="Fallos"
                  stroke="#ff5d6c"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="muted">
            Aun no hay predicciones evaluadas. Carga resultados de partidos desde el panel de
            administracion para poblar estas metricas.
          </p>
        )}
      </div>
    </div>
  );
}
