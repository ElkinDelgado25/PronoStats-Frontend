import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PronosticoSlip, { codigoPronostico } from "../components/PronosticoSlip";
import { boletosApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { Boleto } from "../types";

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
      setError("Ingresa el UUID o codigo PRN-XXXXXXXX");
      return;
    }
    setLoading(true);
    setError("");
    setBoleto(null);
    try {
      const res = await boletosApi.consult(ticket);
      setBoleto(res);
    } catch (err) {
      setError(extractError(err, "Pronostico no encontrado"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <p>
        <Link to="/home" state={{ openCupon: true }}>&larr; Volver al cupon</Link>
      </p>
      <h1>Consulta tu pronostico</h1>
      <p className="muted">
        Pega el UUID o busca por codigo PRN. Veras el cupon completo con cada seleccion y si
        ganaste o perdiste.
      </p>

      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="row" style={{ gap: "0.5rem" }}>
          <input
            placeholder="UUID o codigo PRN-XXXXXXXX"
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
        <div className="pronostico-page-layout" style={{ marginTop: "1.5rem" }}>
          <PronosticoSlip boleto={boleto} />
          <div className="card">
            <h3>Enlace directo</h3>
            <p className="muted">
              Codigo: <strong>{codigoPronostico(boleto.uuid)}</strong>
            </p>
            <Link to={`/pronostico/${boleto.uuid}`}>Ver pagina del pronostico</Link>
          </div>
        </div>
      )}
    </div>
  );
}
