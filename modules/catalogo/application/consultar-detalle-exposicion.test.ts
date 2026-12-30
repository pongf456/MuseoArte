import { describe, expect, it, vi } from "vitest"
import type { ExposicionDetalle, Obra } from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"
import { consultarDetalleExposicion } from "./consultar-detalle-exposicion"

const obraPintura: Obra = {
  id: 10,
  name: "Amanecer en la cordillera",
  author: "Rosa Vargas",
  type: "painting",
  creationYear: 1987,
  artisticMovement: "Paisajismo",
}

const obraEscultura: Obra = {
  id: 11,
  name: "Forma y silencio",
  author: "Carlos Méndez",
  type: "sculpture",
  creationYear: 2001,
  artisticMovement: "Modernismo",
}

const detalle: ExposicionDetalle = {
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obras: [obraPintura, obraEscultura],
}

function crearRepositorio(
  resultado: ExposicionDetalle | null,
): RepositorioExposiciones & {
  obtenerPorId: ReturnType<typeof vi.fn<(id: number) => Promise<ExposicionDetalle | null>>>
} {
  const obtenerPorId = vi.fn(async () => resultado)
  return {
    listarDestacadas: vi.fn(async () => []),
    listar: vi.fn(async () => []),
    obtenerPorId,
  }
}

describe("caso de uso consultarDetalleExposicion", () => {
  it("devuelve la exposición con sus obras artísticas mapeadas", async () => {
    const repositorio = crearRepositorio(detalle)

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      1,
    )

    expect(repositorio.obtenerPorId).toHaveBeenCalledWith(1)
    expect(resultado).toEqual({
      id: 1,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
      obras: [obraPintura, obraEscultura],
    })
  })

  it("devuelve null cuando la exposición no existe", async () => {
    const repositorio = crearRepositorio(null)

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      999,
    )

    expect(resultado).toBeNull()
  })

  it("devuelve null y no consulta el repositorio con ids inválidos", async () => {
    const repositorio = crearRepositorio(detalle)

    for (const id of [0, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const resultado = await consultarDetalleExposicion(
        { repositorioExposiciones: repositorio },
        id,
      )
      expect(resultado).toBeNull()
    }
    expect(repositorio.obtenerPorId).not.toHaveBeenCalled()
  })

  it("devuelve la exposición con lista vacía cuando no tiene obras", async () => {
    const repositorio = crearRepositorio({ ...detalle, obras: [] })

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      1,
    )

    expect(resultado?.obras).toEqual([])
  })

  it("descarta obras con datos inválidos y conserva las válidas", async () => {
    const repositorio = crearRepositorio({
      ...detalle,
      obras: [
        obraPintura,
        { ...obraEscultura, type: "collage" as never },
        { ...obraEscultura, id: 0 },
        { ...obraEscultura, name: "   " },
        { ...obraEscultura, creationYear: 0 },
      ],
    })

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      1,
    )

    expect(resultado?.obras).toEqual([obraPintura])
  })

  it("devuelve null cuando la exposición incumple las reglas de dominio", async () => {
    const repositorio = crearRepositorio({
      ...detalle,
      type: "temporary",
      startDate: "2026-06-30",
      endDate: "2026-03-15",
    })

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      1,
    )

    expect(resultado).toBeNull()
  })

  it("devuelve exposición permanente sin fechas ni obras", async () => {
    const repositorio = crearRepositorio({
      id: 2,
      title: "Colección permanente",
      type: "permanent",
      startDate: null,
      endDate: null,
      ticketPrice: 0,
      obras: [],
    })

    const resultado = await consultarDetalleExposicion(
      { repositorioExposiciones: repositorio },
      2,
    )

    expect(resultado).toEqual({
      id: 2,
      title: "Colección permanente",
      type: "permanent",
      startDate: null,
      endDate: null,
      ticketPrice: 0,
      obras: [],
    })
  })
})
