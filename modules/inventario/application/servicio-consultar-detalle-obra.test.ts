import { describe, expect, it, vi } from "vitest"
import type { ObraDetalle } from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { ServicioConsultarDetalleObra } from "./servicio-consultar-detalle-obra"

const detalle: ObraDetalle = {
  id: 1,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  artisticMovement: "Impresionismo",
  creationYear: 1897,
  conservationStatus: "Excelente",
  displayDate: "2026-02-01",
  insuredValue: 900000,
  isOwned: false,
  location: { id: 1, name: "Sala Principal" },
  ownerMuseum: { id: 5, name: "Museo Nacional" },
  exposiciones: [
    {
      id: 3,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
    },
  ],
  prestamos: [
    {
      agreementId: 7,
      agreementStatus: "formalized",
      startDate: "2026-01-01",
      endDate: "2026-05-01",
      signedAt: "2025-12-20",
      itemStatus: "verified",
      receivedAt: "2026-01-02T10:00:00.000Z",
      returnedAt: null,
      externalMuseum: { id: 5, name: "Museo Nacional" },
      exhibition: { id: 3, title: "Luz y materia" },
    },
  ],
}

function crearRepositorio(
  resultado: ObraDetalle | null,
): RepositorioObras & {
  obtenerPorId: ReturnType<
    typeof vi.fn<(id: number) => Promise<ObraDetalle | null>>
  >
} {
  return {
    listar: vi.fn(async () => []),
    listarEnTransito: vi.fn(async () => []),
    obtenerPorId: vi.fn(async () => resultado),
    existeUbicacion: vi.fn(async () => true),
    existeMuseoExterno: vi.fn(async () => true),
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

describe("caso de uso consultar detalle de obra", () => {
  it("devuelve el detalle con exposiciones y préstamos", async () => {
    const repositorio = crearRepositorio(detalle)
    const servicio = new ServicioConsultarDetalleObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar(1)

    expect(repositorio.obtenerPorId).toHaveBeenCalledWith(1)
    expect(resultado).toMatchObject({
      id: 1,
      ownerMuseum: { id: 5, name: "Museo Nacional" },
      exposiciones: [detalle.exposiciones[0]],
      prestamos: [detalle.prestamos[0]],
    })
    expect(resultado?.exposiciones).not.toBe(detalle.exposiciones)
  })

  it("devuelve null cuando la obra no existe", async () => {
    const servicio = new ServicioConsultarDetalleObra({
      repositorioObras: crearRepositorio(null),
    })

    expect(await servicio.ejecutar(999)).toBeNull()
  })

  it("devuelve null y no consulta el repositorio con ids inválidos", async () => {
    const repositorio = crearRepositorio(detalle)
    const servicio = new ServicioConsultarDetalleObra({
      repositorioObras: repositorio,
    })

    expect(await servicio.ejecutar(0)).toBeNull()
    expect(await servicio.ejecutar(-1)).toBeNull()
    expect(await servicio.ejecutar(1.5)).toBeNull()
    expect(repositorio.obtenerPorId).not.toHaveBeenCalled()
  })
})
