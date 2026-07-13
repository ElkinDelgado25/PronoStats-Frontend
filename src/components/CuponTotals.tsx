import type { CombinadaCalcularOut, TipoCombinada } from "../types";
import { ayudaTipoApuesta, beneficioNeto, etiquetaImporte, formatMoney } from "../utils/cuponCalculo";

interface Props {
  tipo: TipoCombinada;
  importe: number;
  numLegs: number;
  sistemaK?: number;
  resultado: CombinadaCalcularOut | null;
}

export default function CuponTotals({ tipo, importe, numLegs, sistemaK, resultado }: Props) {
  const neto = resultado ? beneficioNeto(resultado) : 0;
  const mostrarDesglose =
    resultado != null &&
    resultado.selecciones.length > 0 &&
    (tipo === "individual" || tipo === "multiple");

  return (
    <div className="cupon-totals-block">
      <p className="cupon-totals-help">{ayudaTipoApuesta(tipo, numLegs, sistemaK)}</p>

      {mostrarDesglose && (
        <ul className="cupon-totals-singles">
          {resultado.selecciones.map((sel) => (
            <li key={`${sel.partido_id}-${sel.categoria}-${sel.seleccion}`}>
              <span className="cupon-totals-single-label">{sel.seleccion_label}</span>
              <span className="cupon-totals-single-math">
                {formatMoney(importe)} x {sel.cuota.toFixed(2)} ={" "}
                <strong>{formatMoney(importe * sel.cuota)}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="cupon-sidebar-totals">
        {resultado?.cuota_combinada != null && tipo === "multiple" && (
          <div className="cupon-sidebar-row">
            <span className="muted">Suma de cuotas</span>
            <strong>{resultado.cuota_combinada.toFixed(2)}</strong>
          </div>
        )}

        {tipo === "individual" && numLegs > 1 && (
          <div className="cupon-sidebar-row">
            <span className="muted">{etiquetaImporte(tipo)}</span>
            <strong>
              {formatMoney(importe)} x {numLegs} = {formatMoney(importe * numLegs)}
            </strong>
          </div>
        )}

        {tipo === "sistema" && resultado && (
          <div className="cupon-sidebar-row">
            <span className="muted">Combinaciones</span>
            <strong>{resultado.num_pronosticos}</strong>
          </div>
        )}

        <div className="cupon-sidebar-row">
          <span className="muted">Total a pagar</span>
          <strong>{formatMoney(resultado?.valor_total ?? importe)}</strong>
        </div>

        {resultado && (
          <>
            <div className="cupon-sidebar-row">
              <span className="muted">Retorno si ganas</span>
              <strong>{formatMoney(resultado.ganancia_potencial)}</strong>
            </div>
            <div className="cupon-sidebar-row highlight">
              <span className="muted">Ganancia neta</span>
              <strong>{formatMoney(neto)}</strong>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
