import {
  ErrorNombreUbicacionDuplicado,
  MENSAJE_NOMBRE_UBICACION_DUPLICADO,
} from "../domain/ubicacion"
import type { RegistrarUbicacion } from "../ports/in/registrar-ubicacion"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { aUbicacionDTO, type ResultadoRegistroUbicacion } from "./dto"
import {
  erroresValidacionUbicacion,
  esquemaUbicacion,
} from "./esquema-ubicacion"

export interface DependenciasServicioRegistrarUbicacion {
  repositorioUbicaciones: RepositorioUbicaciones
}

export class ServicioRegistrarUbicacion implements RegistrarUbicacion {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarUbicacion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroUbicacion> {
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
    if (await repositorio.existeNombre(parseo.data.name)) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_NOMBRE_UBICACION_DUPLICADO,
      }
    }

    try {
      const creada = await repositorio.crear({
        name: parseo.data.name,
        type: parseo.data.type,
      })
      return { ok: true, ubicacion: aUbicacionDTO(creada) }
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
