/** Pronosticos generados sin sesion (cashout), persistidos localmente. */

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

/** Estado visible en historial: cashout | pagado | perdido | cancelado */
export type EstadoHistorial = "cashout" | "pagado" | "perdido" | "cancelado";

export function estadoHistorial(boleto: {
  pagado?: boolean;
  estado: string;
}): EstadoHistorial {
  if (boleto.estado === "cancelado") return "cancelado";
  if (boleto.estado === "perdido") return "perdido";
  if (boleto.pagado === false) return "cashout";
  return "pagado";
}

export const ESTADO_HISTORIAL_LABEL: Record<EstadoHistorial, string> = {
  cashout: "Cashout",
  pagado: "Pagado",
  perdido: "Perdido",
  cancelado: "Cancelado",
};
