// Obras del inventario (`artworks`) y sus relaciones de exhibición y préstamo.
export const TIPOS_OBRA = ["painting", "sculpture", "photography"] as const

export type TipoObra = (typeof TIPOS_OBRA)[number]

export const ETIQUETAS_TIPO_OBRA: Record<TipoObra, string> = {
  painting: "Pintura",
  sculpture: "Escultura",
  photography: "Fotografía",
}

export const MAX_LONGITUD_NOMBRE_OBRA = 200
export const MAX_LONGITUD_AUTOR_OBRA = 150
export const MAX_LONGITUD_CORRIENTE_OBRA = 100
export const MAX_LONGITUD_ESTADO_CONSERVACION_OBRA = 30
export const ANIO_OBRA_MINIMO = 1
export const ANIO_OBRA_MAXIMO = 9999
export const MAX_VALOR_ASEGURADO_OBRA = 9_999_999_999.99

export const MENSAJE_NOMBRE_OBRA_REQUERIDO = "Ingresa el nombre de la obra"
export const MENSAJE_NOMBRE_OBRA_LARGO =
  "El nombre no puede superar los 200 caracteres"
export const MENSAJE_AUTOR_OBRA_REQUERIDO = "Ingresa el autor de la obra"
export const MENSAJE_AUTOR_OBRA_LARGO =
  "El autor no puede superar los 150 caracteres"
export const MENSAJE_CORRIENTE_OBRA_REQUERIDA =
  "Ingresa la corriente artística de la obra"
export const MENSAJE_CORRIENTE_OBRA_LARGA =
  "La corriente artística no puede superar los 100 caracteres"
export const MENSAJE_ESTADO_CONSERVACION_OBRA_REQUERIDO =
  "Ingresa el estado de conservación de la obra"
export const MENSAJE_ESTADO_CONSERVACION_OBRA_LARGO =
  "El estado de conservación no puede superar los 30 caracteres"
export const MENSAJE_TIPO_OBRA_INVALIDO =
  "Selecciona un tipo de obra válido (Pintura, Escultura o Fotografía)."
export const MENSAJE_ANIO_OBRA_INVALIDO =
  "Ingresa un año de creación entre 1 y 9999."
export const MENSAJE_VALOR_ASEGURADO_INVALIDO =
  "Ingresa un valor asegurado mayor o igual a 0."
export const MENSAJE_VALOR_ASEGURADO_EXCESIVO =
  "El valor asegurado no puede superar 9999999999.99."
export const MENSAJE_FECHA_EXHIBICION_INVALIDA =
  "Ingresa una fecha de exhibición válida."
export const MENSAJE_PROPIEDAD_OBRA_REQUERIDA =
  "Indica si la obra es propia o prestada."
export const MENSAJE_PROPIEDAD_OBRA_INVALIDA =
  "Una obra propia no debe tener museo externo."
export const MENSAJE_UBICACION_OBRA_REQUERIDA =
  "Selecciona una ubicación para la obra."
export const MENSAJE_UBICACION_OBRA_NO_EXISTE =
  "La ubicación seleccionada ya no está disponible."
export const MENSAJE_MUSEO_OBRA_REQUERIDO =
  "Selecciona el museo externo propietario de la obra prestada."
export const MENSAJE_MUSEO_OBRA_NO_EXISTE =
  "El museo externo seleccionado ya no está disponible."

export interface DatosNuevaObra {
  locationId: number
  ownerMuseumId: number | null
  name: string
  type: TipoObra
  author: string
  conservationStatus: string
  creationYear: number
  /** Fecha `YYYY-MM-DD` o null si no tiene fecha de exhibición. */
  displayDate: string | null
  isOwned: boolean
  insuredValue: number
  artisticMovement: string
}

export const PROPIEDADES_OBRA = ["owned", "borrowed"] as const

export type PropiedadObra = (typeof PROPIEDADES_OBRA)[number]

export const ETIQUETAS_PROPIEDAD_OBRA: Record<PropiedadObra, string> = {
  owned: "Propia",
  borrowed: "Prestada",
}

export const TIPOS_EXPOSICION_OBRA = ["permanent", "temporary"] as const

export type TipoExposicionObra = (typeof TIPOS_EXPOSICION_OBRA)[number]

export const ETIQUETAS_TIPO_EXPOSICION_OBRA: Record<
  TipoExposicionObra,
  string
> = {
  permanent: "Permanente",
  temporary: "Temporal",
}

import type {
  EstadoConvenio,
  EstadoItemPrestamo,
} from "@/modules/convenios/domain/prestamo"

export {
  ESTADOS_CONVENIO,
  ESTADOS_ITEM_PRESTAMO,
  ETIQUETAS_ESTADO_CONVENIO,
  ETIQUETAS_ESTADO_ITEM_PRESTAMO,
  type EstadoConvenio,
  type EstadoItemPrestamo,
} from "@/modules/convenios/domain/prestamo"

export const MENSAJE_OBRA_NO_ENCONTRADA = "La obra ya no está disponible."
export const MENSAJE_OBRA_NO_EN_TRANSITO =
  "Solo se pueden reubicar obras en tránsito con un préstamo activo."
export const MENSAJE_OBRA_CON_PRESTAMO =
  "No se puede eliminar la obra porque pertenece a un préstamo."

/** Estados de ítem de préstamo que mantienen a la obra en tránsito. */
export const ESTADOS_ITEM_PRESTAMO_OBRA_EN_TRANSITO = [
  "requested",
  "in_transit",
  "received",
  "verified",
] as const satisfies readonly EstadoItemPrestamo[]

export interface ReferenciaUbicacion {
  id: number
  name: string
}

export interface ReferenciaMuseo {
  id: number
  name: string
}

export interface ObraInventario {
  id: number
  name: string
  author: string
  type: TipoObra
  artisticMovement: string
  creationYear: number
  conservationStatus: string
  /** Fecha `YYYY-MM-DD` o null si no tiene fecha de exhibición. */
  displayDate: string | null
  insuredValue: number
  isOwned: boolean
  location: ReferenciaUbicacion
  ownerMuseum: ReferenciaMuseo | null
}

export interface ExposicionObra {
  id: number
  title: string
  type: TipoExposicionObra
  startDate: string | null
  endDate: string | null
}

export interface PrestamoObra {
  agreementId: number
  agreementStatus: EstadoConvenio
  startDate: string
  endDate: string
  signedAt: string | null
  itemStatus: EstadoItemPrestamo
  receivedAt: string | null
  returnedAt: string | null
  externalMuseum: ReferenciaMuseo
  exhibition: { id: number; title: string }
}

export interface ObraDetalle extends ObraInventario {
  exposiciones: ExposicionObra[]
  prestamos: PrestamoObra[]
}

/** Obra con algún ítem de préstamo activo, lista para reubicar. */
export interface ObraEnTransito {
  id: number
  name: string
  author: string
  location: ReferenciaUbicacion
}

export interface FiltrosObras {
  busqueda?: string
  tipo?: TipoObra
  corriente?: string
  ubicacionId?: number
  propiedad?: PropiedadObra
}

export interface FiltrosObrasEntrada {
  busqueda?: unknown
  tipo?: unknown
  corriente?: unknown
  ubicacionId?: unknown
  propiedad?: unknown
}

/** Campos mínimos para aplicar búsqueda y filtros sobre una obra. */
export interface ObraFiltrable {
  name: string
  author: string
  type: TipoObra
  artisticMovement: string
  location: { id: number }
  isOwned: boolean
}

export function esTipoObra(valor: unknown): valor is TipoObra {
  return (
    typeof valor === "string" &&
    (TIPOS_OBRA as readonly string[]).includes(valor)
  )
}

export function esPropiedadObra(valor: unknown): valor is PropiedadObra {
  return (
    typeof valor === "string" &&
    (PROPIEDADES_OBRA as readonly string[]).includes(valor)
  )
}

export function esIdObraValido(id: number): boolean {
  return Number.isInteger(id) && id > 0
}

/** Convierte el parámetro de ruta o un número en id positivo; null si inválido. */
export function parsearIdObra(valor: unknown): number | null {
  if (typeof valor === "number") return esIdObraValido(valor) ? valor : null
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) return null
  const id = Number(valor)
  return Number.isSafeInteger(id) ? id : null
}

/** Normaliza texto para búsquedas insensibles a mayúsculas y tildes. */
export function normalizarTextoObra(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim()
}

/** Normaliza filtros crudos descartando valores vacíos o inválidos. */
export function normalizarFiltrosObras(
  entrada: FiltrosObrasEntrada = {},
): FiltrosObras {
  const filtros: FiltrosObras = {}
  if (typeof entrada.busqueda === "string") {
    const busqueda = entrada.busqueda.trim()
    if (busqueda.length > 0) filtros.busqueda = busqueda
  }
  if (esTipoObra(entrada.tipo)) filtros.tipo = entrada.tipo
  if (typeof entrada.corriente === "string") {
    const corriente = entrada.corriente.trim()
    if (corriente.length > 0) filtros.corriente = corriente
  }
  const ubicacionId = parsearIdObra(entrada.ubicacionId)
  if (ubicacionId !== null) filtros.ubicacionId = ubicacionId
  if (esPropiedadObra(entrada.propiedad)) filtros.propiedad = entrada.propiedad
  return filtros
}

/** Filtra obras por nombre/autor y por tipo, corriente, ubicación y propiedad. */
export function filtrarObras<T extends ObraFiltrable>(
  obras: readonly T[],
  filtros: FiltrosObras = {},
): T[] {
  const termino = filtros.busqueda
    ? normalizarTextoObra(filtros.busqueda)
    : ""
  const corriente = filtros.corriente
    ? normalizarTextoObra(filtros.corriente)
    : ""

  return obras.filter((obra) => {
    if (filtros.tipo && obra.type !== filtros.tipo) return false
    if (filtros.propiedad) {
      const propiedad: PropiedadObra = obra.isOwned ? "owned" : "borrowed"
      if (propiedad !== filtros.propiedad) return false
    }
    if (filtros.ubicacionId !== undefined && obra.location.id !== filtros.ubicacionId) {
      return false
    }
    if (corriente && normalizarTextoObra(obra.artisticMovement) !== corriente) {
      return false
    }
    if (!termino) return true
    return (
      normalizarTextoObra(obra.name).includes(termino) ||
      normalizarTextoObra(obra.author).includes(termino)
    )
  })
}

/** Ordena obras por nombre y desempata por id para ser determinista. */
export function compararObras(
  a: Pick<ObraInventario, "id" | "name">,
  b: Pick<ObraInventario, "id" | "name">,
): number {
  const nombre = a.name.localeCompare(b.name, "es")
  if (nombre !== 0) return nombre
  return a.id - b.id
}

export function esAnioObraValido(valor: number): boolean {
  return (
    Number.isInteger(valor) &&
    valor >= ANIO_OBRA_MINIMO &&
    valor <= ANIO_OBRA_MAXIMO
  )
}

export function esValorAseguradoValido(valor: number): boolean {
  return (
    Number.isFinite(valor) &&
    valor >= 0 &&
    valor <= MAX_VALOR_ASEGURADO_OBRA
  )
}

/** Valida una fecha `YYYY-MM-DD` existente en el calendario. */
export function esFechaExhibicionValida(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const fecha = new Date(`${valor}T00:00:00.000Z`)
  if (Number.isNaN(fecha.getTime())) return false
  return fecha.toISOString().slice(0, 10) === valor
}

/** Regla de propiedad: propia sin museo externo; prestada con museo externo. */
export function esPropiedadObraValida(
  isOwned: boolean,
  ownerMuseumId: number | null,
): boolean {
  if (isOwned) return ownerMuseumId === null
  return ownerMuseumId !== null && Number.isInteger(ownerMuseumId) && ownerMuseumId > 0
}
