import { describe, expect, it, vi } from "vitest"
import type { ObraEnTransito } from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { ServicioConsultarObrasEnTransito } from "./servicio-consultar-obras-en-transito"

function crearRepositorio(lista: ObraEnTransito[]): RepositorioObras {
  return {
    listar: vi.fn(async () => []),
    listarEnTransito: vi.fn(async () => lista),
    obtenerPorId: vi.fn(async () => null),
    existeUbicacion: vi.fn(async () => false),
    existeMuseoExterno: vi.fn(async () => false),
    crear: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
    reubicarEnTransito: vi.fn(async () => ({
      estado: "obra_no_encontrada" as const,
    })),
  }
}

describe("caso de uso consultar obras en tránsito", () => {
  it("lista las obras en tránsito ordenadas por nombre con su ubicación actual", async () => {
    const servicio = new ServicioConsultarObrasEnTransito({
      repositorioObras: crearRepositorio([
        {
          id: 2,
          name: "Vigía de piedra",
          author: "Tomás Iriarte",
          location: { id: 2, name: "Bóveda Norte" },
        },
        {
          id: 1,
          name: "Amanecer sobre la ciénaga",
          author: "Camila Rendón",
          location: { id: 1, name: "Sala Principal" },
        },
      ]),
    })

    expect(await servicio.ejecutar()).toEqual([
      {
        id: 1,
        name: "Amanecer sobre la ciénaga",
        author: "Camila Rendón",
        location: { id: 1, name: "Sala Principal" },
      },
      {
        id: 2,
        name: "Vigía de piedra",
        author: "Tomás Iriarte",
        location: { id: 2, name: "Bóveda Norte" },
      },
    ])
  })

  it("devuelve lista vacía cuando no hay obras en tránsito", async () => {
    const servicio = new ServicioConsultarObrasEnTransito({
      repositorioObras: crearRepositorio([]),
    })

    expect(await servicio.ejecutar()).toEqual([])
  })
})
