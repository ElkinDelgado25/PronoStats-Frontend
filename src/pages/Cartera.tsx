import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { boletosApi, walletApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Boleto, Cartera } from "../types";

export default function CarteraPage() {
  const { sesionActiva, authDesactivado } = useAuth();
  const [cartera, setCartera] = useState<Cartera | null>(null);
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [monto, setMonto] = useState("50");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  function cargar() {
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
  }

  useEffect(cargar, [sesionActiva]);

  async function depositar() {
    try {
      await walletApi.deposit(Number(monto), "mock");
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  if (!sesionActiva) {
    return (
      <div className="container">
        <h1>Cartera</h1>
        <div className="alert warn">
          {authDesactivado
            ? "Activa sesion real para usar la cartera (AUTH_DISABLED=false)."
            : "Inicia sesion para ver tu saldo."}
        </div>
        <Link to="/login">Ir a login</Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Cartera</h1>
      <p className="muted">
        Ingreso de saldo (mock por ahora). Stripe se conectara en <code>POST /wallet/depositos</code> con
        metodo stripe.
      </p>

      {error && <div className="alert error">{error}</div>}
      {loading ? (
        <div className="center-note">Cargando...</div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: "1rem" }}>
            <h2 style={{ margin: 0 }}>Saldo disponible</h2>
            <p style={{ fontSize: "2rem", fontWeight: 800, color: "var(--primary)" }}>
              ${cartera?.saldo.toFixed(2) ?? "0.00"}
            </p>
            <div className="row" style={{ gap: "0.5rem" }}>
              <input
                type="number"
                min="1"
                value={monto}
                onChange={(e) => setMonto(e.target.value)}
                style={{ width: "6rem" }}
              />
              <button onClick={depositar}>Ingresar (mock)</button>
              <button className="secondary" disabled title="Proximamente con Stripe">
                Stripe (proximo)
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
        </>
      )}
    </div>
  );
}
