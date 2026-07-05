import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { extractError } from "../api/client";
import { authApi } from "../api/endpoints";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email);
      setMensaje(res.mensaje);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>Recuperar contrasena</h1>
        <p className="auth-sub">Te enviaremos instrucciones a tu correo</p>
        <form className="form" onSubmit={handleSubmit}>
          {error && <div className="alert error">{error}</div>}
          {mensaje && <div className="alert success">{mensaje}</div>}
          <label>
            Correo electronico
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <button type="submit" disabled={loading}>
            {loading ? "Enviando..." : "Enviar instrucciones"}
          </button>
        </form>
        <p className="auth-alt">
          <Link to="/login">Volver al inicio de sesion</Link>
        </p>
      </div>
    </div>
  );
}
