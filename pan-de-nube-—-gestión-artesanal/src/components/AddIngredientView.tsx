import { Check, PackagePlus } from "lucide-react";
import { FormEvent, useState } from "react";
import type { Unidad } from "../types";

interface AddIngredientViewProps {
  token: string;
  onSuccess: () => Promise<void>;
  onNotify: (tipo: "exito" | "error" | "aviso", texto: string) => void;
}

const UNIDADES: { id: Unidad; label: string; ejemplo: string }[] = [
  { id: "g", label: "Gramos (g)", ejemplo: "Harina, azúcar, mantequilla" },
  { id: "ml", label: "Mililitros (ml)", ejemplo: "Leche, vainilla, crema" },
  { id: "pza", label: "Por piezas (pza)", ejemplo: "Huevos, moldes, fresas" },
];

export function AddIngredientView({ token, onSuccess, onNotify }: AddIngredientViewProps) {
  const [nombre, setNombre] = useState("");
  const [unidad, setUnidad] = useState<Unidad>("g");
  const [cantidad, setCantidad] = useState("");
  const [minimo, setMinimo] = useState("");
  const [costo, setCosto] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const nombreLimpio = nombre.trim();
    const cantNum = Number(cantidad);
    const minNum = Number(minimo);
    const costoNum = Number(costo);

    if (!nombreLimpio) {
      onNotify("error", "Ingresa el nombre del ingrediente.");
      return;
    }
    if (
      cantidad === "" ||
      minimo === "" ||
      costo === "" ||
      !Number.isFinite(cantNum) ||
      !Number.isFinite(minNum) ||
      !Number.isFinite(costoNum) ||
      cantNum < 0 ||
      minNum < 0 ||
      costoNum < 0
    ) {
      onNotify("error", "Cantidad, mínimo y costo deben ser números positivos.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/ingredientes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nombre: nombreLimpio,
          unidad,
          cantidad: cantNum,
          minimo: minNum,
          costo: costoNum,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify("error", data.error || "No se pudo guardar el ingrediente.");
        return;
      }

      onNotify("exito", data.mensaje || "Ingrediente registrado correctamente.");
      setNombre("");
      setCantidad("");
      setMinimo("");
      setCosto("");
      await onSuccess();
    } catch {
      onNotify("error", "Error de conexión al guardar el ingrediente.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="registrar-heading" className="mx-auto max-w-2xl space-y-6">
      <div>
        <h2 id="registrar-heading" className="font-display text-2xl font-semibold sm:text-3xl">
          Registrar Ingrediente
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
          Agrega un nuevo insumo al archivo <span className="font-mono-tabular">ingredientes.txt</span> con su unidad de medida y umbral mínimo.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border p-6 sm:p-8"
        style={{
          backgroundColor: "var(--bg-white)",
          borderColor: "var(--pink-pastel)",
        }}
      >
        <div>
          <label
            htmlFor="ing-nombre"
            className="mb-1.5 block text-sm font-semibold"
            style={{ color: "var(--brown-dark)" }}
          >
            Nombre del ingrediente
          </label>
          <input
            id="ing-nombre"
            type="text"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Ej. Harina de almendra"
            className="min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm focus:outline-none focus-visible:ring-2"
            style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
          />
        </div>

        <div>
          <span
            className="mb-2 block text-sm font-semibold"
            style={{ color: "var(--brown-dark)" }}
          >
            Unidad de medida
          </span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="radiogroup" aria-label="Unidad de medida">
            {UNIDADES.map((u) => {
              const activa = unidad === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  role="radio"
                  aria-checked={activa}
                  onClick={() => setUnidad(u.id)}
                  className="flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#D81B60]"
                  style={{
                    backgroundColor: activa ? "var(--pink-pastel)" : "var(--bg-cream)",
                    borderColor: activa ? "var(--magenta)" : "var(--pink-pastel)",
                    color: "var(--brown-dark)",
                  }}
                >
                  <span className="flex w-full items-center justify-between text-sm font-semibold whitespace-nowrap">
                    {u.label}
                    {activa && <Check className="h-4 w-4 shrink-0" style={{ color: "var(--magenta)" }} />}
                  </span>
                  <span className="mt-0.5 text-xs" style={{ color: "var(--brown-text)" }}>
                    {u.ejemplo}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="ing-cantidad"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Disponible ({unidad})
            </label>
            <input
              id="ing-cantidad"
              type="number"
              min="0"
              step={unidad === "pza" ? "1" : "0.01"}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder={unidad === "pza" ? "12" : "500"}
              className="font-mono-tabular min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm focus:outline-none focus-visible:ring-2"
              style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
            />
          </div>

          <div>
            <label
              htmlFor="ing-minimo"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Mínimo requerido ({unidad})
            </label>
            <input
              id="ing-minimo"
              type="number"
              min="0"
              step={unidad === "pza" ? "1" : "0.01"}
              value={minimo}
              onChange={(e) => setMinimo(e.target.value)}
              placeholder={unidad === "pza" ? "6" : "200"}
              className="font-mono-tabular min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm focus:outline-none focus-visible:ring-2"
              style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
            />
          </div>

          <div>
            <label
              htmlFor="ing-costo"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Costo ($ MXN)
            </label>
            <input
              id="ing-costo"
              type="number"
              min="0"
              step="0.01"
              value={costo}
              onChange={(e) => setCosto(e.target.value)}
              placeholder="120.00"
              className="font-mono-tabular min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm focus:outline-none focus-visible:ring-2"
              style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between" style={{ borderColor: "var(--pink-pastel)" }}>
          <p className="text-xs" style={{ color: "var(--brown-text)" }}>
            Se guardará en minúsculas siguiendo el formato del obrador.
          </p>
          <button
            type="submit"
            disabled={enviando}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60]"
            style={{ backgroundColor: "var(--magenta)" }}
            onMouseEnter={(e) => {
              if (!enviando) e.currentTarget.style.backgroundColor = "var(--magenta-dark)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "var(--magenta)";
            }}
          >
            <PackagePlus className="h-4 w-4" aria-hidden="true" />
            {enviando ? "Guardando..." : "Guardar ingrediente"}
          </button>
        </div>
      </form>
    </section>
  );
}
