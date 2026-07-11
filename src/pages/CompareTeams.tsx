import { useEffect, useMemo, useState } from "react";
import { TeamComparisonChart } from "../components/StatsCharts";
import { catalogApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { Equipo, EquipoComparacion, EquipoStats, Liga } from "../types";

const pct = (value: number) => `${Math.round(value * 100)}%`;

function metricRow(label: string, a: string | number, b: string | number) {
  return (
    <tr>
      <th>{label}</th>
      <td>{a}</td>
      <td>{b}</td>
    </tr>
  );
}

function statScore(stats: EquipoStats): string {
  return `${stats.victorias}V - ${stats.empates}E - ${stats.derrotas}D`;
}

export default function CompareTeams() {
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [ligaId, setLigaId] = useState("");
  const [equipoAId, setEquipoAId] = useState("");
  const [equipoBId, setEquipoBId] = useState("");
  const [comparacion, setComparacion] = useState<EquipoComparacion | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    catalogApi.leagues().then(setLigas).catch(() => undefined);
  }, []);

  useEffect(() => {
    catalogApi
      .teams(ligaId ? Number(ligaId) : undefined)
      .then((items) => {
        setEquipos(items);
        setEquipoAId((prev) => (items.some((e) => String(e.id) === prev) ? prev : ""));
        setEquipoBId((prev) => (items.some((e) => String(e.id) === prev) ? prev : ""));
      })
      .catch((err) => setError(extractError(err)));
  }, [ligaId]);

  const puedeComparar = useMemo(
    () => equipoAId !== "" && equipoBId !== "" && equipoAId !== equipoBId,
    [equipoAId, equipoBId],
  );

  async function comparar() {
    if (!puedeComparar) {
      setError("Selecciona dos equipos diferentes.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await catalogApi.compareTeams(Number(equipoAId), Number(equipoBId));
      setComparacion(data);
    } catch (err) {
      setError(extractError(err, "No se pudo comparar los equipos"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <h1>Comparar equipos</h1>
      <p className="muted">
        HU-11: compara forma, ataque, defensa e historial directo entre dos equipos.
      </p>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="row">
          <label style={{ flex: 1 }}>
            Liga
            <select value={ligaId} onChange={(e) => setLigaId(e.target.value)}>
              <option value="">Todas</option>
              {ligas.map((liga) => (
                <option key={liga.id} value={liga.id}>
                  {liga.nombre}
                </option>
              ))}
            </select>
          </label>
          <label style={{ flex: 1 }}>
            Equipo A
            <select value={equipoAId} onChange={(e) => setEquipoAId(e.target.value)}>
              <option value="">Selecciona</option>
              {equipos.map((equipo) => (
                <option key={equipo.id} value={equipo.id}>
                  {equipo.nombre}
                </option>
              ))}
            </select>
          </label>
          <label style={{ flex: 1 }}>
            Equipo B
            <select value={equipoBId} onChange={(e) => setEquipoBId(e.target.value)}>
              <option value="">Selecciona</option>
              {equipos.map((equipo) => (
                <option key={equipo.id} value={equipo.id}>
                  {equipo.nombre}
                </option>
              ))}
            </select>
          </label>
          <button type="button" disabled={loading || !puedeComparar} onClick={comparar}>
            {loading ? "Comparando..." : "Comparar"}
          </button>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {comparacion ? (
        <>
          <div className="grid cols-3">
            <div className="card stat-tile">
              <div className="value">{comparacion.resumen.ventaja_general}</div>
              <div className="label">Ventaja general</div>
            </div>
            <div className="card stat-tile">
              <div className="value success">{comparacion.resumen.mejor_ataque}</div>
              <div className="label">Mejor ataque</div>
            </div>
            <div className="card stat-tile">
              <div className="value">{comparacion.resumen.mejor_defensa}</div>
              <div className="label">Mejor defensa</div>
            </div>
          </div>

          <div className="card" style={{ marginTop: "1rem" }}>
            <h2>Comparacion visual (HU-10)</h2>
            <TeamComparisonChart equipoA={comparacion.equipo_a} equipoB={comparacion.equipo_b} />
          </div>

          <div className="card" style={{ marginTop: "1rem" }}>
            <h2>Indicadores historicos</h2>
            <table style={{ marginTop: "1rem" }}>
              <thead>
                <tr>
                  <th>Indicador</th>
                  <th>{comparacion.equipo_a.nombre}</th>
                  <th>{comparacion.equipo_b.nombre}</th>
                </tr>
              </thead>
              <tbody>
                {metricRow("Partidos jugados", comparacion.equipo_a.partidos_jugados, comparacion.equipo_b.partidos_jugados)}
                {metricRow("Balance", statScore(comparacion.equipo_a), statScore(comparacion.equipo_b))}
                {metricRow("Forma reciente", pct(comparacion.equipo_a.forma_reciente), pct(comparacion.equipo_b.forma_reciente))}
                {metricRow("Promedio goles a favor", comparacion.equipo_a.promedio_goles_favor, comparacion.equipo_b.promedio_goles_favor)}
                {metricRow("Promedio goles en contra", comparacion.equipo_a.promedio_goles_contra, comparacion.equipo_b.promedio_goles_contra)}
              </tbody>
            </table>
          </div>

          <div className="card" style={{ marginTop: "1rem" }}>
            <h2>Enfrentamientos directos</h2>
            <div className="row spread" style={{ marginTop: "1rem" }}>
              <div className="stat-tile">
                <div className="value">
                  {comparacion.enfrentamientos_directos.victorias_equipo_a}
                </div>
                <div className="label">Victorias {comparacion.equipo_a.nombre}</div>
              </div>
              <div className="stat-tile">
                <div className="value">{comparacion.enfrentamientos_directos.empates}</div>
                <div className="label">Empates</div>
              </div>
              <div className="stat-tile">
                <div className="value">
                  {comparacion.enfrentamientos_directos.victorias_equipo_b}
                </div>
                <div className="label">Victorias {comparacion.equipo_b.nombre}</div>
              </div>
            </div>

            {comparacion.enfrentamientos_directos.historial.length > 0 ? (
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
                  {comparacion.enfrentamientos_directos.historial.map((partido) => (
                    <tr key={partido.id}>
                      <td>{new Date(partido.fecha).toLocaleDateString("es")}</td>
                      <td>{partido.local.nombre}</td>
                      <td>
                        {partido.resultado
                          ? `${partido.resultado.goles_local} - ${partido.resultado.goles_visitante}`
                          : "-"}
                      </td>
                      <td>{partido.visitante.nombre}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">No hay enfrentamientos directos registrados.</p>
            )}
          </div>
        </>
      ) : (
        <div className="center-note">Selecciona dos equipos para ver la comparacion.</div>
      )}
    </div>
  );
}
