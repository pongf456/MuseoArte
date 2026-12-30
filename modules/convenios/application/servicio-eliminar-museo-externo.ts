import {
  MENSAJE_MUSEO_CON_REFERENCIAS,
  MENSAJE_MUSEO_NO_ENCONTRADO,
  parsearIdMuseoExterno,
} from "../domain/museo-externo"
import type { EliminarMuseoExterno } from "../ports/in/eliminar-museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import type { ResultadoEliminacionMuseoExterno } from "./dto"

export interface DependenciasServicioEliminarMuseoExterno {
  repositorioMuseosExternos: RepositorioMuseosExternos
}

export class ServicioEliminarMuseoExterno implements EliminarMuseoExterno {
  constructor(
    private readonly dependencias: DependenciasServicioEliminarMuseoExterno,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoEliminacionMuseoExterno> {
    const id = parsearIdMuseoExterno(
      typeof comando === "object" && comando !== null
        ? (comando as { id?: unknown }).id
        : undefined,
    )
    if (id === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
      }
    }

    const resultado =
      await this.dependencias.repositorioMuseosExternos.eliminar(id)
    switch (resultado.estado) {
      case "eliminado":
        return { ok: true, id }
      case "referenciado":
        return {
          ok: false,
          codigo: "referenciado",
          mensaje: MENSAJE_MUSEO_CON_REFERENCIAS,
        }
      case "no_encontrado":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
        }
    }
  }
}
