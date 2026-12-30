import { describe, expect, it, vi } from "vitest"
import type { ConvenioDetalle } from "../domain/prestamo"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import { ServicioConsultarDetalleConvenio } from "./servicio-consultar-detalle-convenio"

const detalle: ConvenioDetalle = {
  id: 7,
  status: "requested",
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  signedAt: null,
  externalMuseum: { id: 5, name: "Museo Nacional" },
  exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
  items: [
    {
      artworkId: 12,
      artworkName: "Amanecer sobre la ciénaga",
      artworkAuthor: "Camila Rendón",
      status: "requested",
      receivedAt: null,
      returnedAt: null,
    },
  ],
}

function crearRepositorio(
  resultado: ConvenioDetalle | null = detalle,
): RepositorioConvenios {
  return {
    listar: vi.fn(async () => []),
    obtenerDetalle: vi.fn(async () => resultado),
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

describe("caso de uso consultar detalle de convenio", () => {
  it("devuelve el convenio con sus ítems", async () => {
    const repositorio = crearRepositorio()
    const servicio = new ServicioConsultarDetalleConvenio({
      repositorioConvenios: repositorio,
    })

    const resultado = await servicio.ejecutar("7")

    expect(repositorio.obtenerDetalle).toHaveBeenCalledWith(7)
    expect(resultado).toEqual(detalle)
  })

  it("devuelve null si el id no es válido sin consultar el repositorio", async () => {
    const repositorio = crearRepositorio()
    const servicio = new ServicioConsultarDetalleConvenio({
      repositorioConvenios: repositorio,
    })

    expect(await servicio.ejecutar("abc")).toBeNull()
    expect(await servicio.ejecutar("0")).toBeNull()
    expect(repositorio.obtenerDetalle).not.toHaveBeenCalled()
  })

  it("devuelve null si el convenio no existe", async () => {
    const servicio = new ServicioConsultarDetalleConvenio({
      repositorioConvenios: crearRepositorio(null),
    })

    expect(await servicio.ejecutar(999)).toBeNull()
  })
})
