// Reglas de negocio para reservar visitas guiadas en línea (UI-P05 / UI-P06).
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  esCantidadEntradasValida,
  esFechaISOValida,
  esIdPositivo,
} from "./compra-entrada"

export const MENSAJE_TOUR_NO_DISPONIBLE =
  "El tour seleccionado no está disponible para la fecha elegida."
export const MENSAJE_IDIOMA_NO_DISPONIBLE =
  "El guía del tour no ofrece el idioma seleccionado."
export const MENSAJE_HORARIO_NO_COINCIDE =
  "El tour no se realiza el día de la fecha de visita elegida."
export const MENSAJE_CUPO_AGOTADO =
  "Este tour ya no tiene cupos disponibles para la fecha elegida."

export function mensajeCupoInsuficiente(disponible: number): string {
  const cupos = Math.max(0, Math.floor(disponible))
  return cupos === 1
    ? "Solo queda 1 cupo disponible para este tour en la fecha elegida."
    : `Solo quedan ${cupos} cupos disponibles para este tour en la fecha elegida.`
}

export interface GuiaTour {
  id: number
  names: string
  surnames: string
}

export interface HorarioTour {
  id: number
  /** Día ISO: 1 lunes … 7 domingo. */
  day: number
  /** Hora `HH:MM` o `HH:MM:SS`. */
  startTime: string
  endTime: string
}

export interface IdiomaTour {
  id: number
  tag: string
}

/** DTO propio de ventas para un tour reservable y su ocupación por fecha. */
export interface TourReserva {
  id: number
  guideId: number
  guia: GuiaTour
  horario: HorarioTour
  maxCapacity: number
  cupoOcupado: number
  cupoRestante: number
  idiomas: IdiomaTour[]
}

const PATRON_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/
const PATRON_HORA = /^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/

/** Día ISO de una fecha `YYYY-MM-DD` (1 lunes … 7 domingo), sin zona horaria. */
export function diaSemanaDeFecha(fecha: string): number | null {
  if (!PATRON_FECHA_ISO.test(fecha)) return null
  const fechaUtc = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(fechaUtc.getTime())) return null
  if (fechaUtc.toISOString().slice(0, 10) !== fecha) return null
  const dia = fechaUtc.getUTCDay()
  return dia === 0 ? 7 : dia
}

export function calcularCupoRestanteTour(
  maxCapacity: number,
  cupoOcupado: number,
): number {
  const capacidad = Number.isFinite(maxCapacity) ? Math.floor(maxCapacity) : 0
  const ocupado = Number.isFinite(cupoOcupado)
    ? Math.max(0, Math.floor(cupoOcupado))
    : 0
  return Math.max(0, capacidad - ocupado)
}

export function esTourReservaValido(tour: TourReserva): boolean {
  if (!tour || typeof tour !== "object") return false
  if (!esIdPositivo(tour.id) || !esIdPositivo(tour.guideId)) return false
  if (!tour.guia || !esIdPositivo(tour.guia.id)) return false
  if (
    typeof tour.guia.names !== "string" ||
    tour.guia.names.trim().length === 0 ||
    typeof tour.guia.surnames !== "string" ||
    tour.guia.surnames.trim().length === 0
  ) {
    return false
  }
  if (!tour.horario || !esIdPositivo(tour.horario.id)) return false
  if (
    !Number.isInteger(tour.horario.day) ||
    tour.horario.day < 1 ||
    tour.horario.day > 7
  ) {
    return false
  }
  if (
    typeof tour.horario.startTime !== "string" ||
    typeof tour.horario.endTime !== "string" ||
    !PATRON_HORA.test(tour.horario.startTime) ||
    !PATRON_HORA.test(tour.horario.endTime) ||
    tour.horario.endTime <= tour.horario.startTime
  ) {
    return false
  }
  if (
    !Number.isInteger(tour.maxCapacity) ||
    tour.maxCapacity <= 0 ||
    !Number.isInteger(tour.cupoOcupado) ||
    tour.cupoOcupado < 0 ||
    !Number.isInteger(tour.cupoRestante) ||
    tour.cupoRestante < 0
  ) {
    return false
  }
  if (
    tour.cupoRestante !==
    calcularCupoRestanteTour(tour.maxCapacity, tour.cupoOcupado)
  ) {
    return false
  }
  if (
    !Array.isArray(tour.idiomas) ||
    tour.idiomas.some(
      (idioma) =>
        !idioma ||
        !esIdPositivo(idioma.id) ||
        typeof idioma.tag !== "string" ||
        idioma.tag.trim().length === 0,
    )
  ) {
    return false
  }
  return true
}

export function validarTourReserva(tour: TourReserva): void {
  if (!esTourReservaValido(tour)) {
    throw new Error("Los datos del tour reservable son inválidos.")
  }
}

/** El día de la semana ISO de `visitDate` coincide con el día del horario. */
export function horarioCoincideConFecha(
  tour: Pick<TourReserva, "horario">,
  visitDate: string,
): boolean {
  const dia = diaSemanaDeFecha(visitDate)
  return dia !== null && tour.horario.day === dia
}

/** El guía del tour domina el idioma seleccionado (`guides_languages`). */
export function guiaDominaIdioma(
  tour: Pick<TourReserva, "idiomas">,
  languageId: number,
): boolean {
  return (
    esIdPositivo(languageId) &&
    Array.isArray(tour.idiomas) &&
    tour.idiomas.some((idioma) => idioma.id === languageId)
  )
}

/**
 * Un tour está disponible para reservar si existe, el guía domina el idioma,
 * el horario coincide con la fecha y queda cupo (> 0).
 */
export function esTourReservablePara(
  tour: TourReserva,
  opciones: { visitDate: string; languageId: number },
): boolean {
  if (!esTourReservaValido(tour)) return false
  if (!esFechaISOValida(opciones.visitDate)) return false
  if (!horarioCoincideConFecha(tour, opciones.visitDate)) return false
  if (!guiaDominaIdioma(tour, opciones.languageId)) return false
  if (tour.maxCapacity <= 0) return false
  return tour.cupoRestante > 0
}

/**
 * Valida la cantidad solicitada contra el límite global y el cupo restante.
 * Devuelve un mensaje en español si no es válida, o null si lo es.
 */
export function validarCantidadReserva(
  cantidad: number,
  cupoRestante: number,
): string | null {
  if (!esCantidadEntradasValida(cantidad)) {
    return `Ingresa una cantidad entre 1 y ${CANTIDAD_MAXIMA_ENTRADAS}.`
  }
  if (!Number.isFinite(cupoRestante) || cupoRestante <= 0) {
    return MENSAJE_CUPO_AGOTADO
  }
  if (cantidad > cupoRestante) {
    return mensajeCupoInsuficiente(cupoRestante)
  }
  return null
}

/** Ordena tours por hora de inicio, hora de fin, guía e id de forma determinista. */
export function compararToursReserva(
  a: Pick<TourReserva, "id" | "guia" | "horario">,
  b: Pick<TourReserva, "id" | "guia" | "horario">,
): number {
  if (a.horario.startTime !== b.horario.startTime) {
    return a.horario.startTime < b.horario.startTime ? -1 : 1
  }
  if (a.horario.endTime !== b.horario.endTime) {
    return a.horario.endTime < b.horario.endTime ? -1 : 1
  }
  const apellidos = a.guia.surnames.localeCompare(b.guia.surnames, "es")
  if (apellidos !== 0) return apellidos
  const nombres = a.guia.names.localeCompare(b.guia.names, "es")
  if (nombres !== 0) return nombres
  return a.id - b.id
}

/** Error de concurrencia: el cupo se agotó al confirmar la reserva. */
export class ErrorCupoInsuficiente extends Error {
  readonly cupoDisponible: number

  constructor(cupoDisponible: number) {
    super(mensajeCupoInsuficiente(cupoDisponible))
    this.name = "ErrorCupoInsuficiente"
    this.cupoDisponible = Math.max(0, cupoDisponible)
  }
}
