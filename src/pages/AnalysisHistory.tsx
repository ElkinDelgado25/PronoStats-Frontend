import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { extractError } from "../api/client";
import { boletosApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useCupon } from "../context/CuponContext";
import type { Boleto } from "../types";
import { codigoPronostico } from "../components/PronosticoSlip";
import {
  clearGuestBoletoIds,
  ESTADO_HISTORIAL_LABEL,
  estadoHistorial,
  loadGuestBoletoIds,
  type EstadoHistorial,
} from "../utils/guestBoletos";

const TIPO_LABEL: Record<string, string> = {
  individual: "Individual",
  multiple: "Multiple",
  sistema: "Sistema",
};

function formatDate(value: string): string {
  return new Date(value).toLocaleString("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function loadGuestBoletos(): Promise<Boleto[]> {
  const ids = loadGuestBoletoIds();
  if (ids.length === 0) return [];
  const results = await Promise.allSettled(ids.map((id) => boletosApi.consult(id)));
  return results
    .filter((r): r is PromiseFulfilledResult<Boleto> => r.status === "fulfilled")
    .map((r) => r.value);
}

export default function AnalysisHistory() {
  const { sesionActiva } = useAuth();
  const { setPanelOpen } = useCupon();
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<EstadoHistorial | "todos">("todos");

  async function cargar() {
    setLoading(true);
    setError("");
    try {
      if (sesionActiva) {
        const guestIds = loadGuestBoletoIds();
        if (guestIds.length > 0) {
          await boletosApi.claim(guestIds).catch(() => undefined);
          clearGuestBoletoIds();
        }
        const mine = await boletosApi.mine();
        setBoletos(mine);
      } else {
        setBoletos(await loadGuestBoletos());
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesionActiva]);

  async function pagar(uuid: string) {
    if (!sesionActiva) {
      setError("Inicia sesion para pagar este pronostico.");
      return;
    }
    setPaying(uuid);
    setError("");
    try {
      const updated = await boletosApi.pay(uuid);
      setBoletos((prev) => prev.map((b) => (b.uuid === uuid ? updated : b)));
    } catch (err) {
      setError(extractError(err, "No se pudo pagar el pronostico"));
    } finally {
      setPaying(null);
    }
  }

  const visibles =
    filtro === "todos"
      ? boletos
      : boletos.filter((b) => estadoHistorial(b) === filtro);

  return (
    <div className="container">
      <div className="row spread" style={{ alignItems: "flex-start" }}>
        <div>
          <h1>Historial de pronosticos</h1>
          <p className="muted">
            Estados: Pendiente (solo codigo), Pagado, Perdido y Cancelado.
          </p>
        </div>
        <Link to="/home" className="button-link" onClick={() => setPanelOpen(true)}>
          Armar cupon
        </Link>
      </div>

      <div className="historial-filtros" role="tablist" aria-label="Filtrar por estado">
        {(["todos", "pendiente", "pagado", "perdido", "cancelado"] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filtro === f}
            className={filtro === f ? "active" : ""}
            onClick={() => setFiltro(f)}
          >
            {f === "todos" ? "Todos" : ESTADO_HISTORIAL_LABEL[f]}
          </button>
        ))}
      </div>

      {error && <div className="alert error">{error}</div>}
      {!sesionActiva && (
        <div className="alert warn">
          Sin sesion ves los pronosticos pendientes de este dispositivo.{" "}
          <Link to="/login">Inicia sesion</Link> para pagarlos y ver todo tu historial.
        </div>
      )}

      {loading ? (
        <div className="center-note">Cargando historial...</div>
      ) : visibles.length === 0 ? (
        <div className="center-note">
          No hay pronosticos en este filtro.{" "}
          <Link to="/home" onClick={() => setPanelOpen(true)}>
            Genera uno desde el cupon
          </Link>
          .
        </div>
      ) : (
        <div className="grid">
          {visibles.map((b) => {
            const codigo = b.codigo_pronostico ?? codigoPronostico(b.uuid);
            const est = estadoHistorial(b);
            return (
              <div key={b.uuid} className="card historial-boleto-card">
                <div className="row spread">
                  <div>
                    <h2 style={{ marginBottom: "0.25rem" }}>{codigo}</h2>
                    <p className="muted" style={{ margin: 0 }}>
                      {TIPO_LABEL[b.tipo] ?? b.tipo} · {formatDate(b.creado_en)} ·{" "}
                      {b.selecciones.length} seleccion
                      {b.selecciones.length === 1 ? "" : "es"}
                    </p>
                  </div>
                  <span className={`estado-historial ${est}`}>
                    {ESTADO_HISTORIAL_LABEL[est]}
                  </span>
                </div>

                <div className="row" style={{ marginTop: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <div className="stat-tile">
                    <div className="value">${b.valor_total.toFixed(2)}</div>
                    <div className="label">Valor</div>
                  </div>
                  <div className="stat-tile">
                    <div className="value">
                      ${(b.ganancia_real ?? b.ganancia_potencial).toFixed(2)}
                    </div>
                    <div className="label">
                      {b.ganancia_real != null ? "Ganancia" : "Potencial"}
                    </div>
                  </div>
                </div>

                <ul className="historial-boleto-legs">
                  {b.selecciones.slice(0, 4).map((sel, i) => (
                    <li key={`${sel.partido_id}-${sel.categoria}-${i}`}>
                      {sel.partido} — {sel.seleccion_label} ({sel.cuota.toFixed(2)})
                    </li>
                  ))}
                  {b.selecciones.length > 4 && (
                    <li className="muted">+{b.selecciones.length - 4} mas...</li>
                  )}
                </ul>

                <div className="row" style={{ marginTop: "0.75rem", gap: "0.5rem" }}>
                  <Link to={`/pronostico/${b.uuid}`} className="button-link">
                    Ver detalle
                  </Link>
                  {est === "pendiente" && (
                    sesionActiva ? (
                      <button
                        type="button"
                        onClick={() => pagar(b.uuid)}
                        disabled={paying === b.uuid}
                      >
                        {paying === b.uuid ? "Pagando..." : "Pagar ahora"}
                      </button>
                    ) : (
                      <Link to="/login" className="button-link secondary">
                        Inicia sesion para pagar
                      </Link>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
