// Visitas guiadas programadas (`tours`) y reglas invariantes de asociación guía-horario.
import { esHorarioValido, type Horario } from "./horario"

export const MENSAJE_GUIA_REQUERIDO = "Selecciona un guía registrado"
export const MENSAJE_HORARIO_REQUERIDO = "Selecciona un horario existente"
export const MENSAJE_CUPO_INVALIDO =
  "El cupo máximo debe ser un número entero mayor que cero"
export const MENSAJE_HORARIO_NO_EXISTE = "El horario seleccionado no existe."
export const MENSAJE_VISITA_DUPLICADA =
  "El guía ya tiene una visita programada en ese horario. Elige otro horario o guía."

export interface VisitaGuiada {
  id: number
  guideId: number
  scheduleId: number
  maxCapacity: number
}

export interface DatosVisitaGuiada {
  guideId: number
  scheduleId: number
  maxCapacity: number
}

export interface GuiaResumen {
  id: number
  names: string
  surnames: string
}

export interface VisitaGuiadaDetalle extends VisitaGuiada {
  guia: GuiaResumen
  horario: Horario
}

/** Reserva (boleto con tour asignado) visible en el detalle del guía. */
export interface ReservaTour {
  id: number
  names: string
  surnames: string
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string
}

/** Error de clave única `(guide_id, schedule_id)` detectado al persistir. */
export class ErrorVisitaGuiadaDuplicada extends Error {
  constructor() {
    super(MENSAJE_VISITA_DUPLICADA)
    this.name = "ErrorVisitaGuiadaDuplicada"
  }
}

function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
}

/** Valida y normaliza una visita guiada; lanza Error con mensaje en español. */
export function normalizarDatosVisitaGuiada(
  datos: DatosVisitaGuiada,
): DatosVisitaGuiada {
  if (!esEnteroPositivo(datos.guideId)) {
    throw new Error(MENSAJE_GUIA_REQUERIDO)
  }
  if (!esEnteroPositivo(datos.scheduleId)) {
    throw new Error(MENSAJE_HORARIO_REQUERIDO)
  }
  if (!esEnteroPositivo(datos.maxCapacity)) {
    throw new Error(MENSAJE_CUPO_INVALIDO)
  }
  return {
    guideId: datos.guideId,
    scheduleId: datos.scheduleId,
    maxCapacity: datos.maxCapacity,
  }
}

/** Clave de duplicado `(guide_id, schedule_id)`. */
export function claveDuplicadoVisitaGuiada(
  visita: Pick<DatosVisitaGuiada, "guideId" | "scheduleId">,
): string {
  return `${visita.guideId}|${visita.scheduleId}`
}

export function esVisitaGuiadaValida(
  visita: Pick<VisitaGuiada, "maxCapacity"> & { horario: Horario },
): boolean {
  return (
    Number.isInteger(visita.maxCapacity) &&
    visita.maxCapacity > 0 &&
    esHorarioValido(visita.horario)
  )
}

/** Convierte un id de tour en entero positivo; null si es inválido. */
export function parsearIdVisitaGuiada(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) return null
  const id = Number(valor)
  return Number.isSafeInteger(id) ? id : null
}

/** Ordena por día, hora de inicio, apellidos/nombres del guía e id. */
export function compararVisitasGuiadas(
  a: Pick<VisitaGuiadaDetalle, "id" | "guia" | "horario">,
  b: Pick<VisitaGuiadaDetalle, "id" | "guia" | "horario">,
): number {
  if (a.horario.day !== b.horario.day) return a.horario.day - b.horario.day
  if (a.horario.startTime !== b.horario.startTime) {
    return a.horario.startTime < b.horario.startTime ? -1 : 1
  }
  const apellidos = a.guia.surnames.localeCompare(b.guia.surnames, "es")
  if (apellidos !== 0) return apellidos
  const nombres = a.guia.names.localeCompare(b.guia.names, "es")
  if (nombres !== 0) return nombres
  return a.id - b.id
}
