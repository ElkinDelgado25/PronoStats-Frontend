import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { boletosApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { Boleto, EstadoBoleto } from "../types";

const ESTADO_LABEL: Record<EstadoBoleto, string> = {
  pendiente: "En juego",
  ganado: "Ganado",
  perdido: "Perdido",
  parcial: "Parcial",
  cancelado: "Cancelado",
};

const ESTADO_CLASS: Record<EstadoBoleto, string> = {
  pendiente: "programado",
  ganado: "finalizado",
  perdido: "cancelado",
  parcial: "programado",
  cancelado: "cancelado",
};

export default function ConsultaBoleto() {
  const [params] = useSearchParams();
  const [uuid, setUuid] = useState(params.get("uuid") ?? "");
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = params.get("uuid");
    if (q) {
      setUuid(q);
      consultar(q);
    }
  }, [params]);

  async function consultar(id?: string) {
    const ticket = (id ?? uuid).trim();
    if (!ticket) {
      setError("Ingresa el UUID del boleto");
      return;
    }
    setLoading(true);
    setError("");
    setBoleto(null);
    try {
      const res = await boletosApi.consult(ticket);
      setBoleto(res);
    } catch (err) {
      setError(extractError(err, "Boleto no encontrado"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <p>
        <Link to="/cupon">&larr; Volver al cupon</Link>
      </p>
      <h1>Consulta de boleto</h1>
      <p className="muted">
        Ingresa el UUID que recibiste al confirmar tu combinada para ver si ganaste o perdiste.
      </p>

      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="row" style={{ gap: "0.5rem" }}>
          <input
            placeholder="UUID del boleto, ej. 550e8400-e29b-41d4-a716-446655440000"
            value={uuid}
            onChange={(e) => setUuid(e.target.value)}
            style={{ flex: 1 }}
          />
          <button onClick={() => consultar()} disabled={loading}>
            {loading ? "Consultando..." : "Consultar"}
          </button>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {boleto && (
        <div className="card" style={{ marginTop: "1rem" }}>
          <div className="row spread">
            <h2 style={{ margin: 0 }}>Resultado</h2>
            <span className={`badge ${ESTADO_CLASS[boleto.estado]}`}>
              {ESTADO_LABEL[boleto.estado]}
            </span>
          </div>
          <p className="muted">
            <code>{boleto.uuid}</code>
          </p>
          {boleto.mensaje_estado && <p>{boleto.mensaje_estado}</p>}

          <div className="grid cols-3" style={{ marginTop: "1rem" }}>
            <div>
              <span className="muted">Tipo</span>
              <strong>{boleto.tipo}</strong>
            </div>
            <div>
              <span className="muted">Apostado</span>
              <strong>${boleto.valor_total.toFixed(2)}</strong>
            </div>
            <div>
              <span className="muted">Ganancia</span>
              <strong>
                {boleto.ganancia_real != null
                  ? `$${boleto.ganancia_real.toFixed(2)}`
                  : `pot. $${boleto.ganancia_potencial.toFixed(2)}`}
              </strong>
            </div>
          </div>

          <h3 style={{ marginTop: "1rem" }}>Selecciones</h3>
          <ul className="cupon-list">
            {boleto.selecciones.map((s, i) => {
              const leg = boleto.detalle_liquidacion?.legs as
                | { resultado?: string }[]
                | undefined;
              const res = leg?.[i]?.resultado;
              return (
                <li key={i} className="cupon-item">
                  <div>
                    <strong>{s.partido}</strong>
                    <div className="muted">
                      {s.categoria_label}: {s.seleccion_label} @ {s.cuota}
                    </div>
                  </div>
                  {res && <span className={`badge ${res === "ganado" ? "finalizado" : res === "perdido" ? "cancelado" : "programado"}`}>{res}</span>}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
