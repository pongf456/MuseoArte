import {
  MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
  MENSAJE_IDIOMA_NO_EXISTE,
  MENSAJE_IDIOMA_REQUERIDO,
  MENSAJE_IDIOMA_YA_ASIGNADO,
} from "../domain/guia"
import type { AgregarIdiomaGuia } from "../ports/in/agregar-idioma-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import {
  aIdiomaDTO,
  type ErroresValidacionIdiomaGuia,
  type ResultadoAgregarIdiomaGuia,
} from "./dto"
import { esquemaIdiomaGuia } from "./esquema-idioma-guia"

export interface DependenciasServicioAgregarIdiomaGuia {
  repositorioGuias: RepositorioGuias
}

// Añade un idioma del catálogo a los idiomas de trabajo del guía autenticado (U41).
export class ServicioAgregarIdiomaGuia implements AgregarIdiomaGuia {
  constructor(
    private readonly dependencias: DependenciasServicioAgregarIdiomaGuia,
  ) {}

  async ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoAgregarIdiomaGuia> {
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

    if (guia.idiomas.some((asignado) => asignado.id === idioma.id)) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_IDIOMA_YA_ASIGNADO,
      }
    }

    await repositorio.asignarIdiomas(guia.id, [idioma.id])
    return { ok: true, idioma: aIdiomaDTO(idioma) }
  }
}
