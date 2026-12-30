import { describe, expect, it, vi } from "vitest"
import type { Exposicion, ObraAsignada } from "../domain/exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import type { RepositorioObrasExposicion } from "../ports/out/repositorio-obras-exposicion"
import { ServicioConsultarDetalleExposicionGestion } from "./servicio-consultar-detalle-exposicion-gestion"

const exposicion: Exposicion = {
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

const obraAsignada: ObraAsignada = {
  id: 10,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  location: { id: 1, name: "Sala Principal" },
  isOwned: true,
}

function crearRepositorios(
  opciones: {
    exposicion?: Exposicion | null
    obras?: ObraAsignada[]
  } = {},
) {
  const obtener = vi.fn(async () => opciones.exposicion ?? null)
  const listarAsignadas = vi.fn(async () => opciones.obras ?? [])
  const repositorioExposiciones: RepositorioGestionExposiciones = {
    listar: vi.fn(async () => []),
    obtener,
    crear: vi.fn(async () => exposicion),
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "eliminado" as const })),
  }
  const repositorioObrasExposicion: RepositorioObrasExposicion = {
    listarAsignadas,
    asignar: vi.fn(async () => ({ estado: "asignado" as const })),
    desasignar: vi.fn(async () => ({ estado: "desasociado" as const })),
  }
  return {
    repositorioExposiciones,
    repositorioObrasExposicion,
    obtener,
    listarAsignadas,
  }
}

describe("caso de uso consultar detalle de exposición de gestión", () => {
  it("devuelve la exposición con sus obras asignadas", async () => {
    const { repositorioExposiciones, repositorioObrasExposicion, listarAsignadas } =
      crearRepositorios({ exposicion, obras: [obraAsignada] })
    const servicio = new ServicioConsultarDetalleExposicionGestion({
      repositorioExposiciones,
      repositorioObrasExposicion,
    })

    const resultado = await servicio.ejecutar(1)

    expect(listarAsignadas).toHaveBeenCalledWith(1)
    expect(resultado).toEqual({
      ...exposicion,
      obrasAsignadas: [obraAsignada],
    })
  })

  it("devuelve la exposición con lista vacía cuando no tiene obras asignadas", async () => {
    const { repositorioExposiciones, repositorioObrasExposicion } =
      crearRepositorios({ exposicion, obras: [] })
    const servicio = new ServicioConsultarDetalleExposicionGestion({
      repositorioExposiciones,
      repositorioObrasExposicion,
    })

    const resultado = await servicio.ejecutar(1)

    expect(resultado?.obrasAsignadas).toEqual([])
  })

  it("devuelve null cuando la exposición no existe", async () => {
    const { repositorioExposiciones, repositorioObrasExposicion, listarAsignadas } =
      crearRepositorios({ exposicion: null })
    const servicio = new ServicioConsultarDetalleExposicionGestion({
      repositorioExposiciones,
      repositorioObrasExposicion,
    })

    const resultado = await servicio.ejecutar(999)

    expect(resultado).toBeNull()
    expect(listarAsignadas).not.toHaveBeenCalled()
  })

  it("devuelve null sin consultar repositorios si el id es inválido", async () => {
    const { repositorioExposiciones, repositorioObrasExposicion, obtener } =
      crearRepositorios({ exposicion })
    const servicio = new ServicioConsultarDetalleExposicionGestion({
      repositorioExposiciones,
      repositorioObrasExposicion,
    })

    for (const id of [0, -1, 1.5, Number.NaN]) {
      expect(await servicio.ejecutar(id)).toBeNull()
    }
    expect(obtener).not.toHaveBeenCalled()
  })
})
