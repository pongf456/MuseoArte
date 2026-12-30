import { describe, expect, it } from "vitest"
import { compararMuseosExternos, parsearIdMuseoExterno } from "./museo-externo"

describe("dominio de museos externos", () => {
  it("ordena museos por nombre y desempata por id", () => {
    const museos = [
      { id: 3, name: "Museo Nacional" },
      { id: 1, name: "Museo de Arte Moderno" },
      { id: 2, name: "Museo de Arte Moderno" },
    ]

    expect([...museos].sort(compararMuseosExternos)).toEqual([
      { id: 1, name: "Museo de Arte Moderno" },
      { id: 2, name: "Museo de Arte Moderno" },
      { id: 3, name: "Museo Nacional" },
    ])
  })

  it("acepta solo ids positivos enteros", () => {
    expect(parsearIdMuseoExterno(4)).toBe(4)
    expect(parsearIdMuseoExterno("4")).toBeNull()
    expect(parsearIdMuseoExterno(0)).toBeNull()
    expect(parsearIdMuseoExterno(-1)).toBeNull()
    expect(parsearIdMuseoExterno(1.5)).toBeNull()
    expect(parsearIdMuseoExterno(null)).toBeNull()
  })
})
