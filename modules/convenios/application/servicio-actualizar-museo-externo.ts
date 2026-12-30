import {
  ErrorNombreMuseoDuplicado,
  MENSAJE_MUSEO_NO_ENCONTRADO,
  MENSAJE_NOMBRE_MUSEO_DUPLICADO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
  parsearIdMuseoExterno,
} from "../domain/museo-externo"
import type { ActualizarMuseoExterno } from "../ports/in/actualizar-museo-externo"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import {
  aMuseoExternoDTO,
  type ErroresValidacionMuseoExterno,
  type ResultadoActualizacionMuseoExterno,
} from "./dto"
import { esquemaMuseoExterno } from "./esquema-museo-externo"

export interface DependenciasServicioActualizarMuseoExterno {
  repositorioMuseosExternos: RepositorioMuseosExternos
}

export class ServicioActualizarMuseoExterno
  implements ActualizarMuseoExterno
{
  constructor(
    private readonly dependencias: DependenciasServicioActualizarMuseoExterno,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoActualizacionMuseoExterno> {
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
    const existente = await repositorio.obtener(id)
    if (!existente) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
      }
    }

    const nombre = parseo.data.name
    if (
      nombre !== existente.name &&
      (await repositorio.existeNombre(nombre, id))
    ) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_NOMBRE_MUSEO_DUPLICADO,
      }
    }

    try {
      const actualizado = await repositorio.actualizar(id, { name: nombre })
      if (!actualizado) {
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_MUSEO_NO_ENCONTRADO,
        }
      }
      return { ok: true, museo: aMuseoExternoDTO(actualizado) }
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
