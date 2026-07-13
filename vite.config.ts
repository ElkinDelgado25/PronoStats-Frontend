import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En desarrollo las llamadas van a /api (mismo origen) y Vite las reenvia al backend.
// Asi la cookie HttpOnly funciona tanto si abres localhost como 127.0.0.1.
const API_PROXY_TARGET = process.env.VITE_API_PROXY_TARGET ?? "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: API_PROXY_TARGET,
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
