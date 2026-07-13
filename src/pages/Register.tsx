import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { extractError } from "../api/client";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("La contrasena debe tener al menos 8 caracteres, letras y numeros");
      return;
    }
    setLoading(true);
    try {
      await register(email, nombre, password);
      navigate("/home");
    } catch (err) {
      setError(extractError(err, "No se pudo registrar"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>Crear cuenta</h1>
        <p className="auth-sub">Unete a PronoStats</p>
        <form className="form" onSubmit={handleSubmit}>
          {error && <div className="alert error">{error}</div>}
          <label>
            Nombre
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} required minLength={2} />
          </label>
          <label>
            Correo electronico
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Contrasena
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Creando..." : "Registrarme"}
          </button>
        </form>
        <p className="auth-alt">
          Ya tienes cuenta? <Link to="/login">Inicia sesion</Link>
        </p>
      </div>
    </div>
  );
}
