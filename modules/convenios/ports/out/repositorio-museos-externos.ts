import type {
  DatosMuseoExterno,
  MuseoExterno,
} from "../../domain/museo-externo"

// Puerto de salida: persistencia de museos externos (`external_museums`).
export type ResultadoEliminacionMuseoExternoRepositorio =
  | { estado: "eliminado" }
  | { estado: "no_encontrado" }
  | { estado: "referenciado" }

export interface RepositorioMuseosExternos {
  listar(): Promise<MuseoExterno[]>
  obtener(id: number): Promise<MuseoExterno | null>
  existeNombre(name: string, excluirId?: number): Promise<boolean>
  crear(datos: DatosMuseoExterno): Promise<MuseoExterno>
  actualizar(
    id: number,
    datos: DatosMuseoExterno,
  ): Promise<MuseoExterno | null>
  eliminar(id: number): Promise<ResultadoEliminacionMuseoExternoRepositorio>
}
