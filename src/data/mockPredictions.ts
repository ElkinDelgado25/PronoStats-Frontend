import type { CategoriaApuesta, Partido, Prediccion, PrediccionCategoria } from "../types";

export const MOCK_PARTIDO: Partido = {
  id: 0,
  liga_id: 1,
  fecha: "2026-07-15T20:00:00",
  estado: "programado",
  local: { id: 1, nombre: "Real Madrid", liga_id: 1, escudo_url: null },
  visitante: { id: 2, nombre: "Barcelona", liga_id: 1, escudo_url: null },
  resultado: null,
};

export const MOCK_PREDICCION_1X2: Prediccion = {
  partido_id: 0,
  prob_local: 0.42,
  prob_empate: 0.28,
  prob_visitante: 0.3,
  pronostico: "local",
  confianza: 0.42,
  modelo_version: "v1-mock",
  factores: [
    {
      equipo: "Real Madrid",
      forma_reciente: 0.72,
      promedio_goles_favor: 2.1,
      promedio_goles_contra: 0.9,
    },
    {
      equipo: "Barcelona",
      forma_reciente: 0.65,
      promedio_goles_favor: 1.8,
      promedio_goles_contra: 1.1,
    },
  ],
};

export const MOCK_PREDICCIONES: PrediccionCategoria[] = [
  {
    categoria: "match_result",
    pronostico: "local",
    confianza: 0.42,
    probabilidades: { local: 0.42, empate: 0.28, visitante: 0.3 },
    modelo_version: "v1-mock",
    factores: MOCK_PREDICCION_1X2.factores.map((f) => ({ ...f })),
  },
  {
    categoria: "total_goals",
    pronostico: "over_2.5",
    confianza: 0.58,
    probabilidades: {
      over_0_5: 0.92,
      under_0_5: 0.08,
      over_1_5: 0.78,
      under_1_5: 0.22,
      over_2_5: 0.58,
      under_2_5: 0.42,
      over_3_5: 0.35,
      under_3_5: 0.65,
    },
    modelo_version: "v1-mock-poisson",
    factores: [{ lambda_local: 1.65, lambda_visitante: 1.42 }],
  },
  {
    categoria: "btts",
    pronostico: "si",
    confianza: 0.61,
    probabilidades: { si: 0.61, no: 0.39 },
    modelo_version: "v1-mock-poisson",
    factores: [{ p_local_marca: 0.81, p_visitante_marca: 0.76 }],
  },
  {
    categoria: "goal_timing",
    pronostico: "0-15",
    confianza: 0.22,
    probabilidades: {
      "0-15": 0.22,
      "16-30": 0.18,
      "31-45": 0.2,
      "46-60": 0.15,
      "61-75": 0.13,
      "76-90": 0.12,
    },
    modelo_version: "v1-mock-heuristic",
    factores: [
      {
        lambda_total_esperada: 3.07,
        nota: "Distribucion fija por periodo (sin minutos reales en el dataset)",
      },
    ],
  },
  {
    categoria: "first_scorer",
    pronostico: "local",
    confianza: 0.38,
    probabilidades: { local: 0.38, visitante: 0.33, sin_goles: 0.29 },
    modelo_version: "v1-mock-poisson",
    factores: [{ lambda_local: 1.65, lambda_visitante: 1.42 }],
  },
];

export function getMockPrediccion(categoria: CategoriaApuesta): PrediccionCategoria {
  return MOCK_PREDICCIONES.find((p) => p.categoria === categoria)!;
}

export function mergeConMocks(predicciones: PrediccionCategoria[]): {
  items: PrediccionCategoria[];
  usaMock: boolean;
} {
  const porCategoria = new Map(predicciones.map((p) => [p.categoria, p]));
  const items = MOCK_PREDICCIONES.map(
    (mock) => porCategoria.get(mock.categoria) ?? mock,
  );
  const usaMock = items.some(
    (item, i) => item === MOCK_PREDICCIONES[i] && !porCategoria.has(item.categoria),
  );
  return { items, usaMock };
}
