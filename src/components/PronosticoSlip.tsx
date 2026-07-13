import type { Boleto, EstadoBoleto, SeleccionCombinadaOut, TipoCombinada } from "../types";
import LeagueFlag from "./LeagueFlag";

const TIPO_LABEL: Record<TipoCombinada, string> = {
  individual: "Individual",
  multiple: "Multiple",
  sistema: "Sistema",
};

const ESTADO_LABEL: Record<EstadoBoleto, string> = {
  pendiente: "En juego",
  ganado: "Ganado",
  perdido: "Perdido",
  parcial: "Parcial",
  cancelado: "Cancelado",
};

export function codigoPronostico(uuid: string): string {
  return `PRN-${uuid.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

function resultadoLeg(
  boleto: Boleto,
  index: number
): "pendiente" | "ganado" | "perdido" | null {
  const legs = boleto.detalle_liquidacion?.legs as { resultado?: string }[] | undefined;
  const r = legs?.[index]?.resultado;
  if (r === "ganado" || r === "perdido" || r === "pendiente") return r;
  return boleto.estado === "pendiente" ? "pendiente" : null;
}

function TeamEscudo({ url, alt }: { url?: string | null; alt: string }) {
  if (!url) return null;
  return (
    <img
      src={url}
      alt={alt}
      width={16}
      height={16}
      className="pronostico-pick-team-escudo"
      loading="lazy"
    />
  );
}

function PickCard({
  sel,
  importe,
  resultado,
}: {
  sel: SeleccionCombinadaOut;
  importe?: number;
  resultado: "pendiente" | "ganado" | "perdido" | null;
}) {
  const [local, visitante] = sel.partido.split(" vs ");

  return (
    <div className={`pronostico-pick ${resultado ?? ""}`}>
      <div className="pronostico-pick-top">
        <div className="pronostico-pick-flags">
          <span className="pronostico-pick-icon" aria-hidden>
            ⚽
          </span>
          {sel.liga_pais && (
            <LeagueFlag pais={sel.liga_pais} escudoUrl={sel.escudo_url} size={16} />
          )}
        </div>
        <div className="pronostico-pick-match">
          <strong className="pronostico-pick-teams">
            <TeamEscudo url={sel.local_escudo_url} alt={local?.trim() ?? "Local"} />
            {local?.trim()} — {visitante?.trim()}
            <TeamEscudo url={sel.visitante_escudo_url} alt={visitante?.trim() ?? "Visitante"} />
          </strong>
          <span className="muted">{sel.fecha}</span>
        </div>
        {resultado && (
          <span className={`pronostico-pick-status ${resultado}`}>
            {resultado === "ganado" ? "✓" : resultado === "perdido" ? "✗" : "…"}
          </span>
        )}
      </div>
      <div className="pronostico-pick-market">
        <span className="muted">{sel.categoria_label}</span>
        <span className="pronostico-pick-selection">{sel.seleccion_label}</span>
        <span className="pronostico-pick-odds">{sel.cuota.toFixed(2)}</span>
      </div>
      {importe != null && (
        <div className="pronostico-pick-stake muted">Apuesta: ${importe.toFixed(2)}</div>
      )}
    </div>
  );
}

interface PronosticoSlipProps {
  boleto: Boleto;
  showUuid?: boolean;
}

export default function PronosticoSlip({ boleto, showUuid = true }: PronosticoSlipProps) {
  const codigo = codigoPronostico(boleto.uuid);
  const tipo = boleto.tipo as TipoCombinada;

  return (
    <aside className="pronostico-slip">
      <header className="pronostico-slip-header">
        <div className="pronostico-slip-title">
          <span>CUPON</span>
          <span className="pronostico-slip-count">{boleto.selecciones.length}</span>
        </div>
        <span className={`pronostico-slip-estado ${boleto.estado}`}>
          {ESTADO_LABEL[boleto.estado]}
        </span>
      </header>

      <div className="pronostico-slip-tabs">
        {(["individual", "multiple", "sistema"] as TipoCombinada[]).map((t) => (
          <span key={t} className={tipo === t ? "active" : ""}>
            {TIPO_LABEL[t]}
          </span>
        ))}
      </div>

      <div className="pronostico-slip-body">
        {boleto.selecciones.map((sel, i) => (
          <PickCard
            key={`${sel.partido_id}-${sel.categoria}-${i}`}
            sel={sel}
            importe={tipo === "individual" ? boleto.importe : undefined}
            resultado={resultadoLeg(boleto, i)}
          />
        ))}
      </div>

      <footer className="pronostico-slip-footer">
        <div className="pronostico-slip-row">
          <span className="muted">Numero de pronosticos</span>
          <strong>{boleto.num_pronosticos}</strong>
        </div>
        <div className="pronostico-slip-row">
          <span className="muted">Valor total</span>
          <strong>${boleto.valor_total.toFixed(2)}</strong>
        </div>
        {boleto.cuota_combinada != null && tipo === "multiple" && (
          <div className="pronostico-slip-row">
            <span className="muted">Suma de cuotas</span>
            <strong>{boleto.cuota_combinada.toFixed(2)}</strong>
          </div>
        )}
        {boleto.cuota_combinada != null && tipo === "sistema" && (
          <div className="pronostico-slip-row">
            <span className="muted">Cuota combinada</span>
            <strong>{boleto.cuota_combinada.toFixed(2)}</strong>
          </div>
        )}
        <div className="pronostico-slip-row highlight">
          <span className="muted">
            {boleto.ganancia_real != null ? "Ganancia" : "Ganancia potencial"}
          </span>
          <strong className="pronostico-ganancia">
            $
            {(boleto.ganancia_real ?? boleto.ganancia_potencial).toFixed(2)}
          </strong>
        </div>
        <div className="pronostico-slip-codigo">
          <span className="muted">Codigo pronostico</span>
          <strong>{codigo}</strong>
        </div>
        {showUuid && (
          <div className="pronostico-slip-uuid muted">
            <span>ID consulta</span>
            <code>{boleto.uuid}</code>
          </div>
        )}
        {boleto.mensaje_estado && (
          <p className="pronostico-slip-msg">{boleto.mensaje_estado}</p>
        )}
      </footer>
    </aside>
  );
}
