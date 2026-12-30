// Horarios semanales de visitas guiadas y reglas invariantes de `schedules`.
export const DIAS_SEMANA = [1, 2, 3, 4, 5, 6, 7] as const

export type DiaSemana = (typeof DIAS_SEMANA)[number]

export const ETIQUETAS_DIA: Record<DiaSemana, string> = {
  1: "Lunes",
  2: "Martes",
  3: "Miércoles",
  4: "Jueves",
  5: "Viernes",
  6: "Sábado",
  7: "Domingo",
}

export const MENSAJE_DIA_INVALIDO =
  "El día debe estar entre 1 (lunes) y 7 (domingo)"
export const MENSAJE_HORA_INVALIDA =
  "Ingresa una hora válida en formato HH:MM"
export const MENSAJE_RANGO_HORAS =
  "La hora de fin debe ser posterior a la hora de inicio"
export const MENSAJE_DUPLICADO =
  "Ya existe un horario para ese día con la misma hora de inicio y de fin"

export interface Horario {
  id: number
  /** Día ISO: 1 lunes … 7 domingo. */
  day: DiaSemana
  /** Hora normalizada `HH:MM:SS`. */
  startTime: string
  /** Hora normalizada `HH:MM:SS`. */
  endTime: string
}

export interface DatosHorario {
  day: number
  startTime: string
  endTime: string
}

export type HorarioSinId = Omit<Horario, "id">

const PATRON_HORA = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
const PATRON_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/

export function esDiaValido(valor: unknown): valor is DiaSemana {
  return (
    typeof valor === "number" &&
    Number.isInteger(valor) &&
    valor >= 1 &&
    valor <= 7
  )
}

/** Día ISO de una fecha `YYYY-MM-DD` (1 lunes … 7 domingo), sin zona horaria. */
export function diaSemanaISO(fecha: string): DiaSemana | null {
  if (!PATRON_FECHA_ISO.test(fecha)) return null
  const fechaUtc = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(fechaUtc.getTime())) return null
  if (fechaUtc.toISOString().slice(0, 10) !== fecha) return null
  const dia = fechaUtc.getUTCDay()
  return (dia === 0 ? 7 : dia) as DiaSemana
}

/** Acepta `HH:MM` o `HH:MM:SS` y devuelve la forma canónica `HH:MM:SS`. */
export function normalizarHora(valor: string): string | null {
  const coincidencia = PATRON_HORA.exec(valor.trim())
  if (!coincidencia) return null
  const [, horas, minutos, segundos = "00"] = coincidencia
  return `${horas}:${minutos}:${segundos}`
}

export function esHoraValida(valor: unknown): boolean {
  return typeof valor === "string" && normalizarHora(valor) !== null
}

/** Forma de presentación `HH:MM` para la UI. */
export function formatearHora(hora: string): string {
  const normalizada = normalizarHora(hora)
  return normalizada ? normalizada.slice(0, 5) : hora
}

/** Valida y normaliza un horario; lanza Error con un mensaje en español. */
export function normalizarHorario(horario: DatosHorario): HorarioSinId {
  if (!esDiaValido(horario.day)) {
    throw new Error(MENSAJE_DIA_INVALIDO)
  }
  const startTime = normalizarHora(horario.startTime)
  const endTime = normalizarHora(horario.endTime)
  if (!startTime || !endTime) {
    throw new Error(MENSAJE_HORA_INVALIDA)
  }
  if (endTime <= startTime) {
    throw new Error(MENSAJE_RANGO_HORAS)
  }
  return { day: horario.day, startTime, endTime }
}

export function validarHorario(horario: DatosHorario): void {
  normalizarHorario(horario)
}

export function esHorarioValido(horario: DatosHorario): boolean {
  try {
    normalizarHorario(horario)
    return true
  } catch {
    return false
  }
}

/** Clave de duplicado exacto `(day, start_time, end_time)` con horas canónicas. */
export function claveDuplicado(
  horario: Pick<DatosHorario, "day" | "startTime" | "endTime">,
): string {
  const inicio = normalizarHora(horario.startTime) ?? horario.startTime.trim()
  const fin = normalizarHora(horario.endTime) ?? horario.endTime.trim()
  return `${horario.day}|${inicio}|${fin}`
}

/** Ordena por día, hora de inicio, hora de fin e id para ser determinista. */
export function compararHorarios(
  a: { id: number; day: DiaSemana; startTime: string; endTime: string },
  b: { id: number; day: DiaSemana; startTime: string; endTime: string },
): number {
  if (a.day !== b.day) return a.day - b.day
  if (a.startTime !== b.startTime) {
    return a.startTime < b.startTime ? -1 : 1
  }
  if (a.endTime !== b.endTime) {
    return a.endTime < b.endTime ? -1 : 1
  }
  return a.id - b.id
}
