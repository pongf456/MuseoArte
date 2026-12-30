// Bloques de trabajo del guía: selección de `schedules` con cupo `tours`.
import {
  compararHorarios,
  esHorarioValido,
  type DiaSemana,
  type Horario,
} from "./horario"
import {
  MENSAJE_CUPO_INVALIDO,
  type VisitaGuiada,
} from "./visita-guiada"

export const MENSAJE_BLOQUE_REQUERIDO =
  "Selecciona al menos un bloque de trabajo"
export const MENSAJE_BLOQUE_INVALIDO =
  "Selecciona un bloque de horario válido"
export const MENSAJE_BLOQUES_REPETIDOS =
  "No puedes seleccionar el mismo bloque de trabajo dos veces"
export const MENSAJE_BLOQUE_DUPLICADO =
  "Ya seleccionaste este bloque de trabajo. Elige otro bloque disponible."
export const MENSAJE_GUIA_NO_VINCULADO =
  "Tu usuario no está registrado como guía. Pide a un operador que te registre desde /admin/guias para seleccionar tu horario."

export interface SeleccionBloqueTrabajo {
  scheduleId: number
  maxCapacity: number
}

export interface BloqueTrabajo {
  horario: Horario
  seleccionado: boolean
  maxCapacity: number | null
  tourId: number | null
}

export interface FiltrosBloquesTrabajo {
  dia?: DiaSemana
  soloSeleccionados?: boolean
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
}

/** Valida un bloque elegido por el guía; lanza Error con mensaje en español. */
export function normalizarSeleccionBloque(
  datos: Partial<SeleccionBloqueTrabajo> | null | undefined,
): SeleccionBloqueTrabajo {
  const scheduleId = datos?.scheduleId
  if (!esEnteroPositivo(scheduleId)) {
    throw new Error(MENSAJE_BLOQUE_INVALIDO)
  }
  const maxCapacity = datos?.maxCapacity
  if (!esEnteroPositivo(maxCapacity)) {
    throw new Error(MENSAJE_CUPO_INVALIDO)
  }
  return { scheduleId, maxCapacity }
}

/** Valida y normaliza uno o varios bloques sin ids de horario repetidos. */
export function validarSeleccionBloques(
  selecciones: unknown,
): SeleccionBloqueTrabajo[] {
  if (!Array.isArray(selecciones) || selecciones.length === 0) {
    throw new Error(MENSAJE_BLOQUE_REQUERIDO)
  }
  const normalizadas: SeleccionBloqueTrabajo[] = []
  const vistos = new Set<number>()
  for (const seleccion of selecciones) {
    const bloque = normalizarSeleccionBloque(
      typeof seleccion === "object" && seleccion !== null
        ? (seleccion as Partial<SeleccionBloqueTrabajo>)
        : undefined,
    )
    if (vistos.has(bloque.scheduleId)) {
      throw new Error(MENSAJE_BLOQUES_REPETIDOS)
    }
    vistos.add(bloque.scheduleId)
    normalizadas.push(bloque)
  }
  return normalizadas
}

/** Clave de duplicado `(guide_id, schedule_id)` de `tours`. */
export function claveDuplicadoTour(guideId: number, scheduleId: number): string {
  return `${guideId}|${scheduleId}`
}

/** Filtra bloques de trabajo por día y/o solo los ya seleccionados por el guía. */
export function filtrarBloquesTrabajo<T extends BloqueTrabajo>(
  bloques: readonly T[],
  filtros: FiltrosBloquesTrabajo,
): T[] {
  return bloques.filter((bloque) => {
    if (filtros.dia !== undefined && bloque.horario.day !== filtros.dia) {
      return false
    }
    if (filtros.soloSeleccionados && !bloque.seleccionado) return false
    return true
  })
}

/** Combina horarios y tours del guía en bloques ordenados por día y hora. */
export function construirBloquesTrabajo(
  horarios: readonly Horario[],
  tours: readonly VisitaGuiada[],
): BloqueTrabajo[] {
  const tourPorHorario = new Map(
    tours.map((tour) => [tour.scheduleId, tour]),
  )
  return horarios
    .filter(esHorarioValido)
    .sort(compararHorarios)
    .map((horario) => {
      const tour = tourPorHorario.get(horario.id)
      return {
        horario,
        seleccionado: Boolean(tour),
        maxCapacity: tour?.maxCapacity ?? null,
        tourId: tour?.id ?? null,
      }
    })
}
