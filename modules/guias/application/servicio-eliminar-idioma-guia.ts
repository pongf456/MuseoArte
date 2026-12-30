import {
  MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
  MENSAJE_IDIOMA_NO_ASIGNADO,
  MENSAJE_IDIOMA_NO_EXISTE,
  MENSAJE_IDIOMA_REQUERIDO,
} from "../domain/guia"
import type { EliminarIdiomaGuia } from "../ports/in/eliminar-idioma-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type {
  ErroresValidacionIdiomaGuia,
  ResultadoEliminarIdiomaGuia,
} from "./dto"
import { esquemaIdiomaGuia } from "./esquema-idioma-guia"

export interface DependenciasServicioEliminarIdiomaGuia {
  repositorioGuias: RepositorioGuias
}

// Quita un idioma de trabajo del guía autenticado (U42).
export class ServicioEliminarIdiomaGuia implements EliminarIdiomaGuia {
  constructor(
    private readonly dependencias: DependenciasServicioEliminarIdiomaGuia,
  ) {}

  async ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoEliminarIdiomaGuia> {
    const parseo = esquemaIdiomaGuia.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionIdiomaGuia = {}
      for (const issue of parseo.error.issues) {
        if (issue.path[0] === "languageId" && !errores.languageId) {
          errores.languageId = issue.message
        }
      }
      errores.languageId ??= MENSAJE_IDIOMA_REQUERIDO
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa el idioma seleccionado.",
        errores,
      }
    }

    const repositorio = this.dependencias.repositorioGuias
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      return {
        ok: false,
        codigo: "guia_no_vinculado",
        mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
      }
    }

    const guia = await repositorio.obtenerDetallePorUsuario(usuarioId)
    if (!guia) {
      return {
        ok: false,
        codigo: "guia_no_vinculado",
        mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
      }
    }

    const catalogo = await repositorio.listarIdiomas()
    const idioma = catalogo.find(
      (item) => item.id === parseo.data.languageId,
    )
    if (!idioma) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_IDIOMA_NO_EXISTE,
        errores: { languageId: MENSAJE_IDIOMA_NO_EXISTE },
      }
    }

    if (!guia.idiomas.some((asignado) => asignado.id === idioma.id)) {
      return {
        ok: false,
        codigo: "no_asignado",
        mensaje: MENSAJE_IDIOMA_NO_ASIGNADO,
      }
    }

    const eliminado = await repositorio.quitarIdioma(guia.id, idioma.id)
    if (!eliminado) {
      return {
        ok: false,
        codigo: "no_asignado",
        mensaje: MENSAJE_IDIOMA_NO_ASIGNADO,
      }
    }
    return { ok: true, languageId: idioma.id }
  }
}
