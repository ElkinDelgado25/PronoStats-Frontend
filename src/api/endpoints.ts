import { api } from "./client";
import type {
  EnfrentamientoH2H,
  Equipo,
  EquipoStats,
  Favorito,
  Liga,
  ModelPerformance,
  Partido,
  Prediccion,
  PrediccionesPartido,
  AuthSessionResponse,
  CombinadaCalcularOut,
  MercadoCombinada,
  SeleccionCombinadaIn,
  TipoCombinada,
  UsageStats,
  Usuario,
  CategoriaApuesta,
} from "../types";

// ---- Auth (HU-01, HU-02, HU-03) ----
export const authApi = {
  register: (data: { email: string; nombre: string; password: string }) =>
    api.post<AuthSessionResponse>("/auth/register", data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthSessionResponse>("/auth/login", data).then((r) => r.data),
  logout: () => api.post<{ mensaje: string }>("/auth/logout").then((r) => r.data),
  forgotPassword: (email: string) =>
    api
      .post<{ mensaje: string; reset_token: string | null }>("/auth/forgot-password", { email })
      .then((r) => r.data),
  me: () => api.get<Usuario>("/auth/me").then((r) => r.data),
};

// ---- Catalogo (HU-04, HU-05, HU-06, HU-12) ----
export const catalogApi = {
  leagues: () => api.get<Liga[]>("/leagues").then((r) => r.data),
  teams: (leagueId?: number) =>
    api
      .get<Equipo[]>("/teams", { params: leagueId ? { league_id: leagueId } : {} })
      .then((r) => r.data),
  teamStats: (equipoId: number) =>
    api.get<EquipoStats>(`/teams/${equipoId}/stats`).then((r) => r.data),
  matches: (params: { league_id?: number; fecha?: string; estado?: string }) =>
    api.get<Partido[]>("/matches", { params }).then((r) => r.data),
  match: (id: number) => api.get<Partido>(`/matches/${id}`).then((r) => r.data),
  h2h: (id: number) => api.get<EnfrentamientoH2H>(`/matches/${id}/h2h`).then((r) => r.data),
  prediction: (id: number) =>
    api.get<Prediccion>(`/matches/${id}/prediction`).then((r) => r.data),
  predictions: (id: number, categoria?: CategoriaApuesta) =>
    api
      .get<PrediccionesPartido>(`/matches/${id}/predictions`, {
        params: categoria ? { categoria } : {},
      })
      .then((r) => r.data),
};

// ---- Favoritos (HU-13) ----
export const favoritesApi = {
  list: () => api.get<Favorito[]>("/favorites").then((r) => r.data),
  add: (equipoId: number) =>
    api.post<Favorito>("/favorites", { equipo_id: equipoId }).then((r) => r.data),
  remove: (equipoId: number) => api.delete(`/favorites/${equipoId}`).then((r) => r.data),
};

// ---- Metricas ----
export const statsApi = {
  modelPerformance: () =>
    api.get<ModelPerformance>("/stats/model-performance").then((r) => r.data),
};

// ---- Combinadas ----
export const combinadasApi = {
  mercados: () => api.get<MercadoCombinada[]>("/combinadas/mercados").then((r) => r.data),
  calcular: (data: {
    tipo: TipoCombinada;
    selecciones: SeleccionCombinadaIn[];
    importe?: number;
    importe_por_combinacion?: number;
    sistema_k?: number;
  }) => api.post<CombinadaCalcularOut>("/combinadas/calcular", data).then((r) => r.data),
};

// ---- Admin (HU-15, HU-16, HU-17) ----
export const adminApi = {
  createLeague: (data: { nombre: string; pais: string; temporada: string }) =>
    api.post<Liga>("/admin/leagues", data).then((r) => r.data),
  updateLeague: (id: number, data: Partial<Liga>) =>
    api.put<Liga>(`/admin/leagues/${id}`, data).then((r) => r.data),
  deleteLeague: (id: number) => api.delete(`/admin/leagues/${id}`).then((r) => r.data),

  createTeam: (data: { nombre: string; liga_id: number; escudo_url?: string }) =>
    api.post<Equipo>("/admin/teams", data).then((r) => r.data),
  updateTeam: (id: number, data: Partial<Equipo>) =>
    api.put<Equipo>(`/admin/teams/${id}`, data).then((r) => r.data),
  deleteTeam: (id: number) => api.delete(`/admin/teams/${id}`).then((r) => r.data),

  createMatch: (data: {
    liga_id: number;
    local_id: number;
    visitante_id: number;
    fecha: string;
  }) => api.post<Partido>("/admin/matches", data).then((r) => r.data),
  deleteMatch: (id: number) => api.delete(`/admin/matches/${id}`).then((r) => r.data),
  setResult: (id: number, data: { goles_local: number; goles_visitante: number }) =>
    api.put<Partido>(`/admin/matches/${id}/result`, data).then((r) => r.data),

  usageStats: () => api.get<UsageStats>("/admin/usage-stats").then((r) => r.data),
};
