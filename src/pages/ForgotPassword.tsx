import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { extractError } from "../api/client";
import { authApi } from "../api/endpoints";

type Paso = "email" | "verificar" | "nueva" | "listo";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [paso, setPaso] = useState<Paso>("email");
  const [email, setEmail] = useState("");
  const [codigoGenerado, setCodigoGenerado] = useState("");
  const [codigoIngresado, setCodigoIngresado] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function solicitarCodigo(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");
    setLoading(true);
    try {
      const res = await authApi.forgotPassword(email);
      setMensaje(res.mensaje);
      if (res.codigo_verificacion) {
        setCodigoGenerado(res.codigo_verificacion);
        setCodigoIngresado("");
        setPaso("verificar");
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  async function verificarCodigo(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");
    setLoading(true);
    try {
      const res = await authApi.verifyResetCode({
        email,
        codigo: codigoIngresado.trim(),
      });
      setMensaje(res.mensaje);
      setPaso("nueva");
    } catch (err) {
      setError(extractError(err, "Codigo invalido o expirado"));
    } finally {
      setLoading(false);
    }
  }

  async function cambiarContrasena(e: FormEvent) {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (password.length < 8) {
      setError("La contrasena debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contrasenas no coinciden.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.resetPassword({
        email,
        codigo: codigoIngresado.trim(),
        password,
      });
      setMensaje(res.mensaje);
      setPaso("listo");
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setLoading(false);
    }
  }

  async function copiarCodigo() {
    try {
      await navigator.clipboard.writeText(codigoGenerado);
      setMensaje("Codigo copiado al portapapeles.");
    } catch {
      setError("No se pudo copiar automaticamente. Selecciona el numero manualmente.");
    }
  }

  return (
    <div className="auth-wrap">
      <div className="card auth-card">
        <h1>Recuperar contrasena</h1>
        <p className="auth-sub">
          {paso === "email" && "Ingresa tu correo para generar un codigo de verificacion."}
          {paso === "verificar" && "Copia el codigo de abajo, pegalo y verifica que sea correcto."}
          {paso === "nueva" && "Codigo verificado. Ahora establece tu nueva contrasena."}
          {paso === "listo" && "Listo. Redirigiendo al inicio de sesion..."}
        </p>

        {error && <div className="alert error">{error}</div>}
        {mensaje && <div className="alert success">{mensaje}</div>}

        {paso === "email" && (
          <form className="form" onSubmit={solicitarCodigo}>
            <label>
              Correo electronico
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? "Generando..." : "Generar codigo"}
            </button>
          </form>
        )}

        {paso === "verificar" && (
          <>
            <div className="recovery-code-box">
              <span className="recovery-code-label">Tu codigo de verificacion</span>
              <strong className="recovery-code-value">{codigoGenerado}</strong>
              <button type="button" className="secondary small" onClick={copiarCodigo}>
                Copiar numero
              </button>
            </div>
            <form className="form" onSubmit={verificarCodigo}>
              <label>
                Ingresa el codigo
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={codigoIngresado}
                  onChange={(e) => setCodigoIngresado(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </label>
              <button type="submit" disabled={loading || codigoIngresado.length !== 6}>
                {loading ? "Verificando..." : "Verificar codigo"}
              </button>
            </form>
          </>
        )}

        {paso === "nueva" && (
          <form className="form" onSubmit={cambiarContrasena}>
            <label>
              Nueva contrasena
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </label>
            <label>
              Confirmar contrasena
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                minLength={8}
                required
              />
            </label>
            <button type="submit" disabled={loading}>
              {loading ? "Guardando..." : "Cambiar contrasena"}
            </button>
          </form>
        )}

        {paso === "listo" && (
          <p className="auth-alt">
            <Link to="/login">Ir al inicio de sesion</Link>
          </p>
        )}

        {paso !== "listo" && (
          <p className="auth-alt">
            {paso !== "email" && (
              <>
                <button
                  type="button"
                  className="linkish"
                  onClick={() => {
                    setPaso("email");
                    setCodigoGenerado("");
                    setCodigoIngresado("");
                    setError("");
                    setMensaje("");
                  }}
                >
                  Solicitar otro codigo
                </button>
                {" · "}
              </>
            )}
            <Link to="/login">Volver al inicio de sesion</Link>
          </p>
        )}
      </div>
    </div>
  );
}
