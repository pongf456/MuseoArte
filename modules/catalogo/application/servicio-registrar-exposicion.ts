import {
  ErrorExposicionDuplicada,
  MENSAJE_EXPOSICION_DUPLICADA,
} from "../domain/exposicion"
import type { RegistrarExposicion } from "../ports/in/registrar-exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import { aExposicionDTO, type ResultadoRegistroExposicion } from "./dto"
import {
  aDatosExposicion,
  erroresValidacionExposicion,
  esquemaExposicion,
} from "./esquema-exposicion"

export interface DependenciasServicioRegistrarExposicion {
  repositorioExposiciones: RepositorioGestionExposiciones
}

export class ServicioRegistrarExposicion implements RegistrarExposicion {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarExposicion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroExposicion> {
    const parseo = esquemaExposicion.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la exposición.",
        errores: erroresValidacionExposicion(parseo.error),
      }
    }

    try {
      const creada = await this.dependencias.repositorioExposiciones.crear(
        aDatosExposicion(parseo.data),
      )
      return { ok: true, exposicion: aExposicionDTO(creada) }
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
