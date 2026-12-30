import {
  MENSAJE_UBICACION_CON_OBRAS,
  MENSAJE_UBICACION_NO_ENCONTRADA,
  parsearIdUbicacion,
} from "../domain/ubicacion"
import type { EliminarUbicacion } from "../ports/in/eliminar-ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import type { ResultadoEliminacionUbicacion } from "./dto"

export interface DependenciasServicioEliminarUbicacion {
  repositorioUbicaciones: RepositorioUbicaciones
}

export class ServicioEliminarUbicacion implements EliminarUbicacion {
  constructor(
    private readonly dependencias: DependenciasServicioEliminarUbicacion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoEliminacionUbicacion> {
    const id = parsearIdUbicacion(
      typeof comando === "object" && comando !== null
        ? (comando as { id?: unknown }).id
        : undefined,
    )
    if (id === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
      }
    }

    const resultado = await this.dependencias.repositorioUbicaciones.eliminar(id)
    switch (resultado.estado) {
      case "eliminado":
        return { ok: true, id }
      case "referenciado":
        return {
          ok: false,
          codigo: "referenciado",
          mensaje: MENSAJE_UBICACION_CON_OBRAS,
        }
      case "no_encontrado":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
        }
    }
  }
}
