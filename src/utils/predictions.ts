import type { CategoriaApuesta, Partido, Prediccion, PrediccionCategoria } from "../types";

export const etiquetaPronostico: Record<string, string> = {
  local: "Gana el local",
  empate: "Empate",
  visitante: "Gana el visitante",
  si: "Ambos marcan",
  no: "No ambos marcan",
  "over_2.5": "Mas de 2.5 goles",
  "under_2.5": "Menos de 2.5 goles",
  sin_goles: "Sin goles",
};

export const etiquetaCategoria: Record<CategoriaApuesta, string> = {
  match_result: "Resultado 1X2",
  total_goals: "Total goles",
  btts: "Ambos marcan (BTTS)",
  goal_timing: "Timing de goles",
  first_scorer: "Primer gol",
  double_chance: "Doble oportunidad",
};

export const descripcionCategoria: Record<CategoriaApuesta, string> = {
  match_result: "Probabilidades de victoria local, empate o visitante.",
  total_goals: "Over/Under por lineas de goles (0.5, 1.5, 2.5, 3.5).",
  btts: "Si ambos equipos marcan al menos un gol.",
  goal_timing: "Periodo del partido con mayor probabilidad de gol.",
  first_scorer: "Que equipo marca el primer gol (o partido sin goles).",
  double_chance: "Combinacion de dos resultados del 1X2 (solo en cupon combinadas).",
};

export const camposCategoria: Record<CategoriaApuesta, string[]> = {
  match_result: [
    "categoria, pronostico, confianza, modelo_version",
    "probabilidades: local, empate, visitante",
    "factores: equipo, forma_reciente, promedio_goles_favor, promedio_goles_contra",
  ],
  total_goals: [
    "categoria, pronostico, confianza, modelo_version",
    "probabilidades: over_0_5, under_0_5, over_1_5, under_1_5, over_2_5, under_2_5, over_3_5, under_3_5",
    "factores: lambda_local, lambda_visitante",
  ],
  btts: [
    "categoria, pronostico, confianza, modelo_version",
    "probabilidades: si, no",
    "factores: p_local_marca, p_visitante_marca",
  ],
  goal_timing: [
    "categoria, pronostico, confianza, modelo_version",
    "probabilidades: 0-15, 16-30, 31-45, 46-60, 61-75, 76-90",
    "factores: lambda_total_esperada, nota",
  ],
  first_scorer: [
    "categoria, pronostico, confianza, modelo_version",
    "probabilidades: local, visitante, sin_goles",
    "factores: lambda_local, lambda_visitante",
  ],
  double_chance: [
    "categoria, seleccion, probabilidad, cuota",
    "probabilidades: local_o_empate, visitante_o_empate, local_o_visitante",
    "derivado del pronostico 1X2",
  ],
};

export const ordenCategorias: CategoriaApuesta[] = [
  "match_result",
  "total_goals",
  "btts",
  "goal_timing",
  "first_scorer",
];

export function etiquetaProb(clave: string, partido: Partido): string {
  if (clave === "local") return partido.local.nombre;
  if (clave === "visitante") return partido.visitante.nombre;
  if (clave.startsWith("over_")) return `Over ${clave.replace("over_", "").replace("_", ".")}`;
  if (clave.startsWith("under_")) return `Under ${clave.replace("under_", "").replace("_", ".")}`;
  if (clave === "empate") return "Empate";
  if (clave === "si") return "Si";
  if (clave === "no") return "No";
  if (clave === "sin_goles") return "Sin goles";
  if (clave === "local_o_empate") return "Local o empate";
  if (clave === "visitante_o_empate") return "Visitante o empate";
  if (clave === "local_o_visitante") return "Local o visitante";
  if (/^\d+-\d+$/.test(clave)) return `${clave} min`;
  return clave;
}

export function prediccion1x2DesdeCategoria(
  partidoId: number,
  cat: PrediccionCategoria,
): Prediccion | null {
  if (cat.categoria !== "match_result") return null;
  const { local, empate, visitante } = cat.probabilidades;
  if (local === undefined || empate === undefined || visitante === undefined) return null;
  return {
    partido_id: partidoId,
    prob_local: local,
    prob_empate: empate,
    prob_visitante: visitante,
    pronostico: cat.pronostico as Prediccion["pronostico"],
    confianza: cat.confianza,
    modelo_version: cat.modelo_version,
    factores: cat.factores.map((f) => ({
      equipo: String(f.equipo ?? ""),
      forma_reciente: Number(f.forma_reciente ?? 0),
      promedio_goles_favor: Number(f.promedio_goles_favor ?? 0),
      promedio_goles_contra: Number(f.promedio_goles_contra ?? 0),
    })),
  };
}
