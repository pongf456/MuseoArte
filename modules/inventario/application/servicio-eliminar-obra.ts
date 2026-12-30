import {
  MENSAJE_OBRA_CON_PRESTAMO,
  MENSAJE_OBRA_NO_ENCONTRADA,
  parsearIdObra,
} from "../domain/obra"
import type { EliminarObra } from "../ports/in/eliminar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import type { ResultadoEliminacionObra } from "./dto"

export interface DependenciasServicioEliminarObra {
  repositorioObras: RepositorioObras
}

export class ServicioEliminarObra implements EliminarObra {
  constructor(
    private readonly dependencias: DependenciasServicioEliminarObra,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoEliminacionObra> {
    const id = parsearIdObra(
      typeof comando === "object" && comando !== null
        ? (comando as { id?: unknown }).id
        : undefined,
    )
    if (id === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      }
    }

    const resultado = await this.dependencias.repositorioObras.eliminar(id)
    switch (resultado.estado) {
      case "eliminado":
        return { ok: true, id, exposicionIds: resultado.exposicionIds }
      case "referenciado":
        return {
          ok: false,
          codigo: "referenciado",
          mensaje: MENSAJE_OBRA_CON_PRESTAMO,
        }
      case "no_encontrado":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
        }
    }
  }
}
