// Museos externos (`external_museums`) y reglas invariantes de su nombre.
export const MAX_LONGITUD_NOMBRE_MUSEO = 150

export const MENSAJE_NOMBRE_MUSEO_REQUERIDO =
  "Ingresa el nombre del museo externo"
export const MENSAJE_NOMBRE_MUSEO_LARGO =
  "El nombre no puede superar los 150 caracteres"
export const MENSAJE_NOMBRE_MUSEO_DUPLICADO =
  "Ya existe un museo externo con ese nombre."
export const MENSAJE_MUSEO_NO_ENCONTRADO =
  "El museo externo ya no está disponible."
export const MENSAJE_MUSEO_CON_REFERENCIAS =
  "No se puede eliminar el museo externo porque tiene obras o convenios de préstamo asociados."

export interface MuseoExterno {
  id: number
  name: string
}

export interface DatosMuseoExterno {
  name: string
}

/** Error de persistencia cuando otro registro ya usa el mismo nombre. */
export class ErrorNombreMuseoDuplicado extends Error {
  constructor(mensaje = MENSAJE_NOMBRE_MUSEO_DUPLICADO) {
    super(mensaje)
    this.name = "ErrorNombreMuseoDuplicado"
  }
}

/** Convierte la entrada cruda en un id positivo; null si es inválido. */
export function parsearIdMuseoExterno(valor: unknown): number | null {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
    ? valor
    : null
}

/** Ordena museos por nombre y desempata por id para ser determinista. */
export function compararMuseosExternos(
  a: Pick<MuseoExterno, "id" | "name">,
  b: Pick<MuseoExterno, "id" | "name">,
): number {
  const nombre = a.name.localeCompare(b.name, "es")
  if (nombre !== 0) return nombre
  return a.id - b.id
}
