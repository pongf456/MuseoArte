import { describe, expect, it, vi } from "vitest"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import { ServicioConsultarMuseosExternos } from "./servicio-consultar-museos-externos"

function crearRepositorio(museos: { id: number; name: string }[]) {
  const repositorio: RepositorioMuseosExternos = {
    listar: vi.fn(async () => museos),
    obtener: vi.fn(async () => null),
    existeNombre: vi.fn(async () => false),
    crear: vi.fn(async () => ({ id: 1, name: "Museo" })),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return repositorio
}

describe("caso de uso consultar museos externos", () => {
  it("lista los museos ordenados por nombre", async () => {
    const repositorio = crearRepositorio([
      { id: 2, name: "Museo Nacional" },
      { id: 1, name: "Museo de Arte Moderno" },
    ])
    const servicio = new ServicioConsultarMuseosExternos({
      repositorioMuseosExternos: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(resultado).toEqual([
      { id: 1, name: "Museo de Arte Moderno" },
      { id: 2, name: "Museo Nacional" },
    ])
  })

  it("devuelve lista vacía cuando no hay museos", async () => {
    const servicio = new ServicioConsultarMuseosExternos({
      repositorioMuseosExternos: crearRepositorio([]),
    })

    expect(await servicio.ejecutar()).toEqual([])
  })
})
