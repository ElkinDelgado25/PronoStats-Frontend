import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { boletosApi, walletApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Boleto, Cartera } from "../types";
import { BalanceHistoryChart, MonthlyNetProfitChart } from "../components/StatsCharts";

type StripeStatus = {
  configurado: boolean;
  webhook_configurado: boolean;
  confirm_fallback: boolean;
  moneda: string;
  deposito_minimo: number;
};

export default function CarteraPage() {
  const { sesionActiva, authDesactivado } = useAuth();
  const isDevelopment = import.meta.env.DEV;
  const [searchParams, setSearchParams] = useSearchParams();
  const [cartera, setCartera] = useState<Cartera | null>(null);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [stripeStatus, setStripeStatus] = useState<StripeStatus | null>(null);
  const [monto, setMonto] = useState("50");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(true);
  const [pagando, setPagando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  const { totalApostado, totalGanado, roi, balanceData, monthlyData, winRateByMarket, hasData } = useMemo(() => {
    let stakeSum = 0;
    let payoutSum = 0;
    const resolvedBoletos = boletos.filter((b) => b.estado !== "pendiente" && b.estado !== "cancelado");

    resolvedBoletos.forEach((b) => {
      stakeSum += b.valor_total;
      payoutSum += b.ganancia_real ?? 0;
    });

    const roiVal = stakeSum > 0 ? ((payoutSum - stakeSum) / stakeSum) * 100 : 0.0;

    const sortedMovs = cartera?.movimientos ? [...cartera.movimientos].reverse() : [];
    const balData = sortedMovs.map((m) => ({
      date: new Date(m.creado_en).toLocaleDateString("es", { day: "2-digit", month: "2-digit" }),
      saldo: m.saldo_despues,
    }));

    const profitByMonth: Record<string, number> = {};
    boletos.forEach((b) => {
      if (b.estado === "pendiente" || b.estado === "cancelado") return;
      const date = new Date(b.creado_en);
      const key = date.toLocaleString("es", { month: "short", year: "2-digit" });
      const profit = (b.ganancia_real ?? 0) - b.valor_total;
      profitByMonth[key] = (profitByMonth[key] ?? 0) + profit;
    });
    const monData = Object.entries(profitByMonth).map(([month, ganancia]) => ({
      month,
      ganancia,
    }));

    const marketCounts: Record<string, { total: number; correct: number }> = {};
    const CATEGORIA_LABELS: Record<string, string> = {
      match_result: "1X2 (Resultado)",
      total_goals: "Total goles",
      btts: "Ambos marcan",
      goal_timing: "Minuto del gol",
      first_scorer: "Primer gol",
      double_chance: "Doble oportunidad",
    };

    boletos.forEach((b) => {
      if (b.estado === "pendiente" || b.estado === "cancelado" || !b.detalle_liquidacion) return;
      const legsList = (b.detalle_liquidacion as any).legs || [];
      legsList.forEach((leg: any) => {
        const cat = leg.categoria;
        const res = leg.resultado;
        if (!marketCounts[cat]) {
          marketCounts[cat] = { total: 0, correct: 0 };
        }
        marketCounts[cat].total += 1;
        if (res === "ganado") {
          marketCounts[cat].correct += 1;
        }
      });
    });

    const winRate = Object.entries(marketCounts).map(([cat, counts]) => ({
      name: CATEGORIA_LABELS[cat] || cat,
      rate: Math.round((counts.correct / counts.total) * 100),
      total: counts.total,
      correct: counts.correct,
    }));

    const ok = balData.length > 0 || monData.length > 0;

    return {
      totalApostado: stakeSum,
      totalGanado: payoutSum,
      roi: roiVal,
      balanceData: balData,
      monthlyData: monData,
      winRateByMarket: winRate,
      hasData: ok,
    };
  }, [boletos, cartera]);

  const cargar = useCallback(() => {
    if (!sesionActiva) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.all([walletApi.balance(), boletosApi.mine()])
      .then(([c, b]) => {
        setCartera(c);
        setBoletos(b);
      })
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
    walletApi.stripeStatus().then(setStripeStatus).catch(() => setStripeStatus(null));
  }, [sesionActiva]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  useEffect(() => {
    const pago = searchParams.get("pago");
    const sessionId = searchParams.get("session_id");

    if (pago === "ok" && sessionId && sesionActiva) {
      const confirmarPago = async () => {
        setConfirmando(true);
        setError("");

        try {
          const res = await walletApi.confirmStripeSession(sessionId);
          setInfo(res.mensaje);
          cargar();
          return;
        } catch {
          // En produccion el webhook acredita el saldo. Esperamos unos segundos
          // para cubrir el retraso normal entre Stripe, Render y la interfaz.
          for (let intento = 0; intento < 6; intento += 1) {
            if (intento > 0) {
              await new Promise((resolve) => window.setTimeout(resolve, 2500));
            }
            try {
              const saldoActual = await walletApi.balance();
              setCartera(saldoActual);
              const acreditado = saldoActual.movimientos.some(
                (movimiento) => movimiento.referencia_externa === sessionId,
              );
              if (acreditado) {
                setInfo("Pago acreditado correctamente en tu cartera.");
                cargar();
                return;
              }
            } catch {
              // La API puede estar iniciando; el siguiente intento reintentara la consulta.
            }
          }

          setInfo(
            "Pago en verificacion. El saldo se actualizara cuando Stripe entregue el webhook. " +
              "Si no aparece en un minuto, revisa la configuracion del webhook.",
          );
        } finally {
          setConfirmando(false);
          setSearchParams({}, { replace: true });
        }
      };

      void confirmarPago();
      return;
    }

    if (pago === "cancelado") {
      setInfo("Pago cancelado. No se realizo ningun cargo.");
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, sesionActiva, cargar]);

  async function depositarMock() {
    setError("");
    try {
      const recarga = await walletApi.recharge(Number(monto), "mock");
      if (recarga.status === "error") {
        setError(recarga.message);
        return;
      }
      setInfo(recarga.message);
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function depositarStripe() {
    setError("");
    setInfo("");
    setPagando(true);
    try {
      const recarga = await walletApi.recharge(Number(monto), "stripe");
      if (recarga.status !== "pending" || !recarga.redirect_url) {
        setError(recarga.message);
        setPagando(false);
        return;
      }
      window.location.assign(recarga.redirect_url);
    } catch (err) {
      setError(extractError(err));
      setPagando(false);
    }
  }

  if (!sesionActiva) {
    return (
      <div className="container">
        <h1>Cartera</h1>
        <div className="card">
          <h2>Saldo disponible: $0.00</h2>
          <hr />
          <p className="muted">{authDesactivado ? "Activa sesion real para administrar tu saldo." : "Inicia sesion para administrar tu saldo."}</p>
          <div className="row" style={{ gap: "0.75rem", flexWrap: "wrap" }}>
            <Link to="/login" className="button-link">Iniciar sesion</Link>
            <Link to="/register" className="secondary button-link">Registrarse</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Cartera</h1>
      <p className="muted">Gestiona tu saldo, movimientos y el estado de tus boletos.</p>

      {error && <div className="alert error" role="alert">{error}</div>}
      {info && <div className="alert success" role="status">{info}</div>}
      {confirmando && <div className="alert warn" role="status">Confirmando pago con Stripe...</div>}

      {isDevelopment && (
        <details className="card" style={{ marginBottom: "1rem" }}>
          <summary>Diagnóstico de pagos (solo desarrollo)</summary>
          {stripeStatus ? (
            <ul className="stripe-status-list">
              <li>Clave secreta: <strong>{stripeStatus.configurado ? "Configurada" : "Falta configurar"}</strong></li>
              <li>Webhook: <strong>{stripeStatus.webhook_configurado ? "Configurado" : "No configurado"}</strong></li>
              <li>Confirmación local: <strong>{stripeStatus.confirm_fallback ? "Activa" : "Desactivada"}</strong></li>
            </ul>
          ) : (
            <p className="muted">Consultando configuración...</p>
          )}
        </details>
      )}

      {loading ? (
        <div className="center-note">Cargando...</div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: "1rem" }}>
            <h2 style={{ margin: 0 }}>Saldo disponible</h2>
            <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--primary)" }}>
              ${cartera?.saldo.toFixed(2) ?? "0.00"}
            </p>
            <div className="row" style={{ gap: "0.5rem", flexWrap: "wrap" }}>
              <input
                type="number"
                aria-label="Monto de recarga"
                min={stripeStatus?.deposito_minimo ?? 5}
                step="1"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                style={{ width: "6rem" }}
              />
              {isDevelopment && <button onClick={depositarMock}>Ingresar (mock)</button>}
              <button
                className="secondary"
                onClick={depositarStripe}
                disabled={pagando || !stripeStatus?.configurado}
                title={
                  stripeStatus?.configurado
                    ? "Pagar con tarjeta de prueba"
                    : "Configura STRIPE_SECRET_KEY en el backend"
                }
              >
                {pagando ? "Redirigiendo..." : "Pagar con Stripe"}
              </button>
            </div>
            {!isDevelopment && (
              <p className="muted" style={{ marginBottom: 0 }}>
                Las recargas de prueba directas solo estan disponibles en desarrollo. Usa Stripe
                para recargas en este sitio.
              </p>
            )}
          </div>

          <div className="card" style={{ marginBottom: "1rem" }}>
            <h2 style={{ marginTop: 0 }}>Rendimiento Financiero</h2>
            <div className="grid cols-3" style={{ marginBottom: "1.5rem", gap: "1rem" }}>
              <div className="card" style={{ background: "var(--bg-elev-2)", padding: "1rem" }}>
                <span className="muted" style={{ fontSize: "0.85rem", display: "block", marginBottom: "0.25rem" }}>
                  Retorno de Inversion (ROI)
                </span>
                <strong style={{ fontSize: "1.6rem", color: roi >= 0 ? "var(--primary)" : "var(--danger)" }}>
                  {roi >= 0 ? "+" : ""}{roi.toFixed(2)}%
                </strong>
              </div>
              <div className="card" style={{ background: "var(--bg-elev-2)", padding: "1rem" }}>
                <span className="muted" style={{ fontSize: "0.85rem", display: "block", marginBottom: "0.25rem" }}>
                  Total Apostado (Resueltos)
                </span>
                <strong style={{ fontSize: "1.6rem" }}>
                  ${totalApostado.toFixed(2)}
                </strong>
              </div>
              <div className="card" style={{ background: "var(--bg-elev-2)", padding: "1rem" }}>
                <span className="muted" style={{ fontSize: "0.85rem", display: "block", marginBottom: "0.25rem" }}>
                  Total Retornado
                </span>
                <strong style={{ fontSize: "1.6rem", color: "var(--primary)" }}>
                  ${totalGanado.toFixed(2)}
                </strong>
              </div>
            </div>

            {hasData ? (
              <div className="grid cols-2" style={{ gap: "1.5rem" }}>
                <div>
                  <h4 style={{ margin: "0 0 0.5rem" }}>Evolucion del Saldo Reciente</h4>
                  <BalanceHistoryChart data={balanceData} />
                </div>
                <div>
                  <h4 style={{ margin: "0 0 0.5rem" }}>Ganancias Netas por Mes</h4>
                  <MonthlyNetProfitChart data={monthlyData} />
                </div>
              </div>
            ) : (
              <p className="muted" style={{ textAlign: "center", margin: "1rem 0" }}>
                Realiza depositos y liquida boletos para visualizar tus graficos de rendimiento.
              </p>
            )}

            {winRateByMarket.length > 0 && (
              <div style={{ marginTop: "1.5rem" }}>
                <h4 style={{ margin: "0 0 0.75rem" }}>Tasa de Acierto por Mercado</h4>
                <div className="row" style={{ gap: "1rem", flexWrap: "wrap" }}>
                  {winRateByMarket.map((m) => (
                    <div key={m.name} className="card" style={{ flex: "1 1 180px", padding: "0.75rem", background: "var(--bg-elev-2)" }}>
                      <div className="row" style={{ justifyContent: "space-between", marginBottom: "0.25rem" }}>
                        <span>{m.name}</span>
                        <strong>{m.rate}%</strong>
                      </div>
                      <div style={{ height: "6px", background: "var(--bg-elev)", borderRadius: "3px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${m.rate}%`, background: "var(--primary)" }} />
                      </div>
                      <span className="muted" style={{ fontSize: "0.75rem", display: "block", marginTop: "0.25rem" }}>
                        {m.correct} de {m.total} selecciones
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid cols-2">
            <div className="card">
              <h3>Movimientos</h3>
              {cartera?.movimientos.length === 0 ? (
                <p className="muted">Sin movimientos</p>
              ) : (
                <ul className="cupon-list">
                  {cartera?.movimientos.map((m) => (
                    <li key={m.id} className="cupon-item">
                      <div>
                        <strong>{m.descripcion}</strong>
                        <div className="muted">{new Date(m.creado_en).toLocaleString("es")}</div>
                      </div>
                      <span style={{ color: m.monto >= 0 ? "var(--primary)" : "var(--danger)" }}>
                        {m.monto >= 0 ? "+" : ""}
                        {m.monto.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <h3>Mis boletos</h3>
              {boletos.length === 0 ? (
                <p className="muted">
                  Sin boletos. <Link to="/home" state={{ openCupon: true }}>Armar cupon</Link>
                </p>
              ) : (
                <ul className="cupon-list">
                  {boletos.map((b) => (
                    <li key={b.uuid} className="cupon-item">
                      <div>
                        <Link to={`/pronostico/${b.uuid}`}>
                          <code>{b.codigo_pronostico ?? b.uuid.slice(0, 8)}</code>
                        </Link>
                        <div className="muted">
                          {b.tipo} — {b.estado} — {b.pagado ? "pagado" : "no pagado"}
                        </div>
                      </div>
                      <span>${b.valor_total.toFixed(2)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <aside className="card responsible-play" aria-label="Juego responsable">
            <h3>Juego responsable</h3>
            <p className="muted">
              Juega con moderación. Define un presupuesto y no apuestes dinero que necesites para
              gastos esenciales.
            </p>
            <p className="muted">
              Si necesitas apoyo, pausa tu actividad y busca orientación profesional local.
            </p>
          </aside>
        </>
      )}
    </div>
  );
}
