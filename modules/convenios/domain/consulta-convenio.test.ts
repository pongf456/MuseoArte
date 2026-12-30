import { describe, expect, it } from "vitest"
import {
  esEstadoConvenio,
  hayFiltrosConvenios,
  normalizarFiltrosConvenios,
  normalizarTextoConvenio,
} from "./consulta-convenio"

describe("filtros de consulta de convenios", () => {
  it("normaliza estado, museo, exposición y búsqueda válidos", () => {
    expect(
      normalizarFiltrosConvenios({
        estado: "approved",
        museo: " 5 ",
        exposicion: 3,
        q: "  Luz y materia ",
      }),
    ).toEqual({
      estado: "approved",
      externalMuseumId: 5,
      exhibitionId: 3,
      busqueda: "Luz y materia",
    })
  })

  it("acepta todos los estados de convenio válidos", () => {
    for (const estado of [
      "requested",
      "approved",
      "rejected",
      "formalized",
      "closed",
    ] as const) {
      expect(normalizarFiltrosConvenios({ estado })).toEqual({ estado })
    }
  })

  it("ignora valores inválidos o vacíos sin romper", () => {
    expect(
      normalizarFiltrosConvenios({
        estado: "inventado",
        museo: "abc",
        exposicion: "0",
        q: "   ",
      }),
    ).toEqual({})
    expect(normalizarFiltrosConvenios({})).toEqual({})
    expect(normalizarFiltrosConvenios()).toEqual({})
    expect(
      normalizarFiltrosConvenios({
        estado: ["approved"],
        museo: ["5"],
        exposicion: null,
        q: 12,
      }),
    ).toEqual({})
  })

  it("rechaza ids negativos o no enteros y acepta ids como texto", () => {
    expect(
      normalizarFiltrosConvenios({ museo: "-2", exposicion: "3.5" }),
    ).toEqual({})
    expect(
      normalizarFiltrosConvenios({ museo: "12", exposicion: "4" }),
    ).toEqual({ externalMuseumId: 12, exhibitionId: 4 })
  })

  it("detecta si hay filtros activos", () => {
    expect(hayFiltrosConvenios({})).toBe(false)
    expect(hayFiltrosConvenios(normalizarFiltrosConvenios({ q: "x" }))).toBe(
      true,
    )
    expect(
      hayFiltrosConvenios(normalizarFiltrosConvenios({ estado: "closed" })),
    ).toBe(true)
    expect(
      hayFiltrosConvenios(normalizarFiltrosConvenios({ museo: "5" })),
    ).toBe(true)
    expect(
      hayFiltrosConvenios(normalizarFiltrosConvenios({ exposicion: "3" })),
    ).toBe(true)
  })

  it("valida el estado de convenio", () => {
    expect(esEstadoConvenio("requested")).toBe(true)
    expect(esEstadoConvenio("formalized")).toBe(true)
    expect(esEstadoConvenio("otro")).toBe(false)
    expect(esEstadoConvenio(null)).toBe(false)
  })

  it("normaliza texto sin mayúsculas ni tildes", () => {
    expect(normalizarTextoConvenio("  MUSEO ÑANDÚ ÁÉÍ ")).toBe("museo nandu aei")
  })
})
