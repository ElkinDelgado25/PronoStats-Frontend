/** Pronosticos generados sin sesion, persistidos localmente. */

const STORAGE_KEY = "pronostats_guest_boletos";

export function loadGuestBoletoIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function saveGuestBoletoId(uuid: string): void {
  const ids = loadGuestBoletoIds();
  if (ids.includes(uuid)) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify([uuid, ...ids].slice(0, 50)));
}

export function clearGuestBoletoIds(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Estado visible en historial:
 * - pendiente: codigo generado, aun no pagado
 * - pagado: ya debitado (en juego o ganado)
 * - perdido / cancelado
 */
export type EstadoHistorial = "pendiente" | "pagado" | "ganado" | "perdido" | "cancelado";

export function estadoHistorial(boleto: {
  pagado?: boolean;
  estado: string;
}): EstadoHistorial {
  if (boleto.estado === "cancelado") return "cancelado";
  if (boleto.estado === "perdido") return "perdido";
  if (boleto.estado === "ganado") return "ganado";
  if (boleto.pagado === false) return "pendiente";
  return "pagado";
}

export const ESTADO_HISTORIAL_LABEL: Record<EstadoHistorial, string> = {
  pendiente: "Pendiente",
  pagado: "En juego",
  ganado: "Ganado",
  perdido: "Perdido",
  cancelado: "Cancelado",
};
