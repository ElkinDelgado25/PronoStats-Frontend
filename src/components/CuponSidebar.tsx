import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { boletosApi, combinadasApi, cuponesApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCupon } from "../context/CuponContext";
import type { Boleto, CombinadaCalcularOut, TipoCombinada } from "../types";
import { formatCuota } from "../utils/odds";
import { etiquetaImporte } from "../utils/cuponCalculo";
import {
  estadoHistorial,
  ESTADO_HISTORIAL_LABEL,
  saveGuestBoletoId,
} from "../utils/guestBoletos";
import CuponTotals from "./CuponTotals";
import PronosticoSlip from "./PronosticoSlip";

const TIPO_LABEL: Record<TipoCombinada, string> = {
  individual: "Individual",
  multiple: "Multiple",
  sistema: "Sistema",
};

type VistaPrincipal = "cupon" | "historial";
type PanelMode = "armar" | "consultar";

type FiltroEstado = "todas" | "abiertas" | "ganadas" | "perdidas";

const FILTRO_LABELS: { id: FiltroEstado; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "abiertas", label: "Abiertas" },
  { id: "ganadas", label: "Ganadas" },
  { id: "perdidas", label: "Perdidas" },
];

const PAGE_SIZE = 10;

function formatFechaCorta(iso: string): string {
  return new Date(iso).toLocaleDateString("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function matchFiltroEstado(boleto: Boleto, filtro: FiltroEstado): boolean {
  if (filtro === "todas") return true;
  const e = boleto.estado;
  if (filtro === "abiertas") return e === "pendiente";
  if (filtro === "ganadas") return e === "ganado";
  if (filtro === "perdidas")
    return e === "perdido" || e === "parcial" || e === "cancelado";
  return true;
}

function matchRangoFechas(boleto: Boleto, desde: string, hasta: string): boolean {
  const fecha = new Date(boleto.creado_en);
  if (desde) {
    const d = new Date(desde);
    d.setHours(0, 0, 0, 0);
    if (fecha < d) return false;
  }
  if (hasta) {
    const h = new Date(hasta);
    h.setHours(23, 59, 59, 999);
    if (fecha > h) return false;
  }
  return true;
}

function HistorialTab({ sesionActiva }: { sesionActiva: boolean }) {
  const [boletos, setBoletos] = useState<Boleto[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<FiltroEstado>("todas");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [page, setPage] = useState(1);

  const cargar = useCallback(() => {
    if (!sesionActiva) return;
    setLoading(true);
    setError("");
    boletosApi
      .mine()
      .then((data) => {
        setBoletos(
          [...data].sort(
            (a, b) =>
              new Date(b.creado_en).getTime() - new Date(a.creado_en).getTime(),
          ),
        );
        setPage(1);
      })
      .catch((err) => setError(extractError(err, "Error al cargar historial")))
      .finally(() => setLoading(false));
  }, [sesionActiva]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (!sesionActiva) {
    return (
      <div className="historial-sidebar-empty">
        <p>Inicia sesion para ver tu historial de apuestas.</p>
        <Link to="/login" className="cupon-sidebar-cta" style={{ marginTop: "0.5rem" }}>
          Iniciar sesion
        </Link>
      </div>
    );
  }

  const filtrados = boletos.filter(
    (b) => matchFiltroEstado(b, filtro) && matchRangoFechas(b, desde, hasta),
  );
  const visible = filtrados.slice(0, page * PAGE_SIZE);
  const hayMas = visible.length < filtrados.length;
  const mensajeVacio =
    filtro === "todas" && !desde && !hasta
      ? "No tienes apuestas registradas aun."
      : "No se encontraron pronosticos en este periodo.";

  return (
    <>
      <div className="historial-sidebar-filters">
        <div className="historial-sidebar-chips" role="group" aria-label="Filtrar por estado">
          {FILTRO_LABELS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className={`historial-chip ${filtro === id ? "active" : ""}`}
              onClick={() => {
                setFiltro(id);
                setPage(1);
              }}
              aria-pressed={filtro === id}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="historial-sidebar-dates">
          <label className="historial-date-label">
            <span>Desde</span>
            <input
              type="date"
              value={desde}
              onChange={(e) => {
                setDesde(e.target.value);
                setPage(1);
              }}
              aria-label="Fecha desde"
            />
          </label>
          <label className="historial-date-label">
            <span>Hasta</span>
            <input
              type="date"
              value={hasta}
              onChange={(e) => {
                setHasta(e.target.value);
                setPage(1);
              }}
              aria-label="Fecha hasta"
            />
          </label>
          {(desde || hasta) && (
            <button
              type="button"
              className="historial-date-clear"
              onClick={() => {
                setDesde("");
                setHasta("");
                setPage(1);
              }}
              aria-label="Limpiar filtro de fechas"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <div className="historial-sidebar-body">
        {loading && <p className="historial-sidebar-empty">Cargando historial...</p>}
        {!loading && error && (
          <div className="alert error" style={{ margin: "0.75rem" }}>
            {error}
            <button
              type="button"
              onClick={cargar}
              style={{
                marginLeft: "0.5rem",
                textDecoration: "underline",
                background: "none",
                border: "none",
                color: "inherit",
                cursor: "pointer",
              }}
            >
              Reintentar
            </button>
          </div>
        )}
        {!loading && !error && filtrados.length === 0 && (
          <div className="historial-sidebar-empty">
            <p>{mensajeVacio}</p>
          </div>
        )}
        {!loading && !error && filtrados.length > 0 && (
          <ul className="historial-sidebar-list" role="list">
            {visible.map((boleto) => {
              const est = estadoHistorial(boleto);
              const label = ESTADO_HISTORIAL_LABEL[est];
              const ganancia = boleto.ganancia_real ?? boleto.ganancia_potencial;
              const esGanado = est === "ganado";
              return (
                <li key={boleto.uuid} className="historial-sidebar-item">
                  <div className="historial-sidebar-item-top">
                    <div className="historial-sidebar-item-meta">
                      <span className="historial-sidebar-item-date">
                        {formatFechaCorta(boleto.creado_en)}
                      </span>
                      <span className={`historial-estado-badge ${est}`}>{label}</span>
                    </div>
                    <Link
                      to={`/pronostico/${boleto.uuid}`}
                      className="historial-sidebar-item-link"
                      title="Ver detalle"
                    >
                      →
                    </Link>
                  </div>
                  <ul className="historial-sidebar-item-picks">
                    {(boleto.selecciones ?? []).slice(0, 2).map((sel, i) => (
                      <li key={i} className="historial-sidebar-item-pick">
                        {sel.partido}
                        <span className="historial-sidebar-item-sel">
                          {sel.seleccion_label}
                        </span>
                      </li>
                    ))}
                    {(boleto.selecciones?.length ?? 0) > 2 && (
                      <li className="historial-sidebar-item-pick muted">
                        +{(boleto.selecciones?.length ?? 0) - 2} mas...
                      </li>
                    )}
                  </ul>
                  <div className="historial-sidebar-item-footer">
                    <span className="historial-sidebar-item-stake">
                      <span className="muted">Apostado</span>
                      <strong>${Number(boleto.importe ?? 0).toFixed(2)}</strong>
                    </span>
                    {boleto.cuota_combinada != null && (
                      <span className="historial-sidebar-item-odds">
                        <span className="muted">Cuota</span>
                        <strong>{Number(boleto.cuota_combinada).toFixed(2)}</strong>
                      </span>
                    )}
                    <span className="historial-sidebar-item-ganancia">
                      <span className="muted">{esGanado ? "Ganado" : "Potencial"}</span>
                      <strong
                        className={
                          esGanado
                            ? "historial-ganancia-positiva"
                            : est === "perdido"
                              ? "historial-ganancia-negativa"
                              : ""
                        }
                      >
                        ${Number(ganancia ?? 0).toFixed(2)}
                      </strong>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {hayMas && (
          <div className="historial-sidebar-load-more">
            <button
              type="button"
              className="secondary"
              onClick={() => setPage((p) => p + 1)}
            >
              Cargar mas ({filtrados.length - visible.length} restantes)
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default function CuponSidebar() {
  const { sesionActiva } = useAuth();
  const { legs, addLeg, removeLeg, clearLegs, panelOpen, setPanelOpen } = useCupon();
  const [vista, setVista] = useState<VistaPrincipal>("cupon");
  const [mode, setMode] = useState<PanelMode>("armar");
  const [tipo, setTipo] = useState<TipoCombinada>("multiple");
  const [importe, setImporte] = useState("10");
  const [sistemaK, setSistemaK] = useState("2");
  const [resultado, setResultado] = useState<CombinadaCalcularOut | null>(null);
  const [boletoVista, setBoletoVista] = useState<Boleto | null>(null);
  const [codigoConsulta, setCodigoConsulta] = useState("");
  const [loading, setLoading] = useState(false);
  const [consultando, setConsultando] = useState(false);
  const [error, setError] = useState("");
  const [mensajeOk, setMensajeOk] = useState("");
  const [importCode, setImportCode] = useState("");
  const [importing, setImporting] = useState(false);
  const [sharedCode, setSharedCode] = useState("");
  const [sharing, setSharing] = useState(false);
  const [pagando, setPagando] = useState(false);
  const prevLegCount = useRef(legs.length);

  useEffect(() => {
    setSharedCode("");
  }, [legs]);

  // Al agregar selecciones no abrimos el panel (especialmente en movil).
  // Solo reseteamos la vista de resultado si el cupon ya esta abierto.
  useEffect(() => {
    if (legs.length > prevLegCount.current && panelOpen) {
      setVista("cupon");
      setMode("armar");
      setBoletoVista(null);
      setMensajeOk("");
    }
    prevLegCount.current = legs.length;
  }, [legs.length, panelOpen]);

  useEffect(() => {
    if (legs.length === 0) {
      setResultado(null);
      return;
    }
    let cancelled = false;
    setError("");
    combinadasApi
      .calcular({
        tipo,
        selecciones: legs.map(({ partido_id, categoria, seleccion }) => ({
          partido_id,
          categoria,
          seleccion,
        })),
        importe: Number(importe) || 0,
        importe_por_combinacion: Number(importe) || 0,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      })
      .then((res) => {
        if (!cancelled) setResultado(res);
      })
      .catch((err) => {
        if (!cancelled) setError(extractError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [legs, tipo, importe, sistemaK]);

  const importeNum = Number(importe) || 0;
  const expanded = panelOpen;

  async function generarPronostico() {
    setError("");
    setMensajeOk("");
    if (legs.length === 0) {
      setError("Agrega al menos una seleccion.");
      return;
    }
    if (importeNum <= 0) {
      setError("El importe debe ser mayor a 0.");
      return;
    }
    setLoading(true);
    try {
      const boleto = await boletosApi.create({
        tipo,
        selecciones: legs.map(({ partido_id, categoria, seleccion }) => ({
          partido_id,
          categoria,
          seleccion,
        })),
        importe: importeNum,
        importe_por_combinacion: importeNum,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      });
      if (!sesionActiva || !boleto.pagado) {
        saveGuestBoletoId(boleto.uuid);
      }
      clearLegs();
      setVista("cupon");
      setBoletoVista(boleto);
      setSharedCode("");
      setMensajeOk(
        boleto.mensaje ||
          (boleto.pagado
            ? "Pronostico pagado correctamente."
            : "Codigo generado con estado pendiente. Inicia sesion o recarga para pagarlo."),
      );
      setPanelOpen(true);
    } catch (err) {
      setError(extractError(err, "No se pudo generar el pronostico"));
    } finally {
      setLoading(false);
    }
  }

  async function consultarRapido(e?: FormEvent) {
    e?.preventDefault();
    const ticket = codigoConsulta.trim();
    if (!ticket) {
      setError("Ingresa el codigo PRN-XXXXXXXX o el UUID.");
      return;
    }
    setConsultando(true);
    setError("");
    setMensajeOk("");
    try {
      const boleto = await boletosApi.consult(ticket);
      setVista("cupon");
      setMode("armar");
      setBoletoVista(boleto);
      setMensajeOk(
        boleto.mensaje_estado ||
          `Consulta OK: ${boleto.codigo_pronostico ?? ticket}`,
      );
      saveGuestBoletoId(boleto.uuid);
      setPanelOpen(true);
    } catch (err) {
      setError(extractError(err, "Pronostico no encontrado"));
      setBoletoVista(null);
    } finally {
      setConsultando(false);
    }
  }

  async function pagarBoletoVista() {
    if (!boletoVista || boletoVista.pagado) return;
    if (!sesionActiva) {
      setError("Inicia sesion para pagar este pronostico.");
      return;
    }
    setPagando(true);
    setError("");
    setMensajeOk("");
    try {
      const updated = await boletosApi.pay(boletoVista.uuid);
      setBoletoVista(updated);
      setMensajeOk(updated.mensaje || "Pronostico pagado. Ya participa por el premio.");
    } catch (err) {
      setError(extractError(err, "No se pudo pagar el pronostico"));
    } finally {
      setPagando(false);
    }
  }

  async function handleImportar(e: FormEvent) {
    e.preventDefault();
    if (!importCode.trim()) return;
    setImporting(true);
    setError("");
    setMensajeOk("");
    try {
      const res = await cuponesApi.importar(importCode.trim().toUpperCase());
      if (res.valido && res.selecciones.length > 0) {
        if (legs.length > 0) {
          const confirmar = window.confirm(
            "Tu cupon actual tiene selecciones. Deseas reemplazarlas con las del codigo importado?\n\nAceptar = Reemplazar\nCancelar = Fusionar",
          );
          if (confirmar) clearLegs();
        }
        res.selecciones.forEach((s) => {
          addLeg({
            partido_id: s.evento_id,
            categoria: s.mercado_id,
            seleccion: s.seleccion,
            label: `${s.partido_label} — ${s.seleccion_label}`,
            probabilidad: s.cuota_al_compartir,
          });
        });
        setImportCode("");
        setMode("armar");
        setMensajeOk("Cupon importado correctamente.");
      } else {
        setError(res.motivo_invalidez || "El codigo no es valido o ha expirado.");
      }
    } catch (err) {
      setError(extractError(err, "No se pudo importar el cupon"));
    } finally {
      setImporting(false);
    }
  }

  async function handleCompartir() {
    if (legs.length === 0) return;
    setSharing(true);
    setError("");
    setMensajeOk("");
    try {
      const res = await cuponesApi.compartir({
        tipo_cupon: tipo,
        selecciones: legs.map(({ partido_id, categoria, seleccion }) => ({
          partido_id,
          categoria,
          seleccion,
        })),
      });
      // Guarda labels locales para que el mock de importar muestre el partido real.
      try {
        const db = JSON.parse(localStorage.getItem("mock_cupones_db") || "{}") as Record<
          string,
          { selecciones: Array<Record<string, unknown>> }
        >;
        if (db[res.codigo]) {
          db[res.codigo].selecciones = legs.map(
            ({ partido_id, categoria, seleccion, label, probabilidad }) => ({
              partido_id,
              categoria,
              seleccion,
              cuota_al_compartir: probabilidad ?? 1.5,
              partido_label: label.split(" — ")[0] ?? "Partido",
              mercado_label: categoria,
              seleccion_label: label.split(" — ")[1] ?? seleccion,
            }),
          );
          localStorage.setItem("mock_cupones_db", JSON.stringify(db));
        }
      } catch {
        /* ignore mock enrich */
      }
      setSharedCode(res.codigo);
      setMensajeOk("Codigo para compartir generado.");
    } catch (err) {
      setError(extractError(err, "No se pudo generar el codigo"));
    } finally {
      setSharing(false);
    }
  }

  function handleCopiar(codigo: string) {
    void navigator.clipboard.writeText(codigo);
    setMensajeOk("Codigo copiado al portapapeles.");
  }

  function nuevoCupon() {
    setBoletoVista(null);
    setMensajeOk("");
    setError("");
    setCodigoConsulta("");
    setSharedCode("");
    setMode("armar");
    setVista("cupon");
  }

  if (!expanded) {
    const tieneResultado = Boolean(boletoVista);
    const label = tieneResultado
      ? "Ver apuesta"
      : legs.length > 0
        ? "Completar apuesta"
        : "CUPON";
    return (
      <button
        type="button"
        className={`cupon-floating-trigger${legs.length > 0 || tieneResultado ? " has-items" : ""}`}
        onClick={() => setPanelOpen(true)}
        aria-label={
          tieneResultado
            ? "Abrir detalle de la apuesta consultada"
            : `Abrir cupon${legs.length ? `, ${legs.length} selecciones` : ""}`
        }
        aria-expanded={false}
      >
        <span className="cupon-floating-trigger-label">{label}</span>
        {(legs.length > 0 || tieneResultado) && (
          <span className="cupon-floating-trigger-badge">
            {tieneResultado && legs.length === 0 ? "!" : legs.length}
          </span>
        )}
      </button>
    );
  }

  return (
    <aside
      className="cupon-floating-panel"
      aria-label="Cupon de pronostico"
      aria-expanded={true}
    >
      <header className="cupon-sidebar-header">
        <button
          type="button"
          className="cupon-sidebar-header-toggle"
          onClick={() => setPanelOpen(false)}
          aria-label="Minimizar cupon"
        >
          <span className="cupon-sidebar-title">
            {vista === "cupon" ? (
              <>
                CUPON
                {legs.length > 0 && !boletoVista && (
                  <span className="cupon-sidebar-badge">{legs.length}</span>
                )}
              </>
            ) : (
              "HISTORIAL"
            )}
          </span>
          <span className="cupon-minimize-icon" aria-hidden>
            −
          </span>
        </button>

        <div className="cupon-vista-toggle" role="group" aria-label="Vista">
          <button
            type="button"
            className={vista === "cupon" ? "active" : ""}
            onClick={() => setVista("cupon")}
            aria-pressed={vista === "cupon"}
          >
            Cupon
          </button>
          <button
            type="button"
            className={vista === "historial" ? "active" : ""}
            onClick={() => setVista("historial")}
            aria-pressed={vista === "historial"}
          >
            Historial
          </button>
        </div>

        {vista === "cupon" && legs.length > 0 && !boletoVista && (
          <button type="button" className="cupon-sidebar-clear" onClick={clearLegs}>
            Limpiar
          </button>
        )}
        {vista === "cupon" && boletoVista && (
          <button type="button" className="cupon-sidebar-clear" onClick={nuevoCupon}>
            Nuevo
          </button>
        )}
      </header>

      {vista === "historial" && (
        <div className="cupon-sidebar-scroll">
          <HistorialTab sesionActiva={sesionActiva} />
        </div>
      )}

      {vista === "cupon" && (
        <>
          {boletoVista ? (
            <div className="cupon-sidebar-scroll">
              <div className="cupon-sidebar-result">
                {mensajeOk && (
                  <div className={`alert ${boletoVista.pagado ? "success" : "warn"}`}>
                    {mensajeOk}
                  </div>
                )}
                {!boletoVista.pagado && (
                  <p className="muted cupon-sidebar-unpaid-hint">
                    Estado <strong>Pendiente</strong> (solo codigo, no pagado).{" "}
                    {sesionActiva ? (
                      <>
                        Puedes pagarlo aqui o desde <Link to="/history">Historial</Link> /{" "}
                        <Link to="/cartera">Cartera</Link>.
                      </>
                    ) : (
                      <>
                        <Link to="/login">Inicia sesion</Link> para vincularlo a tu cuenta
                        y pagarlo.
                      </>
                    )}
                  </p>
                )}
                {error && <div className="alert error">{error}</div>}
                <PronosticoSlip boleto={boletoVista} showUuid />
                <div className="cupon-sidebar-result-actions">
                  {!boletoVista.pagado && sesionActiva && (
                    <button
                      type="button"
                      className="cupon-sidebar-cta"
                      onClick={() => void pagarBoletoVista()}
                      disabled={pagando}
                    >
                      {pagando ? "Pagando..." : "Pagar ahora"}
                    </button>
                  )}
                  <Link
                    className="cupon-sidebar-cta"
                    to={`/pronostico/${boletoVista.uuid}`}
                  >
                    Ver detalle
                  </Link>
                  <button type="button" className="secondary" onClick={nuevoCupon}>
                    Armar / consultar otro
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="cupon-sidebar-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "armar"}
                  className={mode === "armar" ? "active" : ""}
                  onClick={() => {
                    setMode("armar");
                    setError("");
                  }}
                >
                  Armar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === "consultar"}
                  className={mode === "consultar" ? "active" : ""}
                  onClick={() => {
                    setMode("consultar");
                    setError("");
                  }}
                >
                  Consultar
                </button>
              </div>

              {mode === "consultar" ? (
                <>
                  <div className="cupon-sidebar-scroll">
                    <form className="cupon-consulta-form" onSubmit={consultarRapido}>
                      <p className="muted cupon-consulta-help">
                        Pega tu codigo <strong>PRN-XXXXXXXX</strong> o el UUID del
                        pronostico. El resultado se muestra aqui en el cupon.
                      </p>
                      <label className="cupon-sidebar-stake cupon-consulta-label">
                        Codigo
                        <input
                          type="text"
                          value={codigoConsulta}
                          onChange={(e) => setCodigoConsulta(e.target.value)}
                          placeholder="PRN-A1B2C3D4"
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </label>
                      {error && <div className="alert error">{error}</div>}
                    </form>
                  </div>
                  <footer className="cupon-sidebar-footer">
                    <button
                      type="button"
                      className="cupon-sidebar-cta"
                      onClick={() => void consultarRapido()}
                      disabled={consultando}
                    >
                      {consultando ? "Consultando..." : "Consulta rapida"}
                    </button>
                  </footer>
                </>
              ) : (
                <>
                  <div className="cupon-sidebar-tabs cupon-tipo-tabs" role="tablist">
                    {(["individual", "multiple", "sistema"] as TipoCombinada[]).map(
                      (t) => (
                        <button
                          key={t}
                          type="button"
                          role="tab"
                          aria-selected={tipo === t}
                          className={tipo === t ? "active" : ""}
                          onClick={() => setTipo(t)}
                        >
                          {TIPO_LABEL[t]}
                        </button>
                      ),
                    )}
                  </div>

                  <div className="cupon-sidebar-scroll">
                    <div className="cupon-sidebar-body">
                      {legs.length === 0 ? (
                        <>
                          <p className="cupon-sidebar-empty">
                            Tu cupon esta vacio. Elige una opcion en un partido, usa{" "}
                            <strong>Consultar</strong> para un PRN, o abre{" "}
                            <strong>Historial</strong>.
                          </p>
                          <div className="cupon-import-box">
                            <p>O ingresa un codigo para cargar un cupon compartido:</p>
                            <form className="cupon-import-form" onSubmit={handleImportar}>
                              <input
                                type="text"
                                placeholder="Ej. HATT1"
                                value={importCode}
                                onChange={(e) => setImportCode(e.target.value)}
                                maxLength={8}
                              />
                              <button
                                type="submit"
                                className="cupon-sidebar-cta"
                                disabled={importing || !importCode.trim()}
                              >
                                {importing ? "..." : "Cargar"}
                              </button>
                            </form>
                          </div>
                          {error && (
                            <div className="alert error" style={{ margin: "0.5rem" }}>
                              {error}
                            </div>
                          )}
                          {mensajeOk && (
                            <div className="alert success" style={{ margin: "0.5rem" }}>
                              {mensajeOk}
                            </div>
                          )}
                        </>
                      ) : (
                        <ul className="cupon-sidebar-legs">
                          {legs.map((leg) => (
                            <li key={leg.key} className="cupon-sidebar-leg">
                              <button
                                type="button"
                                className="cupon-sidebar-leg-remove"
                                onClick={() => removeLeg(leg.key)}
                                aria-label="Quitar seleccion"
                              >
                                ×
                              </button>
                              <div className="cupon-sidebar-leg-text">
                                <span className="cupon-sidebar-leg-match">
                                  {leg.label.split(" — ")[0]}
                                </span>
                                <span className="cupon-sidebar-leg-pick">
                                  {leg.label.split(" — ")[1] ?? leg.label}
                                </span>
                              </div>
                              <span className="cupon-sidebar-leg-odds">
                                {formatCuota(leg.probabilidad)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {legs.length > 0 && (
                      <div className="cupon-sidebar-form">
                        {tipo === "sistema" && (
                          <label className="cupon-sidebar-stake">
                            Sistema k
                            <input
                              type="number"
                              min={2}
                              max={legs.length}
                              value={sistemaK}
                              onChange={(e) => setSistemaK(e.target.value)}
                            />
                          </label>
                        )}
                        <label className="cupon-sidebar-stake">
                          {etiquetaImporte(tipo)}
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            value={importe}
                            onChange={(e) => setImporte(e.target.value)}
                          />
                        </label>

                        <CuponTotals
                          tipo={tipo}
                          importe={importeNum}
                          numLegs={legs.length}
                          sistemaK={Number(sistemaK) || 2}
                          resultado={resultado}
                        />

                        {error && <div className="alert error">{error}</div>}
                        {mensajeOk && <div className="alert success">{mensajeOk}</div>}
                      </div>
                    )}
                  </div>

                  {legs.length > 0 && (
                    <footer className="cupon-sidebar-footer">
                      {sharedCode && (
                        <div className="cupon-share-box">
                          <div className="cupon-share-code">
                            <span>Codigo para compartir:</span>
                            <strong>{sharedCode}</strong>
                          </div>
                          <div className="cupon-share-action">
                            <button
                              type="button"
                              className="secondary"
                              onClick={() => handleCopiar(sharedCode)}
                            >
                              Copiar
                            </button>
                          </div>
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          gap: "0.5rem",
                          marginTop: sharedCode ? "0.5rem" : "0",
                        }}
                      >
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => void handleCompartir()}
                          disabled={sharing || loading}
                          title="Compartir selecciones"
                          style={{ padding: "0.5rem 0.75rem" }}
                        >
                          {sharing ? "..." : "Compartir"}
                        </button>
                        <button
                          type="button"
                          className="cupon-sidebar-cta"
                          onClick={() => void generarPronostico()}
                          disabled={loading || sharing}
                          style={{ flex: 1 }}
                        >
                          {loading ? "Generando..." : "Generar pronostico"}
                        </button>
                      </div>
                    </footer>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </aside>
  );
}
