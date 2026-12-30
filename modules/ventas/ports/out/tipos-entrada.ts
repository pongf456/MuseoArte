import type { TipoEntrada } from "../../domain/precio-entrada";

// Puerto de salida: persistencia de tipos de entrada (`ticket_types`).
export interface TiposEntrada {
  listar(): Promise<TipoEntrada[]>;
  obtenerPorId(id: number): Promise<TipoEntrada | null>;
}
