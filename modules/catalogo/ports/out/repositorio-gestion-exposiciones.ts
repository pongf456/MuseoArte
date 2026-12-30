// Puerto de salida: persistencia administrativa de exposiciones (`exhibitions`).
import type { DatosExposicion, Exposicion } from "../../domain/exposicion"

export type ResultadoEliminacionExposicionRepositorio =
  | { estado: "eliminado" }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

export interface RepositorioGestionExposiciones {
  listar(): Promise<Exposicion[]>
  obtener(id: number): Promise<Exposicion | null>
  crear(datos: DatosExposicion): Promise<Exposicion>
  actualizar(id: number, datos: DatosExposicion): Promise<Exposicion | null>
  eliminar(id: number): Promise<ResultadoEliminacionExposicionRepositorio>
}
