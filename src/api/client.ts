import axios from "axios";

// En produccion VITE_API_URL debe venir del build (Cloud Run --build-arg).
// Sin eso el front quedaria apuntando a localhost y se veria vacio/negro.
const baseURL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? "/api" : "https://pronostats-backend.onrender.com");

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
