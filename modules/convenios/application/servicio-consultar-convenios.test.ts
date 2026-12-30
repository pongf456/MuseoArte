import { describe, expect, it, vi } from "vitest"
import type { ConvenioListado } from "../domain/prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import { ServicioConsultarConvenios } from "./servicio-consultar-convenios"

function crearRepositorio(lista: ConvenioListado[]): RepositorioConvenios {
  return {
    listar: vi.fn(async () => lista),
    obtenerDetalle: vi.fn(async () => null),
    existeConvenio: vi.fn(async () => false),
    existeMuseoExterno: vi.fn(async () => true),
    obtenerExposicion: vi.fn(async () => null),
    obtenerObras: vi.fn(async () => []),
    crearSolicitud: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    registrarRespuesta: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    formalizarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    cerrarConvenio: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
  }
}

const convenios: ConvenioListado[] = [
  {
    id: 2,
    status: "requested",
    startDate: "2026-05-01",
    endDate: "2026-08-01",
    externalMuseum: { id: 5, name: "Museo Nacional" },
    exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  },
  {
    id: 1,
    status: "formalized",
    startDate: "2026-03-01",
    endDate: "2026-06-01",
    externalMuseum: { id: 8, name: "Museo de Arte Moderno" },
    exhibition: { id: 4, title: "Materia y forma", type: "temporary" },
  },
]

describe("caso de uso consultar convenios", () => {
  it("lista convenios ordenados por fecha de inicio", async () => {
    const servicio = new ServicioConsultarConvenios({
      repositorioConvenios: crearRepositorio(convenios),
    })

    const resultado = await servicio.ejecutar()

    expect(resultado.map((convenio) => convenio.id)).toEqual([1, 2])
    expect(resultado[0]).toEqual(convenios[1])
  })

  it("normaliza y envía los filtros al repositorio", async () => {
    const repositorio = crearRepositorio(convenios)
    const listarMock = vi.mocked(repositorio.listar)
    const servicio = new ServicioConsultarConvenios({
      repositorioConvenios: repositorio,
    })

    await servicio.ejecutar({
      estado: "approved",
      museo: "5",
      exposicion: "3",
      q: "  Luz  ",
    })

    expect(listarMock).toHaveBeenCalledWith({
      estado: "approved",
      externalMuseumId: 5,
      exhibitionId: 3,
      busqueda: "Luz",
    })
  })

  it("descarta filtros inválidos antes de consultar", async () => {
    const repositorio = crearRepositorio([])
    const listarMock = vi.mocked(repositorio.listar)
    const servicio = new ServicioConsultarConvenios({
      repositorioConvenios: repositorio,
    })

    const resultado = await servicio.ejecutar({
      estado: "invalido",
      museo: "x",
      q: "   ",
    })

    expect(resultado).toEqual([])
    expect(listarMock).toHaveBeenCalledWith({})
  })
})
