// Filtros de consulta de convenios de préstamo para el backoffice.
import {
  ESTADOS_CONVENIO,
  parsearIdConvenio,
  type EstadoConvenio,
} from "./prestamo"

export interface FiltrosConvenios {
  estado?: EstadoConvenio
  externalMuseumId?: number
  exhibitionId?: number
  busqueda?: string
}

/** Entrada cruda de filtros (por ejemplo desde `searchParams`). */
export interface FiltrosConveniosEntrada {
  estado?: unknown
  museo?: unknown
  exposicion?: unknown
  q?: unknown
}

export function esEstadoConvenio(valor: unknown): valor is EstadoConvenio {
  return (
    typeof valor === "string" &&
    (ESTADOS_CONVENIO as readonly string[]).includes(valor)
  )
}

/** Normaliza texto para búsquedas insensibles a mayúsculas y tildes. */
export function normalizarTextoConvenio(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .trim()
}

function parsearIdFiltro(valor: unknown): number | undefined {
  if (typeof valor === "string") {
    return parsearIdConvenio(valor.trim()) ?? undefined
  }
  return parsearIdConvenio(valor) ?? undefined
}

/**
 * Normaliza filtros de convenios: valida el estado, los ids de museo y
 * exposición como enteros positivos y recorta la búsqueda; ignora inválidos.
 */
export function normalizarFiltrosConvenios(
  entrada: FiltrosConveniosEntrada = {},
): FiltrosConvenios {
  const filtros: FiltrosConvenios = {}

  if (esEstadoConvenio(entrada.estado)) filtros.estado = entrada.estado

  const externalMuseumId = parsearIdFiltro(entrada.museo)
  if (externalMuseumId !== undefined) {
    filtros.externalMuseumId = externalMuseumId
  }

  const exhibitionId = parsearIdFiltro(entrada.exposicion)
  if (exhibitionId !== undefined) filtros.exhibitionId = exhibitionId

  if (typeof entrada.q === "string") {
    const busqueda = entrada.q.trim()
    if (busqueda.length > 0) filtros.busqueda = busqueda
  }

  return filtros
}

export function hayFiltrosConvenios(filtros: FiltrosConvenios): boolean {
  return (
    filtros.estado !== undefined ||
    filtros.externalMuseumId !== undefined ||
    filtros.exhibitionId !== undefined ||
    filtros.busqueda !== undefined
  )
}
