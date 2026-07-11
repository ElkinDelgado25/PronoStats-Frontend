# PronoStats-Frontend

Interfaz web de **PronoStats**: catalogo de partidos, cupon de apuestas, pronosticos con
probabilidades, panel de rendimiento del modelo y administracion.

**Stack:** React 18 + TypeScript + Vite 8 + React Router + Recharts.

Repositorio: https://github.com/ElkinDelgado25/PronoStats-Frontend.git

Backend companion: https://github.com/ElkinDelgado25/PronoStats-backend.git

---

## Requisitos

| Herramienta | Version | Para que sirve | Como comprobarlo |
| --- | --- | --- | --- |
| **Node.js** | 18+ (recomendado LTS) | Runtime de JavaScript para Vite | `node --version` |
| **npm** | viene con Node | Instalar paquetes y correr scripts | `npm --version` |
| **Git** | cualquiera | Clonar el repo | `git --version` |
| **Backend PronoStats** | en ejecucion | API en `http://localhost:8000` | Abrir http://localhost:8000/docs |

Descarga Node.js LTS: https://nodejs.org/

> **Orden:** instala y arranca primero el [backend](https://github.com/ElkinDelgado25/PronoStats-backend).
> Sin la API, la UI no podra cargar partidos ni autenticar.

---

## Instalacion paso a paso

Sigue los pasos **en orden**. Cada comando incluye **para que sirve**.

### Paso 0 — Clonar el repositorio

```powershell
git clone https://github.com/ElkinDelgado25/PronoStats-Frontend.git
cd PronoStats-Frontend
```

| Comando | Por que se usa |
| --- | --- |
| `git clone ...` | Descarga el codigo fuente del frontend a tu PC |
| `cd PronoStats-Frontend` | Entra a la carpeta del proyecto; los siguientes comandos deben ejecutarse ahi |

Si ya tienes el monorepo local, solo haz `cd PronoStats-Frontend` (omite el clone).

---

### Paso 1 — Instalar dependencias de Node

```powershell
npm install
```

| Comando | Por que se usa |
| --- | --- |
| `npm install` | Lee `package.json` / `package-lock.json` e instala React, Vite, axios, recharts, etc. en la carpeta `node_modules/` |

La primera vez puede tardar unos minutos. No subas `node_modules/` a Git (ya esta ignorado).

Si aparece un error de version de Node, actualiza a Node 18 o superior.

---

### Paso 2 — Crear el archivo `.env`

```powershell
copy .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

| Comando | Por que se usa |
| --- | --- |
| `copy` / `cp .env.example .env` | Crea tu configuracion local a partir de la plantilla. Vite solo lee variables que empiezan por `VITE_` |

Abre `.env` y verifica (o ajusta) estos valores:

```env
VITE_API_URL=http://localhost:8000
VITE_AUTH_DISABLED=false
```

| Variable | Por que importa |
| --- | --- |
| `VITE_API_URL` | URL base de la API. El cliente HTTP llama a este origen para partidos, login, cupon, etc. |
| `VITE_AUTH_DISABLED` | `false` = login real. `true` solo en desarrollo para navegar como invitado |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Opcional. Solo si pruebas depositos con Stripe (`pk_test_...`) |

> Si el backend corre en otro puerto (ej. `8001`), cambia `VITE_API_URL` a `http://localhost:8001`.
> Tras **cualquier** cambio en `.env`, reinicia `npm run dev` (Vite no recarga env en caliente).

---

### Paso 3 — Arrancar el servidor de desarrollo

Asegurate de que el backend ya esta en http://localhost:8000. Luego:

```powershell
npm run dev
```

| Comando | Por que se usa |
| --- | --- |
| `npm run dev` | Ejecuta el script `dev` de `package.json`, que lanza **Vite**: servidor local con recarga en caliente (HMR) |

Abre en el navegador:

- App: http://localhost:5173

Deja esta terminal abierta mientras desarrollas. Para detener: `Ctrl + C`.

---

### Paso 4 — Iniciar sesion

Los usuarios de prueba se crean en el **backend** con `python -m app.seed`:

| Rol | Email | Contrasena |
| --- | --- | --- |
| Admin | `admin@pronostats.com` | `admin123` |
| Usuario | `usuario@pronostats.com` | `usuario123` |

Tambien puedes usar la pantalla **Registrate**.

---

## Resumen rapido (copiar y pegar)

### Windows (PowerShell)

```powershell
git clone https://github.com/ElkinDelgado25/PronoStats-Frontend.git
cd PronoStats-Frontend

npm install
copy .env.example .env
# Verifica VITE_API_URL=http://localhost:8000

npm run dev
```

### Linux / macOS

```bash
git clone https://github.com/ElkinDelgado25/PronoStats-Frontend.git
cd PronoStats-Frontend

npm install
cp .env.example .env
# Verifica VITE_API_URL=http://localhost:8000

npm run dev
```

---

## Otros comandos npm

| Comando | Para que sirve |
| --- | --- |
| `npm run dev` | Desarrollo local (http://localhost:5173) |
| `npm run build` | Compila TypeScript y genera la carpeta `dist/` lista para desplegar |
| `npm run preview` | Sirve el build de `dist/` en local para probar la version de produccion |

Ejemplo:

```powershell
npm run build
npm run preview
```

| Parte | Por que |
| --- | --- |
| `npm run build` | `tsc -b` tipa el codigo y `vite build` empaqueta assets optimizados |
| `npm run preview` | Comprueba el resultado de produccion sin subir a un hosting |

---

## Autenticacion

### Modo invitado (solo `npm run dev`)

En `.env`:

```env
VITE_AUTH_DISABLED=true
```

Reinicia Vite. Podras navegar sin login real.

**No usar en produccion:** `npm run build` siempre exige sesion real (cookie HttpOnly del backend).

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
.env.example        # Plantilla de variables Vite
package.json        # Dependencias y scripts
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
| Pantalla vacia / sin partidos | Verifica que el backend este activo en http://localhost:8000 y que `VITE_API_URL` sea correcto |
| Error de red en login | Revisa CORS en el backend (`CORS_ORIGINS` debe incluir `http://localhost:5173`) |
| Cambios en `.env` no aplican | Deten Vite (`Ctrl+C`) y vuelve a `npm run dev` |
| `npm install` falla por Node antiguo | Actualiza a Node 18+ (`node --version`) |
| Puerto 5173 ocupado | Vite ofrecera otro (ej. 5174); agrega ese origen a `CORS_ORIGINS` del backend |
| Login rechazado | En el backend ejecuta `python -m app.seed` y usa las credenciales de la tabla de arriba |

---

## Checklist de primer arranque

1. Backend corriendo (`uvicorn app.main:app --reload`) → http://localhost:8000/docs responde.
2. Backend sembrado (`python -m app.seed`).
3. Frontend con `npm install` y `.env` con `VITE_API_URL=http://localhost:8000`.
4. `npm run dev` → http://localhost:5173.
5. Login con `usuario@pronostats.com` / `usuario123`.
