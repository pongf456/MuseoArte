import type { DatosNuevaObra, ObraDetalle, ObraInventario } from "../../domain/obra"

// Puerto de salida: persistencia de obras del inventario (`artworks`).
export interface RepositorioObras {
  listar(): Promise<ObraInventario[]>
  obtenerPorId(id: number): Promise<ObraDetalle | null>
  existeUbicacion(id: number): Promise<boolean>
  existeMuseoExterno(id: number): Promise<boolean>
  crear(datos: DatosNuevaObra): Promise<ObraInventario>
}
