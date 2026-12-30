import type {
  DatosNuevaObra,
  ObraDetalle,
  ObraEnTransito,
  ObraInventario,
} from "../../domain/obra"

// Puerto de salida: persistencia de obras del inventario (`artworks`).
export type ResultadoEliminacionObraRepositorio =
  | { estado: "eliminado"; exposicionIds: number[] }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

export type ResultadoReubicacionObraRepositorio =
  | { estado: "reubicada"; obra: ObraInventario }
  | { estado: "obra_no_encontrada" }
  | { estado: "no_en_transito" }
  | { estado: "ubicacion_no_encontrada" }

export interface RepositorioObras {
  listar(): Promise<ObraInventario[]>
  listarEnTransito(): Promise<ObraEnTransito[]>
  obtenerPorId(id: number): Promise<ObraDetalle | null>
  existeUbicacion(id: number): Promise<boolean>
  existeMuseoExterno(id: number): Promise<boolean>
  crear(datos: DatosNuevaObra): Promise<ObraInventario>
  actualizar(
    id: number,
    datos: DatosNuevaObra,
  ): Promise<ObraInventario | null>
  eliminar(id: number): Promise<ResultadoEliminacionObraRepositorio>
  reubicarEnTransito(
    id: number,
    locationId: number,
  ): Promise<ResultadoReubicacionObraRepositorio>
}
