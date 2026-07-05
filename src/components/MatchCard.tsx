import { useNavigate } from "react-router-dom";
import type { Partido } from "../types";

function formatFecha(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MatchCard({ partido }: { partido: Partido }) {
  const navigate = useNavigate();
  const { local, visitante, resultado } = partido;

  return (
    <div className="card match-card" onClick={() => navigate(`/matches/${partido.id}`)}>
      <div className="match-teams">
        <span>{local.nombre}</span>
        <span className="match-vs">
          {resultado ? `${resultado.goles_local} - ${resultado.goles_visitante}` : "vs"}
        </span>
        <span>{visitante.nombre}</span>
      </div>
      <div className="match-meta">
        <span>{formatFecha(partido.fecha)}</span>
        <span className={`badge ${partido.estado}`}>{partido.estado}</span>
      </div>
    </div>
  );
}
