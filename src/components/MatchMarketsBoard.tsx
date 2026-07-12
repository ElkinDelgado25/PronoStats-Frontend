import { useState } from "react";
import { useCupon } from "../context/CuponContext";
import { useAuth } from "../context/AuthContext";
import AuthRequiredModal from "./AuthRequiredModal";
import type { CategoriaApuesta, Partido, PrediccionCategoria } from "../types";
import { etiquetaCategoria, etiquetaProb } from "../utils/predictions";
import { formatCuota } from "../utils/odds";

interface MarketRow {
  categoria: CategoriaApuesta;
  titulo: string;
  opciones: { key: string; label: string; prob?: number }[];
}

function buildRows(partido: Partido, predicciones: PrediccionCategoria[]): MarketRow[] {
  const rows: MarketRow[] = [];
  const byCat = (c: CategoriaApuesta) => predicciones.find((p) => p.categoria === c);

  const r1x2 = byCat("match_result");
  if (r1x2) {
    rows.push({
      categoria: "match_result",
      titulo: "1x2",
      opciones: [
        { key: "local", label: partido.local.nombre, prob: r1x2.probabilidades.local },
        { key: "empate", label: "Empate", prob: r1x2.probabilidades.empate },
        { key: "visitante", label: partido.visitante.nombre, prob: r1x2.probabilidades.visitante },
      ],
    });
  }

  const total = byCat("total_goals");
  if (total) {
    rows.push({
      categoria: "total_goals",
      titulo: "Total",
      opciones: [
        { key: "over_2_5", label: "Mas de 2.5", prob: total.probabilidades.over_2_5 },
        { key: "under_2_5", label: "Menos de 2.5", prob: total.probabilidades.under_2_5 },
      ],
    });
  }

  const first = byCat("first_scorer");
  if (first) {
    rows.push({
      categoria: "first_scorer",
      titulo: "Primer gol",
      opciones: [
        { key: "local", label: partido.local.nombre, prob: first.probabilidades.local },
        { key: "sin_goles", label: "Ninguno", prob: first.probabilidades.sin_goles },
        { key: "visitante", label: partido.visitante.nombre, prob: first.probabilidades.visitante },
      ],
    });
  }

  const btts = byCat("btts");
  if (btts) {
    rows.push({
      categoria: "btts",
      titulo: "Ambos marcan",
      opciones: [
        { key: "si", label: "Si", prob: btts.probabilidades.si },
        { key: "no", label: "No", prob: btts.probabilidades.no },
      ],
    });
  }

  const timing = byCat("goal_timing");
  if (timing) {
    const top = Object.entries(timing.probabilidades)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([key, prob]) => ({ key, label: `${key} min`, prob }));
    rows.push({
      categoria: "goal_timing",
      titulo: "Timing de goles (top 3)",
      opciones: top,
    });
  }

  return rows;
}

export default function MatchMarketsBoard({
  partido,
  predicciones,
}: {
  partido: Partido;
  predicciones: PrediccionCategoria[];
}) {
  const { toggleLeg, isSelected, getIncompatibility } = useCupon();
  const { sesionActiva } = useAuth();
  const [authRequired, setAuthRequired] = useState(false);
  const rows = buildRows(partido, predicciones);

  function pick(
    categoria: CategoriaApuesta,
    seleccion: string,
    seleccionLabel: string,
    prob?: number,
  ) {
    if (!sesionActiva) {
      setAuthRequired(true);
      return;
    }
    const reason = getIncompatibility({
      partido_id: partido.id,
      categoria,
      seleccion,
    });
    if (reason) {
      alert(`Selección incompatible: ${reason}`);
      return;
    }
    const catLabel = etiquetaCategoria[categoria];
    toggleLeg({
      partido_id: partido.id,
      categoria,
      seleccion,
      label: `${partido.local.nombre} vs ${partido.visitante.nombre} — ${catLabel}: ${seleccionLabel}`,
      probabilidad: prob,
    });
  }

  if (rows.length === 0) {
    return <p className="muted">No hay mercados disponibles para este partido.</p>;
  }

  return (
    <div className="match-markets-board">
      {authRequired && <AuthRequiredModal onClose={() => setAuthRequired(false)} />}
      {rows.map((row) => (
        <section key={row.categoria} className="market-section">
          <h3 className="market-section-title">{row.titulo}</h3>
          <div
            className={`market-odds-row cols-${Math.min(row.opciones.length, 3)}`}
            role="group"
            aria-label={row.titulo}
          >
            {row.opciones.map((op) => {
              const selected = isSelected(partido.id, row.categoria, op.key);
              const incompatibilityReason = getIncompatibility({
                partido_id: partido.id,
                categoria: row.categoria,
                seleccion: op.key,
              });
              return (
                <button
                  key={op.key}
                  type="button"
                  className={`odds-btn ${selected ? "picked" : ""} ${
                    incompatibilityReason ? "incompatible" : ""
                  }`}
                  onClick={() => pick(row.categoria, op.key, op.label, op.prob)}
                  aria-pressed={selected}
                  disabled={Boolean(incompatibilityReason)}
                  title={incompatibilityReason || undefined}
                >
                  <span className="odds-btn-label">{op.label}</span>
                  <span className="odds-btn-value">{formatCuota(op.prob)}</span>
                </button>
              );
            })}
          </div>
          {row.categoria === "total_goals" && (
            <p className="muted market-section-note">Linea principal: 2.5 goles</p>
          )}
        </section>
      ))}

      <details className="market-more">
        <summary>Mas mercados y explicacion</summary>
        <ul className="market-more-list">
          {predicciones.map((cat) => (
            <li key={cat.categoria}>
              <strong>{etiquetaCategoria[cat.categoria]}</strong>
              <span className="muted"> — Pronostico: {etiquetaProb(cat.pronostico, partido)}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
