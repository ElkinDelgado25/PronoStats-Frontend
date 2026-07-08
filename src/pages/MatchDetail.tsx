import { useEffect, useState } from "react";

import { Link, useParams } from "react-router-dom";

import PredictionCategoryView from "../components/PredictionCategoryView";

import { mergeConMocks } from "../data/mockPredictions";

import { analysisHistoryApi, catalogApi, favoritesApi } from "../api/endpoints";

import { extractError } from "../api/client";

import { useAuth } from "../context/AuthContext";

import type {

  CategoriaApuesta,

  EnfrentamientoH2H,

  Favorito,

  Partido,

  Prediccion,

  PrediccionCategoria,

} from "../types";

import {

  etiquetaCategoria,

  ordenCategorias,

  prediccion1x2DesdeCategoria,

} from "../utils/predictions";



export default function MatchDetail() {

  const { sesionActiva } = useAuth();

  const { id } = useParams();

  const partidoId = Number(id);

  const [partido, setPartido] = useState<Partido | null>(null);

  const [prediccion, setPrediccion] = useState<Prediccion | null>(null);

  const [predicciones, setPredicciones] = useState<PrediccionCategoria[]>([]);

  const [usaMock, setUsaMock] = useState(false);

  const [categoriaActiva, setCategoriaActiva] = useState<CategoriaApuesta>("match_result");

  const [h2h, setH2h] = useState<EnfrentamientoH2H | null>(null);

  const [favoritos, setFavoritos] = useState<number[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");



  useEffect(() => {

    setLoading(true);

    Promise.all([

      catalogApi.match(partidoId),

      catalogApi.prediction(partidoId).catch(() => null),

      catalogApi.predictions(partidoId).catch(() => ({ partido_id: partidoId, predicciones: [] })),

      catalogApi.h2h(partidoId).catch(() => null),

    ])

      .then(([m, p, preds, h]) => {

        setPartido(m);

        setPrediccion(p);

        const merged = mergeConMocks(preds.predicciones);

        setPredicciones(merged.items);

        setUsaMock(merged.usaMock || preds.predicciones.length === 0);

        setH2h(h);

      })

      .catch((err) => setError(extractError(err)))

      .finally(() => setLoading(false));



    if (sesionActiva) {
      favoritesApi
        .list()
        .then((favs: Favorito[]) => setFavoritos(favs.map((f) => f.equipo.id)))
        .catch(() => undefined);
    }

  }, [partidoId, sesionActiva]);

  useEffect(() => {
    if (!sesionActiva || predicciones.length === 0) return;
    if (!predicciones.some((p) => p.categoria === categoriaActiva)) return;

    analysisHistoryApi
      .record({ partido_id: partidoId, categoria: categoriaActiva })
      .catch(() => undefined);
  }, [categoriaActiva, partidoId, predicciones, sesionActiva]);



  async function toggleFavorito(equipoId: number) {
    if (!sesionActiva) return;

    try {
      if (favoritos.includes(equipoId)) {

        await favoritesApi.remove(equipoId);

        setFavoritos((prev) => prev.filter((x) => x !== equipoId));

      } else {

        await favoritesApi.add(equipoId);

        setFavoritos((prev) => [...prev, equipoId]);

      }

    } catch {

      /* ignore */

    }

  }



  if (loading) return <div className="container center-note">Cargando...</div>;

  if (error) return <div className="container"><div className="alert error">{error}</div></div>;

  if (!partido) return null;



  const categoriasDisponibles = ordenCategorias.filter((c) =>

    predicciones.some((p) => p.categoria === c),

  );

  const categoriaSeleccionada =

    predicciones.find((p) => p.categoria === categoriaActiva) ?? predicciones[0];

  const prediccion1x2 =

    prediccion ??

    (categoriaSeleccionada?.categoria === "match_result"

      ? prediccion1x2DesdeCategoria(partidoId, categoriaSeleccionada)

      : predicciones.find((p) => p.categoria === "match_result")

        ? prediccion1x2DesdeCategoria(

            partidoId,

            predicciones.find((p) => p.categoria === "match_result")!,

          )

        : null);



  return (

    <div className="container">

      <p>

        <Link to="/matches">&larr; Volver a partidos</Link>

      </p>



      <div className="card">

        <div className="row spread">

          <h1 style={{ margin: 0 }}>

            {partido.local.nombre} vs {partido.visitante.nombre}

          </h1>

          <span className={`badge ${partido.estado}`}>{partido.estado}</span>

        </div>

        <p className="muted">{new Date(partido.fecha).toLocaleString("es")}</p>

        {partido.resultado && (

          <h2>

            Resultado: {partido.resultado.goles_local} - {partido.resultado.goles_visitante}

          </h2>

        )}

        <div className="row" style={{ marginTop: "0.5rem" }}>

          <button

            className={favoritos.includes(partido.local.id) ? "small" : "secondary small"}

            onClick={() => toggleFavorito(partido.local.id)}

          >

            {favoritos.includes(partido.local.id) ? "★" : "☆"} {partido.local.nombre}

          </button>

          <button

            className={favoritos.includes(partido.visitante.id) ? "small" : "secondary small"}

            onClick={() => toggleFavorito(partido.visitante.id)}

          >

            {favoritos.includes(partido.visitante.id) ? "★" : "☆"} {partido.visitante.nombre}

          </button>

        </div>

      </div>



      {categoriaSeleccionada && (

        <div className="card" style={{ marginTop: "1rem" }}>

          <div className="row spread" style={{ alignItems: "flex-start" }}>

            <h2 style={{ margin: 0 }}>Pronosticos por categoria</h2>

            <Link to="/datos-mock" className="mock-link">

              Ver datos mock de referencia

            </Link>

          </div>



          {usaMock && (

            <div className="mock-banner compact" style={{ marginTop: "0.75rem" }}>

              <span className="badge mock">Datos mock</span>

              <span className="muted">

                Vista previa: algunas categorias usan datos de ejemplo porque el backend no devolvio

                todas las predicciones.

              </span>

            </div>

          )}



          <div className="row" style={{ marginBottom: "1rem", marginTop: "1rem", flexWrap: "wrap", gap: "0.5rem" }}>

            {categoriasDisponibles.map((cat) => (

              <button

                key={cat}

                className={categoriaActiva === cat ? "small" : "secondary small"}

                onClick={() => setCategoriaActiva(cat)}

              >

                {etiquetaCategoria[cat]}

              </button>

            ))}

          </div>



          <h3 className="section-title">{etiquetaCategoria[categoriaSeleccionada.categoria]}</h3>

          <p className="muted" style={{ marginTop: 0 }}>

            Modelo: {categoriaSeleccionada.modelo_version}

          </p>



          <PredictionCategoryView

            cat={categoriaSeleccionada}

            partido={partido}

            prediccion1x2={prediccion1x2}

          />

        </div>

      )}



      {h2h && (

        <div className="card" style={{ marginTop: "1rem" }}>

          <h2>Historial de enfrentamientos (HU-06)</h2>

          {h2h.total_partidos === 0 ? (

            <p className="muted">No hay enfrentamientos previos registrados.</p>

          ) : (

            <>

              <div className="row spread">

                <div className="stat-tile">

                  <div className="value">{h2h.victorias_local}</div>

                  <div className="label">Victorias {partido.local.nombre}</div>

                </div>

                <div className="stat-tile">

                  <div className="value">{h2h.empates}</div>

                  <div className="label">Empates</div>

                </div>

                <div className="stat-tile">

                  <div className="value">{h2h.victorias_visitante}</div>

                  <div className="label">Victorias {partido.visitante.nombre}</div>

                </div>

              </div>

              <table style={{ marginTop: "1rem" }}>

                <thead>

                  <tr>

                    <th>Fecha</th>

                    <th>Local</th>

                    <th>Marcador</th>

                    <th>Visitante</th>

                  </tr>

                </thead>

                <tbody>

                  {h2h.historial.map((p) => (

                    <tr key={p.id}>

                      <td>{new Date(p.fecha).toLocaleDateString("es")}</td>

                      <td>{p.local.nombre}</td>

                      <td>

                        {p.resultado

                          ? `${p.resultado.goles_local} - ${p.resultado.goles_visitante}`

                          : "-"}

                      </td>

                      <td>{p.visitante.nombre}</td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </>

          )}

        </div>

      )}

    </div>

  );

}

