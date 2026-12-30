import type { ObraDetalle, ObraInventario } from "../../domain/obra"

// Puerto de salida: persistencia de obras del inventario (`artworks`).
export interface RepositorioObras {
  listar(): Promise<ObraInventario[]>
  obtenerPorId(id: number): Promise<ObraDetalle | null>
}
