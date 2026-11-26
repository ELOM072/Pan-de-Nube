import { Calendar, ClipboardList } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import type { Consumo, Ingrediente } from "../types";

interface ConsumosViewProps {
  token: string;
  ingredientes: Ingrediente[];
  consumos: Consumo[];
  cargando: boolean;
  onSuccess: () => Promise<void>;
  onNotify: (tipo: "exito" | "error" | "aviso", texto: string) => void;
}

function getTodayDDMMYYYY(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function ConsumosView({
  token,
  ingredientes,
  consumos,
  cargando,
  onSuccess,
  onNotify,
}: ConsumosViewProps) {
  const [nombreSeleccionado, setNombreSeleccionado] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [fecha, setFecha] = useState(getTodayDDMMYYYY);
  const [enviando, setEnviando] = useState(false);

  const ingredienteActual = useMemo(
    () => ingredientes.find((i) => i.nombre === nombreSeleccionado) || null,
    [ingredientes, nombreSeleccionado]
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const targetName = nombreSeleccionado.trim();
    const qty = Number(cantidad);

    if (!targetName) {
      onNotify("error", "Selecciona un ingrediente del inventario.");
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      onNotify("error", "Ingresa una cantidad utilizada mayor a cero.");
      return;
    }
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(fecha.trim())) {
      onNotify("error", "La fecha debe tener el formato dd/mm/aaaa.");
      return;
    }

    setEnviando(true);
    try {
      const res = await fetch("/api/consumos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fecha: fecha.trim(),
          nombre: targetName,
          cantidad: qty,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        onNotify("error", data.error || "No se pudo registrar el consumo.");
        return;
      }

      onNotify("exito", data.mensaje || "Consumo registrado correctamente.");
      setCantidad("");
      await onSuccess();
    } catch {
      onNotify("error", "Error de conexión al registrar el consumo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="consumos-heading" className="space-y-6">
      <div>
        <h2 id="consumos-heading" className="font-display text-2xl font-semibold sm:text-3xl">
          Registro e Historial de Consumos
        </h2>
        <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
          Descuenta insumos del inventario y registra cada gasto en <span className="font-mono-tabular">gastos.txt</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Formulario de registro */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border p-6 lg:col-span-5"
          style={{
            backgroundColor: "var(--bg-white)",
            borderColor: "var(--pink-pastel)",
          }}
        >
          <h3 className="font-display text-lg font-semibold" style={{ color: "var(--brown-dark)" }}>
            Registrar nuevo consumo
          </h3>

          <div>
            <label
              htmlFor="cons-ingrediente"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Ingrediente
            </label>
            <select
              id="cons-ingrediente"
              value={nombreSeleccionado}
              onChange={(e) => setNombreSeleccionado(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm capitalize focus:outline-none focus-visible:ring-2"
              style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
            >
              <option value="">Selecciona un ingrediente...</option>
              {ingredientes.map((ing) => (
                <option key={ing.nombre} value={ing.nombre}>
                  {ing.nombre} ({ing.cantidadTexto} disponible)
                </option>
              ))}
            </select>
            {ingredienteActual && (
              <p className="mt-1.5 text-xs" style={{ color: "var(--brown-text)" }}>
                Disponible actual:{" "}
                <span className="font-mono-tabular font-semibold" style={{ color: "var(--brown-dark)" }}>
                  {ingredienteActual.cantidadTexto}
                </span>
                {" · "}
                Mínimo:{" "}
                <span className="font-mono-tabular">{ingredienteActual.minimoTexto}</span>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="cons-cantidad"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Cantidad utilizada {ingredienteActual ? `(${ingredienteActual.unidad})` : ""}
            </label>
            <input
              id="cons-cantidad"
              type="number"
              min={ingredienteActual?.unidad === "pza" ? "1" : "0.01"}
              step={ingredienteActual?.unidad === "pza" ? "1" : "0.01"}
              value={cantidad}
              onChange={(e) => setCantidad(e.target.value)}
              placeholder={ingredienteActual?.unidad === "pza" ? "2" : "150"}
              className="font-mono-tabular min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm focus:outline-none focus-visible:ring-2"
              style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
            />
          </div>

          <div>
            <label
              htmlFor="cons-fecha"
              className="mb-1.5 block text-sm font-semibold"
              style={{ color: "var(--brown-dark)" }}
            >
              Fecha (dd/mm/aaaa)
            </label>
            <div className="relative">
              <Calendar
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--brown-text)" }}
                aria-hidden="true"
              />
              <input
                id="cons-fecha"
                type="text"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                placeholder="24/11/2026"
                className="font-mono-tabular min-h-[44px] w-full rounded-xl border bg-white py-2.5 pr-4 pl-10 text-sm focus:outline-none focus-visible:ring-2"
                style={{ borderColor: "var(--pink-hover)", color: "var(--brown-dark)" }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={enviando || ingredientes.length === 0}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81B60]"
            style={{ backgroundColor: "var(--magenta)" }}
            onMouseEnter={(e) => {
              if (!enviando) e.currentTarget.style.backgroundColor = "var(--magenta-dark)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "var(--magenta)";
            }}
          >
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            {enviando ? "Descontando..." : "Descontar y registrar consumo"}
          </button>
        </form>

        {/* Tabla de historial */}
        <div
          className="overflow-hidden rounded-2xl border lg:col-span-7"
          style={{
            backgroundColor: "var(--bg-white)",
            borderColor: "var(--pink-pastel)",
          }}
        >
          <div
            className="flex items-center justify-between border-b px-5 py-4"
            style={{ borderColor: "var(--pink-pastel)", backgroundColor: "var(--bg-cream)" }}
          >
            <h3 className="font-display text-base font-semibold" style={{ color: "var(--brown-dark)" }}>
              Historial de consumos
            </h3>
            <span className="font-mono-tabular text-xs font-medium" style={{ color: "var(--brown-text)" }}>
              {consumos.length} registros
            </span>
          </div>

          {cargando ? (
            <div className="divide-y p-4" style={{ borderColor: "var(--pink-pastel)" }}>
              {[1, 2, 3].map((r) => (
                <div key={r} className="flex items-center justify-between py-3">
                  <div className="h-4 w-32 rounded bg-[#FADADD]/50" />
                  <div className="h-4 w-20 rounded bg-[#FADADD]/50" />
                </div>
              ))}
            </div>
          ) : consumos.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-display text-base font-semibold" style={{ color: "var(--brown-dark)" }}>
                Sin consumos registrados aún
              </p>
              <p className="mt-1 text-sm" style={{ color: "var(--brown-text)" }}>
                Registra un uso de ingrediente en el formulario para ver el historial aquí.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr
                    className="border-b text-xs font-semibold"
                    style={{ borderColor: "var(--pink-pastel)", color: "var(--brown-text)" }}
                  >
                    <th scope="col" className="px-5 py-3">Fecha</th>
                    <th scope="col" className="px-5 py-3">Ingrediente</th>
                    <th scope="col" className="px-5 py-3 text-right">Cantidad consumida</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--pink-pastel)" }}>
                  {consumos.map((c) => (
                    <tr key={c.id} className="transition-colors hover:bg-[#FFF9FA]">
                      <td className="font-mono-tabular px-5 py-3.5 text-xs" style={{ color: "var(--brown-text)" }}>
                        {c.fecha}
                      </td>
                      <td className="px-5 py-3.5 font-medium capitalize" style={{ color: "var(--brown-dark)" }}>
                        {c.nombre}
                      </td>
                      <td
                        className="font-mono-tabular px-5 py-3.5 text-right font-semibold"
                        style={{ color: "var(--magenta)" }}
                      >
                        −{c.cantidadTexto}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
