import {
  MENSAJE_BLOQUE_DUPLICADO,
  MENSAJE_GUIA_NO_VINCULADO,
  validarSeleccionBloques,
  type SeleccionBloqueTrabajo,
} from "../domain/bloque-trabajo"
import { esHorarioValido, type Horario } from "../domain/horario"
import {
  ErrorVisitaGuiadaDuplicada,
  MENSAJE_HORARIO_NO_EXISTE,
  type VisitaGuiada,
} from "../domain/visita-guiada"
import type { SeleccionarBloquesTrabajo } from "../ports/in/seleccionar-bloques-trabajo"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import {
  aBloqueTrabajoDTO,
  type BloqueTrabajoDTO,
  type ErroresValidacionBloquesTrabajo,
  type ResultadoSeleccionBloquesTrabajo,
} from "./dto"
import { esquemaSeleccionBloquesTrabajo } from "./esquema-seleccion-bloques-trabajo"

export interface DependenciasServicioSeleccionarBloquesTrabajo {
  repositorioBloquesTrabajo: RepositorioBloquesTrabajo
}

type ComandoCrudo = {
  bloques?: Array<{ scheduleId?: unknown }>
}

function recogerErroresValidacion(
  comando: unknown,
  issues: readonly { path: PropertyKey[]; message: string }[],
): ErroresValidacionBloquesTrabajo {
  const errores: ErroresValidacionBloquesTrabajo = {}
  const crudo =
    typeof comando === "object" && comando !== null
      ? (comando as ComandoCrudo)
      : {}
  for (const issue of issues) {
    const [raiz, indice, campo] = issue.path
    if (raiz !== "bloques" || indice === undefined) {
      errores.bloques ??= issue.message
      continue
    }
    if (campo === "maxCapacity" && typeof indice === "number") {
      const scheduleId = crudo.bloques?.[indice]?.scheduleId
      if (
        typeof scheduleId === "number" &&
        Number.isInteger(scheduleId) &&
        scheduleId > 0
      ) {
        errores.cupos = {
          ...errores.cupos,
          [String(scheduleId)]: issue.message,
        }
        continue
      }
    }
    errores.bloques ??= issue.message
  }
  return errores
}

export class ServicioSeleccionarBloquesTrabajo
  implements SeleccionarBloquesTrabajo
{
  constructor(
    private readonly dependencias: DependenciasServicioSeleccionarBloquesTrabajo,
  ) {}

  async ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoSeleccionBloquesTrabajo> {
    const parseo = esquemaSeleccionBloquesTrabajo.safeParse(comando)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los bloques y cupos seleccionados.",
        errores: recogerErroresValidacion(comando, parseo.error.issues),
      }
    }

    let selecciones: SeleccionBloqueTrabajo[]
    try {
      selecciones = validarSeleccionBloques(parseo.data.bloques)
    } catch (error) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          error instanceof Error
            ? error.message
            : "Los bloques seleccionados no son válidos.",
        errores: {
          bloques:
            error instanceof Error
              ? error.message
              : "Los bloques seleccionados no son válidos.",
        },
      }
    }

    const repositorio = this.dependencias.repositorioBloquesTrabajo
    const guia = await repositorio.obtenerGuiaPorUsuario(usuarioId)
    if (!guia) {
      return {
        ok: false,
        codigo: "guia_no_vinculado",
        mensaje: MENSAJE_GUIA_NO_VINCULADO,
      }
    }

    const horarios = await repositorio.listarHorarios()
    const horariosPorId = new Map<number, Horario>(
      horarios.filter(esHorarioValido).map((horario) => [horario.id, horario]),
    )
    if (selecciones.some((bloque) => !horariosPorId.has(bloque.scheduleId))) {
      return {
        ok: false,
        codigo: "horario_no_existe",
        mensaje: MENSAJE_HORARIO_NO_EXISTE,
      }
    }

    const toursExistentes = await repositorio.listarToursPorGuia(guia.id)
    const seleccionados = new Set(
      toursExistentes.map((tour) => tour.scheduleId),
    )
    if (selecciones.some((bloque) => seleccionados.has(bloque.scheduleId))) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_BLOQUE_DUPLICADO,
      }
    }

    let creados: VisitaGuiada[]
    try {
      creados = await repositorio.crearTours(
        selecciones.map((bloque) => ({
          guideId: guia.id,
          scheduleId: bloque.scheduleId,
          maxCapacity: bloque.maxCapacity,
        })),
      )
    } catch (error) {
      if (error instanceof ErrorVisitaGuiadaDuplicada) {
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_BLOQUE_DUPLICADO,
        }
      }
      throw error
    }

    const bloques: BloqueTrabajoDTO[] = creados.map((tour) =>
      aBloqueTrabajoDTO({
        horario: horariosPorId.get(tour.scheduleId) as Horario,
        seleccionado: true,
        maxCapacity: tour.maxCapacity,
        tourId: tour.id,
      }),
    )
    return { ok: true, bloques }
  }
}
