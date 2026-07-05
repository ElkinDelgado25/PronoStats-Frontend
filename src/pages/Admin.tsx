import { useEffect, useState } from "react";
import { adminApi, catalogApi } from "../api/endpoints";
import { extractError } from "../api/client";
import type { Equipo, Liga, Partido, UsageStats } from "../types";

type Tab = "resumen" | "ligas" | "equipos" | "partidos";

export default function Admin() {
  const [tab, setTab] = useState<Tab>("resumen");
  return (
    <div className="container">
      <h1>Administracion</h1>
      <p className="muted">Gestion de ligas, equipos, partidos y resultados.</p>
      <div className="tabs">
        <button className={tab === "resumen" ? "active" : ""} onClick={() => setTab("resumen")}>
          Resumen
        </button>
        <button className={tab === "ligas" ? "active" : ""} onClick={() => setTab("ligas")}>
          Ligas
        </button>
        <button className={tab === "equipos" ? "active" : ""} onClick={() => setTab("equipos")}>
          Equipos
        </button>
        <button className={tab === "partidos" ? "active" : ""} onClick={() => setTab("partidos")}>
          Partidos
        </button>
      </div>
      {tab === "resumen" && <ResumenTab />}
      {tab === "ligas" && <LigasTab />}
      {tab === "equipos" && <EquiposTab />}
      {tab === "partidos" && <PartidosTab />}
    </div>
  );
}

function ResumenTab() {
  const [stats, setStats] = useState<UsageStats | null>(null);
  useEffect(() => {
    adminApi.usageStats().then(setStats).catch(() => undefined);
  }, []);
  if (!stats) return <div className="center-note">Cargando...</div>;
  const tiles = [
    { label: "Usuarios", value: stats.total_usuarios },
    { label: "Ligas", value: stats.total_ligas },
    { label: "Equipos", value: stats.total_equipos },
    { label: "Partidos", value: stats.total_partidos },
    { label: "Predicciones", value: stats.total_predicciones },
  ];
  return (
    <div className="grid cols-3">
      {tiles.map((t) => (
        <div key={t.label} className="card stat-tile">
          <div className="value">{t.value}</div>
          <div className="label">{t.label}</div>
        </div>
      ))}
    </div>
  );
}

function LigasTab() {
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [nombre, setNombre] = useState("");
  const [pais, setPais] = useState("");
  const [temporada, setTemporada] = useState("");
  const [error, setError] = useState("");

  function cargar() {
    catalogApi.leagues().then(setLigas).catch(() => undefined);
  }
  useEffect(cargar, []);

  async function crear() {
    setError("");
    try {
      await adminApi.createLeague({ nombre, pais, temporada });
      setNombre("");
      setPais("");
      setTemporada("");
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function eliminar(id: number) {
    await adminApi.deleteLeague(id);
    cargar();
  }

  return (
    <div>
      <div className="card">
        <h3>Nueva liga</h3>
        {error && <div className="alert error">{error}</div>}
        <div className="row">
          <input placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <input placeholder="Pais" value={pais} onChange={(e) => setPais(e.target.value)} />
          <input
            placeholder="Temporada (2025/26)"
            value={temporada}
            onChange={(e) => setTemporada(e.target.value)}
          />
          <button onClick={crear} disabled={!nombre || !pais || !temporada}>
            Crear
          </button>
        </div>
      </div>
      <div className="card" style={{ marginTop: "1rem" }}>
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Pais</th>
              <th>Temporada</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {ligas.map((l) => (
              <tr key={l.id}>
                <td>{l.nombre}</td>
                <td>{l.pais}</td>
                <td>{l.temporada}</td>
                <td>
                  <button className="danger small" onClick={() => eliminar(l.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function EquiposTab() {
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [nombre, setNombre] = useState("");
  const [ligaId, setLigaId] = useState("");
  const [error, setError] = useState("");

  function cargar() {
    catalogApi.teams().then(setEquipos).catch(() => undefined);
  }
  useEffect(() => {
    catalogApi.leagues().then(setLigas).catch(() => undefined);
    cargar();
  }, []);

  async function crear() {
    setError("");
    try {
      await adminApi.createTeam({ nombre, liga_id: Number(ligaId) });
      setNombre("");
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function eliminar(id: number) {
    await adminApi.deleteTeam(id);
    cargar();
  }

  const nombreLiga = (id: number) => ligas.find((l) => l.id === id)?.nombre ?? id;

  return (
    <div>
      <div className="card">
        <h3>Nuevo equipo</h3>
        {error && <div className="alert error">{error}</div>}
        <div className="row">
          <input placeholder="Nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <select value={ligaId} onChange={(e) => setLigaId(e.target.value)}>
            <option value="">Selecciona liga</option>
            {ligas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
          <button onClick={crear} disabled={!nombre || !ligaId}>
            Crear
          </button>
        </div>
      </div>
      <div className="card" style={{ marginTop: "1rem" }}>
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Liga</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {equipos.map((eq) => (
              <tr key={eq.id}>
                <td>{eq.nombre}</td>
                <td>{nombreLiga(eq.liga_id)}</td>
                <td>
                  <button className="danger small" onClick={() => eliminar(eq.id)}>
                    Eliminar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PartidosTab() {
  const [ligas, setLigas] = useState<Liga[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [partidos, setPartidos] = useState<Partido[]>([]);
  const [ligaId, setLigaId] = useState("");
  const [localId, setLocalId] = useState("");
  const [visitanteId, setVisitanteId] = useState("");
  const [fecha, setFecha] = useState("");
  const [error, setError] = useState("");

  function cargar() {
    catalogApi.matches({}).then(setPartidos).catch(() => undefined);
  }
  useEffect(() => {
    catalogApi.leagues().then(setLigas).catch(() => undefined);
    catalogApi.teams().then(setEquipos).catch(() => undefined);
    cargar();
  }, []);

  const equiposDeLiga = ligaId
    ? equipos.filter((e) => e.liga_id === Number(ligaId))
    : equipos;

  async function crear() {
    setError("");
    try {
      await adminApi.createMatch({
        liga_id: Number(ligaId),
        local_id: Number(localId),
        visitante_id: Number(visitanteId),
        fecha: new Date(fecha).toISOString(),
      });
      setLocalId("");
      setVisitanteId("");
      setFecha("");
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function cargarResultado(p: Partido) {
    const gl = window.prompt(`Goles de ${p.local.nombre}`);
    if (gl === null) return;
    const gv = window.prompt(`Goles de ${p.visitante.nombre}`);
    if (gv === null) return;
    try {
      await adminApi.setResult(p.id, {
        goles_local: Number(gl),
        goles_visitante: Number(gv),
      });
      cargar();
    } catch (err) {
      setError(extractError(err));
    }
  }

  async function eliminar(id: number) {
    await adminApi.deleteMatch(id);
    cargar();
  }

  return (
    <div>
      <div className="card">
        <h3>Nuevo partido</h3>
        {error && <div className="alert error">{error}</div>}
        <div className="row">
          <select value={ligaId} onChange={(e) => setLigaId(e.target.value)}>
            <option value="">Liga</option>
            {ligas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nombre}
              </option>
            ))}
          </select>
          <select value={localId} onChange={(e) => setLocalId(e.target.value)}>
            <option value="">Local</option>
            {equiposDeLiga.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.nombre}
              </option>
            ))}
          </select>
          <select value={visitanteId} onChange={(e) => setVisitanteId(e.target.value)}>
            <option value="">Visitante</option>
            {equiposDeLiga.map((eq) => (
              <option key={eq.id} value={eq.id}>
                {eq.nombre}
              </option>
            ))}
          </select>
          <input type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} />
          <button
            onClick={crear}
            disabled={!ligaId || !localId || !visitanteId || !fecha || localId === visitanteId}
          >
            Crear
          </button>
        </div>
      </div>
      <div className="card" style={{ marginTop: "1rem" }}>
        <table>
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Local</th>
              <th>Marcador</th>
              <th>Visitante</th>
              <th>Estado</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {partidos.map((p) => (
              <tr key={p.id}>
                <td>{new Date(p.fecha).toLocaleDateString("es")}</td>
                <td>{p.local.nombre}</td>
                <td>
                  {p.resultado
                    ? `${p.resultado.goles_local} - ${p.resultado.goles_visitante}`
                    : "-"}
                </td>
                <td>{p.visitante.nombre}</td>
                <td>
                  <span className={`badge ${p.estado}`}>{p.estado}</span>
                </td>
                <td>
                  <div className="row">
                    <button className="secondary small" onClick={() => cargarResultado(p)}>
                      Resultado
                    </button>
                    <button className="danger small" onClick={() => eliminar(p.id)}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
