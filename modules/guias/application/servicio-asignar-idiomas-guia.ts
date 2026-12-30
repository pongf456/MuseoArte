import {
  MENSAJE_GUIA_NO_ENCONTRADO,
  MENSAJE_IDIOMA_INVALIDO,
  MENSAJE_IDIOMAS_REQUERIDOS,
  normalizarIdiomas,
} from "../domain/guia"
import type { AsignarIdiomasGuia } from "../ports/in/asignar-idiomas-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import {
  aGuiaDTO,
  type ErroresValidacionAsignacionIdiomas,
  type ResultadoAsignacionIdiomas,
} from "./dto"
import { esquemaAsignacionIdiomas } from "./esquema-asignacion-idiomas"

export interface DependenciasServicioAsignarIdiomasGuia {
  repositorioGuias: RepositorioGuias
}

export class ServicioAsignarIdiomasGuia implements AsignarIdiomasGuia {
  constructor(
    private readonly dependencias: DependenciasServicioAsignarIdiomasGuia,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoAsignacionIdiomas> {
    const parseo = esquemaAsignacionIdiomas.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionAsignacionIdiomas = {}
      for (const issue of parseo.error.issues) {
        const campo = issue.path[0]
        if (campo === "guideId" && !errores.guideId) {
          errores.guideId = issue.message
        }
        if (campo === "languageIds" && !errores.languageIds) {
          errores.languageIds = issue.message
        }
      }
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los idiomas seleccionados.",
        errores,
      }
    }

    let idiomasSolicitados: number[]
    try {
      idiomasSolicitados = normalizarIdiomas(parseo.data.languageIds)
    } catch (error) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          error instanceof Error ? error.message : MENSAJE_IDIOMAS_REQUERIDOS,
        errores: {
          languageIds:
            error instanceof Error ? error.message : MENSAJE_IDIOMAS_REQUERIDOS,
        },
      }
    }

    const repositorio = this.dependencias.repositorioGuias
    const guia = await repositorio.obtenerDetalle(parseo.data.guideId)
    if (!guia) {
      return {
        ok: false,
        codigo: "guia_no_encontrada",
        mensaje: MENSAJE_GUIA_NO_ENCONTRADO,
      }
    }

    const catalogo = await repositorio.listarIdiomas()
    const idsCatalogo = new Set(catalogo.map((idioma) => idioma.id))
    if (idiomasSolicitados.some((id) => !idsCatalogo.has(id))) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_IDIOMA_INVALIDO,
        errores: { languageIds: MENSAJE_IDIOMA_INVALIDO },
      }
    }

    const actuales = new Set(guia.idiomas.map((idioma) => idioma.id))
    const nuevos = idiomasSolicitados.filter((id) => !actuales.has(id))
    if (nuevos.length === 0) {
      return { ok: true, guia: aGuiaDTO(guia) }
    }

    await repositorio.asignarIdiomas(guia.id, nuevos)
    const actualizada = await repositorio.obtenerDetalle(guia.id)
    if (!actualizada) {
      return {
        ok: false,
        codigo: "guia_no_encontrada",
        mensaje: MENSAJE_GUIA_NO_ENCONTRADO,
      }
    }
    return { ok: true, guia: aGuiaDTO(actualizada) }
  }
}
