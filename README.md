# PronoStats-Frontend

Interfaz web de **PronoStats**: catalogo de partidos, cupon de apuestas, pronosticos con probabilidades, panel de rendimiento del modelo y administracion.

**Stack:** React 18 + TypeScript + Vite 8 + React Router + Recharts.

Guia de instalacion completa del monorepo: [../README.md](../README.md)

---

## Requisitos

- Node.js **18+**
- npm
- Backend [PronoStats-backend](../PronoStats-backend) en ejecucion en `http://localhost:8000`

---

## Instalacion

```bash
npm install
cp .env.example .env    # Windows: copy .env.example .env
```

Configura `.env`:

```env
VITE_API_URL=http://localhost:8000
VITE_AUTH_DISABLED=false
```

---

## Ejecutar

```bash
npm run dev      # http://localhost:5173
npm run build    # compilar para produccion
npm run preview  # previsualizar el build en local
```

**Orden recomendado:** primero levanta el backend, luego el frontend.

---

## Autenticacion

Usuarios de ejemplo (crear con `python -m app.seed` en el backend):

| Rol | Email | Contrasena |
| --- | --- | --- |
| Admin | `admin@pronostats.com` | `admin123` |
| Usuario | `usuario@pronostats.com` | `usuario123` |

### Modo invitado (solo `npm run dev`)

```env
VITE_AUTH_DISABLED=true
```

Navega sin login. Los builds de produccion **siempre** requieren sesion real (cookie HttpOnly).

---

## Funcionalidades principales

- Home con partidos, mercados 1X2/goles y cupon flotante
- Detalle de partido con todos los mercados
- Cupon: apuestas individual, multiple y sistema (calculo via API)
- Cartera, boletos, consulta de pronostico
- Favoritos, historial, comparar equipos, dashboard de metricas
- Menu movil estilo casa de apuestas
- Panel admin (CRUD)

---

## Estructura

```
src/
  api/              # Cliente HTTP + endpoints tipados
  types/            # Tipos del dominio
  context/          # AuthContext, CuponContext
  components/       # Navbar, CuponSidebar, BettingLayout, etc.
  pages/            # Rutas de la aplicacion
  utils/            # Cuotas, banderas, calculo de cupon
  App.tsx           # Router principal
  main.tsx
```

---

## Pantallas (historias de usuario)

| Pantalla | HU |
| --- | --- |
| Login / Registro / Recuperar | HU-01, HU-02, HU-03 |
| Partidos / Detalle | HU-04, HU-05, HU-06, HU-07, HU-08, HU-09 |
| Comparar equipos | HU-11 |
| Favoritos | HU-13 |
| Historial | HU-14 |
| Rendimiento del modelo | Panel metricas |
| Administracion | HU-15, HU-16, HU-17 |
| Cupon / Boletos | Combinadas y cartera |

---

## Solucion de problemas

| Problema | Solucion |
| --- | --- |
| Pantalla vacia / sin partidos | Verifica que el backend este activo y `VITE_API_URL` sea correcto |
| Error de red en login | Revisa CORS en el backend (`CORS_ORIGINS`) |
| Cambios en `.env` no aplican | Reinicia `npm run dev` |
