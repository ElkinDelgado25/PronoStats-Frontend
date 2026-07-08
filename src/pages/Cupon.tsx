import { useEffect, useState } from "react";
import { catalogApi, combinadasApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type {
  CombinadaCalcularOut,
  MercadoCombinada,
  Partido,
  SeleccionCombinadaIn,
  TipoCombinada,
} from "../types";

interface LegDraft extends SeleccionCombinadaIn {
  key: string;
}

export default function Cupon() {
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [mercados, setMercados] = useState<MercadoCombinada[]>([]);
  const [tipo, setTipo] = useState<TipoCombinada>("multiple");
  const [legs, setLegs] = useState<LegDraft[]>([]);
  const [partidoId, setPartidoId] = useState("");
  const [categoria, setCategoria] = useState("match_result");
  const [seleccion, setSeleccion] = useState("local");
  const [importe, setImporte] = useState("10");
  const [sistemaK, setSistemaK] = useState("2");
  const [resultado, setResultado] = useState<CombinadaCalcularOut | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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

  const mercadoActual = mercados.find((m) => m.categoria === categoria);
  const seleccionesDisponibles = mercadoActual?.selecciones ?? [];

  useEffect(() => {
    if (seleccionesDisponibles.length && !seleccionesDisponibles.some((s) => s.key === seleccion)) {
      setSeleccion(seleccionesDisponibles[0].key);
    }
  }, [categoria, seleccionesDisponibles, seleccion]);

  function agregarSeleccion() {
    if (!partidoId) return;
    const leg: LegDraft = {
      key: `${partidoId}-${categoria}-${seleccion}-${Date.now()}`,
      partido_id: Number(partidoId),
      categoria: categoria as SeleccionCombinadaIn["categoria"],
      seleccion,
    };
    setLegs((prev) => [...prev, leg]);
    setResultado(null);
  }

  function quitarLeg(key: string) {
    setLegs((prev) => prev.filter((l) => l.key !== key));
    setResultado(null);
  }

  async function calcular() {
    if (legs.length === 0) {
      setError("Agrega al menos una seleccion al cupon");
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
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <h1>Cupon de pronosticos</h1>
      <p className="muted">Arma combinadas individuales, multiples o de sistema.</p>

      <div className="tabs" style={{ marginBottom: "1rem" }}>
        {(["individual", "multiple", "sistema"] as TipoCombinada[]).map((t) => (
          <button
            key={t}
            className={tipo === t ? "active" : ""}
            onClick={() => {
              setTipo(t);
              setResultado(null);
            }}
          >
            {t === "individual" ? "Individual" : t === "multiple" ? "Multiple" : "Sistema"}
          </button>
        ))}
      </div>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <h3>Agregar seleccion</h3>
        <div className="grid cols-3" style={{ gap: "0.75rem" }}>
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
            Seleccion
            <select value={seleccion} onChange={(e) => setSeleccion(e.target.value)}>
              {seleccionesDisponibles.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button style={{ marginTop: "0.75rem" }} onClick={agregarSeleccion}>
          + Agregar al cupon
        </button>
      </div>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="row spread">
          <h3>Cupon ({legs.length})</h3>
          {legs.length > 0 && (
            <button className="secondary small" onClick={() => setLegs([])}>
              Limpiar todo
            </button>
          )}
        </div>
        {legs.length === 0 ? (
          <p className="muted">Sin selecciones. Agrega mercados desde el formulario.</p>
        ) : (
          <ul className="cupon-list">
            {legs.map((leg) => {
              const p = partidos.find((x) => x.id === leg.partido_id);
              const mercado = mercados.find((m) => m.categoria === leg.categoria);
              const sel = mercado?.selecciones.find((s) => s.key === leg.seleccion);
              return (
                <li key={leg.key} className="cupon-item">
                  <div>
                    <strong>{p ? `${p.local.nombre} vs ${p.visitante.nombre}` : `Partido ${leg.partido_id}`}</strong>
                    <div className="muted">
                      {mercado?.label}: {sel?.label ?? leg.seleccion}
                    </div>
                  </div>
                  <button className="danger small" onClick={() => quitarLeg(leg.key)}>
                    Quitar
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="grid cols-3" style={{ gap: "0.75rem" }}>
          <label>
            Importe {tipo === "sistema" ? "por combinacion" : ""}
            <input
              type="number"
              min="0"
              step="0.5"
              value={importe}
              onChange={(e) => setImporte(e.target.value)}
            />
          </label>
          {tipo === "sistema" && (
            <label>
              Sistema (k de n)
              <input
                type="number"
                min="2"
                max={Math.max(2, legs.length)}
                value={sistemaK}
                onChange={(e) => setSistemaK(e.target.value)}
              />
            </label>
          )}
        </div>
        <button style={{ marginTop: "0.75rem" }} onClick={calcular} disabled={loading || legs.length === 0}>
          {loading ? "Calculando..." : "Calcular cupon"}
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}

      {resultado && (
        <div className="card cupon-resultado">
          <h3>Resultado</h3>
          <div className="grid cols-3">
            <div>
              <span className="muted">Pronosticos</span>
              <strong>{resultado.num_pronosticos}</strong>
            </div>
            <div>
              <span className="muted">Valor total</span>
              <strong>{resultado.valor_total.toFixed(2)}</strong>
            </div>
            <div>
              <span className="muted">Ganancia potencial</span>
              <strong>{resultado.ganancia_potencial.toFixed(2)}</strong>
            </div>
          </div>
          {resultado.cuota_combinada != null && (
            <p>
              Cuota combinada: <strong>{resultado.cuota_combinada}</strong>
            </p>
          )}
          {resultado.advertencias.map((a) => (
            <div key={a} className="alert warn">
              {a}
            </div>
          ))}
          {resultado.sub_combinaciones.length > 0 && (
            <div style={{ marginTop: "1rem" }}>
              <h4>Sub-combinaciones</h4>
              {resultado.sub_combinaciones.map((sub, i) => (
                <div key={i} className="muted" style={{ marginBottom: "0.5rem" }}>
                  #{i + 1} cuota {sub.cuota} — ganancia {sub.ganancia_potencial.toFixed(2)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
