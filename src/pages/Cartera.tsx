import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { boletosApi, walletApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Boleto, Cartera } from "../types";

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
      setConfirmando(true);
      walletApi
        .confirmStripeSession(sessionId)
        .then((res) => {
          setInfo(res.mensaje);
          cargar();
        })
        .catch((err) => {
          setError(
            extractError(
              err,
              "Pago recibido. Si el saldo no aparece, ejecuta stripe listen o intenta refrescar.",
            ),
          );
        })
        .finally(() => {
          setConfirmando(false);
          setSearchParams({}, { replace: true });
        });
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
      await walletApi.deposit(Number(monto), "mock");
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
      const checkout = await walletApi.createStripeCheckout(Number(monto));
      window.location.href = checkout.url;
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
              <button onClick={depositarMock}>Ingresar (mock)</button>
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
                  Sin boletos. <Link to="/cupon">Armar cupon</Link>
                </p>
              ) : (
                <ul className="cupon-list">
                  {boletos.map((b) => (
                    <li key={b.uuid} className="cupon-item">
                      <div>
                        <Link to={`/consulta-boleto?uuid=${b.uuid}`}>
                          <code>{b.uuid.slice(0, 8)}...</code>
                        </Link>
                        <div className="muted">
                          {b.tipo} — {b.estado}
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
