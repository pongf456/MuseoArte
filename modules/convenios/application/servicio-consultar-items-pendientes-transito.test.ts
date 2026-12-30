import { describe, expect, it, vi } from "vitest"
import type { RepositorioPrestamos } from "../ports/out/repositorio-prestamos"
import { ServicioConsultarItemsPendientesTransito } from "./servicio-consultar-items-pendientes-transito"

describe("caso de uso consultar ítems pendientes de tránsito", () => {
  it("devuelve los ítems como DTO de frontera", async () => {
    const repositorio: RepositorioPrestamos = {
      listarItemsPendientesTransito: vi.fn(async () => [
        {
          loanAgreementId: 7,
          artworkId: 12,
          artworkName: "Amanecer",
          artworkAuthor: "Camila",
          externalMuseumName: "Museo Nacional",
          exhibitionTitle: "Luz y materia",
          startDate: "2026-01-01",
          endDate: "2026-05-01",
        },
      ]),
      marcarItemEnTransito: vi.fn(async () => ({
        estado: "actualizado" as const,
      })),
      gestionarItemPrestamo: vi.fn(async () => ({
        estado: "actualizado" as const,
        receivedAt: "2026-03-02T10:00:00.000Z",
        returnedAt: null,
      })),
    }
    const servicio = new ServicioConsultarItemsPendientesTransito({
      repositorioPrestamos: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(resultado).toEqual([
      {
        loanAgreementId: 7,
        artworkId: 12,
        artworkName: "Amanecer",
        artworkAuthor: "Camila",
        externalMuseumName: "Museo Nacional",
        exhibitionTitle: "Luz y materia",
        startDate: "2026-01-01",
        endDate: "2026-05-01",
      },
    ])
  })
})
