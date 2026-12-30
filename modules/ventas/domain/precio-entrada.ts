// Tipo de entrada y cálculo de precios de la tabla `ticket_types`.
export interface TipoEntrada {
  id: number
  tag: string
  /** Porcentaje de descuento entre 0 y 100. */
  discountPercentage: number
}

export interface PrecioEntrada {
  unitario: number
  descuentoPorcentaje: number
  /** Monto descontado por boleto (unitario - final). */
  descuento: number
  final: number
}

export function redondearImporte(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100
}

export function esTipoEntradaValido(tipo: TipoEntrada): boolean {
  if (!Number.isSafeInteger(tipo.id) || tipo.id <= 0) return false
  if (typeof tipo.tag !== "string" || tipo.tag.trim().length === 0) return false
  if (tipo.tag.trim().length > 50) return false
  return (
    Number.isFinite(tipo.discountPercentage) &&
    tipo.discountPercentage >= 0 &&
    tipo.discountPercentage <= 100
  )
}

/** Lanza un error si el tipo de entrada incumple las reglas de `ticket_types`. */
export function validarTipoEntrada(tipo: TipoEntrada): void {
  if (!esTipoEntradaValido(tipo)) {
    throw new Error(
      "Tipo de entrada inválido: requiere id positivo, etiqueta y descuento entre 0 y 100",
    )
  }
}

/**
 * Calcula el precio final de un boleto aplicando el descuento del tipo de entrada.
 * Redondea a 2 decimales y garantiza `0 <= final <= unitario`.
 */
export function calcularPrecioEntrada(
  unitario: number,
  descuentoPorcentaje: number,
): PrecioEntrada {
  if (!Number.isFinite(unitario) || unitario < 0) {
    throw new Error("El precio unitario debe ser un número finito mayor o igual a 0")
  }
  if (
    !Number.isFinite(descuentoPorcentaje) ||
    descuentoPorcentaje < 0 ||
    descuentoPorcentaje > 100
  ) {
    throw new Error("El descuento debe estar entre 0 y 100")
  }

  const base = redondearImporte(unitario)
  const final = redondearImporte(base * (1 - descuentoPorcentaje / 100))
  if (final < 0 || final > base) {
    throw new Error("Precio final fuera de rango: debe cumplir 0 <= final <= unitario")
  }

  return {
    unitario: base,
    descuentoPorcentaje,
    descuento: redondearImporte(base - final),
    final,
  }
}
