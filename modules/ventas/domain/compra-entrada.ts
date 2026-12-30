// Entidades y reglas de negocio para la compra de entradas sin tour guiado.
export const CANTIDAD_MAXIMA_ENTRADAS = 10
export const LONGITUD_MAXIMA_NOMBRE = 100

export type TipoExposicionVenta = "permanent" | "temporary"

/** DTO propio de ventas con los datos necesarios para vender una exposición. */
export interface ExposicionVenta {
  id: number
  title: string
  type: TipoExposicionVenta
  /** Fecha `YYYY-MM-DD` o null en exposiciones permanentes. */
  startDate: string | null
  /** Fecha `YYYY-MM-DD` o null en exposiciones permanentes. */
  endDate: string | null
  ticketPrice: number
}

export interface VisitanteEntrada {
  names: string
  surnames: string
}

export interface Boleto {
  id: number
  exhibitionId: number
  ticketTypeId: number
  tourId: number | null
  names: string
  surnames: string
  unitPrice: number
  finalPrice: number
  purchasedAt: Date
  visitDate: string
}

export type NuevoBoleto = Omit<Boleto, "id">

const PATRON_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/

export function esFechaISOValida(fecha: string): boolean {
  if (!PATRON_FECHA_ISO.test(fecha)) return false
  const fechaUtc = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(fechaUtc.getTime())) return false
  return fechaUtc.toISOString().slice(0, 10) === fecha
}

export function esIdPositivo(valor: number): boolean {
  return Number.isSafeInteger(valor) && valor > 0
}

export function esCantidadEntradasValida(cantidad: number): boolean {
  return (
    Number.isInteger(cantidad) &&
    cantidad >= 1 &&
    cantidad <= CANTIDAD_MAXIMA_ENTRADAS
  )
}

/**
 * Regla de vendibilidad: temporal dentro de su rango inclusivo; permanente siempre vigente.
 * No se restringe la fecha futura ni existe cupo de exposición.
 */
export function esExposicionVendible(
  exposicion: ExposicionVenta,
  visitDate: string,
): boolean {
  if (!esFechaISOValida(visitDate)) return false
  if (exposicion.type === "permanent") return true
  if (exposicion.type !== "temporary") return false
  if (
    exposicion.startDate === null ||
    exposicion.endDate === null ||
    !esFechaISOValida(exposicion.startDate) ||
    !esFechaISOValida(exposicion.endDate)
  ) {
    return false
  }
  return exposicion.startDate <= visitDate && visitDate <= exposicion.endDate
}

export function validarExposicionVenta(exposicion: ExposicionVenta): void {
  if (!esIdPositivo(exposicion.id)) {
    throw new Error("Id de exposición inválido")
  }
  if (exposicion.type !== "permanent" && exposicion.type !== "temporary") {
    throw new Error("Tipo de exposición inválido")
  }
  if (!Number.isFinite(exposicion.ticketPrice) || exposicion.ticketPrice < 0) {
    throw new Error("Precio base de la exposición inválido")
  }
  if (exposicion.type === "temporary") {
    if (
      exposicion.startDate === null ||
      exposicion.endDate === null ||
      !esFechaISOValida(exposicion.startDate) ||
      !esFechaISOValida(exposicion.endDate) ||
      exposicion.endDate <= exposicion.startDate
    ) {
      throw new Error("Fechas de exposición temporal inválidas")
    }
  }
}

export function validarVisitante(visitante: VisitanteEntrada): boolean {
  if (
    typeof visitante?.names !== "string" ||
    typeof visitante?.surnames !== "string"
  ) {
    return false
  }
  const names = visitante.names.trim()
  const surnames = visitante.surnames.trim()
  return (
    names.length > 0 &&
    surnames.length > 0 &&
    names.length <= LONGITUD_MAXIMA_NOMBRE &&
    surnames.length <= LONGITUD_MAXIMA_NOMBRE
  )
}

export function normalizarVisitante(visitante: VisitanteEntrada): VisitanteEntrada {
  return {
    names: visitante.names.trim(),
    surnames: visitante.surnames.trim(),
  }
}
