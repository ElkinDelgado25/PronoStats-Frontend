import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PronosticoSlip from "../components/PronosticoSlip";
import { boletosApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { codigoPronostico } from "../components/PronosticoSlip";
import type { Boleto } from "../types";

/** Vista del pronostico generado a partir del UUID del boleto. */
export default function PronosticoPage() {
  const { uuid } = useParams();
  const { sesionActiva } = useAuth();
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [pagando, setPagando] = useState(false);

  useEffect(() => {
    if (!uuid) {
      setError("UUID no valido");
      setLoading(false);
      return;
    }
    boletosApi
      .consult(uuid)
      .then(setBoleto)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }, [uuid]);

  async function pagar() {
    if (!boleto || boleto.pagado) return;
    if (!sesionActiva) {
      setError("Inicia sesion para pagar este pronostico.");
      return;
    }
    setPagando(true);
    setError("");
    try {
      const updated = await boletosApi.pay(boleto.uuid);
      setBoleto(updated);
    } catch (err) {
      setError(extractError(err, "No se pudo pagar el pronostico"));
    } finally {
      setPagando(false);
    }
  }

  if (loading) return <div className="container center-note">Cargando pronostico...</div>;
  if (error && !boleto) {
    return (
      <div className="container">
        <div className="alert error">{error}</div>
        <Link to="/consulta-boleto">Consultar otro boleto</Link>
      </div>
    );
  }
  if (!boleto) return null;

  return (
    <div className="container pronostico-page">
      <p>
        <Link to="/home" state={{ openCupon: true }}>&larr; Volver al cupon</Link>
      </p>
      <h1>Tu pronostico {codigoPronostico(boleto.uuid)}</h1>
      <p className="muted">
        Este es el comprobante de lo que elegiste. Guarda el codigo o el UUID para consultar si
        ganaste o perdiste.
      </p>
      {error && <div className="alert error">{error}</div>}
      <div className="pronostico-page-layout">
        <PronosticoSlip boleto={boleto} />
        <div className="pronostico-page-actions card">
          <h3>Acciones</h3>
          {!boleto.pagado && (
            sesionActiva ? (
              <button type="button" onClick={() => void pagar()} disabled={pagando}>
                {pagando ? "Pagando..." : "Pagar ahora"}
              </button>
            ) : (
              <Link to="/login" className="button-link">
                Inicia sesion para pagar
              </Link>
            )
          )}
          <Link to={`/consulta-boleto?uuid=${boleto.uuid}`} className="mock-link">
            Consultar resultado
          </Link>
          <button
            type="button"
            className="secondary"
            onClick={() => navigator.clipboard.writeText(boleto.uuid)}
          >
            Copiar UUID
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => navigator.clipboard.writeText(codigoPronostico(boleto.uuid))}
          >
            Copiar codigo {codigoPronostico(boleto.uuid)}
          </button>
        </div>
      </div>
    </div>
  );
}
