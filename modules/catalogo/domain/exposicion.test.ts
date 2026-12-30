import { describe, expect, it } from "vitest"
import {
  esExposicionDestacada,
  esExposicionValida,
  esFechaISOValida,
  esIdExposicionValido,
  esObraValida,
  esTipoExposicion,
  esTipoObra,
  normalizarFiltrosExposiciones,
  parsearIdExposicion,
  parsearIdExposicionNumero,
  validarExposicion,
  type Exposicion,
  type Obra,
} from "./exposicion"

const temporal: Exposicion = {
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

const permanente: Exposicion = {
  id: 2,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
}

describe("reglas de dominio de exposición", () => {
  it("acepta una temporal con fechas válidas y precio no negativo", () => {
    expect(esExposicionValida(temporal)).toBe(true)
    expect(() => validarExposicion(temporal)).not.toThrow()
  })

  it("acepta una permanente solo sin fechas y con precio cero", () => {
    expect(esExposicionValida(permanente)).toBe(true)
  })

  it("rechaza tipos desconocidos", () => {
    expect(esTipoExposicion("permanent")).toBe(true)
    expect(esTipoExposicion("temporary")).toBe(true)
    expect(esTipoExposicion("itinerant")).toBe(false)
    expect(
      esExposicionValida({ ...temporal, type: "itinerant" as never }),
    ).toBe(false)
  })

  it("rechaza una permanente con fecha de inicio o fin", () => {
    expect(
      esExposicionValida({ ...permanente, startDate: "2026-01-01" }),
    ).toBe(false)
    expect(esExposicionValida({ ...permanente, endDate: "2026-12-31" })).toBe(
      false,
    )
  })

  it("rechaza una temporal sin fecha de inicio o de fin", () => {
    expect(esExposicionValida({ ...temporal, startDate: null })).toBe(false)
    expect(esExposicionValida({ ...temporal, endDate: null })).toBe(false)
  })

  it("rechaza una temporal con fin igual o anterior al inicio", () => {
    expect(
      esExposicionValida({ ...temporal, endDate: temporal.startDate }),
    ).toBe(false)
    expect(
      esExposicionValida({ ...temporal, endDate: "2026-03-14" }),
    ).toBe(false)
  })

  it("rechaza fechas con formato inválido o inexistentes", () => {
    expect(esFechaISOValida("2026-02-28")).toBe(true)
    expect(esFechaISOValida("2026-02-30")).toBe(false)
    expect(esFechaISOValida("15/03/2026")).toBe(false)
    expect(
      esExposicionValida({ ...temporal, startDate: "2026-02-30" }),
    ).toBe(false)
  })

  it("rechaza precio base negativo o no finito", () => {
    expect(esExposicionValida({ ...temporal, ticketPrice: -1 })).toBe(false)
    expect(
      esExposicionValida({ ...temporal, ticketPrice: Number.NaN }),
    ).toBe(false)
    expect(esExposicionValida({ ...temporal, ticketPrice: 0 })).toBe(true)
  })
})

describe("normalización de filtros del catálogo", () => {
  it("recorta la búsqueda y descarta términos vacíos", () => {
    expect(normalizarFiltrosExposiciones({ busqueda: "  luz  " })).toEqual({
      busqueda: "luz",
    })
    expect(normalizarFiltrosExposiciones({ busqueda: "   " })).toEqual({})
  })

  it("ignora tipos desconocidos o valores no textuales", () => {
    expect(
      normalizarFiltrosExposiciones({ tipo: "itinerant", busqueda: "luz" }),
    ).toEqual({ busqueda: "luz" })
    expect(
      normalizarFiltrosExposiciones({
        tipo: ["permanent", "temporary"],
        busqueda: 123,
      }),
    ).toEqual({})
  })

  it("conserva tipo y búsqueda válidos combinados", () => {
    expect(
      normalizarFiltrosExposiciones({
        tipo: "temporary",
        busqueda: "  Luz ",
      }),
    ).toEqual({ tipo: "temporary", busqueda: "Luz" })
  })
})

describe("identificadores y obras del detalle", () => {
  const obra: Obra = {
    id: 10,
    name: "Amanecer en la cordillera",
    author: "Rosa Vargas",
    type: "painting",
    creationYear: 1987,
    artisticMovement: "Paisajismo",
  }

  it("reconoce tipos de obra válidos", () => {
    expect(esTipoObra("painting")).toBe(true)
    expect(esTipoObra("sculpture")).toBe(true)
    expect(esTipoObra("photography")).toBe(true)
    expect(esTipoObra("installation")).toBe(false)
  })

  it("valida los datos artísticos de una obra", () => {
    expect(esObraValida(obra)).toBe(true)
    expect(esObraValida({ ...obra, type: "installation" as never })).toBe(
      false,
    )
    expect(esObraValida({ ...obra, id: 0 })).toBe(false)
    expect(esObraValida({ ...obra, name: " " })).toBe(false)
    expect(esObraValida({ ...obra, author: "" })).toBe(false)
    expect(esObraValida({ ...obra, artisticMovement: "" })).toBe(false)
    expect(esObraValida({ ...obra, creationYear: 0 })).toBe(false)
    expect(esObraValida({ ...obra, creationYear: 1.5 })).toBe(false)
  })

  it("valida ids positivos y parsea el parámetro de ruta", () => {
    expect(esIdExposicionValido(1)).toBe(true)
    expect(esIdExposicionValido(0)).toBe(false)
    expect(esIdExposicionValido(-1)).toBe(false)
    expect(esIdExposicionValido(1.2)).toBe(false)

    expect(parsearIdExposicion("12")).toBe(12)
    expect(parsearIdExposicion("0")).toBeNull()
    expect(parsearIdExposicion("01")).toBeNull()
    expect(parsearIdExposicion("abc")).toBeNull()
    expect(parsearIdExposicion("1.5")).toBeNull()
    expect(parsearIdExposicion("-2")).toBeNull()
    expect(parsearIdExposicion(12)).toBeNull()
    expect(parsearIdExposicion("999999999999999999999")).toBeNull()
  })

  it("parsea ids numéricos de comandos administrativos", () => {
    expect(parsearIdExposicionNumero(12)).toBe(12)
    expect(parsearIdExposicionNumero("12")).toBeNull()
    expect(parsearIdExposicionNumero(0)).toBeNull()
    expect(parsearIdExposicionNumero(-2)).toBeNull()
    expect(parsearIdExposicionNumero(1.5)).toBeNull()
    expect(parsearIdExposicionNumero(null)).toBeNull()
  })
})

describe("criterio de exposición destacada", () => {
  const hoy = "2026-06-30"

  it("destaca temporales vigentes (fin hoy o futuro)", () => {
    expect(esExposicionDestacada(temporal, hoy)).toBe(true)
    expect(
      esExposicionDestacada({ ...temporal, endDate: "2026-07-01" }, hoy),
    ).toBe(true)
  })

  it("no destaca temporales vencidas", () => {
    expect(
      esExposicionDestacada({ ...temporal, endDate: "2026-06-29" }, hoy),
    ).toBe(false)
  })

  it("no destaca permanentes ni temporales sin fecha de fin", () => {
    expect(esExposicionDestacada(permanente, hoy)).toBe(false)
    expect(esExposicionDestacada({ ...temporal, endDate: null }, hoy)).toBe(
      false,
    )
  })

  it("no destaca si hoy no es una fecha válida", () => {
    expect(esExposicionDestacada(temporal, "2026-13-01")).toBe(false)
  })
})
