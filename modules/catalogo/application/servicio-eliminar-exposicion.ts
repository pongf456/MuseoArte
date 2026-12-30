import {
  MENSAJE_EXPOSICION_CON_REFERENCIAS,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  parsearIdExposicionNumero,
} from "../domain/exposicion"
import type { EliminarExposicion } from "../ports/in/eliminar-exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import type { ResultadoEliminacionExposicion } from "./dto"

export interface DependenciasServicioEliminarExposicion {
  repositorioExposiciones: RepositorioGestionExposiciones
}

export class ServicioEliminarExposicion implements EliminarExposicion {
  constructor(
    private readonly dependencias: DependenciasServicioEliminarExposicion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoEliminacionExposicion> {
    const id = parsearIdExposicionNumero(
      typeof comando === "object" && comando !== null
        ? (comando as { id?: unknown }).id
        : undefined,
    )
    if (id === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
      }
    }

    const resultado =
      await this.dependencias.repositorioExposiciones.eliminar(id)
    switch (resultado.estado) {
      case "eliminado":
        return { ok: true, id }
      case "referenciado":
        return {
          ok: false,
          codigo: "referenciado",
          mensaje: MENSAJE_EXPOSICION_CON_REFERENCIAS,
        }
      case "no_encontrado":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
        }
    }
  }
}
