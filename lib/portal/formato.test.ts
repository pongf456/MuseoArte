import { describe, expect, it } from "vitest"
import {
  fechaISOaDate,
  formatearFecha,
  formatearFechaHora,
  formatearPrecioBase,
  formatearRangoFechas,
} from "./formato"

describe("formato de fechas del portal", () => {
  it("formatea fechas calendario sin desplazarlas por zona horaria", () => {
    expect(formatearFecha("2026-01-01")).toBe("1 de enero de 2026")
    expect(formatearFecha("2026-12-31")).toBe("31 de diciembre de 2026")
    expect(fechaISOaDate("2026-02-30")).toBeNull()
  })

  it("conserva el texto original si la fecha es inválida", () => {
    expect(formatearFecha("sin-fecha")).toBe("sin-fecha")
  })

  it("formatea el rango de una exposición temporal", () => {
    expect(
      formatearRangoFechas({
        type: "temporary",
        startDate: "2026-03-15",
        endDate: "2026-06-30",
      }),
    ).toBe("15 de marzo de 2026 – 30 de junio de 2026")
  })

  it("no muestra fechas para exposiciones permanentes", () => {
    expect(
      formatearRangoFechas({
        type: "permanent",
        startDate: null,
        endDate: null,
      }),
    ).toBeNull()
  })

  it("formatea precios base en pesos colombianos y marca precio cero", () => {
    expect(formatearPrecioBase(25000)).toMatch(/\$\s?25\.000/)
    expect(formatearPrecioBase(0)).toBe("Gratuita")
  })

  it("formatea instantes de compra en formato legible y conserva textos inválidos", () => {
    expect(formatearFechaHora("2026-04-01T15:30:00.000Z")).toMatch(
      /1 de abril de 2026/,
    )
    expect(formatearFechaHora("no-es-fecha")).toBe("no-es-fecha")
    expect(formatearFechaHora("")).toBe("")
  })
})
