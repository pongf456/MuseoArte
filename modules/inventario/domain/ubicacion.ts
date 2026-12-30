// Ubicaciones físicas (`locations`) donde se almacenan o exhiben obras.
export const MAX_LONGITUD_NOMBRE_UBICACION = 100

export const TIPOS_UBICACION = ["room", "vault"] as const
export type TipoUbicacion = (typeof TIPOS_UBICACION)[number]

export const ETIQUETAS_TIPO_UBICACION: Record<TipoUbicacion, string> = {
  room: "Sala",
  vault: "Bóveda",
}

export const MENSAJE_NOMBRE_UBICACION_REQUERIDO =
  "Ingresa el nombre de la ubicación"
export const MENSAJE_NOMBRE_UBICACION_LARGO =
  "El nombre no puede superar los 100 caracteres"
export const MENSAJE_TIPO_UBICACION_INVALIDO =
  "Selecciona un tipo de ubicación válido (Sala o Bóveda)."
export const MENSAJE_NOMBRE_UBICACION_DUPLICADO =
  "Ya existe una ubicación con ese nombre."
export const MENSAJE_UBICACION_NO_ENCONTRADA =
  "La ubicación ya no está disponible."
export const MENSAJE_UBICACION_CON_OBRAS =
  "No se puede eliminar la ubicación porque tiene obras asignadas."

export interface Ubicacion {
  id: number
  name: string
  type: TipoUbicacion
}

export function esTipoUbicacion(valor: unknown): valor is TipoUbicacion {
  return (
    typeof valor === "string" &&
    (TIPOS_UBICACION as readonly string[]).includes(valor)
  )
}

export interface DatosUbicacion {
  name: string
  type: TipoUbicacion
}

/** Error de persistencia cuando otro registro ya usa el mismo nombre. */
export class ErrorNombreUbicacionDuplicado extends Error {
  constructor(mensaje = MENSAJE_NOMBRE_UBICACION_DUPLICADO) {
    super(mensaje)
    this.name = "ErrorNombreUbicacionDuplicado"
  }
}

/** Convierte la entrada cruda en un id positivo; null si es inválido. */
export function parsearIdUbicacion(valor: unknown): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
    ? valor
    : null
}

/** Ordena ubicaciones por nombre y desempata por id para ser determinista. */
export function compararUbicaciones(
  a: Pick<Ubicacion, "id" | "name">,
  b: Pick<Ubicacion, "id" | "name">,
): number {
  const nombre = a.name.localeCompare(b.name, "es")
  if (nombre !== 0) return nombre
  return a.id - b.id
}
