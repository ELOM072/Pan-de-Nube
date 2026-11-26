import { AlertTriangle, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { ActiveTab, Ingrediente } from "../types";

interface InventoryViewProps {
  ingredientes: Ingrediente[];
  alertas: Ingrediente[];
  cargando: boolean;
  onNavigate: (tab: ActiveTab) => void;
}

export function InventoryView({
  ingredientes,
  alertas,
  cargando,
  onNavigate,
}: InventoryViewProps) {
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<"todos" | "alertas">("todos");

  const valorTotal = useMemo(
    () => ingredientes.reduce((acc, item) => acc + item.costo, 0),
    [ingredientes]
  );

  const listaFiltrada = useMemo(() => {
    const base = filtro === "alertas" ? alertas : ingredientes;
    const term = busqueda.trim().toLowerCase();
    if (!term) return base;
    return base.filter((item) => item.nombre.toLowerCase().includes(term));
  }, [ingredientes, alertas, filtro, busqueda]);

  return (
    <section aria-labelledby="inventario-heading" className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="inventario-heading" className="font-display text-2xl font-semibold sm:text-3xl">
            Inventario del Obrador
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
            Existencias actuales, mínimos requeridos y alertas de reposición.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("registrar")}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60]"
          style={{ backgroundColor: "var(--magenta)" }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--magenta-dark)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--magenta)")}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Registrar ingrediente
        </button>
      </div>

      {/* Resumen limpio (sin tarjetas anidadas) */}
      <div
        className="grid grid-cols-1 divide-y rounded-2xl border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        style={{
          backgroundColor: "var(--bg-white)",
          borderColor: "var(--pink-pastel)",
        }}
      >
        <div className="p-5" style={{ borderColor: "var(--pink-pastel)" }}>
          <p className="text-xs font-medium" style={{ color: "var(--brown-text)" }}>
            Ingredientes registrados
          </p>
          <p className="font-mono-tabular mt-1.5 text-2xl font-semibold" style={{ color: "var(--brown-dark)" }}>
            {ingredientes.length}
          </p>
        </div>

        <div className="p-5" style={{ borderColor: "var(--pink-pastel)" }}>
          <p className="text-xs font-medium" style={{ color: "var(--brown-text)" }}>
            Alertas de stock bajo
          </p>
          <p
            className="font-mono-tabular mt-1.5 text-2xl font-semibold"
            style={{ color: alertas.length > 0 ? "var(--magenta)" : "var(--brown-dark)" }}
          >
            {alertas.length}
          </p>
        </div>

        <div className="p-5" style={{ borderColor: "var(--pink-pastel)" }}>
          <p className="text-xs font-medium" style={{ color: "var(--brown-text)" }}>
            Costo acumulado listado
          </p>
          <p className="font-mono-tabular mt-1.5 text-2xl font-semibold" style={{ color: "var(--brown-dark)" }}>
            ${valorTotal.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Banner de Alertas cuando hay stock bajo */}
      {alertas.length > 0 && (
        <div
          role="region"
          aria-label="Alertas de existencias bajas"
          className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
          style={{
            backgroundColor: "var(--pink-pastel)",
            borderColor: "var(--pink-hover)",
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0"
              style={{ color: "var(--magenta)" }}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold" style={{ color: "var(--brown-dark)" }}>
                Existencias bajas en {alertas.length}{" "}
                {alertas.length === 1 ? "ingrediente" : "ingredientes"}
              </p>
              <p className="mt-0.5 text-sm capitalize" style={{ color: "var(--brown-text)" }}>
                {alertas.map((a) => `${a.nombre} (${a.cantidadTexto})`).join(" · ")}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFiltro(filtro === "alertas" ? "todos" : "alertas")}
            className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border bg-white px-4 py-2 text-xs font-semibold transition-colors hover:bg-[#FFF9FA]"
            style={{
              borderColor: "var(--magenta)",
              color: "var(--magenta)",
            }}
          >
            {filtro === "alertas" ? "Ver todo el inventario" : "Filtrar alertas"}
          </button>
        </div>
      )}

      {/* Barra de búsqueda y filtro segmentado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{ color: "var(--brown-text)" }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar ingrediente..."
            aria-label="Buscar ingrediente en el inventario"
            className="min-h-[42px] w-full rounded-xl border bg-white py-2 pr-4 pl-10 text-sm focus:outline-none focus-visible:ring-2"
            style={{
              borderColor: "var(--pink-hover)",
              color: "var(--brown-dark)",
            }}
          />
        </div>

        <div
          className="inline-flex rounded-xl border p-1"
          style={{
            backgroundColor: "var(--bg-white)",
            borderColor: "var(--pink-pastel)",
          }}
          role="group"
          aria-label="Filtrar inventario"
        >
          <button
            type="button"
            onClick={() => setFiltro("todos")}
            className="min-h-[36px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: filtro === "todos" ? "var(--pink-pastel)" : "transparent",
              color: "var(--brown-dark)",
            }}
          >
            Todos ({ingredientes.length})
          </button>
          <button
            type="button"
            onClick={() => setFiltro("alertas")}
            className="min-h-[36px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: filtro === "alertas" ? "var(--magenta)" : "transparent",
              color: filtro === "alertas" ? "#FFFFFF" : "var(--brown-text)",
            }}
          >
            Stock bajo ({alertas.length})
          </button>
        </div>
      </div>

      {/* Tabla principal de inventario */}
      <div
        className="overflow-hidden rounded-2xl border"
        style={{
          backgroundColor: "var(--bg-white)",
          borderColor: "var(--pink-pastel)",
        }}
      >
        {cargando ? (
          <div className="divide-y p-4" style={{ borderColor: "var(--pink-pastel)" }}>
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between py-3.5">
                <div className="h-4 w-40 rounded bg-[#FADADD]/50" />
                <div className="h-4 w-24 rounded bg-[#FADADD]/50" />
              </div>
            ))}
          </div>
        ) : listaFiltrada.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="font-display text-lg font-semibold" style={{ color: "var(--brown-dark)" }}>
              {filtro === "alertas"
                ? "Sin alertas de stock bajo"
                : "No se encontraron ingredientes"}
            </p>
            <p className="mt-1 max-w-md text-sm" style={{ color: "var(--brown-text)" }}>
              {filtro === "alertas"
                ? "Todos tus ingredientes están por encima del mínimo requerido."
                : "Registra tu primer ingrediente o ajusta tu búsqueda para verlo aquí."}
            </p>
            {ingredientes.length === 0 && (
              <button
                type="button"
                onClick={() => onNavigate("registrar")}
                className="mt-4 min-h-[42px] whitespace-nowrap rounded-xl px-5 py-2 text-sm font-semibold text-white"
                style={{ backgroundColor: "var(--magenta)" }}
              >
                Registrar primer ingrediente
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--bg-cream)",
                    borderColor: "var(--pink-pastel)",
                    color: "var(--brown-text)",
                  }}
                >
                  <th scope="col" className="px-5 py-3.5">Ingrediente</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Disponible</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Mínimo</th>
                  <th scope="col" className="px-5 py-3.5 text-right">Costo</th>
                  <th scope="col" className="px-5 py-3.5">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--pink-pastel)" }}>
                {listaFiltrada.map((item, idx) => (
                  <tr
                    key={`${item.nombre}-${idx}`}
                    className="transition-colors hover:bg-[#FFF9FA]"
                    style={{
                      backgroundColor: item.bajoStock ? "#FFF5F8" : "var(--bg-white)",
                      borderColor: "var(--pink-pastel)",
                    }}
                  >
                    <td className="px-5 py-3.5 font-medium capitalize" style={{ color: "var(--brown-dark)" }}>
                      {item.nombre}
                      <span className="ml-2 text-xs font-normal lowercase" style={{ color: "var(--brown-text)" }}>
                        · {item.unidad}
                      </span>
                    </td>
                    <td
                      className="font-mono-tabular px-5 py-3.5 text-right font-semibold"
                      style={{ color: item.bajoStock ? "var(--magenta)" : "var(--brown-dark)" }}
                    >
                      {item.cantidadTexto}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-right" style={{ color: "var(--brown-text)" }}>
                      {item.minimoTexto}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-right" style={{ color: "var(--brown-dark)" }}>
                      {item.costoTexto}
                    </td>
                    <td className="px-5 py-3.5">
                      {item.bajoStock ? (
                        <span
                          className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
                          style={{ color: "var(--magenta)" }}
                        >
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          Stock bajo
                        </span>
                      ) : (
                        <span className="text-xs font-medium whitespace-nowrap" style={{ color: "var(--brown-text)" }}>
                          Disponible
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
