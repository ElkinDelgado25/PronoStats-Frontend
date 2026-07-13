import axios from "axios";

// Preferir /api (proxy Vite en local, proxy nginx en Cloud Run) para que
// la cookie HttpOnly sea same-origin. Llamar a Render directo rompe la sesion
// por cookies de terceros entre dominios distintos.
const baseURL = import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

api.interceptors.response.use(
  (response) => {
    const ct = String(response.headers?.["content-type"] ?? "");
    if (ct.includes("text/html")) {
      return Promise.reject(
        new Error(
          "La API devolvio HTML en lugar de JSON. Reinicia Vite para cargar el proxy /api.",
        ),
      );
    }
    return response;
  },
  (error) => Promise.reject(error)
);

export function extractError(error: unknown, fallback = "Ocurrio un error"): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
    if (error.response?.status === 401) return "Tu sesion vencio. Inicia sesion nuevamente.";
    if (error.response?.status) return `La API respondio con un error (${error.response.status}).`;
    if (error.code === "ERR_NETWORK") {
      return "No se pudo conectar con el backend. Verifica que este iniciado en http://localhost:8000.";
    }
  }
  return fallback;
}
