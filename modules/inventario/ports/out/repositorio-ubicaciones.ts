import type { DatosUbicacion, Ubicacion } from "../../domain/ubicacion"

// Puerto de salida: persistencia de ubicaciones (`locations`).
export type ResultadoEliminacionUbicacionRepositorio =
  | { estado: "eliminado" }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

export interface RepositorioUbicaciones {
  listar(): Promise<Ubicacion[]>
  obtener(id: number): Promise<Ubicacion | null>
  existeNombre(name: string, excluirId?: number): Promise<boolean>
  crear(datos: DatosUbicacion): Promise<Ubicacion>
  actualizar(id: number, datos: DatosUbicacion): Promise<Ubicacion | null>
  eliminar(id: number): Promise<ResultadoEliminacionUbicacionRepositorio>
}
