import type { CombinadaCalcularOut, TipoCombinada } from "../types";

/** Etiqueta del campo de importe segun tipo de apuesta (como casa de apuestas). */
export function etiquetaImporte(tipo: TipoCombinada): string {
  if (tipo === "individual") return "Apuesta por seleccion";
  if (tipo === "sistema") return "Apuesta por combinacion";
  return "Apuesta combinada";
}

/** Texto corto que explica como se calcula el pago y la ganancia. */
export function ayudaTipoApuesta(tipo: TipoCombinada, numLegs: number, sistemaK?: number): string {
  if (tipo === "individual") {
    return `Apuestas simples: pagas el mismo monto en cada una de las ${numLegs} selecciones. Retorno = suma de (apuesta x cuota).`;
  }
  if (tipo === "multiple") {
    return "Combinada: un solo pago. Todas deben acertar. Retorno = suma de (apuesta x cuota) de cada seleccion.";
  }
  const k = sistemaK ?? 2;
  return `Sistema ${k} de ${numLegs}: pagas por cada sub-combinacion. Ganas por cada grupo de ${k} que acierte.`;
}

export function beneficioNeto(resultado: CombinadaCalcularOut): number {
  if (resultado.beneficio_neto != null) return resultado.beneficio_neto;
  return round2(resultado.ganancia_potencial - resultado.valor_total);
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Retorno de una apuesta simple: apuesta x cuota. */
export function retornoSimple(apuesta: number, cuota: number): number {
  return round2(apuesta * cuota);
}

/** Cuota combinada como producto de cuotas (referencia visual; el backend usa probabilidades). */
export function cuotaProducto(cuotas: number[]): number {
  if (!cuotas.length) return 0;
  return round2(cuotas.reduce((acc, c) => acc * c, 1));
}

export function formatMoney(n: number): string {
  return `$${n.toFixed(2)}`;
}
