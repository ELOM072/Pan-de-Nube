import {
  BookOpen,
  ClipboardList,
  LogOut,
  Menu,
  Package,
  PackagePlus,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AddIngredientView } from "./components/AddIngredientView";
import { AuthView } from "./components/AuthView";
import { ConsumosView } from "./components/ConsumosView";
import { InventoryView } from "./components/InventoryView";
import { RecipesView } from "./components/RecipesView";
import { ToastContainer } from "./components/Toast";
import type { ActiveTab, Consumo, Ingrediente, Receta, ToastMessage } from "./types";

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Package }[] = [
  { id: "inventario", label: "Inventario", icon: Package },
  { id: "registrar", label: "Registrar ingrediente", icon: PackagePlus },
  { id: "consumos", label: "Consumos", icon: ClipboardList },
  { id: "recetas", label: "Recetario", icon: BookOpen },
];

export default function App() {
  // Token de sesión mantenido únicamente en memoria
  const [token, setToken] = useState<string | null>(null);
  const [usuario, setUsuario] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("inventario");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [alertas, setAlertas] = useState<Ingrediente[]>([]);
  const [consumos, setConsumos] = useState<Consumo[]>([]);
  const [recetas, setRecetas] = useState<Receta[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (tipo: "exito" | "error" | "aviso", texto: string) => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev, { id, tipo, texto }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const cargarPanel = useCallback(
    async (authToken: string) => {
      setCargandoDatos(true);
      try {
        const headers = { Authorization: `Bearer ${authToken}` };
        const [ingRes, alertRes, consRes, recRes] = await Promise.all([
          fetch("/api/ingredientes", { headers }),
          fetch("/api/alertas", { headers }),
          fetch("/api/consumos", { headers }),
          fetch("/api/recetas", { headers }),
        ]);

        if (
          ingRes.status === 401 ||
          alertRes.status === 401 ||
          consRes.status === 401 ||
          recRes.status === 401
        ) {
          setToken(null);
          setUsuario(null);
          notify("aviso", "Tu sesión ha expirado. Inicia sesión nuevamente.");
          return;
        }

        const [ingData, alertData, consData, recData] = await Promise.all([
          ingRes.json(),
          alertRes.json(),
          consRes.json(),
          recRes.json(),
        ]);

        if (ingData.ok) setIngredientes(ingData.ingredientes);
        if (alertData.ok) setAlertas(alertData.alertas);
        if (consData.ok) setConsumos(consData.consumos);
        if (recData.ok) setRecetas(recData.recetas);
      } catch {
        notify("error", "No se pudieron cargar los datos del obrador.");
      } finally {
        setCargandoDatos(false);
      }
    },
    [notify]
  );

  useEffect(() => {
    if (token) {
      cargarPanel(token);
    }
  }, [token, cargarPanel]);

  function handleAuthSuccess(nombreUsuario: string, sessionToken: string) {
    setUsuario(nombreUsuario);
    setToken(sessionToken);
    setActiveTab("inventario");
  }

  function handleLogout() {
    setToken(null);
    setUsuario(null);
    setIngredientes([]);
    setAlertas([]);
    setConsumos([]);
    setRecetas([]);
    setMobileNavOpen(false);
    notify("aviso", "Sesión cerrada. ¡Hasta pronto!");
  }

  function selectTab(tab: ActiveTab) {
    setActiveTab(tab);
    setMobileNavOpen(false);
  }

  if (!token || !usuario) {
    return (
      <>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
        <AuthView onAuthSuccess={handleAuthSuccess} onNotify={notify} />
      </>
    );
  }

  return (
    <div className="min-h-screen lg:flex" style={{ backgroundColor: "var(--bg-cream)" }}>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Barra lateral escritorio (Rosa Pastel #FADADD) */}
      <aside
        className="hidden lg:flex lg:w-[264px] lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:p-6"
        style={{
          backgroundColor: "var(--pink-pastel)",
          borderColor: "var(--pink-hover)",
        }}
      >
        <div>
          <div className="mb-8">
            <h1 className="font-display text-2xl font-semibold tracking-tight" style={{ color: "var(--brown-dark)" }}>
              Pan de Nube
            </h1>
            <p className="mt-1 text-xs font-medium" style={{ color: "var(--brown-text)" }}>
              Hola, {usuario}
            </p>
          </div>

          <nav aria-label="Navegación principal" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const activa = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#D81B60]"
                  style={{
                    backgroundColor: activa ? "var(--magenta)" : "transparent",
                    color: activa ? "#FFFFFF" : "var(--brown-dark)",
                  }}
                  onMouseEnter={(e) => {
                    if (!activa) e.currentTarget.style.backgroundColor = "var(--pink-hover)";
                  }}
                  onMouseLeave={(e) => {
                    if (!activa) e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.id === "inventario" && alertas.length > 0 && (
                    <span
                      className="font-mono-tabular text-xs font-bold"
                      style={{ color: activa ? "#FFFFFF" : "var(--magenta)" }}
                      aria-label={`${alertas.length} alertas`}
                    >
                      {alertas.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors hover:bg-[#F8C8DC]"
          style={{
            borderColor: "var(--pink-hover)",
            color: "var(--brown-dark)",
          }}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          Cerrar sesión
        </button>
      </aside>

      {/* Cabecera compacta móvil */}
      <header
        className="sticky top-0 z-30 flex h-14 items-center justify-between border-b px-4 lg:hidden"
        style={{
          backgroundColor: "var(--pink-pastel)",
          borderColor: "var(--pink-hover)",
        }}
      >
        <span className="font-display text-lg font-semibold whitespace-nowrap" style={{ color: "var(--brown-dark)" }}>
          Pan de Nube
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          aria-label={mobileNavOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={mobileNavOpen}
          className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[#F8C8DC]"
          style={{ color: "var(--brown-dark)" }}
        >
          {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Menú móvil desplegable */}
      {mobileNavOpen && (
        <div
          className="border-b px-4 py-3 lg:hidden"
          style={{
            backgroundColor: "var(--bg-white)",
            borderColor: "var(--pink-pastel)",
          }}
        >
          <p className="mb-2 px-2 text-xs font-medium" style={{ color: "var(--brown-text)" }}>
            Sesión: {usuario}
          </p>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const activa = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: activa ? "var(--magenta)" : "transparent",
                    color: activa ? "#FFFFFF" : "var(--brown-dark)",
                  }}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.id === "inventario" && alertas.length > 0 && (
                    <span className="font-mono-tabular text-xs font-bold">
                      {alertas.length}
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3.5 py-2 text-sm font-semibold"
              style={{ borderColor: "var(--pink-pastel)", color: "var(--brown-dark)" }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Cerrar sesión
            </button>
          </nav>
        </div>
      )}

      {/* Contenido principal */}
      <main className="flex-1 p-4 sm:p-8 lg:p-10">
        <div className="mx-auto max-w-5xl">
          {activeTab === "inventario" && (
            <InventoryView
              ingredientes={ingredientes}
              alertas={alertas}
              cargando={cargandoDatos}
              onNavigate={selectTab}
            />
          )}
          {activeTab === "registrar" && (
            <AddIngredientView
              token={token}
              onSuccess={() => cargarPanel(token)}
              onNotify={notify}
            />
          )}
          {activeTab === "consumos" && (
            <ConsumosView
              token={token}
              ingredientes={ingredientes}
              consumos={consumos}
              cargando={cargandoDatos}
              onSuccess={() => cargarPanel(token)}
              onNotify={notify}
            />
          )}
          {activeTab === "recetas" && (
            <RecipesView
              recetas={recetas}
              cargando={cargandoDatos}
              onNavigate={selectTab}
            />
          )}
        </div>
      </main>
    </div>
  );
}
