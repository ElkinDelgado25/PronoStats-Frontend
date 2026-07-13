import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// En desarrollo las llamadas van a /api (mismo origen) y Vite las reenvia al backend.
// Asi la cookie HttpOnly funciona tanto si abres localhost como 127.0.0.1.
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        proxy: {
            "/api": {
                target: "http://127.0.0.1:8000",
                changeOrigin: true,
                secure: false,
                rewrite: function (path) { return path.replace(/^\/api/, ""); },
            },
        },
    },
});
