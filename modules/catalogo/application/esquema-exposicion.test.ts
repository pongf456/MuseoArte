import { describe, expect, it } from "vitest"
import {
  MENSAJE_FECHA_EXPOSICION_INVALIDA,
  MENSAJE_FECHA_FIN_REQUERIDA,
  MENSAJE_FECHA_INICIO_REQUERIDA,
  MENSAJE_FECHAS_PERMANENTE,
  MENSAJE_PRECIO_EXPOSICION_INVALIDO,
  MENSAJE_RANGO_FECHAS_EXPOSICION,
  MENSAJE_TIPO_EXPOSICION_INVALIDO,
  MENSAJE_TITULO_EXPOSICION_LARGO,
  MENSAJE_TITULO_EXPOSICION_REQUERIDO,
} from "../domain/exposicion"
import {
  aDatosExposicion,
  erroresValidacionExposicion,
  esquemaExposicion,
} from "./esquema-exposicion"

const permanente = {
  title: "Colección permanente",
  type: "permanent" as const,
  startDate: "",
  endDate: "",
  ticketPrice: 0,
}

const temporal = {
  title: "Luz y materia",
  type: "temporary" as const,
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

function mensajesDe(datos: unknown): string[] {
  const parseo = esquemaExposicion.safeParse(datos)
  return parseo.success ? [] : parseo.error.issues.map((issue) => issue.message)
}

describe("esquema de exposición", () => {
  it("acepta una permanente sin fechas y con precio no negativo", () => {
    const parseo = esquemaExposicion.safeParse(permanente)

    expect(parseo.success).toBe(true)
    if (!parseo.success) return
    expect(aDatosExposicion(parseo.data)).toEqual({
      title: "Colección permanente",
      type: "permanent",
      startDate: null,
      endDate: null,
      ticketPrice: 0,
    })
  })

  it("acepta una temporal con fechas válidas y recorta el título", () => {
    const parseo = esquemaExposicion.safeParse({
      ...temporal,
      title: "  Luz y materia  ",
    })

    expect(parseo.success).toBe(true)
    if (!parseo.success) return
    expect(aDatosExposicion(parseo.data)).toEqual(temporal)
  })

  it("rechaza una permanente con fechas", () => {
    expect(
      mensajesDe({ ...permanente, startDate: "2026-01-01" }),
    ).toContain(MENSAJE_FECHAS_PERMANENTE)
    expect(
      mensajesDe({ ...permanente, endDate: "2026-12-31" }),
    ).toContain(MENSAJE_FECHAS_PERMANENTE)
  })

  it("rechaza una temporal sin fecha de inicio o de fin", () => {
    expect(mensajesDe({ ...temporal, startDate: "" })).toContain(
      MENSAJE_FECHA_INICIO_REQUERIDA,
    )
    expect(mensajesDe({ ...temporal, endDate: null })).toContain(
      MENSAJE_FECHA_FIN_REQUERIDA,
    )
  })

  it("rechaza una temporal con fin igual o anterior al inicio", () => {
    expect(
      mensajesDe({ ...temporal, endDate: temporal.startDate }),
    ).toContain(MENSAJE_RANGO_FECHAS_EXPOSICION)
    expect(
      mensajesDe({ ...temporal, endDate: "2026-03-14" }),
    ).toContain(MENSAJE_RANGO_FECHAS_EXPOSICION)
  })

  it("rechaza fechas con formato inválido o inexistentes", () => {
    expect(
      mensajesDe({ ...temporal, startDate: "2026-02-30" }),
    ).toContain(MENSAJE_FECHA_EXPOSICION_INVALIDA)
    expect(
      mensajesDe({ ...temporal, startDate: "15/03/2026" }),
    ).toContain(MENSAJE_FECHA_EXPOSICION_INVALIDA)
  })

  it("rechaza precio negativo o no numérico", () => {
    expect(mensajesDe({ ...permanente, ticketPrice: -1 })).toContain(
      MENSAJE_PRECIO_EXPOSICION_INVALIDO,
    )
    expect(mensajesDe({ ...permanente, ticketPrice: Number.NaN })).toContain(
      MENSAJE_PRECIO_EXPOSICION_INVALIDO,
    )
  })

  it("exige título no vacío y de máximo 200 caracteres", () => {
    expect(mensajesDe({ ...permanente, title: "   " })).toContain(
      MENSAJE_TITULO_EXPOSICION_REQUERIDO,
    )
    expect(
      mensajesDe({ ...permanente, title: "a".repeat(201) }),
    ).toContain(MENSAJE_TITULO_EXPOSICION_LARGO)
    expect(
      esquemaExposicion.safeParse({ ...permanente, title: "a".repeat(200) })
        .success,
    ).toBe(true)
  })

  it("rechaza un tipo desconocido y agrupa errores por campo", () => {
    const parseo = esquemaExposicion.safeParse({
      ...permanente,
      type: "itinerant",
      title: "",
      ticketPrice: -5,
    })

    expect(parseo.success).toBe(false)
    if (parseo.success) return
    expect(mensajesDe({ ...permanente, type: "itinerant" })).toContain(
      MENSAJE_TIPO_EXPOSICION_INVALIDO,
    )
    const errores = erroresValidacionExposicion(parseo.error)
    expect(errores.title).toBe(MENSAJE_TITULO_EXPOSICION_REQUERIDO)
    expect(errores.type).toBe(MENSAJE_TIPO_EXPOSICION_INVALIDO)
    expect(errores.ticketPrice).toBe(MENSAJE_PRECIO_EXPOSICION_INVALIDO)
  })

  it("mapea los errores de fechas por campo", () => {
    const parseo = esquemaExposicion.safeParse({
      ...temporal,
      startDate: "",
      endDate: "",
    })

    expect(parseo.success).toBe(false)
    if (parseo.success) return
    const errores = erroresValidacionExposicion(parseo.error)
    expect(errores.startDate).toBe(MENSAJE_FECHA_INICIO_REQUERIDA)
    expect(errores.endDate).toBe(MENSAJE_FECHA_FIN_REQUERIDA)
  })
})
