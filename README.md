# PronoStats-Frontend

Interfaz web de **PronoStats**: catalogo de partidos, pronosticos con probabilidades,
panel de rendimiento del modelo y administracion.
Construida con **React + TypeScript + Vite**.

## Requisitos

- Node.js 18+
- El backend [PronoStats-backend](../PronoStats-backend) en ejecucion.

## Instalacion

```bash
npm install
cp .env.example .env   # (Windows: copy .env.example .env)
```

Configura la URL del backend en `.env`:

```
VITE_API_URL=http://localhost:8000
VITE_AUTH_DISABLED=false
```

`VITE_AUTH_DISABLED=true` solo funciona con `npm run dev`; los builds de
produccion siempre usan autenticacion real con cookie HttpOnly.

## Ejecutar

```bash
npm run dev      # servidor de desarrollo en http://localhost:5173
npm run build    # build de produccion
npm run preview  # previsualizar el build
```

Usuarios de ejemplo (tras correr `python -m app.seed` en el backend):

- Admin: `admin@pronostats.com` / `admin123`
- Usuario: `usuario@pronostats.com` / `usuario123`

## Estructura

```
src/
  api/         # cliente axios + funciones tipadas (espejo del contrato del backend)
  types/       # tipos TypeScript del dominio
  context/     # AuthContext (cookie HttpOnly, sin JWT en localStorage)
  components/  # Navbar, ProtectedRoute, ProbabilityBar, MatchCard
  pages/       # Login, Register, ForgotPassword, Matches, MatchDetail, CompareTeams, AnalysisHistory, Favorites, Dashboard, Admin
  App.tsx      # rutas
  main.tsx     # punto de entrada
```

## Pantallas y su relacion con las historias de usuario

| Pantalla | Descripcion | HU |
| --- | --- | --- |
| Login / Registro / Recuperar | Autenticacion | HU-01, HU-02, HU-03 |
| Partidos | Catalogo con filtros liga/fecha/estado | HU-04, HU-05 |
| Detalle de partido | Pronostico 1X2, estadisticas, confianza e historial | HU-06, HU-07, HU-08, HU-09 |
| Comparar | Comparacion de dos equipos en una sola vista | HU-11 |
| Favoritos | Equipos guardados | HU-13 |
| Historial | Analisis consultados por el usuario | HU-14 |
| Rendimiento | Aciertos vs fallos del modelo | Panel de metricas |
| Administracion | CRUD de ligas, equipos, partidos y resultados + resumen | HU-15, HU-16, HU-17 |
