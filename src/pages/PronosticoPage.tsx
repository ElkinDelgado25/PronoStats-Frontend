import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PronosticoSlip from "../components/PronosticoSlip";
import { boletosApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { codigoPronostico } from "../components/PronosticoSlip";
import type { Boleto } from "../types";

/** Vista del pronostico generado a partir del UUID del boleto. */
export default function PronosticoPage() {
  const { uuid } = useParams();
  const [boleto, setBoleto] = useState<Boleto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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

  if (loading) return <div className="container center-note">Cargando pronostico...</div>;
  if (error) {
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
      <div className="pronostico-page-layout">
        <PronosticoSlip boleto={boleto} />
        <div className="pronostico-page-actions card">
          <h3>Acciones</h3>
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
