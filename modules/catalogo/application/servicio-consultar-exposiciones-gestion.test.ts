import { describe, expect, it, vi } from "vitest"
import type { Exposicion } from "../domain/exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import { ServicioConsultarExposicionesGestion } from "./servicio-consultar-exposiciones-gestion"

const exposiciones: Exposicion[] = [
  {
    id: 2,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
  {
    id: 1,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 3,
    title: "Trazos del sur",
    type: "temporary",
    startDate: "2026-07-10",
    endDate: "2026-09-20",
    ticketPrice: 18000,
  },
]

function crearRepositorio() {
  const listar = vi.fn(async () => exposiciones)
  const repositorio: RepositorioGestionExposiciones = {
    listar,
    obtener: vi.fn(async () => null),
    crear: vi.fn(async () => exposiciones[0]!),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "eliminado" as const })),
  }
  return { repositorio, listar }
}

describe("caso de uso consultar exposiciones de gestión", () => {
  it("lista y ordena exposiciones por fecha de inicio", async () => {
    const { repositorio, listar } = crearRepositorio()
    const servicio = new ServicioConsultarExposicionesGestion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(listar).toHaveBeenCalledOnce()
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1, 3, 2])
  })

  it("devuelve lista vacía cuando no hay exposiciones", async () => {
    const repositorio: RepositorioGestionExposiciones = {
      listar: vi.fn(async () => []),
      obtener: vi.fn(async () => null),
      crear: vi.fn(async () => exposiciones[0]!),
      actualizar: vi.fn(async () => null),
      eliminar: vi.fn(async () => ({ estado: "eliminado" as const })),
    }
    const servicio = new ServicioConsultarExposicionesGestion({
      repositorioExposiciones: repositorio,
    })

    expect(await servicio.ejecutar()).toEqual([])
  })
})
