import { describe, expect, it, vi } from "vitest"
import type { Exposicion, FiltrosExposiciones } from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"
import { listarExposiciones } from "./listar-exposiciones"

const exposiciones: Exposicion[] = [
  {
    id: 1,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 2,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
  {
    id: 3,
    title: "Trazos del sur",
    type: "temporary",
    startDate: "2026-07-10",
    endDate: "2026-09-20",
    ticketPrice: 18000,
  },
  {
    id: 4,
    title: "Registro inválido",
    type: "temporary",
    startDate: "2026-09-01",
    endDate: "2026-08-01",
    ticketPrice: 10000,
  },
]

// Repositorio en memoria que replica el filtrado del adaptador Drizzle.
function crearRepositorio(
  datos: Exposicion[],
): RepositorioExposiciones & {
  listar: ReturnType<typeof vi.fn<(filtros?: FiltrosExposiciones) => Promise<Exposicion[]>>>
} {
  const listar = vi.fn(async (filtros: FiltrosExposiciones = {}) =>
    datos.filter((exposicion) => {
      if (filtros.tipo && exposicion.type !== filtros.tipo) return false
      if (
        filtros.busqueda &&
        !exposicion.title
          .toLowerCase()
          .includes(filtros.busqueda.toLowerCase())
      ) {
        return false
      }
      return true
    }),
  )
  return {
    listarDestacadas: vi.fn(async () => []),
    listar,
    obtenerPorId: vi.fn(async () => null),
  }
}

describe("caso de uso listarExposiciones", () => {
  it("lista permanentes y temporales ordenadas por inicio", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const resultado = await listarExposiciones({
      repositorioExposiciones: repositorio,
    })

    expect(repositorio.listar).toHaveBeenCalledWith({})
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1, 3, 2])
  })

  it("filtra por tipo", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const permanentes = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { tipo: "permanent" },
    )
    const temporales = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { tipo: "temporary" },
    )

    expect(repositorio.listar).toHaveBeenCalledWith({ tipo: "permanent" })
    expect(permanentes.map((exposicion) => exposicion.id)).toEqual([2])
    expect(temporales.map((exposicion) => exposicion.id)).toEqual([1, 3])
  })

  it("busca por título recortando el término e ignorando mayúsculas", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const resultado = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { busqueda: "  LUZ  " },
    )

    expect(repositorio.listar).toHaveBeenCalledWith({ busqueda: "LUZ" })
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1])
  })

  it("combina búsqueda y tipo", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const resultado = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { tipo: "temporary", busqueda: "trazos" },
    )

    expect(repositorio.listar).toHaveBeenCalledWith({
      tipo: "temporary",
      busqueda: "trazos",
    })
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([3])
  })

  it("tolera filtros inválidos y términos vacíos", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const resultado = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { tipo: "itinerant", busqueda: "   " },
    )

    expect(repositorio.listar).toHaveBeenCalledWith({})
    expect(resultado.map((exposicion) => exposicion.id)).toEqual([1, 3, 2])
  })

  it("devuelve lista vacía cuando no hay coincidencias y descarta inválidas", async () => {
    const repositorio = crearRepositorio(exposiciones)

    const sinCoincidencias = await listarExposiciones(
      { repositorioExposiciones: repositorio },
      { busqueda: "inexistente" },
    )
    const todas = await listarExposiciones({
      repositorioExposiciones: repositorio,
    })

    expect(sinCoincidencias).toEqual([])
    expect(todas.map((exposicion) => exposicion.id)).not.toContain(4)
  })
})
