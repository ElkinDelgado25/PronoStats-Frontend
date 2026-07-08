import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { authApi } from "../api/endpoints";
import type { Usuario } from "../types";

/** Modo invitado solo para desarrollo local, nunca para builds de produccion. */
export const AUTH_DISABLED =
  import.meta.env.DEV && import.meta.env.VITE_AUTH_DISABLED === "true";

interface AuthContextValue {
  usuario: Usuario | null;
  isAdmin: boolean;
  loading: boolean;
  /** Sesion real con cookie HttpOnly (no modo invitado). */
  sesionActiva: boolean;
  authDesactivado: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, nombre: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const GUEST_USER: Usuario = {
  id: 0,
  email: "invitado@pronostats.local",
  nombre: "Invitado",
  rol: "admin",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() =>
    AUTH_DISABLED ? GUEST_USER : null
  );
  const [loading, setLoading] = useState<boolean>(!AUTH_DISABLED);

  useEffect(() => {
    if (AUTH_DISABLED) {
      setLoading(false);
      return;
    }

    authApi
      .me()
      .then(setUsuario)
      .catch(() => setUsuario(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(email: string, password: string) {
    const session = await authApi.login({ email, password });
    setUsuario(session.usuario);
  }

  async function register(email: string, nombre: string, password: string) {
    const session = await authApi.register({ email, nombre, password });
    setUsuario(session.usuario);
  }

  async function logout() {
    if (!AUTH_DISABLED) {
      try {
        await authApi.logout();
      } catch {
        /* sin sesion */
      }
    }
    setUsuario(AUTH_DISABLED ? GUEST_USER : null);
  }

  const sesionActiva = !AUTH_DISABLED && usuario !== null;

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      isAdmin: usuario?.rol === "admin",
      loading,
      sesionActiva,
      authDesactivado: AUTH_DISABLED,
      login,
      register,
      logout,
    }),
    [usuario, loading, sesionActiva]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
