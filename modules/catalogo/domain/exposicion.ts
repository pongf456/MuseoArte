// Entidad de exposición y reglas invariantes de la tabla `exhibitions`.
export const TIPOS_EXPOSICION = ["permanent", "temporary"] as const

export type TipoExposicion = (typeof TIPOS_EXPOSICION)[number]

export interface Exposicion {
  id: number
  title: string
  type: TipoExposicion
  /** Fecha `YYYY-MM-DD` o null en exposiciones permanentes. */
  startDate: string | null
  /** Fecha `YYYY-MM-DD` o null en exposiciones permanentes. */
  endDate: string | null
  ticketPrice: number
}

/** DTO de frontera con los datos públicos de una exposición. */
export type ExposicionCatalogo = Exposicion

// Obras asociadas a una exposición: solo datos artísticos, sin ubicación.
export const TIPOS_OBRA = ["painting", "sculpture", "photography"] as const

export type TipoObra = (typeof TIPOS_OBRA)[number]

export interface Obra {
  id: number
  name: string
  author: string
  type: TipoObra
  creationYear: number
  artisticMovement: string
}

/** DTO de detalle: exposición con sus obras asociadas. */
export interface ExposicionDetalle extends Exposicion {
  obras: Obra[]
}

/** Criterios normalizados de consulta del catálogo. */
export interface FiltrosExposiciones {
  tipo?: TipoExposicion
  busqueda?: string
}

/** Entrada cruda de filtros (por ejemplo desde `searchParams`). */
export interface FiltrosExposicionesEntrada {
  tipo?: unknown
  busqueda?: unknown
}

export function esTipoExposicion(valor: unknown): valor is TipoExposicion {
  return (
    typeof valor === "string" &&
    (TIPOS_EXPOSICION as readonly string[]).includes(valor)
  )
}

export function esTipoObra(valor: unknown): valor is TipoObra {
  return (
    typeof valor === "string" &&
    (TIPOS_OBRA as readonly string[]).includes(valor)
  )
}

export function esIdExposicionValido(id: number): boolean {
  return Number.isInteger(id) && id > 0
}

/** Convierte el parámetro de ruta en un id positivo; null si es inválido. */
export function parsearIdExposicion(valor: unknown): number | null {
  if (typeof valor !== "string" || !/^[1-9]\d*$/.test(valor)) return null
  const id = Number(valor)
  return Number.isSafeInteger(id) ? id : null
}

/** Valida los datos artísticos de una obra según la tabla `artworks`. */
export function esObraValida(obra: Obra): boolean {
  if (!esIdExposicionValido(obra.id)) return false
  if (!esTipoObra(obra.type)) return false
  if (obra.name.trim().length === 0) return false
  if (obra.author.trim().length === 0) return false
  if (obra.artisticMovement.trim().length === 0) return false
  return (
    Number.isInteger(obra.creationYear) &&
    obra.creationYear >= 1 &&
    obra.creationYear <= 9999
  )
}

export function aObraExposicion(obra: Obra): Obra {
  return {
    id: obra.id,
    name: obra.name,
    author: obra.author,
    type: obra.type,
    creationYear: obra.creationYear,
    artisticMovement: obra.artisticMovement,
  }
}

export function esFechaISOValida(fecha: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return false
  const fechaUtc = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(fechaUtc.getTime())) return false
  return fechaUtc.toISOString().slice(0, 10) === fecha
}

/** Lanza un error si la exposición incumple las reglas de `exhibitions`. */
export function validarExposicion(exposicion: Exposicion): void {
  if (!esTipoExposicion(exposicion.type)) {
    throw new Error(
      "Tipo de exposición inválido: se espera permanent o temporary",
    )
  }

  if (
    !Number.isFinite(exposicion.ticketPrice) ||
    exposicion.ticketPrice < 0
  ) {
    throw new Error("El precio base de la exposición debe ser mayor o igual a 0")
  }

  if (exposicion.type === "permanent") {
    if (exposicion.startDate !== null || exposicion.endDate !== null) {
      throw new Error("Una exposición permanente no debe tener fechas")
    }
    return
  }

  if (exposicion.startDate === null || exposicion.endDate === null) {
    throw new Error("Una exposición temporal requiere fecha de inicio y de fin")
  }

  if (
    !esFechaISOValida(exposicion.startDate) ||
    !esFechaISOValida(exposicion.endDate)
  ) {
    throw new Error("Las fechas de la exposición deben tener formato YYYY-MM-DD")
  }

  if (exposicion.endDate <= exposicion.startDate) {
    throw new Error("La fecha de fin debe ser posterior a la fecha de inicio")
  }
}

export function esExposicionValida(exposicion: Exposicion): boolean {
  try {
    validarExposicion(exposicion)
    return true
  } catch {
    return false
  }
}

/**
 * Regla de destacada: exposición temporal vigente o próxima.
 * Se compara como fecha calendario `YYYY-MM-DD`; `hoy` se inyecta para ser determinista.
 */
export function esExposicionDestacada(
  exposicion: Exposicion,
  hoy: string,
): boolean {
  if (!esFechaISOValida(hoy)) return false
  if (exposicion.type !== "temporary" || exposicion.endDate === null) {
    return false
  }
  if (!esFechaISOValida(exposicion.endDate)) return false
  return exposicion.endDate >= hoy
}

/** Ordena por fecha de inicio ascendente; desempata por id para ser determinista. */
export function compararExposicionesPorInicio(
  a: Exposicion,
  b: Exposicion,
): number {
  if (a.startDate !== b.startDate) {
    if (a.startDate === null) return 1
    if (b.startDate === null) return -1
    return a.startDate < b.startDate ? -1 : 1
  }
  return a.id - b.id
}

/**
 * Normaliza filtros del catálogo: ignora tipos desconocidos, recorta la
 * búsqueda y descarta términos vacíos.
 */
export function normalizarFiltrosExposiciones(
  entrada: FiltrosExposicionesEntrada = {},
): FiltrosExposiciones {
  const filtros: FiltrosExposiciones = {}
  if (esTipoExposicion(entrada.tipo)) {
    filtros.tipo = entrada.tipo
  }
  if (typeof entrada.busqueda === "string") {
    const busqueda = entrada.busqueda.trim()
    if (busqueda.length > 0) {
      filtros.busqueda = busqueda
    }
  }
  return filtros
}

export function aExposicionCatalogo(exposicion: Exposicion): ExposicionCatalogo {
  return {
    id: exposicion.id,
    title: exposicion.title,
    type: exposicion.type,
    startDate: exposicion.startDate,
    endDate: exposicion.endDate,
    ticketPrice: exposicion.ticketPrice,
  }
}
