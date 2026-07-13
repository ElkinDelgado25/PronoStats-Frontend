import { api } from "./client";
import type {
  EnfrentamientoH2H,
  Equipo,
  EquipoComparacion,
  EquipoStats,
  Favorito,
  HistorialAnalisis,
  Liga,
  ModelPerformance,
  Partido,
  Prediccion,
  PrediccionesPartido,
  AuthSessionResponse,
  Boleto,
  Cartera,
  CombinadaCalcularOut,
  MercadoCombinada,
  MovimientoCartera,
  SeleccionCombinadaIn,
  TipoCombinada,
  UsageStats,
  Usuario,
  CategoriaApuesta,
  CompartirCuponResponse,
  ImportarCuponResponse,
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
      .post<{ mensaje: string; codigo_verificacion?: string | null }>(
        "/auth/forgot-password",
        { email },
      )
      .then((r) => r.data),
  verifyResetCode: (data: { email: string; codigo: string }) =>
    api
      .post<{ valido: boolean; mensaje: string }>("/auth/verify-reset-code", data)
      .then((r) => r.data),
  resetPassword: (data: { email: string; codigo: string; password: string }) =>
    api.post<{ mensaje: string }>("/auth/reset-password", data).then((r) => r.data),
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
  compareTeams: (equipoAId: number, equipoBId: number) =>
    api
      .get<EquipoComparacion>("/teams/compare", {
        params: { equipo_a_id: equipoAId, equipo_b_id: equipoBId },
      })
      .then((r) => r.data),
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

// ---- Historial de analisis (HU-14) ----
export const analysisHistoryApi = {
  list: () => api.get<HistorialAnalisis[]>("/analysis-history").then((r) => r.data),
  record: (data: { partido_id: number; categoria?: CategoriaApuesta }) =>
    api
      .post<HistorialAnalisis>("/analysis-history", {
        partido_id: data.partido_id,
        categoria: data.categoria ?? "match_result",
      })
      .then((r) => r.data),
  remove: (id: number) => api.delete(`/analysis-history/${id}`).then((r) => r.data),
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

// ---- Cupones Compartidos (Mocked on Frontend for now) ----
export const cuponesApi = {
  compartir: async (data: { tipo_cupon: TipoCombinada; selecciones: SeleccionCombinadaIn[] }) => {
    // Simulando latencia de red
    await new Promise(resolve => setTimeout(resolve, 500));
    const codigo = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Guardar en localStorage para que 'importar' funcione localmente
    const cuponGuardado = {
      codigo,
      tipo_cupon: data.tipo_cupon,
      valido: true,
      selecciones: data.selecciones.map(s => ({
        ...s,
        cuota_al_compartir: 1.0, // Mock
        // Simulando que el backend guardó y nos devuelve los labels (en este mock, como no los enviamos al compartir, intentaremos recuperarlos del contexto si los tenemos, o los hardcodeamos. Pero el contrato pide enviarlos, veamos... el frontend no enviaba los labels en el POST.
      })),
    };
    
    // Como el POST original no recibía labels, vamos a guardarlo tal cual y que el GET los recupere.
    // Para simplificar el mock del frontend, guardamos también los datos que el POST haya enviado.
    const db = JSON.parse(localStorage.getItem("mock_cupones_db") || "{}");
    db[codigo] = cuponGuardado;
    localStorage.setItem("mock_cupones_db", JSON.stringify(db));

    return {
      codigo,
      expira_en: new Date(Date.now() + 86400000).toISOString(),
    } as CompartirCuponResponse;
  },
  importar: async (codigo: string) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    const db = JSON.parse(localStorage.getItem("mock_cupones_db") || "{}");
    const cupon = db[codigo.toUpperCase()];

    if (!cupon) {
      return {
        codigo,
        tipo_cupon: "multiple",
        valido: false,
        motivo_invalidez: "Este código no es válido o ha expirado.",
        selecciones: [],
      } as unknown as ImportarCuponResponse;
    }

    // Para el mock, los labels los inventamos si no están, o mejor, modificamos 'compartir' en CuponSidebar para que envíe los labels también así el mock funciona perfecto.
    // Asumiendo que CuponSidebar no manda labels, enviaremos nombres genéricos en el mock para no romper.
    return {
      ...cupon,
      selecciones: cupon.selecciones.map((s: any) => ({
        evento_id: s.partido_id ?? s.evento_id,
        mercado_id: s.categoria ?? s.mercado_id,
        seleccion: s.seleccion,
        cuota_al_compartir: s.cuota_al_compartir ?? 1.5,
        partido_label: s.partido_label ?? "Partido recuperado",
        mercado_label: s.mercado_label ?? "Mercado recuperado",
        seleccion_label: s.seleccion_label ?? s.seleccion,
      })),
    } as ImportarCuponResponse;
  },
};

// ---- Boletos y cartera ----
export const walletApi = {
  balance: () => api.get<Cartera>("/wallet").then((r) => r.data),
  deposit: (monto: number, metodo: "mock" | "stripe" = "mock") =>
    api.post<MovimientoCartera>("/wallet/depositos", { monto, metodo }).then((r) => r.data),
  createStripeCheckout: (monto: number) =>
    api
      .post<{ url: string; session_id: string }>("/wallet/stripe/checkout-session", { monto })
      .then((r) => r.data),
  confirmStripeSession: (session_id: string) =>
    api
      .post<{ monto: number; saldo_despues: number; ya_acreditado: boolean; mensaje: string }>(
        "/wallet/stripe/confirm-session",
        { session_id },
      )
      .then((r) => r.data),
  stripeStatus: () =>
    api
      .get<{
        configurado: boolean;
        webhook_configurado: boolean;
        confirm_fallback: boolean;
        moneda: string;
        deposito_minimo: number;
      }>("/wallet/stripe/status")
      .then((r) => r.data),
};

export const boletosApi = {
  create: (data: {
    tipo: TipoCombinada;
    selecciones: SeleccionCombinadaIn[];
    importe: number;
    importe_por_combinacion?: number;
    sistema_k?: number;
  }) => api.post<Boleto>("/boletos", data).then((r) => r.data),
  mine: () => api.get<Boleto[]>("/boletos").then((r) => r.data),
  consult: (uuid: string) => api.get<Boleto>(`/boletos/consulta/${uuid}`).then((r) => r.data),
  pay: (uuid: string) => api.post<Boleto>(`/boletos/${uuid}/pagar`).then((r) => r.data),
  claim: (uuids: string[]) =>
    api.post<Boleto[]>("/boletos/reclamar", { uuids }).then((r) => r.data),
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
