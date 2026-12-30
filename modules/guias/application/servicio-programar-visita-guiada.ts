import { MENSAJE_GUIA_NO_ENCONTRADO } from "../domain/guia"
import { esHorarioValido } from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  MENSAJE_HORARIO_NO_EXISTE,
  MENSAJE_VISITA_DUPLICADA,
  normalizarDatosVisitaGuiada,
} from "../domain/visita-guiada"
import type { ProgramarVisitaGuiada } from "../ports/in/programar-visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import {
  aGuiaOpcionDTO,
  aVisitaGuiadaCreadaDTO,
  type ErroresValidacionVisitaGuiada,
  type ResultadoProgramarVisitaGuiada,
} from "./dto"
import { esquemaProgramarVisitaGuiada } from "./esquema-programar-visita-guiada"

export interface DependenciasServicioProgramarVisitaGuiada {
  repositorioTours: RepositorioTours
  repositorioGuias: RepositorioGuias
  repositorioHorarios: RepositorioHorarios
}

export class ServicioProgramarVisitaGuiada implements ProgramarVisitaGuiada {
  constructor(
    private readonly dependencias: DependenciasServicioProgramarVisitaGuiada,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoProgramarVisitaGuiada> {
    const parseo = esquemaProgramarVisitaGuiada.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionVisitaGuiada = {}
      for (const issue of parseo.error.issues) {
        const campo = issue.path[0]
        if (campo === "guideId" && !errores.guideId) {
          errores.guideId = issue.message
        }
        if (campo === "scheduleId" && !errores.scheduleId) {
          errores.scheduleId = issue.message
        }
        if (campo === "maxCapacity" && !errores.maxCapacity) {
          errores.maxCapacity = issue.message
        }
      }
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la visita guiada.",
        errores,
      }
    }

    let datos
    try {
      datos = normalizarDatosVisitaGuiada(parseo.data)
    } catch (error) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          error instanceof Error ? error.message : "Los datos no son válidos.",
        errores: {},
      }
    }

    const {
      repositorioTours,
      repositorioGuias,
      repositorioHorarios,
    } = this.dependencias
    const [guia, horarios] = await Promise.all([
      repositorioGuias.obtenerDetalle(datos.guideId),
      repositorioHorarios.listar(),
    ])
    if (!guia) {
      return {
        ok: false,
        codigo: "guia_no_encontrado",
        mensaje: MENSAJE_GUIA_NO_ENCONTRADO,
      }
    }

    const horario = horarios.find((item) => item.id === datos.scheduleId)
    if (!horario || !esHorarioValido(horario)) {
      return {
        ok: false,
        codigo: "horario_no_encontrado",
        mensaje: MENSAJE_HORARIO_NO_EXISTE,
      }
    }

    if (
      await repositorioTours.existeDuplicado(datos.guideId, datos.scheduleId)
    ) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_VISITA_DUPLICADA,
      }
    }

    let creada
    try {
      creada = await repositorioTours.crear(datos)
    } catch (error) {
      if (error instanceof ErrorVisitaGuiadaDuplicada) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_VISITA_DUPLICADA,
        }
      }
      throw error
    }

    return {
      ok: true,
      visita: aVisitaGuiadaCreadaDTO(
        creada,
        aGuiaOpcionDTO(guia),
        horario,
      ),
    }
  }
}
