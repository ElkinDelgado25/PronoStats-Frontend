export type Rol = "usuario" | "admin";
export type EstadoPartido = "programado" | "finalizado";
export type Resultado1X2 = "local" | "empate" | "visitante";

export interface Usuario {
  id: number;
  email: string;
  nombre: string;
  rol: Rol;
}

export interface AuthSessionResponse {
  usuario: Usuario;
  token_type?: string;
}

/** @deprecated Solo Swagger; la app usa cookie HttpOnly via AuthSessionResponse */
export interface TokenResponse {
  access_token: string;
  token_type: string;
  usuario: Usuario;
}

export interface Liga {
  id: number;
  nombre: string;
  pais: string;
  temporada: string;
  escudo_url?: string | null;
}

export interface Equipo {
  id: number;
  nombre: string;
  liga_id: number;
  escudo_url: string | null;
}

export interface ResultadoPartido {
  goles_local: number;
  goles_visitante: number;
  ganador: Resultado1X2;
}

export interface Partido {
  id: number;
  liga_id: number;
  fecha: string;
  estado: EstadoPartido;
  local: Equipo;
  visitante: Equipo;
  resultado: ResultadoPartido | null;
}

export interface FactorPronostico {
  equipo: string;
  forma_reciente: number;
  promedio_goles_favor: number;
  promedio_goles_contra: number;
}

export type CategoriaApuesta =
  | "match_result"
  | "total_goals"
  | "btts"
  | "goal_timing"
  | "first_scorer"
  | "double_chance";

export type TipoCombinada = "individual" | "multiple" | "sistema";

export interface Prediccion {
  partido_id: number;
  prob_local: number;
  prob_empate: number;
  prob_visitante: number;
  pronostico: Resultado1X2;
  confianza: number;
  modelo_version: string;
  factores: FactorPronostico[];
}

export interface PrediccionCategoria {
  categoria: CategoriaApuesta;
  pronostico: string;
  confianza: number;
  probabilidades: Record<string, number>;
  modelo_version: string;
  factores: Record<string, unknown>[];
}

export interface PrediccionesPartido {
  partido_id: number;
  predicciones: PrediccionCategoria[];
}

export interface EquipoStats {
  equipo_id: number;
  nombre: string;
  partidos_jugados: number;
  victorias: number;
  empates: number;
  derrotas: number;
  goles_favor: number;
  goles_contra: number;
  promedio_goles_favor: number;
  promedio_goles_contra: number;
  forma_reciente: number;
}

export interface ComparacionResumen {
  mejor_forma: string;
  mejor_ataque: string;
  mejor_defensa: string;
  ventaja_general: string;
}

export interface EnfrentamientosComparacion {
  total_partidos: number;
  victorias_equipo_a: number;
  empates: number;
  victorias_equipo_b: number;
  historial: Partido[];
}

export interface EquipoComparacion {
  equipo_a: EquipoStats;
  equipo_b: EquipoStats;
  enfrentamientos_directos: EnfrentamientosComparacion;
  resumen: ComparacionResumen;
}

export interface PuntoTendencia {
  fecha: string;
  aciertos: number;
  fallos: number;
  precision_acumulada: number;
}

export interface ModelPerformance {
  total_evaluadas: number;
  aciertos: number;
  fallos: number;
  precision: number;
  modelo_version: string;
  tendencia: PuntoTendencia[];
}

export interface UsageStats {
  total_usuarios: number;
  total_ligas: number;
  total_equipos: number;
  total_partidos: number;
  total_predicciones: number;
}

export interface Favorito {
  id: number;
  equipo: Equipo;
}

export interface HistorialAnalisis {
  id: number;
  partido_id: number;
  categoria: CategoriaApuesta;
  pronostico: string;
  confianza: number;
  actualizado_en: string;
  partido: Partido | null;
}

export interface EnfrentamientoH2H {
  total_partidos: number;
  victorias_local: number;
  empates: number;
  victorias_visitante: number;
  historial: Partido[];
}

export interface SeleccionCombinadaIn {
  partido_id: number;
  categoria: CategoriaApuesta;
  seleccion: string;
}

export interface SeleccionCombinadaOut {
  partido_id: number;
  partido: string;
  fecha: string;
  categoria: string;
  categoria_label: string;
  seleccion: string;
  seleccion_label: string;
  probabilidad: number;
  cuota: number;
  liga_pais?: string;
  escudo_url?: string | null;
  local_escudo_url?: string | null;
  visitante_escudo_url?: string | null;
}

export interface SubCombinadaOut {
  selecciones: SeleccionCombinadaOut[];
  cuota: number;
  probabilidad: number;
  importe: number;
  ganancia_potencial: number;
  beneficio_neto?: number;
}

export interface CombinadaCalcularOut {
  tipo: TipoCombinada;
  selecciones: SeleccionCombinadaOut[];
  cuota_combinada: number | null;
  probabilidad_combinada: number | null;
  num_pronosticos: number;
  valor_total: number;
  /** Retorno bruto maximo: suma de (apuesta x cuota) por seleccion */
  ganancia_potencial: number;
  /** Ganancia neta = retorno - total pagado */
  beneficio_neto?: number;
  sub_combinaciones: SubCombinadaOut[];
  advertencias: string[];
}

export interface MercadoCombinada {
  categoria: string;
  label: string;
  selecciones: { key: string; label: string }[];
}

export type EstadoBoleto = "pendiente" | "ganado" | "perdido" | "parcial" | "cancelado";

export interface Boleto {
  codigo_pronostico?: string;
  uuid: string;
  tipo: TipoCombinada;
  estado: EstadoBoleto;
  /** false = solo codigo, sin debito de cartera */
  pagado: boolean;
  importe: number;
  valor_total: number;
  cuota_combinada: number | null;
  ganancia_potencial: number;
  ganancia_real: number | null;
  num_pronosticos: number;
  selecciones: SeleccionCombinadaOut[];
  advertencias: string[] | null;
  detalle_liquidacion: Record<string, unknown> | null;
  creado_en: string;
  liquidado_en: string | null;
  mensaje_estado?: string;
  mensaje?: string | null;
}

export interface MovimientoCartera {
  id: number;
  tipo: string;
  monto: number;
  saldo_despues: number;
  descripcion: string;
  metodo_pago: string | null;
  referencia_externa: string | null;
  boleto_uuid: string | null;
  creado_en: string;
}

export interface Cartera {
  saldo: number;
  movimientos: MovimientoCartera[];
}

// ---- Cupones Compartidos ----
export interface CompartirCuponResponse {
  codigo: string;
  expira_en: string;
}

export interface ImportarCuponResponse {
  codigo: string;
  tipo_cupon: TipoCombinada;
  valido: boolean;
  motivo_invalidez?: string;
  selecciones: {
    evento_id: number;
    mercado_id: CategoriaApuesta;
    seleccion: string;
    cuota_al_compartir: number;
    partido_label: string;
    mercado_label: string;
    seleccion_label: string;
  }[];
}

