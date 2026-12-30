import {
  ErrorNombreUbicacionDuplicado,
  MENSAJE_NOMBRE_UBICACION_DUPLICADO,
  MENSAJE_UBICACION_NO_ENCONTRADA,
  parsearIdUbicacion,
} from "../domain/ubicacion"
import type { ActualizarUbicacion } from "../ports/in/actualizar-ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { aUbicacionDTO, type ResultadoActualizacionUbicacion } from "./dto"
import {
  erroresValidacionUbicacion,
  esquemaUbicacion,
} from "./esquema-ubicacion"

export interface DependenciasServicioActualizarUbicacion {
  repositorioUbicaciones: RepositorioUbicaciones
}

export class ServicioActualizarUbicacion implements ActualizarUbicacion {
  constructor(
    private readonly dependencias: DependenciasServicioActualizarUbicacion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoActualizacionUbicacion> {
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

    const parseo = esquemaUbicacion.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la ubicación.",
        errores: erroresValidacionUbicacion(parseo.error),
      }
    }

    const repositorio = this.dependencias.repositorioUbicaciones
    const existente = await repositorio.obtener(id)
    if (!existente) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
      }
    }

    const { name, type } = parseo.data
    if (name !== existente.name && (await repositorio.existeNombre(name, id))) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
      }
    }

    try {
      const actualizada = await repositorio.actualizar(id, { name, type })
      if (!actualizada) {
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_UBICACION_NO_ENCONTRADA,
        }
      }
      return { ok: true, ubicacion: aUbicacionDTO(actualizada) }
    } catch (error) {
      if (error instanceof ErrorNombreUbicacionDuplicado) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
        }
      }
      throw error
    }
  }
}
