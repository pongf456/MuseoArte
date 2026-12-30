// Obras del inventario (`artworks`) y sus relaciones de exhibición y préstamo.
export const TIPOS_OBRA = ["painting", "sculpture", "photography"] as const

export type TipoObra = (typeof TIPOS_OBRA)[number]

export const ETIQUETAS_TIPO_OBRA: Record<TipoObra, string> = {
  painting: "Pintura",
  sculpture: "Escultura",
  photography: "Fotografía",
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

export const ESTADOS_CONVENIO = [
  "requested",
  "approved",
  "rejected",
  "formalized",
  "closed",
] as const

export type EstadoConvenio = (typeof ESTADOS_CONVENIO)[number]

export const ETIQUETAS_ESTADO_CONVENIO: Record<EstadoConvenio, string> = {
  requested: "Solicitado",
  approved: "Aprobado",
  rejected: "Rechazado",
  formalized: "Formalizado",
  closed: "Cerrado",
}

export const ESTADOS_ITEM_PRESTAMO = [
  "requested",
  "in_transit",
  "received",
  "verified",
  "returned",
  "rejected",
] as const

export type EstadoItemPrestamo = (typeof ESTADOS_ITEM_PRESTAMO)[number]

export const ETIQUETAS_ESTADO_ITEM_PRESTAMO: Record<
  EstadoItemPrestamo,
  string
> = {
  requested: "Solicitado",
  in_transit: "En tránsito",
  received: "Recibido",
  verified: "Verificado",
  returned: "Devuelto",
  rejected: "Rechazado",
}

export const MENSAJE_OBRA_NO_ENCONTRADA = "La obra ya no está disponible."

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
