import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import LeagueFlag from "../components/LeagueFlag";
import { catalogApi } from "../api/endpoints";
import type { Liga, Partido, Prediccion } from "../types";

function formatFecha(iso: string): string {
  return new Date(iso).toLocaleString("es", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const pct = (v: number) => `${Math.round(v * 100)}%`;

const etiquetaPick: Record<string, string> = {
  local: "Gana local",
  empate: "Empate",
  visitante: "Gana visitante",
};

export default function Home() {
  const navigate = useNavigate();
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [predicciones, setPredicciones] = useState<Record<number, Prediccion>>({});
  const [ligaSel, setLigaSel] = useState<number | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([catalogApi.leagues(), catalogApi.matches({ estado: "programado" })])
      .then(([ls, ms]) => {
        setLigas(ls);
        setPartidos(ms);
      })
      .catch(() =>
        setError("No se pudieron cargar los datos. Verifica que el backend este en ejecucion.")
      )
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (partidos.length === 0) return;
    let cancelled = false;
    Promise.allSettled(partidos.map((m) => catalogApi.prediction(m.id))).then((res) => {
      if (cancelled) return;
      const map: Record<number, Prediccion> = {};
      res.forEach((r, i) => {
        if (r.status === "fulfilled") map[partidos[i].id] = r.value;
      });
      setPredicciones(map);
    });
    return () => {
      cancelled = true;
    };
  }, [partidos]);

  const partidosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return partidos.filter((p) => {
      if (ligaSel !== null && p.liga_id !== ligaSel) return false;
      if (q && !`${p.local.nombre} ${p.visitante.nombre}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [partidos, ligaSel, busqueda]);

  const conteoPorLiga = useMemo(() => {
    const c: Record<number, number> = {};
    partidos.forEach((p) => (c[p.liga_id] = (c[p.liga_id] ?? 0) + 1));
    return c;
  }, [partidos]);

  const destacados = useMemo(() => {
    return [...partidosFiltrados]
      .filter((p) => predicciones[p.id])
      .sort((a, b) => predicciones[b.id].confianza - predicciones[a.id].confianza)
      .slice(0, 3);
  }, [partidosFiltrados, predicciones]);

  const porLiga = useMemo(() => {
    const grupos: { liga: Liga; partidos: Partido[] }[] = [];
    for (const liga of ligas) {
      const items = partidosFiltrados.filter((p) => p.liga_id === liga.id);
      if (items.length > 0) grupos.push({ liga, partidos: items });
    }
    return grupos;
  }, [ligas, partidosFiltrados]);

  const nombreLiga = (id: number) => ligas.find((l) => l.id === id)?.nombre ?? "Liga";
  const ligaDe = (id: number) => ligas.find((l) => l.id === id);

  return (
    <div className="home-layout">
      <aside className="home-sidebar">
        <div className="sidebar-group">
          <div className="sidebar-title">Futbol</div>
          <button
            className={`sidebar-item ${ligaSel === null ? "active" : ""}`}
            onClick={() => setLigaSel(null)}
          >
            <span className="ico">⚽</span>
            Todos los partidos
            <span className="count">{partidos.length}</span>
          </button>
          {ligas.map((l) => (
            <button
              key={l.id}
              className={`sidebar-item ${ligaSel === l.id ? "active" : ""}`}
              onClick={() => setLigaSel(l.id)}
            >
              <LeagueFlag pais={l.pais} escudoUrl={l.escudo_url} size={20} className="ico-img" />
              <span className="sidebar-liga-text">
                <span>{l.nombre}</span>
                <span className="muted sidebar-pais">{l.pais}</span>
              </span>
              <span className="count">{conteoPorLiga[l.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </aside>

      <main className="home-main">
        <div>
          <h1 style={{ marginBottom: "0.25rem" }}>
            Prono<span style={{ color: "var(--primary)" }}>Stats</span>
          </h1>
          <p className="muted" style={{ marginTop: 0 }}>
            Pronosticos de futbol por estadisticas. Ligas de America con datos reales del dataset.
          </p>
        </div>

        <div className="home-searchbar">
          <input
            placeholder="Buscar equipo o partido..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <div className="chip-row">
          <button
            className={`chip ${ligaSel === null ? "active" : ""}`}
            onClick={() => setLigaSel(null)}
          >
            Todas
          </button>
          {ligas.map((l) => (
            <button
              key={l.id}
              className={`chip chip-liga ${ligaSel === l.id ? "active" : ""}`}
              onClick={() => setLigaSel(l.id)}
            >
              <LeagueFlag pais={l.pais} escudoUrl={l.escudo_url} size={18} />
              {l.nombre}
            </button>
          ))}
        </div>

        {error && <div className="alert error">{error}</div>}
        {loading && <div className="center-note">Cargando partidos...</div>}

        {!loading && destacados.length > 0 && (
          <section>
            <h2 className="section-title" style={{ marginTop: 0 }}>
              Pronosticos destacados
            </h2>
            <div className="hero-grid">
              {destacados.map((p) => {
                const pred = predicciones[p.id];
                const liga = ligaDe(p.liga_id);
                return (
                  <div
                    key={p.id}
                    className="hero-card"
                    onClick={() => navigate(`/matches/${p.id}`)}
                  >
                    <div className="hero-league">
                      {liga && (
                        <LeagueFlag pais={liga.pais} escudoUrl={liga.escudo_url} size={18} />
                      )}
                      {nombreLiga(p.liga_id)}
                    </div>
                    <div className="hero-teams">
                      {p.local.nombre} vs {p.visitante.nombre}
                    </div>
                    <div className="muted" style={{ fontSize: "0.8rem" }}>
                      {formatFecha(p.fecha)}
                    </div>
                    <div className="hero-pick">
                      <span>{etiquetaPick[pred.pronostico]}</span>
                      <span className="hero-conf">{pct(pred.confianza)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {!loading && porLiga.length === 0 && !error && (
          <div className="center-note">
            No hay partidos programados para pronosticar.
          </div>
        )}

        {porLiga.map(({ liga, partidos: items }) => (
          <section key={liga.id} className="market-block">
            <div className="market-header">
              <LeagueFlag pais={liga.pais} escudoUrl={liga.escudo_url} size={24} />
              <span>
                {liga.nombre}
                <span className="muted" style={{ marginLeft: "0.35rem", fontWeight: 500 }}>
                  ({liga.pais})
                </span>
              </span>
              <div className="market-cols">
                <span>1</span>
                <span>X</span>
                <span>2</span>
              </div>
            </div>
            {items.map((p) => {
              const pred = predicciones[p.id];
              const celda = (
                clave: "local" | "empate" | "visitante",
                valor: number | undefined
              ) => (
                <div
                  className={`market-cell ${valor === undefined ? "empty" : ""} ${
                    pred?.pronostico === clave ? "best" : ""
                  }`}
                  onClick={() => navigate(`/matches/${p.id}`)}
                >
                  <span className="mc-label">
                    {clave === "local" ? "1" : clave === "empate" ? "X" : "2"}
                  </span>
                  <span className="mc-val">{valor === undefined ? "-" : pct(valor)}</span>
                </div>
              );
              return (
                <div key={p.id} className="market-row">
                  <div className="market-teams" onClick={() => navigate(`/matches/${p.id}`)}>
                    <span className="team">{p.local.nombre}</span>
                    <span className="team">{p.visitante.nombre}</span>
                    <span className="when">{formatFecha(p.fecha)}</span>
                  </div>
                  <div className="market-cols">
                    {celda("local", pred?.prob_local)}
                    {celda("empate", pred?.prob_empate)}
                    {celda("visitante", pred?.prob_visitante)}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </main>
    </div>
  );
}
