import { describe, expect, it, vi } from "vitest"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import { ServicioConsultarUbicaciones } from "./servicio-consultar-ubicaciones"

function crearRepositorio(
  ubicaciones: { id: number; name: string; type: "room" | "vault" }[],
) {
  const repositorio: RepositorioUbicaciones = {
    listar: vi.fn(async () => ubicaciones),
    obtener: vi.fn(async () => null),
    existeNombre: vi.fn(async () => false),
    crear: vi.fn(async () => ({ id: 1, name: "Sala", type: "room" as const })),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
  }
  return repositorio
}

describe("caso de uso consultar ubicaciones", () => {
  it("lista las ubicaciones ordenadas por nombre", async () => {
    const servicio = new ServicioConsultarUbicaciones({
      repositorioUbicaciones: crearRepositorio([
        { id: 2, name: "Sala central", type: "room" },
        { id: 1, name: "Bóveda norte", type: "vault" },
      ]),
    })

    expect(await servicio.ejecutar()).toEqual([
      { id: 1, name: "Bóveda norte", type: "vault" },
      { id: 2, name: "Sala central", type: "room" },
    ])
  })

  it("devuelve lista vacía cuando no hay ubicaciones", async () => {
    const servicio = new ServicioConsultarUbicaciones({
      repositorioUbicaciones: crearRepositorio([]),
    })

    expect(await servicio.ejecutar()).toEqual([])
  })

  it("descarta ubicaciones de tipo distinto a sala o bóveda", async () => {
    const servicio = new ServicioConsultarUbicaciones({
      repositorioUbicaciones: crearRepositorio([
        { id: 2, name: "Sala central", type: "room" },
        {
          id: 3,
          name: "Depósito",
          type: "deposit" as "room",
        },
        { id: 1, name: "Bóveda norte", type: "vault" },
      ]),
    })

    expect(await servicio.ejecutar()).toEqual([
      { id: 1, name: "Bóveda norte", type: "vault" },
      { id: 2, name: "Sala central", type: "room" },
    ])
  })
})
