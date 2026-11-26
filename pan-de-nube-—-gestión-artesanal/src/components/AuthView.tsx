import { Croissant, Eye, EyeOff, Lock, User } from "lucide-react";
import { FormEvent, useState } from "react";

interface AuthViewProps {
  onAuthSuccess: (usuario: string, token: string) => void;
  onNotify: (tipo: "exito" | "error" | "aviso", texto: string) => void;
}

const BAKERY_HERO_IMAGE = "/src/assets/images/pan_de_nube_bakery_1795537256779.jpg";

export function AuthView({ onAuthSuccess, onNotify }: AuthViewProps) {
  const [modo, setModo] = useState<"login" | "registro">("login");
  const [usuario, setUsuario] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const userTrimmed = usuario.trim();
    const passTrimmed = password.trim();
    if (!userTrimmed || !passTrimmed) {
      setErrorMsg("Completa tu usuario y contraseña para continuar.");
      return;
    }

    setCargando(true);
    try {
      if (modo === "registro") {
        const res = await fetch("/api/registrar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usuario: userTrimmed, contraseña: passTrimmed }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          const msg = data.error || "No se pudo registrar el usuario.";
          setErrorMsg(msg);
          onNotify("error", msg);
          return;
        }

        // Iniciar sesión automáticamente tras el registro
        const loginRes = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usuario: userTrimmed, contraseña: passTrimmed }),
        });
        const loginData = await loginRes.json();
        if (loginRes.ok && loginData.ok && loginData.token) {
          onNotify("exito", `Bienvenido al obrador, ${loginData.usuario}.`);
          onAuthSuccess(loginData.usuario, loginData.token);
        } else {
          onNotify("exito", "Usuario registrado. Ahora puedes iniciar sesión.");
          setModo("login");
        }
      } else {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ usuario: userTrimmed, contraseña: passTrimmed }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok || !data.token) {
          const msg = data.error || "Usuario o contraseña incorrectos.";
          setErrorMsg(msg);
          onNotify("error", msg);
          return;
        }
        onNotify("exito", `Sesión iniciada como ${data.usuario}.`);
        onAuthSuccess(data.usuario, data.token);
      }
    } catch {
      const msg = "Error de conexión con el servidor. Intenta de nuevo.";
      setErrorMsg(msg);
      onNotify("error", msg);
    } finally {
      setCargando(false);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-4 sm:p-8"
      style={{ backgroundColor: "var(--bg-cream)" }}
    >
      <main
        className="grid w-full max-w-[940px] overflow-hidden rounded-2xl border lg:grid-cols-12 lg:items-stretch"
        style={{
          backgroundColor: "var(--bg-white)",
          borderColor: "var(--pink-pastel)",
        }}
      >
        {/* Columna izquierda: Imagen artesanal */}
        <div
          className="relative flex min-h-[220px] flex-col justify-end overflow-hidden lg:col-span-6 lg:min-h-[540px]"
          style={{ backgroundColor: "var(--pink-pastel)" }}
        >
          {!imgError ? (
            <img
              src={BAKERY_HERO_IMAGE}
              alt="Mesa de repostería artesanal Pan de Nube con brioche y pastelitos de fresa"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center"
              style={{
                background: "linear-gradient(145deg, #FADADD 0%, #FFF9FA 100%)",
                color: "var(--brown-dark)",
              }}
            >
              <Croissant className="mb-3 h-12 w-12" style={{ color: "var(--magenta)" }} />
              <p className="font-display text-2xl font-semibold">Pan de Nube</p>
              <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
                Repostería Artesanal
              </p>
            </div>
          )}

          <div className="relative z-10 bg-gradient-to-t from-[#3E2723]/85 via-[#3E2723]/45 to-transparent p-6 text-white sm:p-8">
            <p className="text-xs font-medium tracking-wide text-[#FADADD]">
              Obrador · Inventario y Recetario
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold leading-tight text-white text-balance">
              Control diario de insumos, mermas y recetas horneadas.
            </h2>
          </div>
        </div>

        {/* Columna derecha: Formulario de Login / Registro */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
          <div className="mb-6">
            <h1 className="font-display text-3xl font-semibold tracking-tight" style={{ color: "var(--brown-dark)" }}>
              Pan de Nube
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed" style={{ color: "var(--brown-text)" }}>
              Accede con tu cuenta del obrador o registra un nuevo perfil para comenzar.
            </p>
          </div>

          {/* Selector Login / Registro */}
          <div
            className="mb-6 grid grid-cols-2 gap-1 rounded-xl p-1"
            style={{ backgroundColor: "var(--bg-cream)", border: "1px solid var(--pink-pastel)" }}
            role="tablist"
            aria-label="Modo de acceso"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modo === "login"}
              onClick={() => {
                setModo("login");
                setErrorMsg(null);
              }}
              className="min-h-[42px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#D81B60]"
              style={{
                backgroundColor: modo === "login" ? "var(--magenta)" : "transparent",
                color: modo === "login" ? "#FFFFFF" : "var(--brown-text)",
              }}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={modo === "registro"}
              onClick={() => {
                setModo("registro");
                setErrorMsg(null);
              }}
              className="min-h-[42px] whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#D81B60]"
              style={{
                backgroundColor: modo === "registro" ? "var(--magenta)" : "transparent",
                color: modo === "registro" ? "#FFFFFF" : "var(--brown-text)",
              }}
            >
              Crear cuenta
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-usuario"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: "var(--brown-dark)" }}
              >
                Usuario
              </label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--brown-text)" }}
                  aria-hidden="true"
                />
                <input
                  id="auth-usuario"
                  type="text"
                  autoComplete="username"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  placeholder="Ej. pastelera_ana"
                  className="min-h-[44px] w-full rounded-xl border bg-white py-2.5 pr-4 pl-10 text-sm transition-colors focus:outline-none focus-visible:ring-2"
                  style={{
                    borderColor: "var(--pink-hover)",
                    color: "var(--brown-dark)",
                  }}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-medium"
                style={{ color: "var(--brown-dark)" }}
              >
                Contraseña
              </label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                  style={{ color: "var(--brown-text)" }}
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  type={mostrarPassword ? "text" : "password"}
                  autoComplete={modo === "login" ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="min-h-[44px] w-full rounded-xl border bg-white py-2.5 pr-11 pl-10 text-sm transition-colors focus:outline-none focus-visible:ring-2"
                  style={{
                    borderColor: "var(--pink-hover)",
                    color: "var(--brown-dark)",
                  }}
                />
                <button
                  type="button"
                  onClick={() => setMostrarPassword((prev) => !prev)}
                  aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg transition-colors hover:bg-[#FADADD]/50"
                  style={{ color: "var(--brown-text)" }}
                >
                  {mostrarPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border px-3.5 py-2.5 text-sm font-medium"
                style={{
                  backgroundColor: "var(--pink-pastel)",
                  borderColor: "var(--magenta)",
                  color: "var(--brown-dark)",
                }}
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={cargando}
              className="mt-2 min-h-[46px] w-full whitespace-nowrap rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60]"
              style={{ backgroundColor: "var(--magenta)" }}
              onMouseEnter={(e) => {
                if (!cargando) e.currentTarget.style.backgroundColor = "var(--magenta-dark)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = "var(--magenta)";
              }}
            >
              {cargando
                ? "Verificando..."
                : modo === "login"
                  ? "Entrar al panel"
                  : "Registrar y entrar"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
