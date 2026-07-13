/** Convierte probabilidad [0,1] a cuota decimal (estilo casa de apuestas). */
export function probToCuota(prob: number | undefined): number {
  if (prob == null || prob <= 0) return 0;
  return Math.round((1 / prob) * 100) / 100;
}

export function formatCuota(prob: number | undefined): string {
  const c = probToCuota(prob);
  return c > 0 ? c.toFixed(2) : "-";
}
