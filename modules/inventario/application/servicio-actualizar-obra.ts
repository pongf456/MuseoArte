import {
  MENSAJE_OBRA_NO_ENCONTRADA,
  parsearIdObra,
} from "../domain/obra"
import type { ActualizarObra } from "../ports/in/actualizar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraResumenDTO, type ResultadoActualizarObra } from "./dto"
import { erroresValidacionObra, esquemaNuevaObra } from "./esquema-obra"
import {
  aDatosObra,
  erroresReferenciasObra,
} from "./validar-referencias-obra"

export interface DependenciasServicioActualizarObra {
  repositorioObras: RepositorioObras
}

export class ServicioActualizarObra implements ActualizarObra {
  constructor(
    private readonly dependencias: DependenciasServicioActualizarObra,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoActualizarObra> {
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

    const entrada =
      typeof comando === "object" &&
      comando !== null &&
      (comando as { displayDate?: unknown }).displayDate == null
        ? { ...comando, displayDate: "" }
        : comando
    const parseo = esquemaNuevaObra.safeParse(entrada)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores: erroresValidacionObra(parseo.error),
      }
    }

    const repositorio = this.dependencias.repositorioObras
    if (!(await repositorio.obtenerPorId(id))) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      }
    }

    const datos = aDatosObra(parseo.data)
    const errores = await erroresReferenciasObra(repositorio, datos)
    if (errores) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores,
      }
    }

    const actualizada = await repositorio.actualizar(id, datos)
    if (!actualizada) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      }
    }
    return { ok: true, obra: aObraResumenDTO(actualizada) }
  }
}
