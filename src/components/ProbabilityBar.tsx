interface Props {
  local: number;
  empate: number;
  visitante: number;
  nombreLocal?: string;
  nombreVisitante?: string;
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function ProbabilityBar({
  local,
  empate,
  visitante,
  nombreLocal = "Local",
  nombreVisitante = "Visitante",
}: Props) {
  return (
    <div>
      <div className="prob-bar">
        <div className="prob-seg local" style={{ flexBasis: pct(local) }} title={`Local ${pct(local)}`}>
          {local >= 0.12 ? pct(local) : ""}
        </div>
        <div className="prob-seg empate" style={{ flexBasis: pct(empate) }} title={`Empate ${pct(empate)}`}>
          {empate >= 0.12 ? pct(empate) : ""}
        </div>
        <div
          className="prob-seg visitante"
          style={{ flexBasis: pct(visitante) }}
          title={`Visitante ${pct(visitante)}`}
        >
          {visitante >= 0.12 ? pct(visitante) : ""}
        </div>
      </div>
      <div className="prob-legend">
        <span>{nombreLocal} (1)</span>
        <span>Empate (X)</span>
        <span>{nombreVisitante} (2)</span>
      </div>
    </div>
  );
}
