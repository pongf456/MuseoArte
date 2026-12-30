import {
  ErrorExposicionDuplicada,
  MENSAJE_EXPOSICION_DUPLICADA,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  parsearIdExposicionNumero,
} from "../domain/exposicion"
import type { ActualizarExposicion } from "../ports/in/actualizar-exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import { aExposicionDTO, type ResultadoActualizacionExposicion } from "./dto"
import {
  aDatosExposicion,
  erroresValidacionExposicion,
  esquemaExposicion,
} from "./esquema-exposicion"

export interface DependenciasServicioActualizarExposicion {
  repositorioExposiciones: RepositorioGestionExposiciones
}

export class ServicioActualizarExposicion implements ActualizarExposicion {
  constructor(
    private readonly dependencias: DependenciasServicioActualizarExposicion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoActualizacionExposicion> {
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

    const parseo = esquemaExposicion.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la exposición.",
        errores: erroresValidacionExposicion(parseo.error),
      }
    }

    const repositorio = this.dependencias.repositorioExposiciones
    const existente = await repositorio.obtener(id)
    if (!existente) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
      }
    }

    try {
      const actualizada = await repositorio.actualizar(
        id,
        aDatosExposicion(parseo.data),
      )
      if (!actualizada) {
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
        }
      }
      return { ok: true, exposicion: aExposicionDTO(actualizada) }
    } catch (error) {
      if (error instanceof ErrorExposicionDuplicada) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_EXPOSICION_DUPLICADA,
        }
      }
      throw error
    }
  }
}
