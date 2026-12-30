import { afterEach, describe, expect, it, vi } from "vitest"
import type { Exposicion } from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"
import { listarExposicionesDestacadas } from "./listar-exposiciones-destacadas"

const exposiciones: Exposicion[] = [
  {
    id: 3,
    title: "Temporal próxima",
    type: "temporary",
    startDate: "2026-08-01",
    endDate: "2026-10-15",
    ticketPrice: 18000,
  },
  {
    id: 1,
    title: "Temporal vigente B",
    type: "temporary",
    startDate: "2026-05-01",
    endDate: "2026-07-20",
    ticketPrice: 25000,
  },
  {
    id: 4,
    title: "Temporal vigente A",
    type: "temporary",
    startDate: "2026-05-01",
    endDate: "2026-09-01",
    ticketPrice: 0,
  },
  {
    id: 2,
    title: "Temporal vencida",
    type: "temporary",
    startDate: "2026-01-10",
    endDate: "2026-04-30",
    ticketPrice: 12000,
  },
  {
    id: 5,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
]

function crearRepositorio(
  resultado: Exposicion[],
): RepositorioExposiciones {
  return {
    listarDestacadas: vi.fn(async () => resultado),
    listar: vi.fn(async () => resultado),
    obtenerPorId: vi.fn(async () => null),
  }
}

describe("caso de uso listarExposicionesDestacadas", () => {
  it("consulta con la fecha indicada y ordena por inicio ascendente", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const resultado = await listarExposicionesDestacadas({
      repositorioExposiciones: repositorio,
      hoy: "2026-06-30",
    })

    expect(repositorio.listarDestacadas).toHaveBeenCalledWith("2026-06-30")
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1, 4, 3])
    expect(resultado[0]).toEqual({
      id: 1,
      title: "Temporal vigente B",
      type: "temporary",
      startDate: "2026-05-01",
      endDate: "2026-07-20",
      ticketPrice: 25000,
    })
  })

  it("excluye permanentes, temporales vencidas y registros inválidos", async () => {
    const repositorio = crearRepositorio([
      ...exposiciones,
      {
        id: 6,
        title: "Temporal con fechas inconsistentes",
        type: "temporary",
        startDate: "2026-09-01",
        endDate: "2026-08-01",
        ticketPrice: 10000,
      },
    ])

    const resultado = await listarExposicionesDestacadas({
      repositorioExposiciones: repositorio,
      hoy: "2026-06-30",
    })

    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1, 4, 3])
  })

  it("propaga un resultado vacío sin inventar elementos", async () => {
    const repositorio = crearRepositorio([])

    const resultado = await listarExposicionesDestacadas({
      repositorioExposiciones: repositorio,
      hoy: "2026-06-30",
    })

    expect(resultado).toEqual([])
    expect(repositorio.listarDestacadas).toHaveBeenCalledWith("2026-06-30")
  })

  it("usa la fecha local actual cuando no se inyecta hoy", async () => {
    vi.useFakeTimers()
    try {
      vi.setSystemTime(new Date(2026, 2, 10, 12, 0, 0))
      const repositorio = crearRepositorio([])

      await listarExposicionesDestacadas({
        repositorioExposiciones: repositorio,
      })

      expect(repositorio.listarDestacadas).toHaveBeenCalledWith("2026-03-10")
    } finally {
      vi.useRealTimers()
    }
  })
})

afterEach(() => {
  vi.useRealTimers()
})
