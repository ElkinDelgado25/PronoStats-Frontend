import { createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { TOKEN_KEY } from "../api/client";
import { authApi } from "../api/endpoints";
import type { TokenResponse, Usuario } from "../types";

interface AuthContextValue {
  usuario: Usuario | null;
  isAdmin: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, nombre: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const USER_KEY = "pronostats_user";

// TEMPORAL: desactiva el login. Pon en `false` para volver a exigir autenticacion.
const AUTH_DISABLED = true;
const GUEST_USER: Usuario = {
  id: 0,
  email: "invitado@pronostats.local",
  nombre: "Invitado",
  rol: "admin",
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    if (AUTH_DISABLED) return GUEST_USER;
    const stored = localStorage.getItem(USER_KEY);
    return stored ? (JSON.parse(stored) as Usuario) : null;
  });
  const [loading, setLoading] = useState<boolean>(!AUTH_DISABLED);

  useEffect(() => {
    if (AUTH_DISABLED) {
      setLoading(false);
      return;
    }
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      authApi
        .me()
        .then((u) => {
          setUsuario(u);
          localStorage.setItem(USER_KEY, JSON.stringify(u));
        })
        .catch(() => {
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
          setUsuario(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function persist(data: TokenResponse) {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(data.usuario));
    setUsuario(data.usuario);
  }

  async function login(email: string, password: string) {
    persist(await authApi.login({ email, password }));
  }

  async function register(email: string, nombre: string, password: string) {
    persist(await authApi.register({ email, nombre, password }));
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUsuario(null);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      isAdmin: usuario?.rol === "admin",
      loading,
      login,
      register,
      logout,
    }),
    [usuario, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
