import type { CategoriaApuesta, Partido, Prediccion, PrediccionCategoria } from "../types";
import { urlBandera } from "../utils/leagueFlags";

const ESCUDO_ARG = urlBandera("Argentina");

/** Ejemplo de futbol del dataset: Liga Profesional (Argentina). */
export const MOCK_PARTIDO: Partido = {
  id: 0,
  liga_id: 1,
  fecha: "2026-07-15T20:00:00",
  estado: "programado",
  local: { id: 1, nombre: "River Plate", liga_id: 1, escudo_url: ESCUDO_ARG },
  visitante: { id: 2, nombre: "Boca Juniors", liga_id: 1, escudo_url: ESCUDO_ARG },
  resultado: null,
};

export const MOCK_LIGA = {
  id: 1,
  nombre: "Liga Profesional",
  pais: "Argentina",
  temporada: "2026",
  escudo_url: ESCUDO_ARG,
};

export const MOCK_PREDICCION_1X2: Prediccion = {
  partido_id: 0,
  prob_local: 0.44,
  prob_empate: 0.29,
  prob_visitante: 0.27,
  pronostico: "local",
  confianza: 0.44,
  modelo_version: "v1-mock",
  factores: [
    {
      equipo: "River Plate",
      forma_reciente: 0.74,
      promedio_goles_favor: 1.9,
      promedio_goles_contra: 0.8,
    },
    {
      equipo: "Boca Juniors",
      forma_reciente: 0.68,
      promedio_goles_favor: 1.6,
      promedio_goles_contra: 1.0,
    },
  ],
};

export const MOCK_PREDICCIONES: PrediccionCategoria[] = [
  {
    categoria: "match_result",
    pronostico: "local",
    confianza: 0.44,
    probabilidades: { local: 0.44, empate: 0.29, visitante: 0.27 },
    modelo_version: "v1-mock",
    factores: MOCK_PREDICCION_1X2.factores.map((f) => ({ ...f })),
  },
  {
    categoria: "total_goals",
    pronostico: "over_2.5",
    confianza: 0.55,
    probabilidades: {
      over_0_5: 0.9,
      under_0_5: 0.1,
      over_1_5: 0.74,
      under_1_5: 0.26,
      over_2_5: 0.55,
      under_2_5: 0.45,
      over_3_5: 0.32,
      under_3_5: 0.68,
    },
    modelo_version: "v1-mock-poisson",
    factores: [{ lambda_local: 1.55, lambda_visitante: 1.38 }],
  },
  {
    categoria: "btts",
    pronostico: "si",
    confianza: 0.58,
    probabilidades: { si: 0.58, no: 0.42 },
    modelo_version: "v1-mock-poisson",
    factores: [{ p_local_marca: 0.78, p_visitante_marca: 0.74 }],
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
        lambda_total_esperada: 2.93,
        nota: "Distribucion fija por periodo (sin minutos reales en el dataset)",
      },
    ],
  },
  {
    categoria: "first_scorer",
    pronostico: "local",
    confianza: 0.4,
    probabilidades: { local: 0.4, visitante: 0.34, sin_goles: 0.26 },
    modelo_version: "v1-mock-poisson",
    factores: [{ lambda_local: 1.55, lambda_visitante: 1.38 }],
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
