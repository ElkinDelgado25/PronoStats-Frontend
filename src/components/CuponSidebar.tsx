import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { boletosApi, combinadasApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCupon } from "../context/CuponContext";
import type { Boleto, CombinadaCalcularOut, TipoCombinada } from "../types";
import { formatCuota } from "../utils/odds";
import { etiquetaImporte } from "../utils/cuponCalculo";
import { saveGuestBoletoId } from "../utils/guestBoletos";
import CuponTotals from "./CuponTotals";
import PronosticoSlip from "./PronosticoSlip";

const TIPO_LABEL: Record<TipoCombinada, string> = {
  individual: "Individual",
  multiple: "Multiple",
  sistema: "Sistema",
};

export default function CuponSidebar() {
  const { sesionActiva } = useAuth();
  const { legs, removeLeg, clearLegs, panelOpen, setPanelOpen } = useCupon();
  const [tipo, setTipo] = useState<TipoCombinada>("multiple");
  const [importe, setImporte] = useState("10");
  const [sistemaK, setSistemaK] = useState("2");
  const [resultado, setResultado] = useState<CombinadaCalcularOut | null>(null);
  const [boletoCreado, setBoletoCreado] = useState<Boleto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mensajeOk, setMensajeOk] = useState("");
  const prevLegCount = useRef(legs.length);

  // Al agregar una seleccion, abrir el cupon automaticamente.
  useEffect(() => {
    if (legs.length > prevLegCount.current) {
      setPanelOpen(true);
      setBoletoCreado(null);
      setMensajeOk("");
    }
    prevLegCount.current = legs.length;
  }, [legs.length, setPanelOpen]);

  useEffect(() => {
    if (legs.length === 0) {
      setResultado(null);
      return;
    }
    let cancelled = false;
    setError("");
    combinadasApi
      .calcular({
        tipo,
        selecciones: legs.map(({ partido_id, categoria, seleccion }) => ({
          partido_id,
          categoria,
          seleccion,
        })),
        importe: Number(importe) || 0,
        importe_por_combinacion: Number(importe) || 0,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      })
      .then((res) => {
        if (!cancelled) setResultado(res);
      })
      .catch((err) => {
        if (!cancelled) setError(extractError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [legs, tipo, importe, sistemaK]);

  const importeNum = Number(importe) || 0;
  const expanded = panelOpen;

  async function generarPronostico() {
    setError("");
    setMensajeOk("");
    if (legs.length === 0) {
      setError("Agrega al menos una seleccion.");
      return;
    }
    if (importeNum <= 0) {
      setError("El importe debe ser mayor a 0.");
      return;
    }
    setLoading(true);
    try {
      const boleto = await boletosApi.create({
        tipo,
        selecciones: legs.map(({ partido_id, categoria, seleccion }) => ({
          partido_id,
          categoria,
          seleccion,
        })),
        importe: importeNum,
        importe_por_combinacion: importeNum,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      });
      if (!sesionActiva || !boleto.pagado) {
        saveGuestBoletoId(boleto.uuid);
      }
      clearLegs();
      setBoletoCreado(boleto);
      setMensajeOk(
        boleto.mensaje ||
          (boleto.pagado
            ? "Pronostico pagado correctamente."
            : "Codigo generado con estado pendiente. Inicia sesion o recarga para pagarlo."),
      );
      setPanelOpen(true);
    } catch (err) {
      setError(extractError(err, "No se pudo generar el pronostico"));
    } finally {
      setLoading(false);
    }
  }

  function nuevoCupon() {
    setBoletoCreado(null);
    setMensajeOk("");
    setError("");
  }

  if (!expanded) {
    return (
      <button
        type="button"
        className="cupon-floating-trigger"
        onClick={() => setPanelOpen(true)}
        aria-label={`Abrir cupon${legs.length ? `, ${legs.length} selecciones` : ""}`}
        aria-expanded={false}
      >
        <span className="cupon-floating-trigger-label">CUPON</span>
        {legs.length > 0 && (
          <span className="cupon-floating-trigger-badge">{legs.length}</span>
        )}
      </button>
    );
  }

  return (
    <aside
      className="cupon-floating-panel"
      aria-label="Cupon de pronostico"
      aria-expanded={true}
    >
      <header className="cupon-sidebar-header">
        <button
          type="button"
          className="cupon-sidebar-header-toggle"
          onClick={() => setPanelOpen(false)}
          aria-label="Minimizar cupon"
        >
          <span className="cupon-sidebar-title">
            CUPON
            {legs.length > 0 && (
              <span className="cupon-sidebar-badge">{legs.length}</span>
            )}
          </span>
          <span className="cupon-minimize-icon" aria-hidden>
            −
          </span>
        </button>
        {legs.length > 0 && !boletoCreado && (
          <button type="button" className="cupon-sidebar-clear" onClick={clearLegs}>
            Limpiar
          </button>
        )}
        {boletoCreado && (
          <button type="button" className="cupon-sidebar-clear" onClick={nuevoCupon}>
            Nuevo
          </button>
        )}
      </header>

      {boletoCreado ? (
        <div className="cupon-sidebar-scroll">
          <div className="cupon-sidebar-result">
            {mensajeOk && (
              <div className={`alert ${boletoCreado.pagado ? "success" : "warn"}`}>
                {mensajeOk}
              </div>
            )}
            {!boletoCreado.pagado && (
              <p className="muted cupon-sidebar-unpaid-hint">
                Estado <strong>Pendiente</strong> (solo codigo, no pagado).{" "}
                {sesionActiva ? (
                  <>
                    Pagalo desde <Link to="/history">Historial</Link> o recarga en{" "}
                    <Link to="/cartera">Cartera</Link>.
                  </>
                ) : (
                  <>
                    <Link to="/login">Inicia sesion</Link> para vincularlo a tu cuenta y
                    pagarlo.
                  </>
                )}
              </p>
            )}
            <PronosticoSlip boleto={boletoCreado} showUuid />
            <div className="cupon-sidebar-result-actions">
              <Link
                className="cupon-sidebar-cta"
                to={`/pronostico/${boletoCreado.uuid}`}
              >
                Ver detalle
              </Link>
              <button type="button" className="secondary" onClick={nuevoCupon}>
                Armar otro cupon
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="cupon-sidebar-tabs" role="tablist">
            {(["individual", "multiple", "sistema"] as TipoCombinada[]).map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={tipo === t}
                className={tipo === t ? "active" : ""}
                onClick={() => setTipo(t)}
              >
                {TIPO_LABEL[t]}
              </button>
            ))}
          </div>

          <div className="cupon-sidebar-scroll">
            <div className="cupon-sidebar-body">
              {legs.length === 0 ? (
                <p className="cupon-sidebar-empty">
                  Tu cupon esta vacio. Elige una opcion en un partido para agregarla
                  aqui.
                </p>
              ) : (
                <ul className="cupon-sidebar-legs">
                  {legs.map((leg) => (
                    <li key={leg.key} className="cupon-sidebar-leg">
                      <button
                        type="button"
                        className="cupon-sidebar-leg-remove"
                        onClick={() => removeLeg(leg.key)}
                        aria-label="Quitar seleccion"
                      >
                        ×
                      </button>
                      <div className="cupon-sidebar-leg-text">
                        <span className="cupon-sidebar-leg-match">
                          {leg.label.split(" — ")[0]}
                        </span>
                        <span className="cupon-sidebar-leg-pick">
                          {leg.label.split(" — ")[1] ?? leg.label}
                        </span>
                      </div>
                      <span className="cupon-sidebar-leg-odds">
                        {formatCuota(leg.probabilidad)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {legs.length > 0 && (
              <div className="cupon-sidebar-form">
                {tipo === "sistema" && (
                  <label className="cupon-sidebar-stake">
                    Sistema k
                    <input
                      type="number"
                      min={2}
                      max={legs.length}
                      value={sistemaK}
                      onChange={(e) => setSistemaK(e.target.value)}
                    />
                  </label>
                )}
                <label className="cupon-sidebar-stake">
                  {etiquetaImporte(tipo)}
                  <input
                    type="number"
                    min="1"
                    step="0.5"
                    value={importe}
                    onChange={(e) => setImporte(e.target.value)}
                  />
                </label>

                <CuponTotals
                  tipo={tipo}
                  importe={importeNum}
                  numLegs={legs.length}
                  sistemaK={Number(sistemaK) || 2}
                  resultado={resultado}
                />

                {error && <div className="alert error">{error}</div>}
              </div>
            )}
          </div>

          {legs.length > 0 && (
            <footer className="cupon-sidebar-footer">
              <button
                type="button"
                className="cupon-sidebar-cta"
                onClick={generarPronostico}
                disabled={loading}
              >
                {loading ? "Generando..." : "Generar pronostico"}
              </button>
            </footer>
          )}
        </>
      )}
    </aside>
  );
}
