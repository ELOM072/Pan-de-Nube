import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import type { ToastMessage } from "../types";

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const isError = toast.tipo === "error";
        const isSuccess = toast.tipo === "exito";
        return (
          <div
            key={toast.id}
            role="status"
            className="flex items-start gap-3 rounded-xl border px-4 py-3 shadow-sm transition-all duration-150"
            style={{
              backgroundColor: isError ? "#FFF5F7" : "var(--bg-white)",
              borderColor: isError ? "var(--magenta)" : "var(--pink-hover)",
              color: "var(--brown-dark)",
            }}
          >
            <span className="mt-0.5 shrink-0" style={{ color: isError ? "var(--magenta)" : isSuccess ? "#2E7D32" : "var(--brown-text)" }}>
              {isError ? (
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              ) : isSuccess ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Info className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <p className="flex-1 text-sm font-medium leading-snug">{toast.texto}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Cerrar notificación"
              className="shrink-0 rounded-md p-1 transition-colors hover:bg-[#FADADD]/60 focus-visible:outline-2 focus-visible:outline-[#D81B60]"
              style={{ color: "var(--brown-text)" }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
