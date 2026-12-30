import {
  ErrorNombreMuseoDuplicado,
  MENSAJE_NOMBRE_MUSEO_DUPLICADO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
} from "../domain/museo-externo"
import type { RegistrarMuseoExterno } from "../ports/in/registrar-museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import {
  aMuseoExternoDTO,
  type ErroresValidacionMuseoExterno,
  type ResultadoRegistroMuseoExterno,
} from "./dto"
import { esquemaMuseoExterno } from "./esquema-museo-externo"

export interface DependenciasServicioRegistrarMuseoExterno {
  repositorioMuseosExternos: RepositorioMuseosExternos
}

export class ServicioRegistrarMuseoExterno implements RegistrarMuseoExterno {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarMuseoExterno,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroMuseoExterno> {
    const parseo = esquemaMuseoExterno.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionMuseoExterno = {
        name:
          parseo.error.issues.find((issue) => issue.path[0] === "name")
            ?.message ?? MENSAJE_NOMBRE_MUSEO_REQUERIDO,
      }
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos del museo externo.",
        errores,
      }
    }

    const repositorio = this.dependencias.repositorioMuseosExternos
    if (await repositorio.existeNombre(parseo.data.name)) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
      }
    }

    try {
      const creado = await repositorio.crear({ name: parseo.data.name })
      return { ok: true, museo: aMuseoExternoDTO(creado) }
    } catch (error) {
      if (error instanceof ErrorNombreMuseoDuplicado) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
        }
      }
      throw error
    }
  }
}
