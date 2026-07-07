import ProbabilityBar from "./ProbabilityBar";
import type { Partido, Prediccion, PrediccionCategoria } from "../types";
import { etiquetaPronostico, etiquetaProb } from "../utils/predictions";

function FactoresTable({ factores }: { factores: Record<string, unknown>[] }) {
  if (factores.length === 0) return null;

  const claves = [...new Set(factores.flatMap((f) => Object.keys(f)))];
  const etiquetaFactor: Record<string, string> = {
    equipo: "Equipo",
    forma_reciente: "Forma reciente",
    promedio_goles_favor: "Prom. goles a favor",
    promedio_goles_contra: "Prom. goles en contra",
    lambda_local: "Lambda local",
    lambda_visitante: "Lambda visitante",
    lambda_total_esperada: "Goles esperados totales",
    p_local_marca: "P(local marca)",
    p_visitante_marca: "P(visitante marca)",
    nota: "Nota",
  };

  return (
    <table style={{ marginTop: "1rem" }}>
      <thead>
        <tr>
          {claves.map((k) => (
            <th key={k}>{etiquetaFactor[k] ?? k}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {factores.map((f, i) => (
          <tr key={i}>
            {claves.map((k) => (
              <td key={k}>
                {typeof f[k] === "number"
                  ? k === "forma_reciente"
                    ? `${Math.round(Number(f[k]) * 100)}%`
                    : String(f[k])
                  : String(f[k] ?? "-")}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface Props {
  cat: PrediccionCategoria;
  partido: Partido;
  prediccion1x2?: Prediccion | null;
  showFactores?: boolean;
}

export default function PredictionCategoryView({
  cat,
  partido,
  prediccion1x2,
  showFactores = true,
}: Props) {
  const es1x2 = cat.categoria === "match_result" && prediccion1x2;

  return (
    <>
      {es1x2 ? (
        <>
          <ProbabilityBar
            local={prediccion1x2.prob_local}
            empate={prediccion1x2.prob_empate}
            visitante={prediccion1x2.prob_visitante}
            nombreLocal={partido.local.nombre}
            nombreVisitante={partido.visitante.nombre}
          />
          <div className="row spread" style={{ marginTop: "1rem" }}>
            <div className="stat-tile">
              <div className="value">{etiquetaPronostico[prediccion1x2.pronostico]}</div>
              <div className="label">Resultado mas probable</div>
            </div>
            <div className="stat-tile">
              <div className="value success">{Math.round(prediccion1x2.confianza * 100)}%</div>
              <div className="label">Confianza</div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="row spread" style={{ marginTop: "0.5rem" }}>
            <div className="stat-tile">
              <div className="value">{etiquetaPronostico[cat.pronostico] ?? cat.pronostico}</div>
              <div className="label">Pronostico principal</div>
            </div>
            <div className="stat-tile">
              <div className="value success">{Math.round(cat.confianza * 100)}%</div>
              <div className="label">Confianza</div>
            </div>
          </div>
          <table style={{ marginTop: "1rem" }}>
            <thead>
              <tr>
                <th>Opcion</th>
                <th>Probabilidad</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(cat.probabilidades).map(([clave, prob]) => (
                <tr key={clave}>
                  <td>{etiquetaProb(clave, partido)}</td>
                  <td>{Math.round(prob * 100)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {showFactores && cat.factores.length > 0 && (
        <>
          <h3 className="section-title">Factores del modelo</h3>
          <FactoresTable factores={cat.factores} />
        </>
      )}
    </>
  );
}
