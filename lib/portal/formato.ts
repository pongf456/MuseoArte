// Formateo de fechas y precios del portal sin depender del reloj ni de la zona horaria.
const FORMATO_FECHA = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
})

const FORMATO_PRECIO = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
})

/** Convierte una fecha `YYYY-MM-DD` a un Date UTC para evitar desplazamientos de zona. */
export function fechaISOaDate(fechaISO: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaISO)) return null
  const fecha = new Date(`${fechaISO}T00:00:00.000Z`)
  if (Number.isNaN(fecha.getTime())) return null
  if (fecha.toISOString().slice(0, 10) !== fechaISO) return null
  return fecha
}

export function formatearFecha(fechaISO: string): string {
  const fecha = fechaISOaDate(fechaISO)
  if (!fecha) return fechaISO
  return FORMATO_FECHA.format(fecha)
}

/**
 * Formato legible de las fechas de una exposición.
 * Las exposiciones permanentes no tienen fechas y devuelven null.
 */
export function formatearRangoFechas(exposicion: {
  type: "permanent" | "temporary"
  startDate: string | null
  endDate: string | null
}): string | null {
  if (
    exposicion.type === "permanent" ||
    !exposicion.startDate ||
    !exposicion.endDate
  ) {
    return null
  }
  return `${formatearFecha(exposicion.startDate)} – ${formatearFecha(exposicion.endDate)}`
}

export function formatearPrecioBase(precio: number): string {
  if (!Number.isFinite(precio) || precio <= 0) return "Gratuita"
  return FORMATO_PRECIO.format(precio)
}

const FORMATO_PRECIO_EXACTO = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** Precio con hasta 2 decimales para resúmenes de compra. */
export function formatearPrecio(precio: number): string {
  if (!Number.isFinite(precio)) return "$ 0"
  return FORMATO_PRECIO_EXACTO.format(precio)
}

const FORMATO_FECHA_HORA = new Intl.DateTimeFormat("es-CO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Bogota",
})

/** Instante ISO 8601 (fecha de compra) en hora de la ciudad del museo. */
export function formatearFechaHora(iso: string): string {
  if (typeof iso !== "string" || iso.trim().length === 0) return iso
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  return FORMATO_FECHA_HORA.format(fecha)
}
