import { describe, expect, it } from "vitest"
import {
  MENSAJE_EXPOSICION_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA,
  MENSAJE_FECHA_PRESTAMO_INVALIDA,
  MENSAJE_MUSEO_PRESTAMO_REQUERIDO,
  MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
  MENSAJE_PRESTAMO_OBRAS_INVALIDAS,
  MENSAJE_PRESTAMO_SIN_OBRAS,
  MENSAJE_RANGO_FECHAS_PRESTAMO,
} from "../domain/prestamo"
import {
  erroresValidacionSolicitudPrestamo,
  esquemaSolicitudPrestamo,
} from "./esquema-solicitud-prestamo"

const valida = {
  externalMuseumId: 5,
  exhibitionId: 3,
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  artworkIds: [10, 11],
}

describe("esquema de solicitud de préstamo", () => {
  it("acepta una solicitud válida", () => {
    const resultado = esquemaSolicitudPrestamo.safeParse(valida)
    expect(resultado.success).toBe(true)
  })

  it("marca museo, exposición y fechas obligatorios", () => {
    const resultado = esquemaSolicitudPrestamo.safeParse({
      startDate: "",
      endDate: "",
      artworkIds: [],
    })
    expect(resultado.success).toBe(false)
    if (resultado.success) return
    const errores = erroresValidacionSolicitudPrestamo(resultado.error)
    expect(errores.externalMuseumId).toBe(MENSAJE_MUSEO_PRESTAMO_REQUERIDO)
    expect(errores.exhibitionId).toBe(MENSAJE_EXPOSICION_PRESTAMO_REQUERIDA)
    expect(errores.startDate).toBe(MENSAJE_FECHA_INICIO_PRESTAMO_REQUERIDA)
    expect(errores.endDate).toBe(MENSAJE_FECHA_FIN_PRESTAMO_REQUERIDA)
    expect(errores.artworkIds).toBe(MENSAJE_PRESTAMO_SIN_OBRAS)
  })

  it("rechaza fechas inválidas y fin anterior o igual al inicio", () => {
    const invalida = esquemaSolicitudPrestamo.safeParse({
      ...valida,
      startDate: "2026-02-30",
    })
    expect(invalida.success).toBe(false)
    if (!invalida.success) {
      expect(
        erroresValidacionSolicitudPrestamo(invalida.error).startDate,
      ).toBe(MENSAJE_FECHA_PRESTAMO_INVALIDA)
    }

    const rango = esquemaSolicitudPrestamo.safeParse({
      ...valida,
      startDate: "2026-06-30",
      endDate: "2026-06-30",
    })
    expect(rango.success).toBe(false)
    if (!rango.success) {
      expect(erroresValidacionSolicitudPrestamo(rango.error).endDate).toBe(
        MENSAJE_RANGO_FECHAS_PRESTAMO,
      )
    }
  })

  it("rechaza obras duplicadas o con ids inválidos", () => {
    const duplicada = esquemaSolicitudPrestamo.safeParse({
      ...valida,
      artworkIds: [10, 10],
    })
    expect(duplicada.success).toBe(false)
    if (!duplicada.success) {
      expect(erroresValidacionSolicitudPrestamo(duplicada.error).artworkIds).toBe(
        MENSAJE_PRESTAMO_OBRAS_DUPLICADAS,
      )
    }

    const invalida = esquemaSolicitudPrestamo.safeParse({
      ...valida,
      artworkIds: [10, 0],
    })
    expect(invalida.success).toBe(false)
    if (!invalida.success) {
      expect(erroresValidacionSolicitudPrestamo(invalida.error).artworkIds).toBe(
        MENSAJE_PRESTAMO_OBRAS_INVALIDAS,
      )
    }
  })
})
