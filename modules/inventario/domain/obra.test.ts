import { describe, expect, it } from "vitest"
import {
  compararObras,
  esAnioObraValido,
  esFechaExhibicionValida,
  esIdObraValido,
  esPropiedadObra,
  esPropiedadObraValida,
  esTipoObra,
  esValorAseguradoValido,
  filtrarObras,
  normalizarFiltrosObras,
  normalizarTextoObra,
  parsearIdObra,
  type ObraFiltrable,
} from "./obra"

const obras: ObraFiltrable[] = [
  {
    name: "Amanecer sobre la ciénaga",
    author: "Camila Rendón",
    type: "painting",
    artisticMovement: "Impresionismo",
    location: { id: 1 },
    isOwned: true,
  },
  {
    name: "Callejón sin sombra",
    author: "Lucía Ferrer",
    type: "photography",
    artisticMovement: "Realismo",
    location: { id: 2 },
    isOwned: false,
  },
  {
    name: "Vigía de piedra",
    author: "Tomás Iriarte",
    type: "sculpture",
    artisticMovement: "Arte contemporáneo",
    location: { id: 3 },
    isOwned: true,
  },
]

describe("dominio de obras del inventario", () => {
  it("normaliza texto ignorando mayúsculas y tildes", () => {
    expect(normalizarTextoObra("  Lucía FÉRRER ")).toBe("lucia ferrer")
  })

  it("busca por nombre o autor sin distinguir tildes ni mayúsculas", () => {
    expect(filtrarObras(obras, { busqueda: "lucia" }).map((o) => o.name)).toEqual([
      "Callejón sin sombra",
    ])
    expect(filtrarObras(obras, { busqueda: "CIENAGA" }).map((o) => o.name)).toEqual([
      "Amanecer sobre la ciénaga",
    ])
  })

  it("combina filtros de tipo, corriente, ubicación y propiedad", () => {
    expect(
      filtrarObras(obras, {
        tipo: "painting",
        corriente: "impresionismo",
        ubicacionId: 1,
        propiedad: "owned",
      }).map((o) => o.name),
    ).toEqual(["Amanecer sobre la ciénaga"])

    expect(
      filtrarObras(obras, { tipo: "painting", propiedad: "borrowed" }),
    ).toEqual([])
  })

  it("normaliza filtros crudos y descarta valores inválidos", () => {
    expect(
      normalizarFiltrosObras({
        busqueda: "  retrato ",
        tipo: "painting",
        corriente: " Barroco ",
        ubicacionId: "4",
        propiedad: "borrowed",
      }),
    ).toEqual({
      busqueda: "retrato",
      tipo: "painting",
      corriente: "Barroco",
      ubicacionId: 4,
      propiedad: "borrowed",
    })

    expect(
      normalizarFiltrosObras({
        busqueda: "  ",
        tipo: "installation",
        corriente: "",
        ubicacionId: "abc",
        propiedad: "other",
      }),
    ).toEqual({})
  })

  it("valida tipos, propiedad e identificadores", () => {
    expect(esTipoObra("painting")).toBe(true)
    expect(esTipoObra("installation")).toBe(false)
    expect(esPropiedadObra("owned")).toBe(true)
    expect(esPropiedadObra("borrowed")).toBe(true)
    expect(esPropiedadObra("rented")).toBe(false)
    expect(esIdObraValido(1)).toBe(true)
    expect(esIdObraValido(0)).toBe(false)
    expect(parsearIdObra("12")).toBe(12)
    expect(parsearIdObra(12)).toBe(12)
    expect(parsearIdObra("0")).toBeNull()
    expect(parsearIdObra("abc")).toBeNull()
    expect(parsearIdObra("-3")).toBeNull()
  })

  it("valida reglas de alta de obra: año, valor, fecha y propiedad", () => {
    expect(esAnioObraValido(1)).toBe(true)
    expect(esAnioObraValido(9999)).toBe(true)
    expect(esAnioObraValido(0)).toBe(false)
    expect(esAnioObraValido(10000)).toBe(false)
    expect(esAnioObraValido(1984.5)).toBe(false)

    expect(esValorAseguradoValido(0)).toBe(true)
    expect(esValorAseguradoValido(1234.56)).toBe(true)
    expect(esValorAseguradoValido(-0.01)).toBe(false)
    expect(esValorAseguradoValido(Number.NaN)).toBe(false)
    expect(esValorAseguradoValido(Number.POSITIVE_INFINITY)).toBe(false)

    expect(esFechaExhibicionValida("2026-02-28")).toBe(true)
    expect(esFechaExhibicionValida("2026-02-30")).toBe(false)
    expect(esFechaExhibicionValida("2026-2-8")).toBe(false)

    expect(esPropiedadObraValida(true, null)).toBe(true)
    expect(esPropiedadObraValida(true, 5)).toBe(false)
    expect(esPropiedadObraValida(false, 5)).toBe(true)
    expect(esPropiedadObraValida(false, null)).toBe(false)
  })

  it("ordena por nombre y desempata por id", () => {
    const ordenadas = [...obras]
      .map((obra, indice) => ({ ...obra, id: indice + 1, name: obra.name }))
      .sort(compararObras)
    expect(ordenadas.map((o) => o.name)).toEqual([
      "Amanecer sobre la ciénaga",
      "Callejón sin sombra",
      "Vigía de piedra",
    ])
    expect(
      compararObras(
        { id: 2, name: "Obra" },
        { id: 1, name: "Obra" },
      ),
    ).toBeGreaterThan(0)
  })
})
