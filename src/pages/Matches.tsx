import { useEffect, useState } from "react";
import MatchCard from "../components/MatchCard";
import { catalogApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { emojiBandera } from "../utils/leagueFlags";
import type { Liga, Partido } from "../types";

export default function Matches() {
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [ligaId, setLigaId] = useState<string>("");
  const [fecha, setFecha] = useState<string>("");
  const [estado, setEstado] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    catalogApi.leagues().then(setLigas).catch(() => undefined);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    catalogApi
      .matches({
        league_id: ligaId ? Number(ligaId) : undefined,
        fecha: fecha || undefined,
        estado: estado || undefined,
      })
      .then(setPartidos)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, [ligaId, fecha, estado]);

  return (
    <div className="container">
      <h1>Partidos</h1>
      <p className="muted">Catalogo de partidos con pronosticos basados en estadisticas.</p>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="row">
          <label style={{ flex: 1 }}>
            Liga
            <select value={ligaId} onChange={(e) => setLigaId(e.target.value)}>
              <option value="">Todas</option>
              {ligas.map((l) => (
                <option key={l.id} value={l.id}>
                  {emojiBandera(l.pais)} {l.nombre}
                </option>
              ))}
            </select>
          </label>
          <label style={{ flex: 1 }}>
            Fecha
            <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          </label>
          <label style={{ flex: 1 }}>
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos</option>
              <option value="programado">Programados</option>
              <option value="finalizado">Finalizados</option>
            </select>
          </label>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}
      {loading ? (
        <div className="center-note">Cargando partidos...</div>
      ) : partidos.length === 0 ? (
        <div className="center-note">No hay partidos para los filtros seleccionados.</div>
      ) : (
        <div className="grid cols-2">
          {partidos.map((p) => (
            <MatchCard key={p.id} partido={p} />
          ))}
        </div>
      )}
    </div>
  );
}
