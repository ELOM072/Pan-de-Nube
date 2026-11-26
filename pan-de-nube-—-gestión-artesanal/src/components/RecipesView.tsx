import { ArrowRight, BookOpen, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { ActiveTab, Receta } from "../types";

interface RecipesViewProps {
  recetas: Receta[];
  cargando: boolean;
  onNavigate: (tab: ActiveTab) => void;
}

export function RecipesView({ recetas, cargando, onNavigate }: RecipesViewProps) {
  const [busqueda, setBusqueda] = useState("");

  const recetasFiltradas = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    if (!term) return recetas;
    return recetas.filter(
      (r) =>
        r.titulo.toLowerCase().includes(term) ||
        r.lineas.some((l) => l.toLowerCase().includes(term))
    );
  }, [recetas, busqueda]);

  return (
    <section aria-labelledby="recetario-heading" className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="recetario-heading" className="font-display text-2xl font-semibold sm:text-3xl">
            Recetario de la Casa
          </h2>
          <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
            Fórmulas y preparaciones guardadas en <span className="font-mono-tabular">recetas.txt</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate("inventario")}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border bg-white px-4 py-2 text-sm font-semibold transition-colors hover:bg-[#FADADD]/40"
          style={{
            borderColor: "var(--pink-hover)",
            color: "var(--brown-dark)",
          }}
        >
          Revisar existencias en inventario
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
          style={{ color: "var(--brown-text)" }}
          aria-hidden="true"
        />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar receta o ingrediente..."
          aria-label="Buscar en recetario"
          className="min-h-[42px] w-full rounded-xl border bg-white py-2 pr-4 pl-10 text-sm focus:outline-none focus-visible:ring-2"
          style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
        />
      </div>

      {cargando ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl border p-6"
              style={{ backgroundColor: "var(--bg-white)", borderColor: "var(--pink-pastel)" }}
            >
              <div className="h-5 w-48 rounded bg-[#FADADD]/50" />
              <div className="mt-4 h-3 w-full rounded bg-[#FADADD]/40" />
              <div className="mt-2 h-3 w-5/6 rounded bg-[#FADADD]/40" />
            </div>
          ))}
        </div>
      ) : recetasFiltradas.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center"
          style={{ backgroundColor: "var(--bg-white)", borderColor: "var(--pink-pastel)" }}
        >
          <BookOpen className="mb-3 h-8 w-8" style={{ color: "var(--magenta)" }} aria-hidden="true" />
          <p className="font-display text-lg font-semibold" style={{ color: "var(--brown-dark)" }}>
            No hay recetas que coincidan
          </p>
          <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
            Prueba otro término de búsqueda o agrega nuevas recetas en el archivo recetas.txt.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {recetasFiltradas.map((receta) => (
            <article
              key={receta.id}
              className="flex flex-col justify-between rounded-2xl border p-6 transition-colors hover:border-[#F8C8DC]"
              style={{
                backgroundColor: "var(--bg-white)",
                borderColor: "var(--pink-pastel)",
              }}
            >
              <div>
                <p className="text-xs font-medium" style={{ color: "var(--magenta)" }}>
                  Receta {String(receta.id).padStart(2, "0")}
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold" style={{ color: "var(--brown-dark)" }}>
                  {receta.titulo}
                </h3>

                <div className="mt-4 space-y-2.5 border-t pt-4" style={{ borderColor: "var(--pink-pastel)" }}>
                  {receta.lineas.map((linea, idx) => (
                    <p key={idx} className="text-sm leading-relaxed" style={{ color: "var(--brown-text)" }}>
                      {linea}
                    </p>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
