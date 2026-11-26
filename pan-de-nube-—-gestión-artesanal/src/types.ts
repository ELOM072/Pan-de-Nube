export type Unidad = "g" | "ml" | "pza";

export interface Ingrediente {
  nombre: string;
  cantidadTexto: string;
  minimoTexto: string;
  costoTexto: string;
  unidad: Unidad;
  cantidad: number;
  minimo: number;
  costo: number;
  bajoStock: boolean;
}

export interface Consumo {
  id: number;
  fecha: string;
  nombre: string;
  cantidadTexto: string;
  cantidad: number;
  unidad: string;
}

export interface Receta {
  id: number;
  titulo: string;
  lineas: string[];
}

export type ActiveTab = "inventario" | "registrar" | "consumos" | "recetas";

export interface ToastMessage {
  id: number;
  tipo: "exito" | "error" | "aviso";
  texto: string;
}
