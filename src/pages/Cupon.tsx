import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import PronosticoSlip, { codigoPronostico } from "../components/PronosticoSlip";
import { boletosApi, catalogApi, combinadasApi, walletApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCupon } from "../context/CuponContext";
import CuponTotals from "../components/CuponTotals";
import { beneficioNeto, etiquetaImporte } from "../utils/cuponCalculo";
import type {
  Boleto,
  CombinadaCalcularOut,
  MercadoCombinada,
  Partido,
  SeleccionCombinadaIn,
  TipoCombinada,
} from "../types";

interface ChatMsg {
  id: string;
  role: "bot" | "user" | "system" | "ticket";
  text: string;
  uuid?: string;
}

export default function Cupon() {
  const { sesionActiva, authDesactivado } = useAuth();
  const { legs, addLeg, removeLeg, clearLegs } = useCupon();
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [mercados, setMercados] = useState<MercadoCombinada[]>([]);
  const [tipo, setTipo] = useState<TipoCombinada>("multiple");
  const [partidoId, setPartidoId] = useState("");
  const [categoria, setCategoria] = useState("match_result");
  const [seleccion, setSeleccion] = useState("local");
  const [importe, setImporte] = useState("10");
  const [sistemaK, setSistemaK] = useState("2");
  const [saldo, setSaldo] = useState<number | null>(null);
  const [resultado, setResultado] = useState<CombinadaCalcularOut | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hola. Arma tu combinada: elige partido, mercado y seleccion. Te voy mostrando cada pick en el chat.",
    },
  ]);
  const [lastBoleto, setLastBoleto] = useState<Boleto | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      catalogApi.matches({ estado: "programado" }),
      combinadasApi.mercados(),
    ])
      .then(([p, m]) => {
        setPartidos(p);
        setMercados(m);
        if (p.length) setPartidoId(String(p[0].id));
      })
      .catch((err) => setError(extractError(err)));
  }, []);

  useEffect(() => {
    if (sesionActiva) {
      walletApi.balance().then((c) => setSaldo(c.saldo)).catch(() => undefined);
    }
  }, [sesionActiva]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, legs]);

  const mercadoActual = mercados.find((m) => m.categoria === categoria);
  const seleccionesDisponibles = mercadoActual?.selecciones ?? [];

  function pushMsg(msg: Omit<ChatMsg, "id">) {
    setMessages((prev) => [...prev, { ...msg, id: `${Date.now()}-${prev.length}` }]);
  }

  function agregarSeleccion() {
    if (!partidoId) return;
    const p = partidos.find((x) => x.id === Number(partidoId));
    const mercado = mercados.find((m) => m.categoria === categoria);
    const sel = mercado?.selecciones.find((s) => s.key === seleccion);
    const label = `${p?.local.nombre} vs ${p?.visitante.nombre} — ${mercado?.label}: ${sel?.label ?? seleccion}`;
    const yaExiste = legs.some(
      (leg) =>
        leg.partido_id === Number(partidoId) &&
        leg.categoria === categoria &&
        leg.seleccion === seleccion,
    );
    if (yaExiste) {
      setError("Esa selección ya está en tu cupón. Elige otro mercado o partido.");
      return;
    }

    addLeg({
      partido_id: Number(partidoId),
      categoria: categoria as SeleccionCombinadaIn["categoria"],
      seleccion,
      label,
    });
    setResultado(null);
    pushMsg({ role: "user", text: `+ ${label}` });
    pushMsg({ role: "bot", text: `Agregado al cupon (${legs.length + 1} seleccion${legs.length ? "es" : ""}).` });
  }

  async function calcular() {
    if (legs.length === 0) {
      setError("Agrega al menos una seleccion");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await combinadasApi.calcular({
        tipo,
        selecciones: legs.map(({ partido_id, categoria: cat, seleccion: sel }) => ({
          partido_id,
          categoria: cat,
          seleccion: sel,
        })),
        importe: Number(importe) || 0,
        importe_por_combinacion: Number(importe) || 0,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      });
      setResultado(res);
      const neto = beneficioNeto(res);
      pushMsg({
        role: "bot",
        text: `Resumen ${tipo}: pagas $${res.valor_total.toFixed(2)}, retorno max $${res.ganancia_potencial.toFixed(2)}, ganancia neta $${neto.toFixed(2)}${res.cuota_combinada ? `, cuota ${res.cuota_combinada}` : ""}.`,
      });
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  async function confirmarBoleto() {
    if (!sesionActiva) {
      setError("Inicia sesion para emitir boletos y usar tu cartera.");
      return;
    }
    if (legs.length === 0) {
      setError("Agrega selecciones primero");
      return;
    }
    const totalEstimado = resultado?.valor_total ?? (Number(importe) || 0);
    if (saldo !== null && totalEstimado > saldo) {
      setError(`Saldo insuficiente. Disponible: $${saldo.toFixed(2)}.`);
      return;
    }
    const neto = resultado ? beneficioNeto(resultado) : 0;
    const confirma = window.confirm(
      `Vas a pagar $${totalEstimado.toFixed(2)} por ${legs.length} seleccion(es). ` +
        `Si ganas todo: retorno $${(resultado?.ganancia_potencial ?? 0).toFixed(2)}, ganancia neta $${neto.toFixed(2)}. ¿Continuar?`,
    );
    if (!confirma) return;
    setLoading(true);
    setError("");
    try {
      const boleto: Boleto = await boletosApi.create({
        tipo,
        selecciones: legs.map(({ partido_id, categoria: cat, seleccion: sel }) => ({
          partido_id,
          categoria: cat,
          seleccion: sel,
        })),
        importe: Number(importe) || 0,
        importe_por_combinacion: Number(importe) || 0,
        sistema_k: tipo === "sistema" ? Number(sistemaK) || 2 : undefined,
      });
      setLastBoleto(boleto);
      const codigo = boleto.codigo_pronostico ?? codigoPronostico(boleto.uuid);
      pushMsg({
        role: "ticket",
        text: `Pronostico ${codigo} generado. Revisa tu cupon abajo con todo lo que elegiste.`,
        uuid: boleto.uuid,
      });
      clearLegs();
      setResultado(null);
      const cartera = await walletApi.balance();
      setSaldo(cartera.saldo);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container cupon-chat-layout">
      <div className="row spread" style={{ alignItems: "flex-start" }}>
        <div>
          <h1 style={{ margin: 0 }}>Cupon combinadas</h1>
          <p className="muted" style={{ marginTop: "0.35rem" }}>
            Arma tu apuesta como un chat. Al confirmar se genera tu pronostico con codigo PRN.
          </p>
        </div>
        <div className="cupon-actions-top">
          {sesionActiva && saldo !== null && (
            <span className="badge">
              Saldo: <strong>${saldo.toFixed(2)}</strong>
            </span>
          )}
          <Link to="/cartera" className="mock-link">
            Cartera
          </Link>
          <Link to="/consulta-boleto" className="mock-link">
            Consultar boleto
          </Link>
        </div>
      </div>

      {authDesactivado && (
        <div className="alert warn">
          Modo invitado: puedes armar el cupon, pero para emitir boleto con UUID activa sesion real
          (AUTH_DISABLED=false + login).
        </div>
      )}

      <div className="tabs" style={{ margin: "1rem 0" }} role="group" aria-label="Tipo de cupón">
        {(["individual", "multiple", "sistema"] as TipoCombinada[]).map((t) => (
          <button
            key={t}
            className={tipo === t ? "active" : ""}
            onClick={() => setTipo(t)}
            aria-pressed={tipo === t}
          >
            {t === "individual" ? "Individual" : t === "multiple" ? "Multiple" : "Sistema"}
          </button>
        ))}
      </div>

      <div className="cupon-chat-panel card">
        <div className="cupon-chat-messages">
          {messages.map((m) => (
            <div key={m.id} className={`chat-bubble chat-${m.role}`}>
              {m.text}
              {m.uuid && (
                <div className="chat-uuid">
                  <code>{m.uuid}</code>
                  <Link to={`/pronostico/${m.uuid}`}>Ver pronostico completo</Link>
                  <Link to={`/consulta-boleto?uuid=${m.uuid}`}>Consultar estado</Link>
                </div>
              )}
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <div className="cupon-chat-compose">
          <div className="grid cols-3" style={{ gap: "0.5rem" }}>
            <label>
              Partido
              <select value={partidoId} onChange={(e) => setPartidoId(e.target.value)}>
              {partidos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.local.nombre} vs {p.visitante.nombre}
                </option>
              ))}
              </select>
            </label>
            <label>
              Mercado
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {mercados.map((m) => (
                <option key={m.categoria} value={m.categoria}>
                  {m.label}
                </option>
              ))}
              </select>
            </label>
            <label>
              Selección
              <select value={seleccion} onChange={(e) => setSeleccion(e.target.value)}>
              {seleccionesDisponibles.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
              </select>
            </label>
          </div>
          <div className="row" style={{ marginTop: "0.5rem", gap: "0.5rem", flexWrap: "wrap" }}>
            <button onClick={agregarSeleccion}>Agregar al chat</button>
            <button className="secondary" onClick={calcular} disabled={loading || legs.length === 0}>
              Calcular
            </button>
            <button onClick={confirmarBoleto} disabled={loading || legs.length === 0 || !sesionActiva}>
              Confirmar cupón
            </button>
            <label style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
              {etiquetaImporte(tipo)} ($)
              <input
                type="number"
                min="1"
                step="0.5"
                value={importe}
                onChange={(e) => setImporte(e.target.value)}
                style={{ width: "5rem" }}
              />
            </label>
            {tipo === "sistema" && (
              <label style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                Tamaño del sistema (k)
                <input
                  type="number"
                  min="2"
                  value={sistemaK}
                  onChange={(e) => setSistemaK(e.target.value)}
                  style={{ width: "3rem" }}
                />
              </label>
            )}
          </div>
        </div>
      </div>

      {legs.length > 0 && (
        <div className="card">
          <h3>Cupón actual ({legs.length})</h3>
          <ul className="cupon-list">
            {legs.map((leg) => (
              <li key={leg.key} className="cupon-item">
                <span>{leg.label}</span>
                <button
                  className="danger small"
                  onClick={() => removeLeg(leg.key)}
                >
                  Quitar selección
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {resultado && (
        <div className="card cupon-resultado">
          <CuponTotals
            tipo={tipo}
            importe={Number(importe) || 0}
            numLegs={legs.length}
            sistemaK={Number(sistemaK) || 2}
            resultado={resultado}
          />
          {resultado.advertencias.map((a) => (
            <div key={a} className="alert warn" style={{ marginTop: "0.5rem" }}>
              {a}
            </div>
          ))}
        </div>
      )}

      {lastBoleto && (
        <div className="pronostico-page-layout" style={{ marginTop: "1.5rem" }}>
          <PronosticoSlip boleto={lastBoleto} />
          <div className="card">
            <h3>Pronostico emitido</h3>
            <p>
              Codigo: <strong>{lastBoleto.codigo_pronostico ?? codigoPronostico(lastBoleto.uuid)}</strong>
            </p>
            <Link to={`/pronostico/${lastBoleto.uuid}`}>Abrir pagina del pronostico</Link>
          </div>
        </div>
      )}

      {error && <div className="alert error" role="alert">{error}</div>}
    </div>
  );
}
