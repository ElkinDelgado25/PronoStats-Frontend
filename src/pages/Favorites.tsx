import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { favoritesApi } from "../api/endpoints";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { Favorito } from "../types";

export default function Favorites() {
  const { sesionActiva, authDesactivado } = useAuth();
  const [favoritos, setFavoritos] = useState<Favorito[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function cargar() {
    if (!sesionActiva) {
      setLoading(false);
      return;
    }
    setLoading(true);
    favoritesApi
      .list()
      .then(setFavoritos)
      .catch((err) => setError(extractError(err)))
      .finally(() => setLoading(false));
  }

  useEffect(cargar, [sesionActiva]);

  async function quitar(equipoId: number) {
    await favoritesApi.remove(equipoId);
    setFavoritos((prev) => prev.filter((f) => f.equipo.id !== equipoId));
  }

  if (!sesionActiva) {
    return (
      <div className="container">
        <h1>Mis equipos favoritos</h1>
        <div className="alert warn">
          {authDesactivado
            ? "Modo invitado activo. Cambia AUTH_DISABLED a false en AuthContext para usar favoritos con sesion real."
            : "Inicia sesion para ver y guardar tus equipos favoritos."}
        </div>
        {!authDesactivado && (
          <p>
            <Link to="/login">Ir a login</Link>
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="container">
      <h1>Mis equipos favoritos</h1>
      <p className="muted">Guarda tus equipos para seguirlos rapidamente (HU-13).</p>

      {error && <div className="alert error">{error}</div>}
      {loading ? (
        <div className="center-note">Cargando...</div>
      ) : favoritos.length === 0 ? (
        <div className="center-note">
          Aun no tienes favoritos. Marca equipos con ☆ desde el detalle de un partido.
        </div>
      ) : (
        <div className="grid cols-3">
          {favoritos.map((f) => (
            <div key={f.id} className="card">
              <div className="row spread">
                <strong>{f.equipo.nombre}</strong>
                <div className="row">
                  <Link to={`/teams/${f.equipo.id}`} className="secondary small button-link">
                    Estadisticas
                  </Link>
                  <button className="danger small" onClick={() => quitar(f.equipo.id)}>
                    Quitar
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
