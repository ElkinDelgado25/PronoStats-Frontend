import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import BettingLayout from "../components/BettingLayout";
import AuthRequiredModal from "../components/AuthRequiredModal";
import MatchMarketsBoard from "../components/MatchMarketsBoard";
import { H2HChart } from "../components/StatsCharts";
import { mergeConMocks } from "../data/mockPredictions";
import { catalogApi, favoritesApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type {
  EnfrentamientoH2H,
  Favorito,
  Partido,
  PrediccionCategoria,
} from "../types";

function formatFecha(iso: string): string {
  return new Date(iso).toLocaleString("es", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MatchDetail() {
  const { sesionActiva } = useAuth();
  const { id } = useParams();
  const partidoId = Number(id);
  const [partido, setPartido] = useState<Partido | null>(null);
  const [predicciones, setPredicciones] = useState<PrediccionCategoria[]>([]);
  const [usaMock, setUsaMock] = useState(false);
  const [h2h, setH2h] = useState<EnfrentamientoH2H | null>(null);
  const [favoritos, setFavoritos] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      catalogApi.match(partidoId),
      catalogApi.predictions(partidoId).catch(() => ({ partido_id: partidoId, predicciones: [] })),
      catalogApi.h2h(partidoId).catch(() => null),
    ])
      .then(([m, preds, h]) => {
        setPartido(m);
        const merged = mergeConMocks(preds.predicciones);
        setPredicciones(merged.items);
        setUsaMock(merged.usaMock || preds.predicciones.length === 0);
        setH2h(h);
      })
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));

    if (sesionActiva) {
      favoritesApi
        .list()
        .then((favs: Favorito[]) => setFavoritos(favs.map((f) => f.equipo.id)))
        .catch(() => undefined);
    }
  }, [partidoId, sesionActiva]);

  async function toggleFavorito(equipoId: number) {
    if (!sesionActiva) {
      setAuthRequired(true);
      return;
    }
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

  if (loading) {
    return (
      <BettingLayout>
        <div className="center-note">Cargando partido...</div>
      </BettingLayout>
    );
  }

  if (error) {
    return (
      <BettingLayout>
        <div className="alert error">{error}</div>
      </BettingLayout>
    );
  }

  if (!partido) return null;

  return (
    <BettingLayout>
      {authRequired && <AuthRequiredModal onClose={() => setAuthRequired(false)} />}
      <div className="match-betting-page">
        <nav className="match-breadcrumb muted">
          <Link to="/home">Futbol</Link>
          <span aria-hidden> &rsaquo; </span>
          <span>{partido.local.nombre} vs {partido.visitante.nombre}</span>
        </nav>

        <header className="match-betting-header card">
          <div className="match-betting-teams">
            <div className="match-team-block">
              {partido.local.escudo_url && (
                <img src={partido.local.escudo_url} alt="" width={48} height={48} />
              )}
              <span>{partido.local.nombre}</span>
            </div>
            <div className="match-betting-meta">
              <span className={`badge ${partido.estado}`}>{partido.estado}</span>
              <time>{formatFecha(partido.fecha)}</time>
              {partido.resultado && (
                <strong className="match-score">
                  {partido.resultado.goles_local} - {partido.resultado.goles_visitante}
                </strong>
              )}
            </div>
            <div className="match-team-block">
              {partido.visitante.escudo_url && (
                <img src={partido.visitante.escudo_url} alt="" width={48} height={48} />
              )}
              <span>{partido.visitante.nombre}</span>
            </div>
          </div>
          <div className="match-betting-actions row">
            <button
              type="button"
              className={favoritos.includes(partido.local.id) ? "small" : "secondary small"}
              onClick={() => toggleFavorito(partido.local.id)}
            >
              {favoritos.includes(partido.local.id) ? "★" : "☆"} Local
            </button>
            <button
              type="button"
              className={favoritos.includes(partido.visitante.id) ? "small" : "secondary small"}
              onClick={() => toggleFavorito(partido.visitante.id)}
            >
              {favoritos.includes(partido.visitante.id) ? "★" : "☆"} Visitante
            </button>
            <Link to={`/teams/${partido.local.id}`} className="secondary small button-link">
              Estadisticas
            </Link>
          </div>
        </header>

        {usaMock && (
          <div className="mock-banner compact">
            <span className="badge mock">Datos mock</span>
            <span className="muted">Algunos mercados usan datos de ejemplo.</span>
          </div>
        )}

        <section className="card match-markets-wrap">
          <h2 className="section-title" style={{ marginTop: 0 }}>
            Mercados disponibles
          </h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Elige donde pronosticar. Cada clic agrega la seleccion al cupon de la derecha.
          </p>
          <MatchMarketsBoard partido={partido} predicciones={predicciones} />
        </section>

        {h2h && h2h.total_partidos > 0 && (
          <section className="card" style={{ marginTop: "1rem" }}>
            <h2>Historial directo</h2>
            <H2HChart
              victoriasLocal={h2h.victorias_local}
              empates={h2h.empates}
              victoriasVisitante={h2h.victorias_visitante}
              nombreLocal={partido.local.nombre}
              nombreVisitante={partido.visitante.nombre}
            />
          </section>
        )}
      </div>
    </BettingLayout>
  );
}
