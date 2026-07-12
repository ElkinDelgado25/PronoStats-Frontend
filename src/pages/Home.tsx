import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import BettingLayout from "../components/BettingLayout";
import LeagueFlag from "../components/LeagueFlag";
import AuthRequiredModal from "../components/AuthRequiredModal";
import { catalogApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCupon } from "../context/CuponContext";
import type { CategoriaApuesta, Liga, Partido, Prediccion, PrediccionesPartido } from "../types";
import { formatCuota } from "../utils/odds";

type MercadoVista = "match_result" | "total_goals";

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

const MERCADO_TABS: { id: MercadoVista; label: string }[] = [
  { id: "match_result", label: "1X2" },
  { id: "total_goals", label: "Goles" },
];

const GOLES_OPCIONES: { key: string; label: string }[] = [
  { key: "over_2_5", label: "+2.5" },
  { key: "under_2_5", label: "-2.5" },
];

export default function Home() {
  const { toggleLeg, isSelected, getIncompatibility } = useCupon();
  const { sesionActiva } = useAuth();
  const [authRequired, setAuthRequired] = useState(false);
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [predicciones, setPredicciones] = useState<Record<number, Prediccion>>({});
  const [predMulti, setPredMulti] = useState<Record<number, PrediccionesPartido>>({});
  const [mercadoVista, setMercadoVista] = useState<MercadoVista>("match_result");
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

  useEffect(() => {
    if (mercadoVista !== "total_goals" || partidos.length === 0) return;
    let cancelled = false;
    Promise.allSettled(partidos.map((p) => catalogApi.predictions(p.id))).then((res) => {
      if (cancelled) return;
      const map: Record<number, PrediccionesPartido> = {};
      res.forEach((r, i) => {
        if (r.status === "fulfilled") map[partidos[i].id] = r.value;
      });
      setPredMulti(map);
    });
    return () => {
      cancelled = true;
    };
  }, [mercadoVista, partidos]);

  function probGoles(partidoId: number, seleccion: string): number | undefined {
    const cat = predMulti[partidoId]?.predicciones.find((c) => c.categoria === "total_goals");
    return cat?.probabilidades[seleccion];
  }

  function armarLeg(
    partido: Partido,
    categoria: CategoriaApuesta,
    seleccion: string,
    seleccionLabel: string,
    prob?: number,
  ) {
    return {
      partido_id: partido.id,
      categoria,
      seleccion,
      label: `${partido.local.nombre} vs ${partido.visitante.nombre} — ${seleccionLabel}`,
      probabilidad: prob,
    };
  }

  function onPick1x2(
    partido: Partido,
    clave: "local" | "empate" | "visitante",
    prob: number | undefined,
  ) {
    if (!sesionActiva) {
      setAuthRequired(true);
      return;
    }
    const reason = getIncompatibility({
      partido_id: partido.id,
      categoria: "match_result",
      seleccion: clave,
    });
    if (reason) {
      alert(`Selección incompatible: ${reason}`);
      return;
    }
    const labels = { local: "1 Local", empate: "X Empate", visitante: "2 Visitante" };
    toggleLeg(armarLeg(partido, "match_result", clave, labels[clave], prob));
  }

  function onPickGoles(partido: Partido, key: string, label: string) {
    if (!sesionActiva) {
      setAuthRequired(true);
      return;
    }
    const reason = getIncompatibility({
      partido_id: partido.id,
      categoria: "total_goals",
      seleccion: key,
    });
    if (reason) {
      alert(`Selección incompatible: ${reason}`);
      return;
    }
    toggleLeg(armarLeg(partido, "total_goals", key, `Goles ${label}`, probGoles(partido.id, key)));
  }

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
    <BettingLayout>
      {authRequired && <AuthRequiredModal onClose={() => setAuthRequired(false)} />}
    <div className="home-layout">
      <aside className="home-sidebar">
        <div className="sidebar-group">
          <div className="sidebar-title">Futbol</div>
          <button
            className={`sidebar-item ${ligaSel === null ? "active" : ""}`}
            onClick={() => setLigaSel(null)}
          >
            <span className="ico"><Icon name="ticket" size={18} /></span>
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
        <div style={{ textAlign: "center" }}>
          <h1 style={{ marginBottom: "0.25rem" }}>
            Prono<span style={{ color: "var(--primary)" }}>Stats</span>
          </h1>
          <p className="muted" style={{ marginTop: 0 }}>
            Pronosticos deportivos con datos reales.
          </p>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            Estadisticas historicas · IA para analisis · Cobertura de ligas americanas
          </p>
          <p style={{ marginTop: "0.5rem" }}>Explora todos los pronosticos sin registrarte.</p>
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

        {error && <div className="alert error" role="alert">{error}</div>}
        {loading && <div className="center-note" role="status">Cargando partidos...</div>}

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
                  <Link
                    key={p.id}
                    to={`/matches/${p.id}`}
                    className="hero-card"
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
                  </Link>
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

        {!loading && porLiga.length > 0 && (
          <div className="market-tabs" role="tablist" aria-label="Tipo de mercado">
            {MERCADO_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={mercadoVista === tab.id}
                className={mercadoVista === tab.id ? "active" : ""}
                onClick={() => setMercadoVista(tab.id)}
              >
                {tab.label}
              </button>
            ))}
            <span className="market-tabs-hint muted">
              Clic en equipos = ver todos los mercados · Clic en cuota = agregar al cupon
            </span>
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
              <div
                className={`market-cols market-cols-header ${
                  mercadoVista === "total_goals" ? "cols-2" : "cols-3"
                }`}
              >
                {mercadoVista === "match_result" ? (
                  <>
                    <span>1</span>
                    <span>X</span>
                    <span>2</span>
                  </>
                ) : (
                  GOLES_OPCIONES.map((o) => <span key={o.key}>{o.label}</span>)
                )}
              </div>
            </div>
            {items.map((p) => {
              const pred = predicciones[p.id];
              const celda1x2 = (
                clave: "local" | "empate" | "visitante",
                valor: number | undefined
              ) => {
                const selected = isSelected(p.id, "match_result", clave);
                const incompatibilityReason = getIncompatibility({
                  partido_id: p.id,
                  categoria: "match_result",
                  seleccion: clave,
                });
                return (
                  <button
                    type="button"
                    className={`market-cell ${valor === undefined ? "empty" : ""} ${
                      pred?.pronostico === clave ? "best" : ""
                    } ${selected ? "picked" : ""} ${incompatibilityReason ? "incompatible" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPick1x2(p, clave, valor);
                    }}
                    aria-pressed={selected}
                    disabled={Boolean(incompatibilityReason)}
                    title={incompatibilityReason || undefined}
                    aria-label={`${p.local.nombre} vs ${p.visitante.nombre}: ${
                      clave === "local" ? "local" : clave === "empate" ? "empate" : "visitante"
                    }${valor === undefined ? "" : ` ${formatCuota(valor)}`}`}
                  >
                    <span className="mc-label">
                      {clave === "local" ? "1" : clave === "empate" ? "X" : "2"}
                    </span>
                    <span className="mc-val">{valor === undefined ? "-" : formatCuota(valor)}</span>
                  </button>
                );
              };
              const celdaGoles = (key: string, label: string) => {
                const valor = probGoles(p.id, key);
                const selected = isSelected(p.id, "total_goals", key);
                const incompatibilityReason = getIncompatibility({
                  partido_id: p.id,
                  categoria: "total_goals",
                  seleccion: key,
                });
                return (
                  <button
                    type="button"
                    className={`market-cell ${valor === undefined ? "empty" : ""} ${
                      selected ? "picked" : ""
                    } ${incompatibilityReason ? "incompatible" : ""}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onPickGoles(p, key, label);
                    }}
                    aria-pressed={selected}
                    disabled={Boolean(incompatibilityReason)}
                    title={incompatibilityReason || undefined}
                    aria-label={`Goles ${label} ${p.local.nombre} vs ${p.visitante.nombre}`}
                  >
                    <span className="mc-label">{label}</span>
                    <span className="mc-val">{valor === undefined ? "-" : formatCuota(valor)}</span>
                  </button>
                );
              };
              return (
                <div key={p.id} className="market-row">
                  <Link className="market-teams" to={`/matches/${p.id}`}>
                    <span className="team">{p.local.nombre}</span>
                    <span className="team">{p.visitante.nombre}</span>
                    <span className="when">{formatFecha(p.fecha)}</span>
                  </Link>
                  <div
                    className={`market-cols ${
                      mercadoVista === "total_goals" ? "cols-2" : "cols-3"
                    }`}
                  >
                    {mercadoVista === "match_result" ? (
                      <>
                        {celda1x2("local", pred?.prob_local)}
                        {celda1x2("empate", pred?.prob_empate)}
                        {celda1x2("visitante", pred?.prob_visitante)}
                      </>
                    ) : (
                      GOLES_OPCIONES.map((o) => celdaGoles(o.key, o.label))
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        ))}
      </main>
    </div>
    </BettingLayout>
  );
}
