import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/matches");
    } catch (err) {
      setError(extractError(err, "No se pudo iniciar sesion"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>
          Prono<span style={{ color: "var(--primary)" }}>Stats</span>
        </h1>
        <p className="auth-sub">Inicia sesion para ver pronosticos</p>
        <form className="form" onSubmit={handleSubmit}>
          {error && <div className="alert error">{error}</div>}
          <label>
            Correo electronico
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="correo@ejemplo.com"
            />
          </label>
          <label>
            Contrasena
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="********"
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Entrando..." : "Iniciar sesion"}
          </button>
        </form>
        <p className="auth-alt">
          <Link to="/forgot-password">Olvide mi contrasena</Link>
        </p>
        <p className="auth-alt">
          No tienes cuenta? <Link to="/register">Registrate</Link>
        </p>
      </div>
    </div>
  );
}
